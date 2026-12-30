import { Kysely, PostgresDialect } from "kysely";
import type pg from "pg";

import { directionOf, scoreAnomaly } from "@marketpulse/shared";

import type {
  AnomalyOutcome,
  CompositeDominance,
  CompositeFactor,
  FactorAnswer,
  FactorClause,
  PriceDirection,
  Ticker,
} from "@marketpulse/shared";
import type { Database } from "./schema.js";
import { answerOf } from "./session-composite-store.js";

/**
 * **One security's own composite score, session by session** — the range read
 * nothing in this product issued until `Anomaly history` (Task 8.7.2).
 *
 * `session-composite-store.ts` answers *every security's score for one session*;
 * this answers *one security's score for every session*, which is the **other**
 * read `0017` §7 names. The two are not methods on one module because they are
 * different questions over the same rows with different keys, different
 * population sentences and different absences — and because this one joins a
 * third table (`session_return_percentiles`, for the sign the composite's own
 * magnitude ranking discards).
 *
 * ## It builds its own `Kysely` handle and does not export it
 *
 * `session-percentile-store.ts`' arrangement, **sixth** instance, for its
 * unchanged reason: every read below is over `observed_at` — the column Epic
 * 13's plugin rewrites — and `withPlugin` returns a *different object*, so the
 * guarantee is worth nothing if an unplugged handle can be imported.
 *
 * ## The clock bound is an ARGUMENT, never a clock read inside the query
 *
 * {@link SecurityAnomalyHistoryStore.readHistory} takes `atOrBefore`, which is
 * `readNewestSession`'s own shape and ADR 0015's gap 4: under a replay Epic
 * 13's plugin **additionally** narrows `observed_at` inside these queries, so
 * the expression answers *the sessions that had already closed* with no second
 * code path. AC 7.
 *
 * ## No filter on `securities.status`
 *
 * This is a read of something we **stored** (`UNIVERSE.md` §12.2's second
 * side): `PSKY` and `WBD` are `untracked` with their rows and their scores
 * intact, and a security untracked last week still had a score that was true
 * when it was computed. The filter belongs to a computation over the market we
 * track **now**, which this is not.
 *
 * ## **THE SCORE IS MINTED HERE, NEVER READ**
 *
 * `scoreAnomaly` is called in this file rather than behind a helper shared with
 * the store beside it, deliberately:
 * `a-stored-composite-is-minted-from-its-answers` puts **every shipped file
 * that queries `session_composite_scores`** in its corpus and requires that
 * file to call the mint, and a shared `mintRow` would satisfy the letter while
 * moving the only arithmetic in a composite out of sight of its own guard. What
 * *is* shared is the mapping — {@link answerOf} and {@link count}, exported
 * from that module rather than copied, because a second expression of which
 * members each arm requires is the copy that disagrees first.
 *
 * The stored `score`, `band` and `max` are read **as well**, and only to be
 * **disagreed with**: a row whose stored figures do not reproduce from its own
 * stored answers is **dropped and counted**
 * ({@link SecurityAnomalyHistory.disagreed}), never drawn, because the two
 * numbers mean two different weight sets or two different floor sets.
 *
 * ## No index, and that is measured rather than assumed
 *
 * `0017` §7's deliberately-absent index is **`(observed_at)`-leading** and
 * serves the *session* read. This read is one security, many sessions — a
 * **prefix of the existing unique btree `(security_id, observed_at)`** — and
 * the plan is an `Index Scan Backward` over it. Story 8.7's AC 4 was struck at
 * Gate 1 on exactly that measurement; the plan is recorded in Task 8.7.2's own
 * file, and `0017` §7's condition stays **unfired**.
 */

/** The weights and band floors one pass applied, as the pass row holds them. */
export interface StoredCompositePolicyFigures {
  readonly priceWeight: number;
  readonly excessWeight: number;
  readonly volumeWeight: number;
  readonly elevatedFloor: number;
  readonly highFloor: number;
  readonly extremeFloor: number;
}

/**
 * One session of this security's history.
 *
 * **A session the pass ran without scoring this security carries no `score`**,
 * and that is AC 1's second state: it is present and score-less rather than
 * absent, because an absent entry already means *no pass ran at all* and the
 * two are different facts a reader needs told apart. The pass table has no
 * `security_id`, so *why* it was not scored is unrecoverable from any table in
 * this schema — a refused session may say only that it was not scored.
 */
export interface SecurityAnomalyHistorySession {
  /** The scored session's close — the pass row's own instant. */
  readonly observedAt: Date;
  /** The weights and floors **this** session's pass applied. */
  readonly policy: StoredCompositePolicyFigures;
  /**
   * The score, minted from the row's own answers, where there is a row.
   *
   * An {@link AnomalyOutcome} rather than an `AnomalyScore` because the type is
   * the scorer's; in practice every surviving row is `scored: true`, because
   * `session_composite_scores_one_factor_contributes` refuses a row with no
   * ranked factor and an outcome that came back unscored is counted as a
   * disagreement.
   */
  readonly outcome?: AnomalyOutcome;
  /** The three factor answers, as the row holds them — the score's identity. */
  readonly answers?: Readonly<Record<CompositeFactor, FactorAnswer>>;
  /**
   * **The direction of the move the score ranks**, where this product stored a
   * percentile row for the same session.
   *
   * The composite ranks a magnitude, so the sign is not recoverable from the
   * score — `0014` says in as many words that *"the direction glyph the row
   * draws reads this column"*. Absent where the excess factor alone carried the
   * score and no percentile row exists: `0017` §7 states that the populations
   * are **not nested**, which is why this is a `left join` and why a missing
   * row is ordinary rather than a fault.
   */
  readonly direction?: PriceDirection;
}

/** This security's history, newest session first. */
export interface SecurityAnomalyHistory {
  /**
   * One entry per pass at or before the bound, **newest first**, capped at the
   * `sessions` argument.
   *
   * Empty where no pass has ever run — CI's and `marketpulse_bare`'s permanent
   * state, and every store's before the first `pnpm baselines`.
   */
  readonly sessions: readonly SecurityAnomalyHistorySession[];
  /** See the header: dropped because the stored figures did not reproduce. */
  readonly disagreed: number;
}

export interface SecurityAnomalyHistoryStore {
  /**
   * **This security's composite score for each of the newest `sessions` passes
   * at or before `atOrBefore`.**
   *
   * The bound is an argument rather than a clock read; see the header.
   *
   * @param sessions how many passes to carry, newest first. A **cap** rather
   * than a promise: a store with fewer passes answers with fewer entries, and
   * the depth a surface states is `sessions.length` rather than this number
   * (AC 2's *counted, never a constant*).
   */
  readHistory(
    symbol: Ticker,
    atOrBefore: Date,
    sessions: number,
  ): Promise<SecurityAnomalyHistory>;
}

/**
 * **Which factor carried the score** — the single largest contribution, or
 * `tied` where two or more share it.
 *
 * `tied` rather than naming either: `price` and `excess` both at `20` is not *a
 * price day*, and a region drawing one word in ~52 px would be making a claim
 * the arithmetic does not support. It is derived here rather than on the wire
 * as three contributions because the per-factor ledger has a home ~400 px above
 * the region that draws this (ADR 0029's two-homes rule).
 */
export function dominanceOf(
  contributing: readonly FactorClause[],
): CompositeDominance {
  let leader: FactorClause | undefined;
  let tied = false;

  for (const clause of contributing) {
    if (leader === undefined || clause.contribution > leader.contribution) {
      leader = clause;
      tied = false;
      continue;
    }
    if (clause.contribution === leader.contribution) tied = true;
  }

  // `contributing` is a non-empty tuple on every `AnomalyScore`, so the
  // `undefined` arm is unreachable through the type. It is spelled rather than
  // asserted away because `readonly FactorClause[]` is the honest parameter for
  // a pure function somebody may call with a filtered list.
  if (leader === undefined || tied) return "tied";
  return leader.factor;
}

export function createSecurityAnomalyHistoryStore(
  pool: pg.Pool,
): SecurityAnomalyHistoryStore {
  // Not exported, not returned, not reachable. See the header.
  const db = new Kysely<Database>({
    dialect: new PostgresDialect({ pool }),
  });

  return {
    async readHistory(symbol, atOrBefore, sessions) {
      // **Two statements rather than one join across both tables**, which is
      // `readNewestSession`'s arrangement and its reason: the pass read is the
      // authoritative session list — a session with no pass row is a session
      // this product never scored anything in, and the score rows cannot say
      // so — and bounding the score read on the oldest carried pass is what
      // keeps the second statement from reading a security's whole history to
      // throw most of it away.
      const passes = await db
        .selectFrom("session_composite_score_passes")
        .select([
          "observed_at",
          "price_weight",
          "excess_weight",
          "volume_weight",
          "elevated_floor",
          "high_floor",
          "extreme_floor",
        ])
        .where("observed_at", "<=", atOrBefore)
        .orderBy("observed_at", "desc")
        .limit(sessions)
        .execute();

      if (passes.length === 0) return { sessions: [], disagreed: 0 };

      // `passes` is `desc`, so the last entry is the oldest carried session.
      // Read off the array rather than recomputed with a `min`, because the two
      // would be two answers to one question.
      const oldest = passes[passes.length - 1]?.observed_at ?? atOrBefore;

      const rows = await db
        .selectFrom("session_composite_scores")
        .innerJoin(
          "securities",
          "securities.id",
          "session_composite_scores.security_id",
        )
        // **A `left join`, and the left-ness is the product decision.** A
        // security scored on the excess factor alone has **no** percentile row
        // (`0017` §7: the populations are not nested), so an inner join would
        // silently drop exactly the sessions whose score came from one factor —
        // a shorter list that looks correct.
        .leftJoin("session_return_percentiles", (join) =>
          join
            .onRef(
              "session_return_percentiles.security_id",
              "=",
              "session_composite_scores.security_id",
            )
            .onRef(
              "session_return_percentiles.observed_at",
              "=",
              "session_composite_scores.observed_at",
            ),
        )
        .select([
          "session_composite_scores.observed_at",
          "session_composite_scores.score",
          "session_composite_scores.band",
          "session_composite_scores.max",
          "session_composite_scores.price_state",
          "session_composite_scores.price_rank",
          "session_composite_scores.price_above_sample",
          "session_composite_scores.price_sample_count",
          "session_composite_scores.price_refusal",
          "session_composite_scores.price_minimum_sample_count",
          "session_composite_scores.price_inapplicable_because",
          "session_composite_scores.excess_state",
          "session_composite_scores.excess_rank",
          "session_composite_scores.excess_above_sample",
          "session_composite_scores.excess_sample_count",
          "session_composite_scores.excess_refusal",
          "session_composite_scores.excess_minimum_sample_count",
          "session_composite_scores.excess_inapplicable_because",
          "session_composite_scores.volume_state",
          "session_composite_scores.volume_rank",
          "session_composite_scores.volume_above_sample",
          "session_composite_scores.volume_sample_count",
          "session_composite_scores.volume_refusal",
          "session_composite_scores.volume_minimum_sample_count",
          "session_composite_scores.volume_inapplicable_because",
          // The signed move, for the direction glyph and for nothing else.
          "session_return_percentiles.percent",
        ])
        // No filter on `securities.status`. See the header.
        .where("securities.symbol", "=", symbol)
        .where("session_composite_scores.observed_at", "<=", atOrBefore)
        .where("session_composite_scores.observed_at", ">=", oldest)
        .execute();

      const scored = new Map<
        number,
        {
          readonly outcome: AnomalyOutcome;
          readonly answers: Readonly<Record<CompositeFactor, FactorAnswer>>;
          readonly direction?: PriceDirection;
        }
      >();
      let disagreed = 0;

      for (const row of rows) {
        const price = answerOf({
          state: row.price_state,
          rank: row.price_rank,
          aboveSample: row.price_above_sample,
          sampleCount: row.price_sample_count,
          refusal: row.price_refusal,
          minimumSampleCount: row.price_minimum_sample_count,
          because: row.price_inapplicable_because,
        });
        const excess = answerOf({
          state: row.excess_state,
          rank: row.excess_rank,
          aboveSample: row.excess_above_sample,
          sampleCount: row.excess_sample_count,
          refusal: row.excess_refusal,
          minimumSampleCount: row.excess_minimum_sample_count,
          because: row.excess_inapplicable_because,
        });
        const volume = answerOf({
          state: row.volume_state,
          rank: row.volume_rank,
          aboveSample: row.volume_above_sample,
          sampleCount: row.volume_sample_count,
          refusal: row.volume_refusal,
          minimumSampleCount: row.volume_minimum_sample_count,
          because: row.volume_inapplicable_because,
        });

        // A column group that does not read back as one of the four arms,
        // counted with the disagreements for `readNewestSession`'s own reason:
        // both mean *this row was not written by this product's pass*, and
        // there is no sentence a reader could act on that tells them apart.
        if (
          price === undefined ||
          excess === undefined ||
          volume === undefined
        ) {
          disagreed += 1;
          continue;
        }

        const answers = { price, excess, volume };

        // **THE MINT, and the only arithmetic.** See the header.
        const outcome = scoreAnomaly(answers);

        // **The stored figures are read only to be disagreed with.** All three,
        // because a weight change moves `score` and `max` while a floor change
        // moves `band` alone, and storing them exists to catch either.
        if (
          !outcome.scored ||
          outcome.score !== row.score ||
          outcome.max !== row.max ||
          outcome.band !== row.band
        ) {
          disagreed += 1;
          continue;
        }

        scored.set(row.observed_at.getTime(), {
          outcome,
          answers,
          ...directionFrom(row.percent),
        });
      }

      return {
        sessions: passes.map((pass) => ({
          observedAt: pass.observed_at,
          policy: {
            priceWeight: pass.price_weight,
            excessWeight: pass.excess_weight,
            volumeWeight: pass.volume_weight,
            elevatedFloor: pass.elevated_floor,
            highFloor: pass.high_floor,
            extremeFloor: pass.extreme_floor,
          },
          ...(scored.get(pass.observed_at.getTime()) ?? {}),
        })),
        disagreed,
      };
    },
  };
}

/**
 * The signed percentage as a direction, or nothing at all.
 *
 * **`pg` hands a `numeric` back as a string** (`README.md` §4) and
 * `session_return_percentiles.percent` is `numeric(18, 6)`, so the conversion
 * is decided here beside the query that produced it — `session-percentile-store.ts`'
 * own treatment of the same column, including the finiteness guard: a
 * `numeric` `NaN` round-trips as the string `"NaN"`, and a non-finite move
 * would make `directionOf` answer `undefined` anyway.
 *
 * An object rather than a bare value, so the caller spreads it: with
 * `exactOptionalPropertyTypes` on, *absent* and *present as `undefined`* are
 * different types, and a `direction: undefined` would not satisfy an optional
 * member that may be omitted.
 */
function directionFrom(percent: string | null): {
  readonly direction?: PriceDirection;
} {
  if (percent === null) return {};

  const parsed = Number(percent);
  if (!Number.isFinite(parsed)) return {};

  const direction = directionOf(parsed);
  return direction === undefined ? {} : { direction };
}
