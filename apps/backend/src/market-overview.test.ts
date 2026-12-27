import { toMarketDate, toTicker } from "@marketpulse/shared";
import { describe, expect, it } from "vitest";

import { industryBreadth } from "./market-breadth.js";
import {
  buildMarketOverview,
  newestObservedAt,
  overviewPassOf,
  toWireMarketOverview,
} from "./market-overview.js";

import type {
  Bar,
  BarSource,
  MarketDate,
  SecurityLastClose,
  Ticker,
  WireMarketBreadth,
  WireUnusualActivity,
  WireMarketOverview,
} from "@marketpulse/shared";
import type { CurrentObservation } from "./current-market-state.js";
import type { EligibleMoves } from "./market-breadth.js";
import type { MarketOverviewEntry } from "./market-overview.js";

// **No Fastify instance, no database, no clock, and that is the assertion
// rather than the setup** (Done-when 2). Every input this module reads is an
// argument, which is what makes invariant 4 a property of its shape: a
// function that reads nothing cannot read something timestamped after a
// replay clock.

const SPY = toTicker("SPY");
const QQQ = toTicker("QQQ");
const DIA = toTicker("DIA");

/**
 * **17:00Z is 13:00 in New York on both sides of the DST boundary**, so a
 * date written here is the market session it reads as.
 */
const duringSession = (date: string): Date => new Date(`${date}T17:00:00.000Z`);

const source: BarSource = {
  provider: "alpaca",
  feed: "iex",
  retrievedAt: "2026-09-14T17:00:00.000Z",
  barCount: 1,
};

function bar(close: number, startsAt: Date): Bar {
  return { startsAt, open: close, high: close, low: close, close, volume: 100 };
}

function observation(symbol: Ticker, held: Bar): CurrentObservation {
  return { symbol, bar: held, source, ageMs: 1_000 };
}

function storedClose(
  symbol: Ticker,
  over: {
    readonly close: number;
    readonly session: string;
    readonly previousClose?: number | null;
  },
): SecurityLastClose {
  return {
    symbol,
    session: toMarketDate(over.session),
    close: over.close,
    previousClose: over.previousClose ?? null,
  };
}

const ASOF = new Date("2026-09-14T17:00:00.000Z");

/**
 * A breadth section, so these tests can say nothing about one.
 *
 * `WireMarketOverviewInputs.breadth` is **required** — see its note — so every
 * frame built here has to carry a count. It is a constant rather than a
 * computed one because this file is about the join and the sections, and
 * `market-breadth.test.ts` is about the count. A literal here cannot drift
 * from the producer, because no assertion below reads it.
 */
const BREADTH: WireMarketBreadth = {
  basis: "observed",
  advancing: 0,
  declining: 0,
  unchanged: 0,
  measured: 0,
  tracked: 0,
  windowMinutes: 5,
};

/**
 * An eligibility pass over nothing, for {@link BREADTH}'s reason.
 *
 * `WireMarketOverviewInputs.movers` is required too — a frame with figures and
 * no movers section leaves the region's `waiting` false and the panel silent
 * for ever — and the section itself is `market-movers.test.ts`' subject. An
 * empty pass is a true state rather than a placeholder: it is CI's store, 518
 * securities and zero bars.
 */
const NO_MOVERS: EligibleMoves = {
  qualifier: { basis: "observed", windowMinutes: BREADTH.windowMinutes },
  moves: [],
  tracked: 0,
};

/**
 * An `Unusual activity` section over nothing, for {@link NO_MOVERS}' reason.
 *
 * `WireMarketOverviewInputs.unusual` is required too, and the section itself is
 * `market-unusual.test.ts`' subject. A scored count of zero with every refusal
 * at zero is the state a process that has heard nothing is in — CI's for ever.
 */
const NO_SCORES: WireUnusualActivity = {
  basis: "observed",
  rows: [],
  tracked: 0,
  eligible: 0,
  scored: 0,
  windowMinutes: BREADTH.windowMinutes,
  spanMinutes: 5,
  baseline: { feed: "sip", spanMinutes: 5, minimumSampleCount: 2500 },
  refusals: {
    figure: {
      "nothing-observed": 0,
      "no-earlier-endpoint": 0,
      "no-basis": 0,
    },
    comparison: { "too-few-samples": 0, "split-discontinuity": 0 },
  },
};

const closesOf = (
  ...records: readonly SecurityLastClose[]
): ReadonlyMap<Ticker, SecurityLastClose> =>
  new Map(records.map((record) => [toTicker(record.symbol), record]));

describe("buildMarketOverview", () => {
  it("joins a live observation to the previous session's stored close", () => {
    const [entry] = buildMarketOverview({
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(storedClose(SPY, { close: 600, session: "2026-09-11" })),
      asOf: duringSession("2026-09-14"),
    });

    expect(entry?.state).toBe("live");
    if (entry?.state !== "live") throw new Error("expected a live entry");

    expect(entry.bar.close).toBe(605.5);
    expect(entry.change.percent).toBeCloseTo(0.9167, 4);
    expect(entry.change.basis).toBe("2026-09-11");
  });

  // **The branch the arithmetic exists for, reaching this process for the
  // first time.** The nightly backfill writes today, so after it the store's
  // last session and the live bar's session meet; measuring against
  // `close.close` would report ≈0.00% for every security. `changeFromClose`
  // falls back to `previousClose`, and this test is what proves the backend
  // calls it rather than subtracting for itself.
  it("measures from the session before when the stored close is today's", () => {
    const [entry] = buildMarketOverview({
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(606, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(
          storedClose(SPY, {
            close: 604,
            session: "2026-09-14",
            previousClose: 600,
          }),
        ),
      asOf: duringSession("2026-09-14"),
    });

    if (entry?.state !== "live") throw new Error("expected a live entry");

    expect(entry.change.percent).toBeCloseTo(1, 10);
    // No session name on the wire for a `previousClose`, so the honest answer
    // is `null` and the caller renders *the previous close*.
    expect(entry.change.basis).toBeNull();
  });

  // Done-when 4, first half. A live price with nothing to measure it against
  // is still a live price; what is absent is the figure, spelled as an
  // absence rather than as a zero.
  it("reports a live price with no figure when no close is stored", () => {
    const [entry] = buildMarketOverview({
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () => new Map(),
      asOf: duringSession("2026-09-14"),
    });

    if (entry?.state !== "live") throw new Error("expected a live entry");

    expect(entry.bar.close).toBe(605.5);
    expect(entry.change).toEqual({ percent: null, basis: null });
  });

  // Done-when 4, second half — and the two absences are told apart by the
  // DISCRIMINANT rather than by a null price, which is the point.
  it("distinguishes nothing-observed from nothing-known-at-all", () => {
    const entries = buildMarketOverview({
      symbols: [QQQ, DIA],
      observations: new Map(),
      closesAsOf: () =>
        closesOf(storedClose(QQQ, { close: 540, session: "2026-09-11" })),
      asOf: duringSession("2026-09-14"),
    });

    expect(entries.map((entry) => entry.state)).toEqual(["stored", "unknown"]);

    const [heard] = entries;
    if (heard?.state !== "stored") throw new Error("expected a stored entry");

    // The close arrives with its own session, so no renderer can show the
    // number without the date it belongs to.
    expect(heard.close.session).toBe("2026-09-11");
  });

  // CI's store: 518 securities and zero bars, with nothing observed either.
  it("answers `unknown` for every symbol when it knows nothing", () => {
    const entries = buildMarketOverview({
      symbols: [SPY, QQQ, DIA],
      observations: new Map(),
      closesAsOf: () => new Map(),
      asOf: duringSession("2026-09-14"),
    });

    expect(entries).toEqual([
      { state: "unknown", symbol: SPY },
      { state: "unknown", symbol: QQQ },
      { state: "unknown", symbol: DIA },
    ]);
  });

  it("reports the symbols it was given, in the order it was given them", () => {
    const entries = buildMarketOverview({
      symbols: [DIA, SPY, QQQ],
      observations: new Map(),
      closesAsOf: () => new Map(),
      asOf: duringSession("2026-09-14"),
    });

    expect(entries.map((entry) => entry.symbol)).toEqual([DIA, SPY, QQQ]);
  });

  // **The `asOf` seam, asserted rather than described.** The lookup is asked
  // for a session, and the session is the market date of `asOf` — never the
  // machine's today. Epic 13 changes what the lookup does with the argument;
  // this test is what proves the argument reaches it.
  it("asks the closes lookup for the market session `asOf` falls in", () => {
    const asked: MarketDate[] = [];

    buildMarketOverview({
      symbols: [SPY],
      observations: new Map(),
      closesAsOf: (session) => {
        asked.push(session);
        return new Map();
      },
      // 00:30Z on the 15th is 20:30 on the 14th in New York, so a
      // UTC-flavoured implementation would ask for the wrong session here.
      asOf: new Date("2026-09-15T00:30:00.000Z"),
    });

    expect(asked).toEqual(["2026-09-14"]);
  });

  it("holds no state between calls", () => {
    const inputs = {
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(storedClose(SPY, { close: 600, session: "2026-09-11" })),
      asOf: duringSession("2026-09-14"),
    };

    expect(buildMarketOverview(inputs)).toEqual(buildMarketOverview(inputs));
  });

  // Provenance travels per observation, because invariant 6 is displayed and
  // never implied — a live bar is IEX and a stored close is the consolidated
  // tape, and the aggregate must not flatten the difference.
  it("carries each observation's own provenance", () => {
    const [entry] = buildMarketOverview({
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () => new Map(),
      asOf: duringSession("2026-09-14"),
    });

    if (entry?.state !== "live") throw new Error("expected a live entry");
    expect(entry.source).toEqual(source);
  });
});

// ------------------------------------------- the wire conversion (Task 4.2.4)

describe("toWireMarketOverview", () => {
  const overview = (
    entries: readonly MarketOverviewEntry[],
  ): WireMarketOverview =>
    toWireMarketOverview({
      proxies: entries,
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      // **The join's whole answer**, which here is the same array the proxy
      // section is taken from — the frame's `observedAt` is folded from this
      // (Task 4.8.12).
      entries,
      asOf: ASOF,
    });

  it("carries NEITHER of the things the figures were derived from", () => {
    // **ADR 0031's obligation, asserted where it is at risk.** The backend
    // holds a `LiveObservation` with a provider, a retrieval instant and an
    // age computed on read, and a `SecurityLastClose` whose `previousClose`
    // is *the answer to measure from what* rather than a price anybody should
    // render. On a socket nothing strips an undeclared field.
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY, QQQ],
        observations: new Map([
          [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
        ]),
        closesAsOf: () =>
          closesOf(
            storedClose(SPY, {
              close: 600,
              session: "2026-09-11",
              previousClose: 598,
            }),
            storedClose(QQQ, {
              close: 589.4,
              session: "2026-09-11",
              previousClose: 585,
            }),
          ),
        asOf: duringSession("2026-09-14"),
      }),
    );

    const json = JSON.stringify(wire);
    expect(json).not.toContain("previousClose");
    expect(json).not.toContain("retrievedAt");
    expect(json).not.toContain("ageMs");
    expect(json).not.toContain("provider");
    expect(json).not.toContain("barCount");
    // The bar's other five fields are not a price anybody asked for either.
    expect(json).not.toContain("volume");
    expect(json).not.toContain('"high"');
  });

  it("reports the three states in the order it was asked about them", () => {
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY, QQQ, DIA],
        observations: new Map([
          [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
        ]),
        closesAsOf: () =>
          closesOf(
            storedClose(SPY, { close: 600, session: "2026-09-11" }),
            storedClose(QQQ, { close: 589.4, session: "2026-09-11" }),
          ),
        asOf: duringSession("2026-09-14"),
      }),
    );

    expect(wire.figures).toEqual([
      {
        state: "observed",
        symbol: "SPY",
        at: duringSession("2026-09-14").toISOString(),
        price: 605.5,
        // The figure itself is `changeFromClose`'s and is asserted where
        // that function is; here the question is the shape and the order.
        changePercent: 0.9166666666666666,
        changeBasis: "2026-09-11",
      },
      { state: "stored", symbol: "QQQ", session: "2026-09-11", close: 589.4 },
      { state: "unknown", symbol: "DIA" },
    ]);
  });

  it("omits the change when there is no basis, rather than sending a zero", () => {
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY],
        observations: new Map([
          [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
        ]),
        closesAsOf: () => closesOf(),
        asOf: duringSession("2026-09-14"),
      }),
    );

    expect(wire.figures).toEqual([
      {
        state: "observed",
        symbol: "SPY",
        at: duringSession("2026-09-14").toISOString(),
        price: 605.5,
      },
    ]);
  });

  it("omits the basis when the same-session branch has no session to name", () => {
    // `changeFromClose` measures from `previousClose` and reports `basis:
    // null`, because `previousClose` is a number with no date beside it. A
    // date describing a figure measured from something else would be worse
    // than no date.
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY],
        observations: new Map([
          [SPY, observation(SPY, bar(606, duringSession("2026-09-14")))],
        ]),
        closesAsOf: () =>
          closesOf(
            storedClose(SPY, {
              close: 604,
              session: "2026-09-14",
              previousClose: 600,
            }),
          ),
        asOf: duringSession("2026-09-14"),
      }),
    );

    const [figure] = wire.figures;
    expect(figure).toHaveProperty("changePercent");
    expect(figure).not.toHaveProperty("changeBasis");
  });

  it("names the tapes once per frame, for the OBSERVED figures only", () => {
    // Invariant 6 displayed rather than implied — and a stored close's tape
    // is not this frame's provenance, so it does not appear.
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY, QQQ, DIA],
        observations: new Map([
          [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
          [QQQ, observation(QQQ, bar(589.9, duringSession("2026-09-14")))],
        ]),
        closesAsOf: () =>
          closesOf(storedClose(DIA, { close: 445, session: "2026-09-11" })),
        asOf: duringSession("2026-09-14"),
      }),
    );

    expect(wire.feeds).toEqual(["iex"]);
  });

  it("is empty-but-true when nothing has been observed and nothing stored", () => {
    const wire = overview(
      buildMarketOverview({
        symbols: [SPY],
        observations: new Map(),
        closesAsOf: () => closesOf(),
        asOf: duringSession("2026-09-14"),
      }),
    );

    expect(wire.feeds).toEqual([]);
    expect(wire.figures).toEqual([{ state: "unknown", symbol: "SPY" }]);
  });

  it("dates the aggregate from `asOf` and not from a clock of its own", () => {
    // `computedAt` is when the aggregate was TRUE. It is the caller's instant
    // — the replay clock under a replay — because this module reads none.
    const wire = overview([]);
    expect(wire.computedAt).toBe(duringSession("2026-09-14").toISOString());
  });
});

// ----------------------------- the two sections and the stored move (4.3.4)

describe("the sector section", () => {
  const XLK = toTicker("XLK");
  const XLV = toTicker("XLV");
  const XLF = toTicker("XLF");

  const sectorsOf = (
    symbols: readonly Ticker[],
    observations: ReadonlyMap<Ticker, CurrentObservation>,
    closes: ReadonlyMap<Ticker, SecurityLastClose>,
  ): readonly MarketOverviewEntry[] =>
    buildMarketOverview({
      symbols,
      observations,
      closesAsOf: () => closes,
      asOf: duringSession("2026-09-14"),
    });

  it("is a NEW key, and `figures` still carries exactly the proxies", () => {
    // **Done-when 1.** Appending eleven sector ETFs to `figures` would join
    // them to the proxy strip — which folds over that whole array in five
    // places — moving `newest` and breaking `sharedBasis` and
    // `sharedClosingSession`, with no compile error and no test failure.
    const wire = toWireMarketOverview({
      proxies: sectorsOf(
        [SPY, QQQ],
        new Map([
          [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
        ]),
        closesOf(storedClose(SPY, { close: 600, session: "2026-09-11" })),
      ),
      sectors: sectorsOf(
        [XLK, XLV],
        new Map([
          [XLK, observation(XLK, bar(220, duringSession("2026-09-14")))],
        ]),
        closesOf(storedClose(XLK, { close: 200, session: "2026-09-11" })),
      ),
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    expect(wire.figures.map((figure) => figure.symbol)).toEqual(["SPY", "QQQ"]);
    expect(wire.sectors?.map((figure) => figure.symbol)).toEqual([
      "XLK",
      "XLV",
    ]);
  });

  it("arrives in RANK order rather than the order it was asked about", () => {
    const sectors = sectorsOf(
      [XLK, XLV, XLF],
      new Map([
        [XLK, observation(XLK, bar(201, duringSession("2026-09-14")))],
        [XLV, observation(XLV, bar(206, duringSession("2026-09-14")))],
      ]),
      closesOf(
        storedClose(XLK, { close: 200, session: "2026-09-11" }),
        storedClose(XLV, { close: 200, session: "2026-09-11" }),
      ),
    );

    const wire = toWireMarketOverview({
      proxies: [],
      sectors,
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    // XLV +3%, XLK +0.5%, and XLF heard-of-never last — keyless, not flat.
    expect(wire.sectors?.map((figure) => figure.symbol)).toEqual([
      "XLV",
      "XLK",
      "XLF",
    ]);
  });

  it("is absent — not empty — when the caller passes none", () => {
    const wire = toWireMarketOverview({
      proxies: [],
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });
    expect(wire).not.toHaveProperty("sectors");
    expect(wire).not.toHaveProperty("sectorLadderStep");
  });

  it("names the tapes once for the whole frame, across both sections", () => {
    const wire = toWireMarketOverview({
      proxies: sectorsOf(
        [SPY],
        new Map([
          [SPY, observation(SPY, bar(605, duringSession("2026-09-14")))],
        ]),
        closesOf(),
      ),
      sectors: sectorsOf(
        [XLK],
        new Map([
          [XLK, observation(XLK, bar(200, duringSession("2026-09-14")))],
        ]),
        closesOf(),
      ),
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    expect(wire.feeds).toEqual(["iex"]);
  });

  it("carries the MOVERS section from the join's own figures, tape and all", () => {
    // **Why the selection happens inside this module** (Task 4.5.4): the rows
    // are built by `figureOf`, which is the one place entitled to say what a
    // browser may see and the one place that records a figure's tape on the
    // frame. A mapping in `market-movers.ts` would be a second answer to both
    // questions — and the frame's `feeds` would stop describing the figures
    // the frame carries, which is invariant 6 implied rather than displayed.
    const entries = sectorsOf(
      [SPY, QQQ],
      new Map([[SPY, observation(SPY, bar(606, duringSession("2026-09-14")))]]),
      closesOf(storedClose(SPY, { close: 600, session: "2026-09-11" })),
    );

    const wire = toWireMarketOverview({
      // The proxy strip is empty here, so the only observed figure on the
      // frame arrives through the movers section — which is what makes the
      // `feeds` assertion about this section rather than about the strip.
      proxies: [],
      breadth: BREADTH,
      movers: {
        qualifier: { basis: "observed", windowMinutes: 5 },
        // **The unrankable member's percent is non-finite rather than `1`,
        // and the fixture was impossible until Task 4.5.8 made it matter.**
        // QQQ was never heard of and no close is held for it, so the pass
        // could never have measured it at `+1%`; what it *can* carry is a
        // non-finite percentage — `eligibleMoves`' own note says so, and a
        // `previousClose` of zero produces one — which is eligible, in no
        // bucket, and in neither list.
        //
        // It read `percent: 1` while the selection ranked the **figure**: the
        // `unknown` figure had no key, so it was dropped at the encode and the
        // assertion below passed for the wrong reason. The filter is now the
        // pass's, which is the stronger place for it, and this fixture is the
        // state that still exercises it.
        moves: entries.map((entry) => ({
          entry,
          percent: entry.state === "live" ? 1 : Number.NaN,
        })),
        tracked: 503,
      },
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    expect(wire.movers).toMatchObject({
      basis: "observed",
      windowMinutes: 5,
      eligible: 2,
      tracked: 503,
    });
    // SPY is +1% from the stored close and QQQ has no direction, so one row
    // is ranked and the unrankable one is in neither list.
    expect(wire.movers?.gainers.map((figure) => figure.symbol)).toEqual([
      "SPY",
    ]);
    expect(wire.movers?.losers).toEqual([]);
    expect(wire.feeds).toEqual(["iex"]);
  });

  it("draws a session-basis mover on the move the pass MEASURED, not on the live price", () => {
    // **Task 4.5.8's second defect, and the state the grid drove to 100% of
    // rows.** On the `session` basis `eligibleMoves` reads a close off the
    // `live` member too — deliberately, because this process holds the
    // session's observations for hours after the bell — and measures a
    // **close-to-close** move. `figureOf` maps a `live` entry to an
    // `observed` figure, whose `changePercent` is the **live price against
    // that close**. Two quantities for one row: the ranking read the second
    // while `marketBreadth` bucketed by the first, so *a row in `GAINERS` is
    // a security in `Advancing`* was false out of hours with every number on
    // the screen individually correct.
    //
    // The numbers below are chosen so the two disagree in **sign**, which is
    // the form a reader can see: SPY closed at 600 against a previous 500, so
    // the session move is **+20%** and SPY belongs among the gainers — while
    // the last trade of 594 is **−1%** against that close, which is what the
    // row used to be ranked and drawn on.
    const entries = buildMarketOverview({
      symbols: [SPY],
      observations: new Map([
        [SPY, observation(SPY, bar(594, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(
          storedClose(SPY, {
            close: 600,
            session: "2026-09-11",
            previousClose: 500,
          }),
        ),
      asOf: duringSession("2026-09-14"),
    });

    expect(entries[0]?.state).toBe("live");

    const wire = toWireMarketOverview({
      proxies: [],
      breadth: BREADTH,
      movers: {
        qualifier: { basis: "session", session: toMarketDate("2026-09-11") },
        // The pass's own number, written out rather than imported:
        // `(600 − 500) / 500 × 100`.
        moves: entries.map((entry) => ({ entry, percent: 20 })),
        tracked: 503,
      },
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    // The end it was ranked into is the pass's, not the figure's.
    expect(wire.movers?.losers).toEqual([]);

    // And the row DRAWS that quantity: a `stored` figure carrying the
    // session, the session's close and the close-to-close move. A row ranked
    // on one number and printing another is a drawn order contradicting its
    // own drawn figures.
    expect(wire.movers?.gainers).toEqual([
      {
        state: "stored",
        symbol: "SPY",
        session: "2026-09-11",
        close: 600,
        sessionChangePercent: 20,
      },
    ]);

    // **A stored close's tape is not this frame's provenance** — the row came
    // off a `live` entry with an `iex` observation and the frame claims no
    // feed, because no figure it carries is an observation.
    expect(wire.feeds).toEqual([]);
  });

  it("carries the rung the caller's ratchet answers with, and only beside sectors", () => {
    const wire = toWireMarketOverview({
      proxies: [],
      sectors: sectorsOf([XLK], new Map(), closesOf()),
      // A callback rather than a value, because the rung is state and this
      // module is pure — `closesAsOf`'s shape, for the same reason.
      sectorLadderStep: (ranked) => {
        expect(ranked.map((figure) => figure.symbol)).toEqual(["XLK"]);
        return 5;
      },
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    });

    expect(wire.sectorLadderStep).toBe(5);
  });
});

describe("a stored figure's completed-session move", () => {
  const XLV = toTicker("XLV");

  const storedWire = (over: {
    readonly close: number;
    readonly session: string;
    readonly previousClose?: number | null;
  }) =>
    toWireMarketOverview({
      proxies: buildMarketOverview({
        symbols: [XLV],
        observations: new Map(),
        closesAsOf: () => closesOf(storedClose(XLV, over)),
        asOf: duringSession("2026-09-14"),
      }),
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [],
      asOf: ASOF,
    }).figures[0];

  it("is the close-to-close move of the session it names", () => {
    // **The owner's Gate 1 decision, and the only way AC 1 can pass**: the
    // market is shut for roughly 80% of the week, and a ranking needs a key.
    // The arithmetic is `changePercent`'s, in `packages/shared` — the same
    // function `/securities`' table has always used for this figure.
    expect(
      storedWire({ close: 202, session: "2026-09-11", previousClose: 200 }),
    ).toEqual({
      state: "stored",
      symbol: "XLV",
      session: "2026-09-11",
      close: 202,
      sessionChangePercent: 1,
    });
  });

  it("is an ABSENCE rather than a zero when there is no prior close", () => {
    // **Done-when 2.** A session we hold one daily bar for has no move to
    // report; `0` would say the market did not move.
    const figure = storedWire({
      close: 202,
      session: "2026-09-11",
      previousClose: null,
    });
    expect(figure).not.toHaveProperty("sessionChangePercent");
    expect(figure).toEqual({
      state: "stored",
      symbol: "XLV",
      session: "2026-09-11",
      close: 202,
    });
  });

  it("is an absence when the prior close is zero, rather than `Infinity`", () => {
    expect(
      storedWire({ close: 202, session: "2026-09-11", previousClose: 0 }),
    ).not.toHaveProperty("sessionChangePercent");
  });
});

// ------------------- the instant a reader is shown, as of (Task 4.8.12)

describe("the aggregate's observation instant", () => {
  const liveOn = (symbol: Ticker, at: string): MarketOverviewEntry => ({
    state: "live",
    symbol,
    bar: bar(600, new Date(at)),
    source,
    change: { percent: null, basis: null },
  });

  const storedOnly = (symbol: Ticker): MarketOverviewEntry => ({
    state: "stored",
    symbol,
    close: storedClose(symbol, { close: 600, session: "2026-09-11" }),
  });

  it("is the NEWEST observation, not the oldest and not a span", () => {
    // The claim one instant can make about a set is *nothing newer than this
    // has reached us*. The oldest would date the aggregate by its least
    // recently traded member, which on IEX is routinely hours behind with
    // nothing wrong (§7.6: 2.1% of minutes for `ERIE`).
    const newest = newestObservedAt([
      liveOn(SPY, "2026-09-14T17:00:00.000Z"),
      liveOn(QQQ, "2026-09-14T17:03:00.000Z"),
      liveOn(DIA, "2026-09-14T14:11:00.000Z"),
    ]);

    expect(newest?.toISOString()).toBe("2026-09-14T17:03:00.000Z");
  });

  it("is `undefined` for a set that contains no observation", () => {
    // CI's permanent state — 518 securities, zero bars — and a deployment
    // with no provider. ADR 0029's defer rule: say nothing rather than say
    // now.
    expect(newestObservedAt([])).toBeUndefined();
    expect(
      newestObservedAt([storedOnly(SPY), { state: "unknown", symbol: QQQ }]),
    ).toBeUndefined();
  });

  it("skips an instant it cannot read rather than poisoning the fold", () => {
    // `Math.max` with one `NaN` is `NaN`, and `new Date(NaN).toISOString()`
    // **throws** — inside the socket's own callback.
    const newest = newestObservedAt([
      liveOn(SPY, "not an instant"),
      liveOn(QQQ, "2026-09-14T17:03:00.000Z"),
    ]);

    expect(newest?.toISOString()).toBe("2026-09-14T17:03:00.000Z");
  });

  it("travels on the frame, and is OMITTED rather than nulled", () => {
    const withNothing = toWireMarketOverview({
      proxies: [],
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [storedOnly(SPY)],
      asOf: ASOF,
    });

    expect(withNothing).not.toHaveProperty("observedAt");

    const withOne = toWireMarketOverview({
      proxies: [],
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [liveOn(SPY, "2026-09-14T17:03:00.000Z")],
      asOf: ASOF,
    });

    expect(withOne.observedAt).toBe("2026-09-14T17:03:00.000Z");
  });

  it("is folded from the JOIN rather than from the sections on the frame", () => {
    // **The defect a fold over `figures` would have.** Breadth's counts and
    // the movers' denominator are taken over 503 equities whose own instants
    // never travel, so an instant derived from the four proxies would be
    // absent on a frame whose proxies are stored while five hundred equities
    // are live — and the screen's regions are drawn from those very
    // observations.
    const wire = toWireMarketOverview({
      proxies: [storedOnly(SPY), { state: "unknown", symbol: QQQ }],
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries: [
        storedOnly(SPY),
        { state: "unknown", symbol: QQQ },
        liveOn(toTicker("AAPL"), "2026-09-14T17:03:00.000Z"),
      ],
      asOf: ASOF,
    });

    expect(wire.figures.every((figure) => figure.state !== "observed")).toBe(
      true,
    );
    expect(wire.observedAt).toBe("2026-09-14T17:03:00.000Z");
  });

  it("does NOT move when the join runs again over the same observations", () => {
    // **Done-when 2, at the producer.** The gateway reaches this on every
    // connect and every subscribe — three joins per cold load of `/` — so
    // `computedAt` differs between two frames nothing has reached the market
    // about. The instant a reader is shown must not.
    //
    // **Amended 2026-10-10 by Task 4.7.3: those two paths serve the last
    // BROADCAST aggregate now**, so a cold load pays one join once anything
    // has been broadcast and the two frames above are the same object. The
    // claim here is unchanged and is still the producer's own: the gateway
    // decides when a browser is told something, and a builder that re-dated
    // `observedAt` would be wrong whether or not anybody re-called it.
    const entries = [liveOn(SPY, "2026-09-14T17:03:00.000Z")];

    const first = toWireMarketOverview({
      proxies: entries,
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries,
      asOf: duringSession("2026-09-14"),
    });

    const second = toWireMarketOverview({
      proxies: entries,
      breadth: BREADTH,
      movers: NO_MOVERS,
      unusual: NO_SCORES,
      entries,
      asOf: new Date("2026-09-14T20:44:11.000Z"),
    });

    expect(second.computedAt).not.toBe(first.computedAt);
    expect(second.observedAt).toBe(first.observedAt);
  });
});

describe("overviewPassOf — the frame, and the figures it was built from", () => {
  const pass = (entries: readonly MarketOverviewEntry[]) =>
    overviewPassOf(
      {
        // **The proxy section is two symbols and the join is three**, which is
        // the point of every assertion below: `DIA` is in no section of this
        // frame, and the per-symbol read is the one thing that can reach it.
        proxies: entries.filter((entry) => entry.symbol !== DIA),
        breadth: BREADTH,
        movers: NO_MOVERS,
        unusual: NO_SCORES,
        entries,
        asOf: ASOF,
      },
      industryBreadth,
    );

  const joined = () =>
    buildMarketOverview({
      symbols: [SPY, QQQ, DIA],
      observations: new Map([
        [SPY, observation(SPY, bar(605.5, duringSession("2026-09-14")))],
        [DIA, observation(DIA, bar(451.25, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(
          storedClose(SPY, { close: 600, session: "2026-09-11" }),
          storedClose(QQQ, { close: 500, session: "2026-09-11" }),
          storedClose(DIA, { close: 450, session: "2026-09-11" }),
        ),
      asOf: ASOF,
    });

  it("carries the frame `toWireMarketOverview` produces, unchanged", () => {
    const entries = joined();

    expect(pass(entries).frame).toStrictEqual(
      toWireMarketOverview({
        proxies: entries.filter((entry) => entry.symbol !== DIA),
        breadth: BREADTH,
        movers: NO_MOVERS,
        unusual: NO_SCORES,
        entries,
        asOf: ASOF,
      }),
    );
  });

  it("answers a figure for a symbol in NO SECTION of the frame", () => {
    // **The whole reason the pass exists.** `overviewSymbols` is
    // `trackedTickers()`, so the join already computed this entry and the
    // sections threw it away; a consumer that needed it had no way to it but a
    // second `buildMarketOverview` with a second `asOf` — and the excess-move
    // factor **differences** two of these figures.
    const figure = pass(joined()).figureOf(DIA);

    expect(figure?.state).toBe("observed");
    expect(figure?.symbol).toBe(DIA);
    expect(
      figure?.state === "observed" ? figure.changePercent : undefined,
    ).toBeCloseTo(0.2777, 3);
  });

  it("answers `undefined` for a symbol the pass is not about", () => {
    // Not a zero, not a thrown error and not an empty figure: *we did not
    // compute this* is its own answer, and `excessMoveFactor` refuses
    // `no-subject-move` on it.
    expect(pass(joined()).figureOf("ZZZZ")).toBeUndefined();
  });

  it("is the SAME figure the frame's own section carries", () => {
    // One pass, one encoder, one answer — so a reader cannot be shown one
    // number and a score computed from another.
    const built = pass(joined());

    expect(built.figureOf(SPY)).toStrictEqual(
      built.frame.figures.find((figure) => figure.symbol === SPY),
    );
  });

  it("does NOT add a per-symbol tape to the frame's provenance", () => {
    // **The encoding trap.** `figureOf` appends an observed figure's tape to
    // the frame's `feeds` so that list describes the figures the frame
    // **carries**. A focused equity is in no section of this frame, so sinking
    // its tape there would give the screen's source note a tape from a figure
    // nobody can see on it — invariant 6 implied rather than displayed.
    const entries = buildMarketOverview({
      symbols: [SPY, DIA],
      observations: new Map([
        // Only the symbol in NO section has been observed, so the frame's own
        // list is empty and a leak would be visible as one entry.
        [DIA, observation(DIA, bar(451.25, duringSession("2026-09-14")))],
      ]),
      closesAsOf: () =>
        closesOf(storedClose(SPY, { close: 600, session: "2026-09-11" })),
      asOf: ASOF,
    });

    const built = overviewPassOf(
      {
        proxies: entries.filter((entry) => entry.symbol === SPY),
        breadth: BREADTH,
        movers: NO_MOVERS,
        unusual: NO_SCORES,
        entries,
        asOf: ASOF,
      },
      industryBreadth,
    );

    expect(built.figureOf(DIA)?.state).toBe("observed");
    expect(built.frame.feeds).toStrictEqual([]);
  });
});
