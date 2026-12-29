import { describe, expect, it } from "vitest";

import {
  BASELINE_LOOKBACK_SESSIONS,
  lastMarketSessions,
  marketSessionOn,
  toMarketDate,
} from "@marketpulse/shared";

import { parseBaselineArguments } from "./baseline-session-argument.js";
import { namedSessionFrontier } from "./compute-baselines.js";

/**
 * **`pnpm baselines --session <date>` — the parse, the four refusals, and the
 * proof that the DEFAULT path is unchanged** (Task 8.7.1).
 *
 * The three pure refusals are asserted on the **word** rather than on the
 * message, which is `MarketCalendarRangeError`'s own shape: the word is what a
 * caller branches on and the prose is what a person reads, and a test that
 * matched the prose would go red on a wording improvement while a refusal
 * silently changing meaning would stay green.
 *
 * The fourth — *a real trading day this store has no completed coverage of* —
 * needs a store, so it is asserted against {@link namedSessionFrontier} with a
 * two-line fake, and **again against a real PostgreSQL server** in
 * `return-baselines.database.test.ts`, where the hazard it guards (a session
 * holding `iex` bars and a ledger row claiming coverage, with no consolidated
 * tape at all) is reproducible.
 */

/** A real, ordinary 2026 trading session this developer's store has bars for. */
const REAL = "2026-09-10";

describe("the no-argument default", () => {
  it("is the coverage arm, carrying no session at all", () => {
    // **This is "Done when" 2, and it is a test rather than an inspection.**
    // The coverage arm has no `session` and no `date` members to carry, so
    // nothing downstream of it can read a named session: the only expression
    // in `computeBaselines` that reaches `namedSessionFrontier` is
    // `requested.kind === "session"`, and a `coverage` request is not
    // assignable to that branch's parameter type.
    expect(parseBaselineArguments([])).toEqual({
      kind: "ok",
      request: { kind: "coverage" },
    });
  });
});

describe("the three refusals a parse can make on its own", () => {
  it("refuses an unknown argument, naming what it does take", () => {
    const outcome = parseBaselineArguments(["--sessions", REAL]);

    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") return;
    expect(outcome.refusal).toBe("unknown-argument");
    // The one thing the message must carry, because the whole point of the
    // refusal is that the operator does something next.
    expect(outcome.message).toContain("--session <YYYY-MM-DD>");
  });

  it("refuses a trailing extra argument — there is no range arm", () => {
    // Task 8.7.1's stated boundary: one session per invocation. A second date
    // is the shape somebody reaches for when they want a range, and it is
    // refused rather than silently ignored.
    const outcome = parseBaselineArguments(["--session", REAL, "2026-09-11"]);

    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") return;
    expect(outcome.refusal).toBe("unknown-argument");
  });

  it("refuses the flag with no date", () => {
    for (const argv of [["--session"], ["--session", ""]]) {
      const outcome = parseBaselineArguments(argv);
      expect(outcome.kind).toBe("refused");
      if (outcome.kind !== "refused") continue;
      expect(outcome.refusal).toBe("missing-value");
    }
  });

  it("refuses a string that is not a date, INCLUDING one of the right shape", () => {
    // `2026-02-30` is the case a regular expression passes and a calendar does
    // not — `toMarketDate`'s own second check, asked here rather than copied.
    for (const value of [
      "yesterday",
      "10/09/2026",
      "2026-9-10",
      "2026-02-30",
    ]) {
      const outcome = parseBaselineArguments(["--session", value]);
      expect(outcome.kind).toBe("refused");
      if (outcome.kind !== "refused") continue;
      expect(outcome.refusal).toBe("not-a-date");
    }
  });

  it("refuses a date outside the calendar's 2024–2028 table", () => {
    // Both ends, because the dangerous wrong answer is *no rows that year, so
    // no closures*, which turns every holiday into a phantom trading session.
    for (const value of ["2023-12-29", "2029-01-02"]) {
      const outcome = parseBaselineArguments(["--session", value]);
      expect(outcome.kind).toBe("refused");
      if (outcome.kind !== "refused") continue;
      expect(outcome.refusal).toBe("outside-the-calendar");
      expect(outcome.message).toContain("2024-01-01");
      expect(outcome.message).toContain("2028-12-31");
    }
  });

  it("refuses a weekend and a full closure with one word", () => {
    // A Saturday, a Sunday, a scheduled holiday, and the one row no rule set
    // produces — the 2025 National Day of Mourning. All four are *not a
    // trading day* for the same reason: there is no close for `observed_at` to
    // be, which is why `marketSessionOn` collapses them and this does too.
    for (const value of [
      "2026-09-12",
      "2026-09-13",
      "2026-09-07",
      "2025-01-09",
    ]) {
      const outcome = parseBaselineArguments(["--session", value]);
      expect(outcome.kind).toBe("refused");
      if (outcome.kind !== "refused") continue;
      expect(outcome.refusal).toBe("not-a-trading-day");
    }
  });

  it("refuses a real trading day whose WINDOW reaches before the calendar", () => {
    // **The hole found reviewing this task, and the reason it is its own
    // refusal word.** 2024-01-02 … 2024-03-26 are 59 real trading days the
    // calendar knows perfectly well: they pass the date check, they pass the
    // trading-day check, and before this clause existed they reached
    // `baselineWindowEndingAt` and **threw**, naming `2023-12-31` — a date the
    // operator never typed — and recommending a calendar extension, which
    // repairs a different problem.
    for (const value of ["2024-01-02", "2024-02-15", "2024-03-26"]) {
      const outcome = parseBaselineArguments(["--session", value]);
      expect(outcome.kind).toBe("refused");
      if (outcome.kind !== "refused") continue;
      expect(outcome.refusal).toBe("window-reaches-before-the-calendar");
      // Not `outside-the-calendar`: the DATE is inside it. Asserted because
      // collapsing the two is exactly the mistake this clause exists to undo.
      expect(outcome.message).toContain("is a real trading day");
      // The message names the repair the operator can actually take.
      expect(outcome.message).toContain("2024-03-27");
    }
  });

  it("accepts the first scorable session — the boundary, from both sides", () => {
    // **2024-03-26 refuses and 2024-03-27 is accepted**, which is the whole
    // content of the clause. The figure is derived in the module (the
    // calendar's first session advanced `BASELINE_LOOKBACK_SESSIONS - 1`
    // times) and spelled here, so a change to the lookback or to
    // `MARKET_CALENDAR_RANGE.firstDate` fails this test rather than silently
    // moving the boundary.
    const before = parseBaselineArguments(["--session", "2024-03-26"]);
    expect(before.kind).toBe("refused");

    const at = parseBaselineArguments(["--session", "2024-03-27"]);
    expect(at.kind).toBe("ok");
    if (at.kind !== "ok") return;
    if (at.request.kind !== "session") throw new Error("not a session");
    expect(at.request.date).toBe("2024-03-27");

    // And the thing the refusal was protecting: at the boundary the window
    // builds, reaching exactly to the calendar's own first session and no
    // further. Asked of the same function that used to throw.
    const window = lastMarketSessions(
      BASELINE_LOOKBACK_SESSIONS,
      at.request.date,
    );
    expect(window).toHaveLength(BASELINE_LOOKBACK_SESSIONS);
    expect(window[0]?.date).toBe("2024-01-02");
  });

  it("accepts a real session, carrying the session itself", () => {
    const outcome = parseBaselineArguments(["--session", REAL]);

    expect(outcome.kind).toBe("ok");
    if (outcome.kind !== "ok") return;
    expect(outcome.request.kind).toBe("session");
    if (outcome.request.kind !== "session") return;

    expect(outcome.request.date).toBe(REAL);
    // **The session, resolved once.** The window is derived from this object's
    // own `close` rather than from a second resolution of the date, so the
    // instant the coverage refusal was taken against is the instant the row is
    // keyed on.
    expect(outcome.request.session.close).toEqual(
      marketSessionOn(toMarketDate(REAL))?.close,
    );
  });

  it("accepts an EARLY close, whose close is not 16:00", () => {
    // A half day is a session, and its `observed_at` is 13:00 ET rather than
    // 16:00 — the fact `MarketSession` exists to carry and the reason this
    // parser hands back the session rather than the date.
    const outcome = parseBaselineArguments(["--session", "2026-11-27"]);

    expect(outcome.kind).toBe("ok");
    if (outcome.kind !== "ok") return;
    if (outcome.request.kind !== "session") throw new Error("not a session");

    expect(outcome.request.session.isEarlyClose).toBe(true);
    expect(outcome.request.session.close).toEqual(
      marketSessionOn(toMarketDate("2026-11-27"))?.close,
    );
  });
});

describe("the fourth refusal, which needs a store", () => {
  const request = (() => {
    const outcome = parseBaselineArguments(["--session", REAL]);
    if (outcome.kind !== "ok" || outcome.request.kind !== "session") {
      throw new Error("the fixture date stopped being a trading session");
    }
    return outcome.request;
  })();

  it("answers the session's own close where the tape covers it", async () => {
    const frontier = await namedSessionFrontier(
      { sessionIsTapeCovered: () => Promise.resolve(true) },
      request,
    );

    expect(frontier).toEqual({
      kind: "ok",
      coveredEnd: request.session.close,
    });
  });

  it("refuses a real session this store holds no tape for", async () => {
    // **CI's permanent state and every fresh store's**, reached here the way
    // the pass reaches it: 516 securities and zero bars, so the predicate is
    // false for every session that ever existed. The refusal names the repair
    // and names the defect it is preventing, because the alternative — scoring
    // it — writes a row claiming a session the consolidated tape never
    // reached.
    const frontier = await namedSessionFrontier(
      { sessionIsTapeCovered: () => Promise.resolve(false) },
      request,
    );

    expect(frontier.kind).toBe("refused");
    if (frontier.kind !== "refused") return;
    expect(frontier.message).toContain(REAL);
    expect(frontier.message).toContain("pnpm backfill");
  });

  it("asks the predicate about THAT session, not about a derived instant", async () => {
    const asked: { open: Date; close: Date }[] = [];

    await namedSessionFrontier(
      {
        sessionIsTapeCovered: (session) => {
          asked.push({ open: session.open, close: session.close });
          return Promise.resolve(true);
        },
      },
      request,
    );

    // One question, about the named session's own bounds. A derived instant
    // here would be a second window derivation, which is the one thing this
    // task's whole design avoids having.
    expect(asked).toEqual([
      { open: request.session.open, close: request.session.close },
    ]);
  });
});
