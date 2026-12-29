import {
  MARKET_CALENDAR_RANGE,
  MarketCalendarRangeError,
  isMarketDate,
  marketSessionOn,
  toMarketDate,
} from "@marketpulse/shared";

import type { MarketDate, MarketSession } from "@marketpulse/shared";

/**
 * **Which session `pnpm baselines` is being asked to score** (Task 8.7.1).
 *
 * ## Why an explicit session exists at all, and why the DEFAULT is untouched
 *
 * `compute-baselines.ts`' own header carried a stated reversal trigger — *"the
 * first reader that must score a session the nightly runner has not yet
 * written"* — and Story 8.7 is it. `Anomaly history` draws one security's own
 * past unusual days, and before this module existed **no command in this
 * repository could score a past session**: the window came from
 * `bar_coverage`'s newest completed session and the pass upserted on
 * `(security_id, observed_at)`, so running it sixty times wrote one session
 * sixty times. Measured at that story's Gate 1: this developer's store held
 * **one** distinct `observed_at`, CI's holds **zero** permanently, so the
 * region's entire subject matter was undrawable where it is built and reviewed.
 *
 * `scripts/compute-baselines.mjs`' own docblock argued that the window is read
 * from coverage *"rather than from a flag, because those two disagree between
 * the bell and the nightly run and the disagreement is invisible in the stored
 * row"*. **That argument is about the DEFAULT and not about forbidding an
 * explicit override**, and the distinction is the whole of why this module can
 * exist without contradicting it: with no argument the derivation is
 * byte-identical — `store.tapeCoveredEnd()`, the per-tape frontier walk,
 * unchanged — and `backfill.yml`'s nightly job passes no argument. What the
 * flag adds is a **named** session a person typed, which is the one case where
 * the disagreement the docblock warns about is not invisible: somebody chose it
 * and the refusals below make a wrong choice loud.
 *
 * ## Refuse rather than guess — three pure refusals and one that needs a store
 *
 * A silently wrong `observed_at` writes a row **claiming a session that never
 * closed**, which is the live production defect of 2026-10-15 arriving by a
 * second door (`baseline-frontier.ts` carries both transcripts: a generation
 * stamped four hours into the future at 09:04 ET, and a session the fill then
 * never fetched at all). So every way of naming a session that is not a session
 * is a refusal with its own word:
 *
 *   - **`not-a-date`** — it does not parse as `YYYY-MM-DD`, or it is a shape
 *     that parses and is not a day (`2026-02-30`). `toMarketDate` is the one
 *     definition of that and is asked rather than copied.
 *   - **`outside-the-calendar`** — `market-calendar.ts`' checked-in table
 *     covers 2024–2028 and refuses outside it rather than answering *no rows
 *     that year, so no closures*, which would turn every holiday into a phantom
 *     session. The refusal is `MarketCalendarRangeError`'s own and is caught
 *     here rather than re-derived from the range.
 *   - **`not-a-trading-day`** — a weekend or a full closure. `marketSessionOn`
 *     answers `undefined` for both, which is the right collapse here: neither
 *     has a close for an `observed_at` to be.
 *
 * The fourth — **a session with no completed bar coverage** — is deliberately
 * NOT here, because answering it needs a database and this module reads
 * nothing. `compute-baselines.ts` asks it through
 * `sessionIsTapeCovered`, which is the **same predicate the default frontier
 * walk applies** rather than a second one.
 *
 * ## It parses an argv rather than taking a session, so the wrapper stays thin
 *
 * `scripts/compute-baselines.mjs` is a wrapper over a mechanism and never half
 * of each — this repository's stated rule — so the parsing, the vocabulary and
 * the refusal prose live here, where vitest can reach them. The wrapper's one
 * remaining job is to check the build exists and forward `process.argv`.
 */

/** What the pass was asked to score. */
export type BaselineSessionRequest =
  | {
      /**
       * **The default, and the nightly job's own path.** The window's end comes
       * from `store.tapeCoveredEnd()` exactly as it did before this module
       * existed; nothing in this arm carries a session.
       */
      readonly kind: "coverage";
    }
  | {
      /** A session a person named, already known to be a real trading day. */
      readonly kind: "session";
      readonly date: MarketDate;
      /**
       * The session itself, so the caller derives the window from **the
       * session's own close** rather than re-resolving the date — one
       * resolution, and the instant the refusals above were taken against.
       */
      readonly session: MarketSession;
    };

/** Why an argument list was refused. One word each; see the module header. */
export type BaselineArgumentRefusal =
  | "unknown-argument"
  | "missing-value"
  | "not-a-date"
  | "outside-the-calendar"
  | "not-a-trading-day";

export type BaselineArgumentOutcome =
  | { readonly kind: "ok"; readonly request: BaselineSessionRequest }
  | {
      readonly kind: "refused";
      readonly refusal: BaselineArgumentRefusal;
      /**
       * What the operator is shown. A **sentence with the repair in it** rather
       * than a code to look up — `MarketCalendarRangeError`'s own shape, and
       * the reason this is a field rather than prose at the call site is that
       * the refusal word is what a test asserts on and the message is what a
       * person reads.
       */
      readonly message: string;
    };

const FLAG = "--session";

/**
 * **The whole argument surface of `pnpm baselines`: nothing, or one session.**
 *
 * There is deliberately no range, no loop and no catch-up mode — Task 8.7.1's
 * stated boundary. A range arm invites somebody to point it at a year and
 * discover the per-session cost at scale, which is its own task with its own
 * measurement.
 */
export function parseBaselineArguments(
  argv: readonly string[],
): BaselineArgumentOutcome {
  if (argv.length === 0) return { kind: "ok", request: { kind: "coverage" } };

  const [flag, value, ...rest] = argv;

  if (flag !== FLAG || rest.length > 0) {
    return {
      kind: "refused",
      refusal: "unknown-argument",
      message:
        `\`pnpm baselines\` takes nothing, or \`${FLAG} <YYYY-MM-DD>\`.\n\n` +
        "With no argument the window is read from `bar_coverage` — the last session the\n" +
        "backfill has COMPLETED — rather than from a flag, because those two disagree\n" +
        "between the bell and the nightly run and the disagreement is invisible in the\n" +
        "stored row. That is the DEFAULT's argument and not a prohibition: a session\n" +
        "named explicitly is one somebody chose, and a date that is not a real completed\n" +
        "trading session is refused rather than scored.\n\n" +
        "There is no range and no catch-up mode. One session per invocation.",
    };
  }

  if (value === undefined || value === "") {
    return {
      kind: "refused",
      refusal: "missing-value",
      message: `\`${FLAG}\` needs a date: \`pnpm baselines ${FLAG} 2026-09-10\`.`,
    };
  }

  // `isMarketDate` first, so a malformed string gets the shape refusal rather
  // than `toMarketDate`'s throw — the two say the same thing and only one of
  // them is a named outcome a caller can branch on.
  if (!isMarketDate(value)) {
    return {
      kind: "refused",
      refusal: "not-a-date",
      message:
        `${JSON.stringify(value)} is not a market date. Expected \`YYYY-MM-DD\` — ` +
        `for example \`${FLAG} 2026-09-10\`.`,
    };
  }

  const date = toMarketDate(value);

  let session: MarketSession | undefined;
  try {
    // Refuses outside 2024–2028 rather than answering `undefined`, which is
    // `MarketCalendarRangeError`'s whole reason for existing: the two answers
    // are indistinguishable to a caller and one of them is a lie.
    session = marketSessionOn(date);
  } catch (error) {
    if (error instanceof MarketCalendarRangeError) {
      return {
        kind: "refused",
        refusal: "outside-the-calendar",
        message:
          `${date} is outside the trading calendar, which covers ` +
          `${MARKET_CALENDAR_RANGE.firstDate} to ${MARKET_CALENDAR_RANGE.lastDate}.\n` +
          "A baseline cannot be keyed on a session this product has no calendar for:\n" +
          "guessing which days the market was shut would stamp `observed_at` with a\n" +
          "session that never closed.",
      };
    }
    throw error;
  }

  if (session === undefined) {
    return {
      kind: "refused",
      refusal: "not-a-trading-day",
      message:
        `${date} is not a trading day — a weekend or a full market closure.\n` +
        "There is no close for `observed_at` to be, so there is nothing to score.",
    };
  }

  return { kind: "ok", request: { kind: "session", date, session } };
}
