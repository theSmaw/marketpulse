/**
 * **The wire contract for `GET /market-data/anomaly-history`** — one security's
 * own composite score, session by session, as the nightly passes stored it
 * (Task 8.7.2, ADR 0052).
 *
 * One question, asked once per security page: **how unusual has this security
 * been on each of the sessions we have scored, and how many of those have we
 * got?** It is here rather than in `apps/backend` for Story 1.6's test — shared
 * means both sides depend on the same fact — and it has two sides from the
 * moment it exists, because `Anomaly history` draws it.
 *
 * ## It is a `/market-data` route and not a `/securities` one
 *
 * A composite score is a **measurement over stored bars**, which is what
 * `MARKET-DATA-API.md` §1 says that namespace is for: *everything whose subject
 * is the market rather than the security*. `relationships-response.ts`' own
 * argument, unchanged.
 *
 * ## It is NOT a market-stream frame, and that is a decision
 *
 * The data behind it changes **once a night**. Pushing it at the feed's cadence
 * would make the region silent out of hours and permanently silent on CI, which
 * is the coupling Story 7.6 rejected by name for `Current investigations` for
 * exactly this reason. One request per security page, no poll.
 *
 * ## `policy` ABSENT and `sessions: []` are the same answer, said once
 *
 * ADR 0029's first rule applied to a pass rather than to a figure:
 *
 *   1. **No pass has ever run.** `policy` is **absent** and `sessions` is
 *      empty. CI's and `marketpulse_bare`'s permanent state, and every store's
 *      before the first `pnpm baselines`.
 *   2. **Passes ran and this security was never scored in any of them.**
 *      `policy` is present, `sessions` carries one entry per pass row and
 *      **none of them carries a score**.
 *   3. **Passes ran and some of them scored this security.** Both present, and
 *      the entries that carry a score are the ones that did.
 *
 * **Every optional figure is expressed by OMITTING the property, never by a
 * `null`.** `fast-json-stringify` coerces a `null` under a declared `"number"`
 * to **`0`** — a plausible composite score, drawn as *the most ordinary
 * security on record* at full confidence — and `exactOptionalPropertyTypes`
 * holds the distinction at the type level. `relationships-response.ts` carries
 * the measurement; this body has four optional numbers and no nullable ones.
 *
 * ## The per-session constants are in the ENVELOPE
 *
 * `WireUnusualRow`'s hoisting precedent: the weights and the band floors are a
 * property of **the pass** rather than of a row, so they are stated once and a
 * session whose own pass row disagrees with the newest one carries a
 * {@link AnomalyHistorySessionPayload.policyBreak} flag instead of six repeated
 * figures. Gate 1 decision 1: the policy identity is **derived from the pass
 * row**, never stamped, and the region says *"weights and band floors"* and
 * never *"policy"*.
 */

import { ANOMALY_BANDS } from "./anomaly.js";
import type { AnomalyBand } from "./anomaly.js";
import { COMPOSITE_FACTORS } from "./composite-score.js";
import { PRICE_DIRECTIONS } from "./price-direction.js";
import type { PriceDirection } from "./price-direction.js";

/**
 * **Which factor carried the score, or that no one of them did.**
 *
 * The three factors plus `tied`, which is the honest answer when two or more
 * contributing clauses share the largest contribution — `price` and `excess`
 * both at `20` is not *a price day*, and naming either would be a claim the
 * arithmetic does not support.
 *
 * It is derived **server-side from the minted clauses** rather than sent as
 * three contributions, because the region draws one word in ~52 px and the
 * per-factor ledger has a home ~400 px above it in `Abnormal-move indicators`
 * (ADR 0029's two-homes rule).
 */
export const COMPOSITE_DOMINANCE = [...COMPOSITE_FACTORS, "tied"] as const;

/** One of {@link COMPOSITE_DOMINANCE}. */
export type CompositeDominance = (typeof COMPOSITE_DOMINANCE)[number];

/** The weights and the band floors one pass applied. */
export interface AnomalyHistoryPolicyPayload {
  /** `FACTOR_WEIGHTS` as the pass applied them. Sum to 100, in the database. */
  readonly priceWeight: number;
  readonly excessWeight: number;
  readonly volumeWeight: number;
  /** `ANOMALY_BAND_FLOORS` as the pass applied them. Strictly ascending. */
  readonly elevatedFloor: number;
  readonly highFloor: number;
  readonly extremeFloor: number;
}

/**
 * One scored session, as the wire carries it.
 *
 * **A session with no score is an entry with no `score`**, never a missing
 * entry and never a zero: AC 1's three session states are *scored*, *the pass
 * ran and this security got no score*, and *no pass ran at all* — and the third
 * is the absence of an entry, which is why the second must be present and
 * score-less rather than absent too.
 *
 * `score`, `band`, `max` and `dominant` travel together: all four present, or
 * all four absent. They are four optional fields rather than one optional
 * object because `fast-json-stringify` would strip the undeclared members of a
 * nested object silently, and the four are checked as a group by the predicate.
 */
export interface AnomalyHistorySessionPayload {
  /**
   * The scored session's close, as an ISO instant.
   *
   * ADR 0044's `observed_at`, serialised the way every instant on this
   * product's wire is. **It is the pass row's own column and never the
   * request's clock.**
   */
  readonly observedAt: string;

  /**
   * The composite score, `0`–`100`, **minted by `scoreAnomaly` from the row's
   * stored factor answers** and never read off the stored `score` column
   * (`0017` §5, `a-stored-composite-is-minted-from-its-answers`).
   */
  readonly score?: number;
  /** `bandOf(score)`, minted beside it. */
  readonly band?: AnomalyBand;
  /** `Σ w` over this row's ranked factors — what the factor set could reach. */
  readonly max?: number;
  /** Which factor carried it. See {@link CompositeDominance}. */
  readonly dominant?: CompositeDominance;

  /**
   * **The direction of the move the score ranks**, where this product stored
   * one for that session.
   *
   * The composite ranks a **magnitude** — `session_return_percentiles.percent`
   * is the signed figure and `0014` says in as many words that *"the direction
   * glyph the row draws reads this column"* — so without it a −9% crash and a
   * +9% spike draw an identical row, which is Story 5.4's own defect.
   *
   * **The signed percentage itself is deliberately NOT on this wire.** The
   * region draws a glyph and no figure; shipping the number would put a second
   * home for the five-minute return a few hundred pixels from the one in
   * `Abnormal-move indicators`, and a figure on a wire is a figure somebody
   * draws. It is absent where a security was scored on the excess factor alone
   * and has no percentile row — the populations do not nest (`0017` §7).
   */
  readonly direction?: PriceDirection;

  /**
   * **This session's own pass applied different weights or floors from the
   * newest one's**, which is Gate 1 decision 1's *break*.
   *
   * Absent — never `false` — on every session that agrees, which is every
   * session in this table today: one policy tuple has ever existed. A reader
   * that meets one is comparing two scores computed two different ways.
   */
  readonly policyBreak?: true;
}

/** The body `GET /market-data/anomaly-history` serves. See the module docblock. */
export interface AnomalyHistoryResponse {
  /** The security asked about, echoed so a stale answer is recognisable. */
  readonly symbol: string;

  /**
   * One entry per pass at or before the instant asked about, **newest first**,
   * capped at {@link AnomalyHistoryResponse.sessionCap}.
   *
   * **Always present, empty where no pass has ever run** — `coverage`'s own
   * rule on `/securities`: an absent array would give that state a second
   * spelling, and the envelope's whole point is that absence has exactly one.
   *
   * Newest first because the region's named rows are newest first, and an order
   * reversed between the wire and the screen is a second home for the order.
   */
  readonly sessions: readonly AnomalyHistorySessionPayload[];

  /**
   * The weights and floors the **newest** carried pass applied, or **absent**
   * where no pass has ever run. See the module docblock.
   */
  readonly policy?: AnomalyHistoryPolicyPayload;

  /**
   * **How many stored rows were dropped because their figures did not re-mint
   * from their own answers.**
   *
   * `0` on every row this product's own pass has written. Above `0` means the
   * writer and this bundle disagree about the weights or the floors — a
   * rollback rather than a data fault — and the figure is on the wire so a test
   * and a log line can see it rather than it being a silently shorter list
   * (`StoredCompositeRanking.disagreed`'s own argument, one table over).
   */
  readonly disagreed: number;

  /**
   * The depth this answer was taken under, so a reader can tell *this is all
   * there is* from *this is all we asked for*.
   *
   * **The producer's figure**, never the region's constant: AC 2's depth is
   * *counted, never a constant*, and `sessions.length` is the count while this
   * is the cap it was counted under.
   */
  readonly sessionCap: number;
}

/** Is `value` a finite number? */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Is `value` a count — a non-negative integer? */
function isCount(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value >= 0;
}

/** Is `value` one of `words`? */
function isWord<T extends string>(
  words: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === "string" && (words as readonly string[]).includes(value)
  );
}

/**
 * Is this the body this route promises?
 *
 * Beside the shape it checks, for `isRelationshipsResponse`' reason: a
 * validator written at the call site is a second definition of the same
 * judgement and it is the copy that disagrees first.
 *
 * ## What it refuses, and the one thing it deliberately does not
 *
 * Unknown extra fields are accepted — a newer server may grow a key. What is
 * refused is a missing or non-array `sessions`, an entry with no `observedAt`,
 * **a score outside `0`–`100` or above its own `max`**, a band or a dominance
 * word this bundle has no words for, a `policy` that is present and malformed,
 * a non-count `disagreed` or `sessionCap`, and a non-object — the last being
 * the string body a static host returns.
 *
 * **The score's range is checked here rather than only in the database**, and
 * that is not ceremony: the figure is spent on a drawn column height against a
 * printed `0–100` scale, where a `140` would draw past the top of the strip and
 * a `−3` would draw below the baseline into the room the unscored descender
 * owns. A score that disagrees with its own `max` is arithmetic that did not
 * happen.
 *
 * **It does NOT check that `band` agrees with `score` against the floors.** The
 * band is minted by `scoreAnomaly` beside the score from one expression, and a
 * second, weaker copy of `bandOf` here would re-implement the one arithmetic
 * `a-stored-composite-is-minted-from-its-answers` exists to keep in one place.
 */
export function isAnomalyHistoryResponse(
  value: unknown,
): value is AnomalyHistoryResponse {
  if (typeof value !== "object" || value === null) return false;

  const { symbol, sessions, policy, disagreed, sessionCap } = value as {
    symbol?: unknown;
    sessions?: unknown;
    policy?: unknown;
    disagreed?: unknown;
    sessionCap?: unknown;
  };

  if (typeof symbol !== "string" || symbol === "") return false;
  if (!isCount(disagreed) || !isCount(sessionCap)) return false;
  if (!Array.isArray(sessions)) return false;
  if (!sessions.every(isAnomalyHistorySession)) return false;

  // Absent is a valid body and the contract's first state. `undefined` rather
  // than `"policy" in value`, so a key explicitly set to `undefined` by a
  // client-side construction reads the same as an omitted one.
  if (policy === undefined) return true;

  return isAnomalyHistoryPolicy(policy);
}

/** One session entry's own shape. See {@link isAnomalyHistoryResponse}. */
function isAnomalyHistorySession(
  value: unknown,
): value is AnomalyHistorySessionPayload {
  if (typeof value !== "object" || value === null) return false;

  const { observedAt, score, band, max, dominant, direction, policyBreak } =
    value as {
      observedAt?: unknown;
      score?: unknown;
      band?: unknown;
      max?: unknown;
      dominant?: unknown;
      direction?: unknown;
      policyBreak?: unknown;
    };

  if (typeof observedAt !== "string" || observedAt === "") return false;

  if (direction !== undefined && !isWord(PRICE_DIRECTIONS, direction)) {
    return false;
  }

  // `true` or absent. A `false` here would be a producer spelling *they agree*
  // twice, and the whole point of the flag is that agreement is the absence.
  if (policyBreak !== undefined && policyBreak !== true) return false;

  // **The four travel together.** A body carrying a score with no band is one
  // this product cannot produce, and drawing it would put a height on the strip
  // with no word under it in the list.
  const scored = [score, band, max, dominant].filter(
    (member) => member !== undefined,
  );
  if (scored.length === 0) return true;
  if (scored.length !== 4) return false;

  return (
    isCount(score) &&
    isCount(max) &&
    max >= 1 &&
    max <= 100 &&
    score <= max &&
    isWord(ANOMALY_BANDS, band) &&
    isWord(COMPOSITE_DOMINANCE, dominant)
  );
}

/** The policy's own shape. See {@link isAnomalyHistoryResponse}. */
function isAnomalyHistoryPolicy(
  value: unknown,
): value is AnomalyHistoryPolicyPayload {
  if (typeof value !== "object" || value === null) return false;

  const policy = value as Record<string, unknown>;

  // **This list can go stale and the `satisfies` below does not stop it** —
  // `relationships-response.ts`' own recorded correction: it checks that every
  // NAMED member is a real key, which is not an exhaustiveness check. What
  // catches an omission is this module's test looping `Object.keys` over a
  // fixture typed as the payload.
  const figures = [
    "priceWeight",
    "excessWeight",
    "volumeWeight",
    "elevatedFloor",
    "highFloor",
    "extremeFloor",
  ] as const satisfies readonly (keyof AnomalyHistoryPolicyPayload)[];

  return figures.every((name) => {
    const figure = policy[name];
    return isCount(figure) && figure >= 1 && figure <= 100;
  });
}
