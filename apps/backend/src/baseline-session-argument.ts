import {
  BASELINE_LOOKBACK_SESSIONS,
  MARKET_CALENDAR_RANGE,
  MarketCalendarRangeError,
  isMarketDate,
  marketSessionOn,
  nextMarketSession,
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
 * ## Refuse rather than guess — four pure refusals and one that needs a store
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
 *   - **`window-reaches-before-the-calendar`** — a real trading day whose
 *     60-session **window** reaches back past the calendar's first date, even
 *     though the **date itself** is comfortably inside it. See
 *     {@link earliestScorableSession}: this is a distinct refusal because
 *     *the date is outside the table* and *the window is* are different facts
 *     with different repairs, and until it existed the 59 trading days of
 *     early 2024 passed every check here and **threw** two layers down.
 *
 * The fifth — **a session with no completed bar coverage** — is deliberately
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
  | "not-a-trading-day"
  | "window-reaches-before-the-calendar";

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

  // **The window, not only the date** — see {@link earliestScorableSession}.
  // Asked LAST, because it is the only refusal here that is about the
  // baseline's own depth rather than about the calendar: every date it turns
  // away is a real trading day the calendar knows perfectly well.
  const earliest = earliestScorableSession();
  if (date < earliest) {
    return {
      kind: "refused",
      refusal: "window-reaches-before-the-calendar",
      message:
        `${date} is a real trading day, and a ` +
        `${String(BASELINE_LOOKBACK_SESSIONS)}-session window ending on it reaches\n` +
        `back before ${MARKET_CALENDAR_RANGE.firstDate}, where the trading calendar ` +
        "stops. The baseline\nwould be computed over fewer sessions than it claims, or " +
        "not at all.\n\n" +
        `The earliest session this product can score is **${earliest}**. Name that or ` +
        "later.\nExtending `MARKET_CALENDAR` backwards would also work and is almost " +
        "certainly not\nwhat you want: the store holds no bars that far back either.",
    };
  }

  return { kind: "ok", request: { kind: "session", date, session } };
}

/**
 * **The earliest session a 60-session window can be built for, derived rather
 * than spelled** (added 2026-12-29, reviewing Task 8.7.1).
 *
 * ## The hole this closes, which the first draft of this module did not have
 *
 * `2024-01-02` through `2024-03-26` — **59 real trading days** — passed every
 * refusal above and then **threw** inside `baselineWindowEndingAt`, because
 * `lastMarketSessions(BASELINE_LOOKBACK_SESSIONS, …)` walks off the start of
 * the calendar. Two things made that worse than a refusal:
 *
 *   - the thrown message names **`2023-12-31`**, a date the operator never
 *     typed and cannot connect to what they asked for; and
 *   - it recommends **extending `MARKET_CALENDAR`**, which is a repair for a
 *     different problem — the calendar is not what is short, the *history* is,
 *     and no store this product has holds bars in 2023 either.
 *
 * It was **unreachable in practice** only because `sessionIsTapeCovered` runs
 * first and no store here has bars that far back. That is a coincidence of
 * data, not a property of the code, and the module's own stated taxonomy
 * claimed to cover it: *a date outside the calendar is refused*. What was
 * actually refused was a **date** outside it, never a **window** outside it.
 *
 * ## Walked rather than computed, and never hard-coded
 *
 * The answer today is `2024-03-27`, and that figure appears **nowhere in this
 * file**: it is the calendar's own first session advanced
 * `BASELINE_LOOKBACK_SESSIONS - 1` times, so it moves on its own if either the
 * lookback or `MARKET_CALENDAR_RANGE.firstDate` changes. A spelled date is two
 * homes for one fact and the second one does not move.
 *
 * **Memoised for `marketCalendarIndex`'s reason** — it is a pure function of a
 * checked-in table and a constant, neither of which changes while the process
 * runs, and the walk is ~60 `nextMarketSession` calls that would otherwise run
 * on every invocation of a command that is about to read 48 million bars.
 */
let earliest: MarketDate | undefined;

function earliestScorableSession(): MarketDate {
  if (earliest !== undefined) return earliest;

  const first = toMarketDate(MARKET_CALENDAR_RANGE.firstDate);
  // The range's own first date need not be a session — 2024-01-01 is New
  // Year's Day — so the walk starts at the first session **on or after** it.
  let cursor = marketSessionOn(first)?.date ?? nextMarketSession(first).date;

  // `- 1` because the window is inclusive of its own last session: a
  // 60-session window ending on the 60th session of the calendar reaches
  // exactly to the 1st and no further.
  for (let step = 1; step < BASELINE_LOOKBACK_SESSIONS; step += 1) {
    cursor = nextMarketSession(cursor).date;
  }

  earliest = cursor;
  return earliest;
}
