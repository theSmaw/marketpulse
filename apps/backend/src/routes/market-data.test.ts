// GET /market-data, driven through the assembled server (Task 2.6.7).
//
// An integration test through `app.inject()` rather than a unit test on the
// handler, for `diagnostics.test.ts`'s reason: everything worth asserting here
// is a property of the **serialised** response. The route's whole job is to
// turn a configuration into a body a browser can render, and
// `fast-json-stringify` sits between the two — which is where the one
// measured trap lives, below.
//
// No socket, no database, no network. The route takes a resolved `MarketData`,
// which is why a stub is enough.

import {
  ANOMALY_BAND_FLOORS,
  BASELINE_LOOKBACK_SESSIONS,
  FACTOR_WEIGHTS,
  isAnomalyHistoryResponse,
  isMarketDataResponse,
  isRelationshipsResponse,
  scoreAnomaly,
  toBarSeries,
  toSeriesProvenance,
  toTicker,
  toTimeRange,
  type MarketFeed,
} from "@marketpulse/shared";
import type {
  AnomalyHistoryResponse,
  ApiError,
  BarSeriesResponse,
  FactorAnswer,
  RelationshipsResponse,
  Security,
  TimeRange,
} from "@marketpulse/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";

import { createFixtureProvider } from "../fixture-provider.js";
import { toStoredSeries } from "../market-bars.js";
import type {
  BarCoverage,
  DatedBarRow,
  MarketBarsRepository,
} from "../market-bars.js";
import type {
  StoredCorrelation,
  StoredCorrelationGeneration,
  StoredCorrelationPass,
} from "../return-correlation-store.js";
import type {
  SecurityAnomalyHistory,
  SecurityAnomalyHistorySession,
  StoredCompositePolicyFigures,
} from "../security-anomaly-history-store.js";
import type { MarketData } from "../market-data.js";
import { resolveMarketData } from "../market-data.js";
import { loadConfig } from "../config.js";
import type { SeriesRefusalReason } from "../series-request.js";
import { createSeriesCache } from "../series-cache.js";
import type { SeriesCache } from "../series-cache.js";
import { buildServer } from "../server.js";
import { createMarketDataRoutes, toBarSeriesResponse } from "./market-data.js";

const PATH = "/market-data";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
  asked.length = 0;
  askedHistory.length = 0;
});

async function serverWith(marketData: MarketData): Promise<FastifyInstance> {
  // The feed route needs neither repository, so both are stubbed to the shape
  // rather than to an answer — a stub that could serve a series would let a
  // `/market-data/bars` test be written in the wrong half of this file.
  return barsServer({ marketData });
}

describe("GET /market-data", () => {
  it("reports the configured provider's feed", async () => {
    const instance = await serverWith({
      selection: "fixture",
      provider: createFixtureProvider(),
    });

    const response = await instance.inject({ method: "GET", url: PATH });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ feed: "synthetic" });
  });

  // The default deployment, and the state this whole task exists to render
  // honestly. `none` is absence rather than a null object, so there is no
  // provider to ask — `null` is how the contract spells it.
  it("reports a null feed when no provider is configured", async () => {
    const instance = await serverWith({
      selection: "none",
      provider: undefined,
    });

    const response = await instance.inject({ method: "GET", url: PATH });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ feed: null });
  });

  // The trap `routes/securities.ts` measured, asserted rather than assumed: a
  // nullable field declared plainly `"string"` reaches the wire as the EMPTY
  // STRING, which is falsy and reads as "unconfigured" to a client branching on
  // truthiness while being a different value entirely. The schema declares
  // `["string", "null"]`, and this is what would go red if somebody simplified
  // it.
  it("serialises an absent feed as null and not as the empty string", async () => {
    const instance = await serverWith({
      selection: "none",
      provider: undefined,
    });

    const response = await instance.inject({ method: "GET", url: PATH });

    expect(response.body).toBe('{"feed":null}');
  });

  // The contract's own predicate against the contract's own route. Both ends of
  // the wire agree by construction only if something checks them together, and
  // this is the cheapest place that can.
  it("answers a body the shared predicate accepts, in both states", async () => {
    for (const marketData of [
      { selection: "fixture", provider: createFixtureProvider() },
      { selection: "none", provider: undefined },
    ] satisfies readonly MarketData[]) {
      const instance = await serverWith(marketData);
      const response = await instance.inject({ method: "GET", url: PATH });

      expect(isMarketDataResponse(response.json())).toBe(true);

      await instance.close();
      app = undefined;
    }
  });

  // What the deployed page actually renders comes from `MARKET_DATA_PROVIDER`,
  // not from a hand-built object — so the one thing this test would otherwise
  // never check is that the configuration reaches the wire at all.
  it("reads the feed off the real configuration path", async () => {
    const instance = await serverWith(
      // `fixture` does not serve the live market, so `loadConfig` refuses it
      // without the permission (ADR 0030 §7). This test is about what the wire
      // says the feed is, and it still needs a real configuration to say it.
      resolveMarketData(
        loadConfig({
          MARKET_DATA_PROVIDER: "fixture",
          NON_LIVE_MARKET_DATA: "permitted",
        }),
      ),
    );

    const response = await instance.inject({ method: "GET", url: PATH });

    expect(response.json()).toEqual({ feed: "synthetic" });
  });

  it("exposes the correlation id like every other route", async () => {
    const instance = await serverWith({
      selection: "none",
      provider: undefined,
    });

    const response = await instance.inject({ method: "GET", url: PATH });

    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});

// ---------------------------------------------------------------------------
// GET /market-data/bars — the route (Task 2.9.6), and the response schema
// (Task 2.9.3) now driven through it
// ---------------------------------------------------------------------------
//
// **The six schema tests below used to drive a throwaway route registered
// inside this file, because the real one did not exist. They drive the real one
// now.** A suite that goes on testing a stub path beside a real one is a suite
// whose green tells you about the stub — so the only thing that changed is what
// serves the body, which is the change worth making.
//
// The arrangement is the one that ships: `buildServer()`, the plugin `index.ts`
// registers, the same schema, the same serialiser. What is stubbed is the two
// repositories and the provider, which is what keeps this file inside
// `pnpm verify` — no socket, no database, no network, no credential.

/** Mid-session on Wednesday 2026-09-09; the Tuesday before is an ordinary session. */
const NOW = new Date("2026-09-09T18:00:00.000Z");

/** A whole ordinary session, as an absolute window. 390 minute bars at most. */
const SESSION_START = "2026-09-08T13:30:00.000Z";
const SESSION_END = "2026-09-08T20:00:00.000Z";
const BARS_PATH = `/market-data/bars?symbol=NVDA&timeframe=1m&start=${SESSION_START}&end=${SESSION_END}`;

const RETRIEVED_AT = "2026-09-08T20:05:00.000Z";

const NVDA: Security = {
  symbol: toTicker("NVDA"),
  name: "NVIDIA Corporation",
  exchange: "NASDAQ",
  kind: "equity",
  sector: "technology",
  industry: "Semiconductors",
  status: "active",
  cik: null,
};

/**
 * A stored row, spelled the way the driver hands one over — `numeric` as a
 * string, which is the representation `toBar` exists to convert.
 */
function row(at: string, close: number, feed: MarketFeed = "sip"): DatedBarRow {
  return {
    feed,
    observed_at: new Date(at),
    open: close.toFixed(6),
    high: close.toFixed(6),
    low: close.toFixed(6),
    close: close.toFixed(6),
    volume: "1000",
    recorded_at: new Date(RETRIEVED_AT),
  };
}

const TWO_ROWS = [
  row("2026-09-08T13:30:00.000Z", 198.5401),
  row("2026-09-08T13:31:00.000Z", 198.22),
] as const;

/** The ledger's statement about what those two rows are part of. */
function ledger(covered: TimeRange, barCount: number): BarCoverage {
  return {
    symbol: toTicker("NVDA"),
    timeframe: "1m",
    covered,
    provider: "alpaca",
    barCount,
    updatedAt: new Date(RETRIEVED_AT),
  };
}

const TWO_BAR_LEDGER = ledger(
  toTimeRange(
    new Date("2026-09-08T13:30:00.000Z"),
    new Date("2026-09-08T13:32:00.000Z"),
  ),
  2,
);

interface StoreStub {
  /** Rows the store holds inside the requested window. */
  readonly rows?: readonly DatedBarRow[];
  /** The ledger row, or `undefined` for "we hold nothing for this series". */
  readonly held?: BarCoverage | undefined;
  /** Thrown by `readSeries` instead of answering. */
  readonly fails?: Error;
  /**
   * Incremented on every `readSeries`, for Task 2.9.8's cache tests.
   *
   * A mutable counter rather than a spy, because what is being asserted is that
   * a **query did not run** — and a cache that missed returns the same bars in
   * the same order, so counting the read is the only way to see the difference.
   */
  readonly reads?: { count: number };
}

/**
 * A bar store built through the **real** {@link toStoredSeries}.
 *
 * `serve-series.test.ts`'s arrangement, for its reason: a hand-built
 * `BarSeries` would let this suite serialise a series the domain refuses to
 * construct, and every coherence check between the bars, the counts and the
 * coverage would go unexercised at exactly the layer that publishes them.
 * Every other method throws, so a test that reached one is a red test rather
 * than a quiet empty answer.
 */
function stubBars(store: StoreStub): MarketBarsRepository {
  const unused = (name: string) => (): never => {
    throw new Error(`the bars route must not call ${name}.`);
  };

  return {
    readSeries: (symbol, timeframe, requested, now) => {
      if (store.reads !== undefined) store.reads.count += 1;
      if (store.fails !== undefined) return Promise.reject(store.fails);

      const held = store.held;
      return Promise.resolve({
        series: toStoredSeries({
          symbol,
          timeframe,
          requested,
          rows: store.rows ?? [],
          held,
          now,
        }),
        held,
      });
    },
    recordSeries: unused("recordSeries"),
    readBars: unused("readBars"),
    readCoverage: unused("readCoverage"),
    listCoverage: unused("listCoverage"),
    listTrackedCoverage: unused("listTrackedCoverage"),
    readLastBarDates: unused("readLastBarDates"),
    readLastCloses: unused("readLastCloses"),
    // Task 5.3.2's new ledger question; this route never asks it.
    readCoveredEnd: unused("readCoveredEnd"),
  };
}

interface RouteOptions {
  readonly marketData?: MarketData;
  readonly store?: StoreStub;
  /** What the universe answers: a security, or nothing for the 404. */
  readonly security?: Security | undefined;
  /** Thrown by `findSecurity` instead of answering. */
  readonly lookupFails?: Error;
  readonly now?: Date;
  /** Installed as a `preSerialization` hook, for the stripping test. */
  readonly decorate?: (payload: unknown) => unknown;
  /**
   * A cache to share across two servers (Task 2.9.8).
   *
   * Left out by every other test, which is the arrangement that matters: the
   * route factory mints its own, so each server here starts empty without a
   * suite having to remember to clear one.
   */
  readonly cache?: SeriesCache;
  /**
   * What the correlation cache answers for `/market-data/relationships`
   * (Task 6.5.2). Left out by every bars test, which is the arrangement that
   * matters: `undefined` is *no pass has ever run*, the state of CI and of
   * every store before the first `pnpm baselines`.
   */
  readonly generation?: StoredCorrelationGeneration | undefined;
  /** Thrown by the correlation cache instead of answering. */
  readonly relationshipsFails?: Error;
  /**
   * What the composite store answers for `/market-data/anomaly-history`
   * (Task 8.7.2). Left out by every other test, which is the arrangement that
   * matters: an empty history is *no pass has ever run*, the state of CI and of
   * every store before the first `pnpm baselines`.
   */
  readonly history?: SecurityAnomalyHistory;
  /** Thrown by the composite store instead of answering. */
  readonly historyFails?: Error;
}

/**
 * Every instant the relationships route asked the cache about, in order.
 *
 * A module-level array rather than a per-server one so a test can read it
 * after the injection without threading a handle back out of `barsServer`.
 * Cleared in `afterEach` beside the server.
 */
const asked: Date[] = [];

/**
 * Every argument list the anomaly-history route handed the store, in order.
 *
 * {@link asked}'s arrangement for the same reason — and the `atOrBefore` it
 * records is what proves AC 7's *the clock bound is an argument*: the route
 * reads its own clock once and passes it, so a pinned `now` is observable here
 * rather than only inside a query nothing can see.
 */
const askedHistory: { symbol: string; atOrBefore: Date; sessions: number }[] =
  [];

async function barsServer(
  options: RouteOptions = {},
): Promise<FastifyInstance> {
  const instance = buildServer({
    logLevel: "silent",
    logFormat: "json",
    corsOrigin: "http://localhost:5173",
  });

  // `preSerialization` and not `onSend`: the hook has to see the payload as an
  // object, because `onSend` is handed a string that the serialiser has already
  // stripped — which would make the stripping test pass without the stripping.
  if (options.decorate !== undefined) {
    const decorate = options.decorate;
    instance.addHook("preSerialization", (_request, _reply, payload, done) => {
      done(null, decorate(payload));
    });
  }

  // Registered exactly as `index.ts` does it, so this drives the arrangement
  // that ships rather than a convenient one.
  instance.register(
    createMarketDataRoutes({
      marketData: options.marketData ?? {
        selection: "none",
        provider: undefined,
      },
      bars: stubBars(options.store ?? {}),
      securities: {
        findSecurity: () =>
          options.lookupFails !== undefined
            ? Promise.reject(options.lookupFails)
            : Promise.resolve("security" in options ? options.security : NVDA),
      },
      relationships: {
        generationAsOf: (atOrBefore) => {
          if (options.relationshipsFails !== undefined) {
            return Promise.reject(options.relationshipsFails);
          }

          asked.push(atOrBefore);
          return Promise.resolve(options.generation);
        },
      },
      anomalyHistory: {
        readHistory: (symbol, atOrBefore, sessions) => {
          if (options.historyFails !== undefined) {
            return Promise.reject(options.historyFails);
          }

          askedHistory.push({ symbol, atOrBefore, sessions });
          return Promise.resolve(
            options.history ?? { sessions: [], disagreed: 0 },
          );
        },
      },
      now: () => options.now ?? NOW,
      ...(options.cache !== undefined ? { cache: options.cache } : {}),
    }),
  );

  await instance.ready();
  app = instance;
  return instance;
}

/** A server holding the two bars and a ledger row that covers them. */
function populatedServer(
  overrides: Partial<RouteOptions> = {},
): Promise<FastifyInstance> {
  return barsServer({
    store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER },
    ...overrides,
  });
}

describe("GET /market-data/bars", () => {
  it("serves the stored series, with its provenance and its coverage", async () => {
    const instance = await populatedServer();

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({
      series: {
        symbol: "NVDA",
        timeframe: "1m",
        bars: [
          {
            startsAt: "2026-09-08T13:30:00.000Z",
            open: 198.5401,
            high: 198.5401,
            low: 198.5401,
            close: 198.5401,
            volume: 1000,
          },
          {
            startsAt: "2026-09-08T13:31:00.000Z",
            open: 198.22,
            high: 198.22,
            low: 198.22,
            close: 198.22,
            volume: 1000,
          },
        ],
        provenance: {
          adjustment: "raw",
          sources: [
            {
              provider: "alpaca",
              feed: "sip",
              retrievedAt: RETRIEVED_AT,
              barCount: 2,
            },
          ],
        },
        coverage: {
          requested: { start: SESSION_START, end: SESSION_END },
          covered: {
            start: "2026-09-08T13:30:00.000Z",
            end: "2026-09-08T13:32:00.000Z",
          },
        },
      },
      securityStatus: "active",
    });
  });

  it("carries the correlation id, on the answer and on every failure", async () => {
    const instance = await populatedServer();

    const ok = await instance.inject({ method: "GET", url: BARS_PATH });
    const refused = await instance.inject({
      method: "GET",
      url: "/market-data/bars?symbol=NVDA",
    });

    expect(ok.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    // The id in the *body* is the one a person can copy out of a failure, and
    // it is the same id: the header alone is easy to lose through a client, a
    // screenshot or a paste.
    expect(refused.json<ApiError>().requestId).toBe(
      refused.headers["x-request-id"],
    );
  });
});

// Every row of `MARKET-DATA-API.md` §6's table, in the order the table states
// it. The point of driving them through the real route rather than through
// `parseSeriesRequest` directly is that the *interception* is what is in doubt:
// a request schema, a plugin or a hook can answer a malformed query before the
// handler runs, and the parser's five reasons would then be dead code for
// exactly the inputs they were written for.
describe("the bars route's status table", () => {
  // One case per member of `SERIES_REFUSAL_REASONS`, named by the member, so a
  // reason added without a route test is visible as a shorter list here.
  const REFUSALS: readonly {
    readonly reason: SeriesRefusalReason;
    readonly query: string;
    readonly says: string;
  }[] = [
    {
      reason: "symbol",
      query: "?symbol=NOTATICKER1&timeframe=1m&sessions=1",
      says: "well-formed US equity ticker",
    },
    {
      reason: "timeframe",
      query: "?symbol=NVDA&timeframe=5m&sessions=1",
      says: "is not a timeframe",
    },
    {
      reason: "window",
      query: `?symbol=NVDA&timeframe=1m&start=${SESSION_END}&end=${SESSION_START}`,
      says: "reversed",
    },
    {
      reason: "calendar-range",
      query:
        "?symbol=NVDA&timeframe=1m&start=2019-01-02T14:30:00.000Z&end=2019-01-02T21:00:00.000Z",
      says: "outside the trading calendar",
    },
    {
      reason: "too-large",
      query:
        "?symbol=NVDA&timeframe=1m&start=2026-01-02T14:30:00.000Z&end=2026-09-08T20:00:00.000Z",
      says: "one response carries at most",
    },
  ];

  it.each(REFUSALS)(
    "refuses a bad $reason with a 400 carrying the parser's own message",
    async ({ query, says }) => {
      const instance = await populatedServer();

      const response = await instance.inject({
        method: "GET",
        url: `/market-data/bars${query}`,
      });

      expect(response.statusCode).toBe(400);

      const body = response.json<ApiError>();
      expect(body.code).toBe("BAD_REQUEST");
      // The parser's sentence reached the client rather than Fastify's — which
      // is the assertion that would go red if a `querystring` schema were ever
      // declared on this route, because ajv answers first and answers
      // differently. Measured: it says "must be equal to one of the allowed
      // values" and does not say what they are.
      expect(body.message).toContain(says);
      expect(body.message).not.toContain("querystring");
      expect(body.requestId).toBe(response.headers["x-request-id"]);
    },
  );

  // The repeated key is the case a request schema would rewrite rather than
  // refuse: ajv coerces, and `?symbol=NVDA&symbol=AMD` arrives as an array.
  // `series-request.ts` types every query value `unknown` for exactly this, and
  // this test is what holds that property at the route.
  it("refuses a repeated parameter rather than picking one of the values", async () => {
    const instance = await populatedServer();

    const response = await instance.inject({
      method: "GET",
      url: "/market-data/bars?symbol=NVDA&symbol=AMD&timeframe=1m&sessions=1",
    });

    expect(response.statusCode).toBe(400);
    expect(response.json<ApiError>().message).toContain("given more than once");
  });

  it("answers a symbol the universe does not hold with a 404", async () => {
    const instance = await barsServer({ security: undefined });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(404);

    const body = response.json<ApiError>();
    expect(body.code).toBe("NOT_FOUND");
    expect(body.message).toContain("NVDA");
    // The client's own input comes back; the route it asked for does not. The
    // 404 handler declines to name the route for the same reason and the two
    // agree — see `errors.ts`.
    expect(body.message).not.toContain("/market-data/bars");
  });

  // §6's sentence, and the one this route exists to keep: a 404 is about the
  // security, never about the data. Both empty cases are a 200 with a body, and
  // the body is what makes them tell-apart-able by a person.
  it("answers 200 with an empty series when we hold nothing for the security", async () => {
    const instance = await barsServer({ store: { rows: [], held: undefined } });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      series: {
        bars: [],
        coverage: {
          requested: { start: SESSION_START, end: SESSION_END },
          covered: null,
        },
      },
      securityStatus: "active",
    });
  });

  it("answers 200 with an empty series when the window itself holds no bars", async () => {
    // We hold the Tuesday session; the request asks about a window inside it
    // that no bar falls in. A ledger row exists, which is the distinction Task
    // 2.9.4 made available — and it is deliberately not on the wire.
    const instance = await barsServer({
      store: { rows: [], held: TWO_BAR_LEDGER },
    });

    const response = await instance.inject({
      method: "GET",
      url: `/market-data/bars?symbol=NVDA&timeframe=1m&start=2026-09-08T17:00:00.000Z&end=2026-09-08T17:30:00.000Z`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      series: { bars: [], coverage: { covered: null } },
    });
  });

  // The partial answer §36 calls a product state: we hold two minutes of a
  // whole session, and the response says so rather than pretending the window
  // was served.
  it("answers 200 with a covered window narrower than the requested one", async () => {
    const instance = await populatedServer();

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    const body = response.json<BarSeriesResponse>();
    expect(body.series.coverage.requested).toStrictEqual({
      start: SESSION_START,
      end: SESSION_END,
    });
    expect(body.series.coverage.covered).toStrictEqual({
      start: "2026-09-08T13:30:00.000Z",
      end: "2026-09-08T13:32:00.000Z",
    });
  });

  it("answers 200 with the stored part when the live tail fails", async () => {
    const instance = await populatedServer({
      marketData: {
        selection: "alpaca",
        provider: {
          id: "alpaca",
          feed: "iex",
          fetchBars: () =>
            Promise.resolve({
              outcome: "upstream-unavailable" as const,
              retryable: true,
              message: "alpaca returned 503 for GET /v2/stocks/bars",
            }),
          fetchManyBars: () => {
            throw new Error("the bars route must not batch.");
          },
        },
      },
      now: new Date("2026-09-08T18:00:00.000Z"),
    });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(200);

    const body = response.json<BarSeriesResponse>();
    expect(body.series.bars).toHaveLength(2);
    // Coverage ends where the store ends, which is the one field a client needs
    // in order to say "displaying data through …".
    expect(body.series.coverage.covered).toStrictEqual({
      start: "2026-09-08T13:30:00.000Z",
      end: "2026-09-08T13:32:00.000Z",
    });
    // The provider's taxonomy is internal and must not reach a client, in any
    // field and at any nesting.
    expect(response.body).not.toContain("upstream-unavailable");
    expect(response.body).not.toContain("alpaca returned 503");
  });

  // The 503, and the assertion that is the whole reason `SERVICE_UNAVAILABLE`
  // and the mapping had to land together: the *code*, not only the status. A
  // 503 raised before the mapping existed serialised cleanly through the right
  // shape carrying `INTERNAL_ERROR`.
  it.each([
    {
      where: "the series read",
      options: { store: { fails: refusedConnection() } },
    },
    {
      where: "the security lookup",
      options: { lookupFails: refusedConnection() },
    },
  ])(
    "answers 503 SERVICE_UNAVAILABLE when the database is unreachable during $where",
    async ({ options }) => {
      const instance = await barsServer(options);

      const response = await instance.inject({ method: "GET", url: BARS_PATH });

      expect(response.statusCode).toBe(503);

      const body = response.json<ApiError>();
      expect(body.code).toBe("SERVICE_UNAVAILABLE");
      expect(body.requestId).toBe(response.headers["x-request-id"]);
      // Never the thrown message: the host, the port and the driver stay in the
      // log record that carries this same id.
      expect(response.body).not.toContain("10.0.0.4");
      expect(response.body).not.toContain("ECONNREFUSED");
      expect(response.body).not.toContain("postgres");
    },
  );

  // The named 500 that arrived with Task 2.9.4: a store holding bars for a
  // window its ledger makes no statement about. It is an inconsistent store
  // rather than a bad request, so it is ours — and it errs to 500 by *not*
  // being recognised by the classifier, which is the direction that decision
  // was taken in.
  it("answers 500 INTERNAL_ERROR when the store's ledger disagrees with its bars", async () => {
    const instance = await barsServer({
      store: { rows: TWO_ROWS, held: undefined },
    });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(500);

    const body = response.json<ApiError>();
    expect(body.code).toBe("INTERNAL_ERROR");
    expect(body.message).toBe("An unexpected error occurred.");
    // `MissingCoverageError`'s message is written for a developer and names the
    // symbol, the timeframe and the bar count. None of it is the client's.
    expect(response.body).not.toContain("coverage");
    expect(body.requestId).toBe(response.headers["x-request-id"]);
  });
});

/**
 * A connection error shaped the way `pg` hands one over.
 *
 * Built here rather than imported from a fixture because the property under
 * test is the *shape* the classifier keys on — `code` on an `Error` — and a
 * helper that returned something already recognised would be testing itself.
 */
function refusedConnection(): NodeJS.ErrnoException {
  const error: NodeJS.ErrnoException = new Error(
    "connect ECONNREFUSED 10.0.0.4:5432 (postgres)",
  );
  error.code = "ECONNREFUSED";
  return error;
}

// **Acceptance criterion 3, at the layer that resolves a window** (Task 2.13.8).
//
// > "5 days" is five trading sessions across a week containing a holiday.
//
// `chart-geometry.test.ts` holds the same week at the **axis** level, from
// `lastMarketSessions(5, 2026-11-30)` directly. What is asserted here is the
// half the axis cannot see: that the request the control actually sends —
// `?sessions=5`, a count — comes back from the **route** resolved against the
// checked-in calendar, with the holiday and the weekend already gone.
//
// The clock is pinned rather than mocked globally, through the seam the route
// already has for `stitched.json`'s recording. `2026-11-30T21:05:00.000Z` is
// 16:05 ET on the Monday after Thanksgiving, so `sessions=5` resolves backwards
// over `11-30, 11-27, 11-25, 11-24, 11-23` — skipping Thanksgiving `11-26`
// **and** the weekend `11-21`/`11-22`, which are three ways a naive
// implementation is wrong in one assertion.
//
// The store is empty on purpose: this is about the **window** the route
// resolved, which `coverage.requested` reports whether or not a single bar was
// found. What the same five sessions look like *drawn* is
// `e2e/specs/security-holiday-week.spec.ts`, over the body
// `apps/frontend/src/fixtures/bar-series/holiday-week.json`, which this
// arrangement generated.
describe("a named window across a week with a holiday in it", () => {
  /** 16:05 ET on Monday 2026-11-30 — after the close, so the week is over. */
  const AFTER_THE_MONDAY = new Date("2026-11-30T21:05:00.000Z");

  it("resolves five sessions back over Thanksgiving and the weekend", async () => {
    const instance = await barsServer({
      store: { rows: [], held: undefined },
      now: AFTER_THE_MONDAY,
    });

    const response = await instance.inject({
      method: "GET",
      url: "/market-data/bars?symbol=NVDA&timeframe=1m&sessions=5",
    });

    expect(response.statusCode).toBe(200);

    const body = response.json<BarSeriesResponse>();

    // 09:30 on Monday 2026-11-23 to 16:00 on Monday 2026-11-30. **14:30Z and
    // 21:00Z rather than 13:30Z and 20:00Z**, because this week is on EST: the
    // instants are a conversion the calendar did and not a constant anybody
    // here typed.
    expect(body.series.coverage.requested).toStrictEqual({
      start: "2026-11-23T14:30:00.000Z",
      end: "2026-11-30T21:00:00.000Z",
    });

    // Five **sessions** and not five days: the span is seven calendar days,
    // which is what a window skipping a holiday and a weekend has to be.
    const span =
      new Date(body.series.coverage.requested.end).getTime() -
      new Date(body.series.coverage.requested.start).getTime();
    expect(span / 86_400_000).toBeCloseTo(7.27, 2);
  });
});

// The pre-open window, on the wire (added 2026-09-14).
//
// This is the layer the defect was actually observed at — a `curl` at 02:52 ET
// on Monday 2026-09-14 that came back `200` with `bars: []` and a
// `coverage.requested` of `2026-09-14T13:30:00Z → 20:00:00Z`, a session that had
// not begun. `series-request.test.ts` asserts the resolution; this asserts that
// what reaches a client is the corrected window, because `coverage.requested` is
// what the chart draws its frame from and a rule that is right in the resolver
// and wrong on the wire looks identical from the page.
describe("a named window asked for before the opening bell", () => {
  /** 02:52 ET on Monday 2026-09-14 — a trading day whose session has not begun. */
  const BEFORE_THE_OPEN = new Date("2026-09-14T06:52:00.000Z");

  it("reports the last session that opened, not the one that has not", async () => {
    const instance = await barsServer({
      store: { rows: [], held: undefined },
      now: BEFORE_THE_OPEN,
    });

    const response = await instance.inject({
      method: "GET",
      url: "/market-data/bars?symbol=NVDA&timeframe=1m&sessions=1",
    });

    expect(response.statusCode).toBe(200);

    const body = response.json<BarSeriesResponse>();

    // Friday 2026-09-11, in full. EDT, so 13:30Z and 20:00Z.
    expect(body.series.coverage.requested).toStrictEqual({
      start: "2026-09-11T13:30:00.000Z",
      end: "2026-09-11T20:00:00.000Z",
    });

    // And the window does not reach past the instant it was asked at, which is
    // the property that makes it a window over time that has happened. Stated
    // as a comparison rather than as a second literal, so it cannot be
    // satisfied by copying the constant above.
    expect(new Date(body.series.coverage.requested.end).getTime()).toBeLessThan(
      BEFORE_THE_OPEN.getTime(),
    );
  });
});

// The response schema (Task 2.9.3), driven through the real route.
//
// Everything worth asserting about a response schema is a property of the
// **serialised** body, and `fast-json-stringify` is what makes that so: it
// strips every property the schema does not declare and it decides how a null
// is spelled. Neither behaviour is visible in the schema literal, and one of
// them is the whole reason Task 2.9.3 exists.
//
// These six were written against a throwaway route because Task 2.9.6's did not
// exist. Two of them could not simply move: the stripping test needs the
// `preSerialization` hook the harness above installs, and the two-source stitch
// needs Task 2.9.5's live tail rather than a hand-built series. Both are done
// through the route here, which is strictly more than they asserted before.
describe("the GET /market-data/bars response schema", () => {
  it("carries every field of a populated series through the serialiser", async () => {
    const instance = await populatedServer();

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(200);
    // A deep equality against the whole body rather than a field at a time:
    // what this is testing is that nothing was stripped, and a per-field
    // assertion cannot see a field that vanished.
    expect(response.json()).toStrictEqual(
      toBarSeriesResponse(
        toStoredSeries({
          symbol: toTicker("NVDA"),
          timeframe: "1m",
          requested: toTimeRange(
            new Date(SESSION_START),
            new Date(SESSION_END),
          ),
          rows: TWO_ROWS,
          held: TWO_BAR_LEDGER,
          now: NOW,
        }),
        "active",
      ),
    );
  });

  // The assertion Task 2.9.3 turned on, and it is made on the RAW body because
  // `JSON.parse` is exactly what hides the difference: `""` and `null` both
  // parse to something falsy, and only the bytes tell them apart.
  //
  // `coverage.covered` is the field that carries the partial answer. Declared
  // without the `"null"` member of its type union, the serialiser emits a value
  // that is not null — `routes/securities.ts` measured a nullable string
  // reaching the wire as `""` — which would turn "we hold nothing for this
  // symbol" into a covered window a chart would try to draw.
  it("serialises a null covered window as null and not as the empty string", async () => {
    const instance = await barsServer({ store: { rows: [], held: undefined } });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.body).toContain('"covered":null');
    expect(response.body).not.toContain('"covered":""');
    expect(response.body).not.toContain('"covered":{}');
    // And the key is present rather than dropped, which is the other way this
    // could fail quietly: a client cannot tell "the series is empty" from "this
    // server did not say" if the field is simply absent.
    expect(response.json()).toMatchObject({
      series: { bars: [], coverage: { covered: null } },
    });
  });

  // The empty answer is a 200 with a body, not a 204 and not a 404
  // (`MARKET-DATA-API.md` §6). What makes it informative is that the two facts
  // it still carries survive: the window we asked over, and who we asked.
  it("keeps the requested window and the provenance on an empty series", async () => {
    const instance = await barsServer({ store: { rows: [], held: undefined } });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.json()).toMatchObject({
      series: {
        coverage: {
          requested: { start: SESSION_START, end: SESSION_END },
        },
        provenance: {
          adjustment: "raw",
          sources: [{ provider: "alpaca", feed: "sip", barCount: 0 }],
        },
      },
    });
  });

  // Criterion 2 of Story 3.7 at the wire (Task 3.7.5): a stored window whose
  // rows carry two tapes is served with two sources, in contribution order,
  // and the serialiser's `satisfies` guard is what stops a field vanishing
  // between `toStoredSeries` and the body. Built through the real
  // `toStoredSeries`, so this is the read path and not a hand-written list.
  it("serves a stored window spanning two tapes as two sources in order", async () => {
    const instance = await barsServer({
      store: {
        rows: [
          row("2026-09-08T13:30:00.000Z", 198.5401),
          row("2026-09-08T13:31:00.000Z", 198.22),
          row("2026-09-08T13:32:00.000Z", 198.4, "iex"),
        ],
        held: ledger(
          toTimeRange(
            new Date("2026-09-08T13:30:00.000Z"),
            new Date("2026-09-08T13:33:00.000Z"),
          ),
          3,
        ),
      },
    });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });
    const body = response.json<BarSeriesResponse>();

    expect(response.statusCode).toBe(200);
    expect(
      body.series.provenance.sources.map((one) => [
        one.provider,
        one.feed,
        one.barCount,
      ]),
    ).toStrictEqual([
      ["alpaca", "sip", 2],
      ["alpaca", "iex", 1],
    ]);
  });

  // `MARKET-DATA-API.md` §5's stitch, which is the entire reason `sources` is a
  // list — and it is produced here rather than assembled: the stub provider
  // declares `iex` where the store holds `sip`, and `serveSeries` merges them.
  // §7.1 requires each to be labelled for what it is, so a schema that
  // flattened this to one record would make Story 2.14 unrepresentable.
  it("carries every source of a stitched series, disagreeing feeds included", async () => {
    const tailStart = new Date("2026-09-09T13:30:00.000Z");
    const instance = await barsServer({
      now: new Date("2026-09-09T18:00:00.000Z"),
      store: {
        rows: [row("2026-09-08T13:30:00.000Z", 198.5401)],
        held: ledger(
          toTimeRange(
            new Date("2026-09-08T13:30:00.000Z"),
            new Date("2026-09-09T13:30:00.000Z"),
          ),
          1,
        ),
      },
      marketData: {
        selection: "alpaca",
        provider: {
          id: "alpaca",
          feed: "iex",
          fetchBars: (request) =>
            Promise.resolve({
              outcome: "ok" as const,
              series: toBarSeries({
                symbol: request.symbol,
                timeframe: request.timeframe,
                bars: [
                  {
                    startsAt: tailStart,
                    open: 201,
                    high: 201,
                    low: 201,
                    close: 201,
                    volume: 500,
                  },
                ],
                provenance: toSeriesProvenance("raw", {
                  provider: "alpaca",
                  feed: "iex",
                  retrievedAt: "2026-09-09T18:00:00.000Z",
                  barCount: 1,
                }),
                coverage: {
                  requested: request.range,
                  covered: toTimeRange(
                    tailStart,
                    new Date("2026-09-09T13:31:00.000Z"),
                  ),
                },
              }),
            }),
          fetchManyBars: () => {
            throw new Error("the bars route must not batch.");
          },
        },
      },
    });

    const response = await instance.inject({
      method: "GET",
      url: `/market-data/bars?symbol=NVDA&timeframe=1m&start=2026-09-08T13:30:00.000Z&end=2026-09-09T17:00:00.000Z`,
    });

    const body = response.json<BarSeriesResponse>();
    expect(body.series.provenance.sources.map((one) => one.feed)).toStrictEqual(
      ["sip", "iex"],
    );
    // The counts are what make the record checkable rather than trustworthy:
    // `toBarSeries` asserts they sum to the bars, and a consumer that
    // re-validates gets the same check only if they reach it.
    expect(
      body.series.provenance.sources.map((one) => one.barCount),
    ).toStrictEqual([1, 1]);
    expect(body.series.bars).toHaveLength(2);
  });

  // `MARKET-DATA-API.md` §7: `status` is not filtered on this path, so a series
  // for a security we have stopped tracking is served with its history and says
  // so. A 404 there would be a lie about data we hold. Driven off the *lookup*
  // now rather than off a literal, which is what makes it a test of the rule
  // rather than of the schema's enum.
  it("says when the security is no longer tracked, and still serves its bars", async () => {
    const instance = await populatedServer({
      security: { ...NVDA, status: "untracked" },
    });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(200);
    expect(response.json<BarSeriesResponse>().securityStatus).toBe("untracked");
    expect(response.json<BarSeriesResponse>().series.bars).toHaveLength(2);
  });

  // The failure the `satisfies` guard exists to prevent, demonstrated rather
  // than described, and now on the **real route's real payload** — which is the
  // half a throwaway route could not show. `fast-json-stringify` strips what the
  // schema does not declare, silently and with a green build, so a field added
  // to a handler and forgotten in the schema does not error: it disappears.
  it("silently strips a field the schema does not declare, at every level", async () => {
    const instance = await populatedServer({
      decorate: (payload) => {
        const body = payload as BarSeriesResponse;
        return {
          ...body,
          // A *declared* field, changed to a value the route would never send.
          // It is what stops this test passing vacuously: without it, a hook
          // that never ran and a serialiser that stripped everything look
          // identical, because nothing else in the response says "gone".
          securityStatus: "untracked",
          unknownOnEnvelope: "gone",
          series: {
            ...body.series,
            unknownOnSeries: "gone",
            coverage: { ...body.series.coverage, unknownOnCoverage: "gone" },
          },
        };
      },
    });

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.body).not.toContain("gone");
    // The hook's payload is what was serialised — so the three undeclared
    // fields really were there to be stripped.
    expect(response.json<BarSeriesResponse>().securityStatus).toBe("untracked");
    expect(response.json<BarSeriesResponse>().series.bars).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Caching, and the one immutable thing this product has (Task 2.9.8)
// ---------------------------------------------------------------------------
//
// Three things are asserted here and each has its own failure mode:
//
//  1. **The header**, which is what a browser and any proxy act on. The
//     negative case is the one that goes wrong silently — a live window marked
//     reusable is a chart frozen at whatever it said five minutes ago, and
//     nothing on the response says so.
//  2. **The validator**, which is what saves the bytes.
//  3. **The cache in front of `serveSeries`**, which is what bounds the metered
//     vendor request — asserted by *counting provider calls*, because a cache
//     that missed returns exactly the same bars.

/** A whole ordinary session, as the named window that resolves to it. */
const NAMED_PATH = "/market-data/bars?symbol=NVDA&timeframe=1m&sessions=1";

/** The same Tuesday session, absolutely. */
const TUESDAY_PATH =
  "/market-data/bars?symbol=NVDA&timeframe=1m" +
  "&start=2026-09-08T13:30:00.000Z&end=2026-09-08T20:00:00.000Z";

/** After Tuesday's close, so `?sessions=1` resolves to a window that is over. */
const AFTER_TUESDAYS_CLOSE = new Date("2026-09-08T20:30:00.000Z");

describe("the bars route's cache headers", () => {
  it("lets an absolute window inside closed sessions be reused, briefly", async () => {
    const instance = await populatedServer();

    const response = await instance.inject({ method: "GET", url: BARS_PATH });

    expect(response.headers["cache-control"]).toBe("private, max-age=300");
    expect(response.headers.etag).toBeDefined();
  });

  // **The negative case, and the break was made.** Marking a live window
  // reusable — by dropping the `isClosedWindow` test from `seriesCacheControl`
  // — turns this assertion red on `private, max-age=300`. A break that does not
  // go red is equally evidence the break did not land.
  it("never lets a window ending in the live session be reused", async () => {
    const instance = await populatedServer({
      now: new Date("2026-09-09T18:00:00.000Z"),
    });

    const response = await instance.inject({
      method: "GET",
      url:
        "/market-data/bars?symbol=NVDA&timeframe=1m" +
        "&start=2026-09-09T13:30:00.000Z&end=2026-09-09T20:00:00.000Z",
    });

    expect(response.headers["cache-control"]).toBe("private, no-cache");
    expect(response.headers["cache-control"]).not.toContain("max-age");
  });

  it("never lets a named window be reused, whatever it resolved to", async () => {
    // `?sessions=1` at 16:30 has resolved to a session that is entirely over,
    // and tomorrow morning the same URL means a different window. Every HTTP
    // cache keys on the URL, so this form can carry a validator and must never
    // carry a lifetime.
    const instance = await populatedServer({ now: AFTER_TUESDAYS_CLOSE });

    const response = await instance.inject({ method: "GET", url: NAMED_PATH });

    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("private, no-cache");
    expect(response.headers.etag).toBeDefined();
  });

  it("answers the same window both ways with one body and two freshnesses", async () => {
    const instance = await populatedServer({ now: AFTER_TUESDAYS_CLOSE });

    const named = await instance.inject({ method: "GET", url: NAMED_PATH });
    const absolute = await instance.inject({
      method: "GET",
      url: TUESDAY_PATH,
    });

    // The same question, so the same answer — `coverage.requested` included,
    // which is what makes the named form sugar rather than a second product.
    expect(named.body).toBe(absolute.body);
    // And therefore the same validator, which is the property that makes this
    // pair safe: the difference between them is a promise about the *future*,
    // not a difference in what was served.
    expect(named.headers.etag).toBe(absolute.headers.etag);

    expect(named.headers["cache-control"]).toBe("private, no-cache");
    expect(absolute.headers["cache-control"]).toBe("private, max-age=300");
  });

  it("moves the validator when the security's status moves", async () => {
    // The envelope trap, asserted rather than described: `securityStatus` comes
    // from `securities` and not from `market_bars`, and `pnpm universe` can flip
    // it against a window of sessions that closed years ago. A validator
    // recomputed from the whole body catches that; a lifetime derived from the
    // calendar would serve the old label under a correct-looking body.
    const active = await populatedServer();
    const activeResponse = await active.inject({
      method: "GET",
      url: BARS_PATH,
    });
    await active.close();

    const untracked = await populatedServer({
      security: { ...NVDA, status: "untracked" },
    });
    const untrackedResponse = await untracked.inject({
      method: "GET",
      url: BARS_PATH,
    });

    expect(untrackedResponse.headers.etag).not.toBe(
      activeResponse.headers.etag,
    );
  });

  it("gives a refusal neither a lifetime nor a validator", async () => {
    const instance = await populatedServer();

    const refused = await instance.inject({
      method: "GET",
      url: "/market-data/bars?symbol=NVDA&timeframe=5m&sessions=1",
    });

    expect(refused.statusCode).toBe(400);
    expect(refused.headers["cache-control"]).toBeUndefined();
    expect(refused.headers.etag).toBeUndefined();
  });

  it("answers a conditional request with a 304 and no body", async () => {
    const instance = await populatedServer();

    const first = await instance.inject({ method: "GET", url: BARS_PATH });
    const second = await instance.inject({
      method: "GET",
      url: BARS_PATH,
      headers: { "if-none-match": String(first.headers.etag) },
    });

    expect(second.statusCode).toBe(304);
    expect(second.body).toBe("");
    expect(second.headers["cache-control"]).toBe(
      first.headers["cache-control"],
    );
  });
});

/**
 * A provider that counts what it is asked, and serves an empty tail.
 *
 * Counting is the whole point. A cache that missed returns the same bars in the
 * same order with the same coverage, so **the only observable difference is
 * whether a metered request was made** — which is exactly the thing
 * `MARKET-DATA-API.md` §5 hands this task to bound.
 */
function countingProvider(): {
  readonly marketData: MarketData;
  calls: number;
} {
  const counter = {
    calls: 0,
    marketData: {
      selection: "alpaca" as const,
      provider: {
        id: "alpaca" as const,
        feed: "iex" as const,
        fetchBars: (request: { readonly range: TimeRange }) => {
          counter.calls += 1;
          return Promise.resolve({
            outcome: "range-not-available" as const,
            requested: request.range,
            message: "the free plan withholds the most recent minutes",
          });
        },
        fetchManyBars: () => {
          throw new Error("the bars route must not batch.");
        },
      },
    },
  };
  return counter;
}

describe("the bars route's answer cache", () => {
  /** Mid-session Wednesday, with the store holding Wednesday's opening bars. */
  const LIVE_NOW = new Date("2026-09-09T18:00:00.000Z");
  const LIVE_PATH =
    "/market-data/bars?symbol=NVDA&timeframe=1m" +
    "&start=2026-09-09T13:30:00.000Z&end=2026-09-09T20:00:00.000Z";

  function liveStore(): StoreStub {
    return {
      rows: [row("2026-09-09T13:30:00.000Z", 198.5401)],
      held: {
        symbol: toTicker("NVDA"),
        timeframe: "1m",
        covered: toTimeRange(
          new Date("2026-09-09T13:30:00.000Z"),
          new Date("2026-09-09T13:31:00.000Z"),
        ),
        provider: "alpaca",
        barCount: 1,
        updatedAt: new Date("2026-09-09T13:31:00.000Z"),
      },
    };
  }

  it("makes one metered request for a live window however often it is asked for", async () => {
    const counter = countingProvider();
    const instance = await barsServer({
      store: liveStore(),
      marketData: counter.marketData,
      now: LIVE_NOW,
    });

    const first = await instance.inject({ method: "GET", url: LIVE_PATH });
    const second = await instance.inject({ method: "GET", url: LIVE_PATH });
    const third = await instance.inject({ method: "GET", url: LIVE_PATH });

    // The bound `MARKET-DATA-API.md` §5 asked for: what a live window costs the
    // vendor is a function of time and of how many distinct windows exist, not
    // of how many people are looking at one.
    expect(counter.calls).toBe(1);
    // And the answer is unchanged, which is why counting is the only way to see
    // this at all.
    expect(second.body).toBe(first.body);
    expect(third.body).toBe(first.body);
  });

  it("reads the store once for a closed window asked for twice", async () => {
    const reads = { count: 0 };
    const instance = await barsServer({
      store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER, reads },
    });

    const first = await instance.inject({ method: "GET", url: BARS_PATH });
    const second = await instance.inject({ method: "GET", url: BARS_PATH });

    // The objective's own promise: switching back to a window already looked at
    // does not re-read the rows. At the cap that is 10,000 of them.
    expect(reads.count).toBe(1);
    expect(second.body).toBe(first.body);
  });

  it("keeps the 404 a statement about the security, not about what was cached", async () => {
    // The cache sits in front of `serveSeries` and **behind** the universe
    // lookup, so a symbol removed from the universe stops being served
    // immediately. A cache in front of the whole response would go on serving
    // it, and the 404 would become a statement about what was recently asked
    // for.
    const cache = createSeriesCache();

    const known = await barsServer({
      store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER },
      cache,
    });
    expect(
      (await known.inject({ method: "GET", url: BARS_PATH })).statusCode,
    ).toBe(200);
    await known.close();
    app = undefined;

    const forgotten = await barsServer({
      store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER },
      security: undefined,
      cache,
    });

    const response = await forgotten.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(404);
    expect(response.json<ApiError>().code).toBe("NOT_FOUND");
  });

  it("keeps a database that is down a 503, cached answer or not", async () => {
    // The same placement, from the other direction: the universe lookup runs on
    // every request, so an unreachable database is reported rather than hidden
    // behind a body we happen to still hold.
    const cache = createSeriesCache();

    const up = await barsServer({
      store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER },
      cache,
    });
    expect(
      (await up.inject({ method: "GET", url: BARS_PATH })).statusCode,
    ).toBe(200);
    await up.close();
    app = undefined;

    const down = await barsServer({
      store: { rows: TWO_ROWS, held: TWO_BAR_LEDGER },
      lookupFails: refusedConnection(),
      cache,
    });

    const response = await down.inject({ method: "GET", url: BARS_PATH });

    expect(response.statusCode).toBe(503);
  });
});

// ---------------------------------------------------------------------------
// GET /market-data/relationships (Task 6.5.2).
//
// The three states `relationships-response.ts` argues are three different
// bodies, and the assertions below are on the **raw** body rather than on
// `response.json()` wherever the difference between an absent key and a
// present zero is the thing being checked — which is exactly the trap
// `routes/securities.ts` measured, and `response.json()` is what would hide
// it.

const RELATIONSHIPS_PATH = "/market-data/relationships";

/** A generation with one pair in it, as the store hands one back. */
function generationWith(
  correlations: readonly StoredCorrelation[],
  overrides: Partial<StoredCorrelationPass> = {},
): StoredCorrelationGeneration {
  return {
    pass: {
      observedAt: new Date("2026-09-11T20:00:00.000Z"),
      trackedEquities: 501,
      eligibleEquities: 496,
      splitDiscontinuity: 5,
      absent: 0,
      candidatePairs: 122_760,
      computedPairs: 122_760,
      retainedPairs: correlations.length,
      refusals: { tooFewOverlappingSamples: 0, zeroVariance: 0 },
      belowSignificance: 20_752,
      retainedN: 5,
      parameters: { lookbackSessions: 60, spanMinutes: 5, feed: "sip" },
      ...overrides,
    },
    correlations,
  };
}

const ONE_PAIR: readonly StoredCorrelation[] = [
  { low: toTicker("AAPL"), high: toTicker("MSFT"), r: -0.84, n: 4620 },
];

describe("GET /market-data/relationships", () => {
  it("serves the retained pairs and the pass's own figures", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      correlations: [{ low: "AAPL", high: "MSFT", r: -0.84, n: 4620 }],
      pass: {
        observedAt: "2026-09-11T20:00:00.000Z",
        trackedEquities: 501,
        eligibleEquities: 496,
        splitDiscontinuity: 5,
        absent: 0,
        candidatePairs: 122_760,
        computedPairs: 122_760,
        retainedPairs: 1,
        tooFewOverlappingSamples: 0,
        zeroVariance: 0,
        belowSignificance: 20_752,
        retainedN: 5,
        lookbackSessions: 60,
        spanMinutes: 5,
        feed: "sip",
      },
    });
  });

  // The **signed** coefficient reaches the wire, because −0.84 and +0.84 are
  // opposite facts about the market and a magnitude cannot give the sign back.
  it("keeps the coefficient's sign", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    expect(response.json<RelationshipsResponse>().correlations[0]?.r).toBe(
      -0.84,
    );
  });

  // The first of the contract's three states and the permanent state of the
  // only machine that gates a merge.
  it("omits `pass` entirely where no pass has ever run", async () => {
    const instance = await barsServer({ generation: undefined });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    expect(response.statusCode).toBe(200);
    // The RAW body: `pass` must be absent rather than present as `null`, and
    // `response.json()` would make `undefined` and absent look the same.
    expect(response.body).toBe('{"correlations":[]}');
  });

  // The second, and the reason the first is an absence rather than a zero: a
  // pass that measured 122,760 pairs and kept none of them is a different
  // answer from never having measured, and a reader must be able to draw them
  // differently.
  it("tells a pass that retained nothing apart from no pass at all", async () => {
    const instance = await barsServer({ generation: generationWith([]) });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    const body = response.json<RelationshipsResponse>();

    expect(body.correlations).toEqual([]);
    expect(body.pass?.retainedPairs).toBe(0);
    expect(body.pass?.candidatePairs).toBe(122_760);
  });

  it("answers the shape the shared predicate promises, in every state", async () => {
    // The guard the frontend validates with, applied to the real bodies this
    // route produces — so a schema that strips a field it needs is red here
    // rather than an `unreadable-body` on the landing page.
    for (const generation of [
      undefined,
      generationWith([]),
      generationWith(ONE_PAIR),
    ]) {
      const instance = await barsServer({ generation });

      const response = await instance.inject({
        method: "GET",
        url: RELATIONSHIPS_PATH,
      });

      expect(isRelationshipsResponse(response.json())).toBe(true);
      await instance.close();
      app = undefined;
    }
  });

  // **The read is a function of its argument, and this is the assertion that
  // says so.** `buildTopologyGraph`'s own Epic 13 hand-off asks for a reader
  // that is HANDED an instant rather than one that reads a clock; nothing
  // sends an `asOf` today, so without this the parameter would be untested
  // until a replay needed it.
  it("reads the store as of the instant it was asked about", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    await instance.inject({
      method: "GET",
      url: `${RELATIONSHIPS_PATH}?asOf=2026-08-01T13:30:00.000Z`,
    });

    expect(asked).toEqual([new Date("2026-08-01T13:30:00.000Z")]);
  });

  it("falls back to the route's own clock when no asOf is given", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    await instance.inject({ method: "GET", url: RELATIONSHIPS_PATH });

    expect(asked).toEqual([NOW]);
  });

  // It refuses rather than falling back to now, which is the one behaviour
  // invariant 4 forbids by name: a reader asking about a past session and
  // being handed the present without being told.
  it("refuses an asOf it cannot read, in this product's own vocabulary", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    const response = await instance.inject({
      method: "GET",
      url: `${RELATIONSHIPS_PATH}?asOf=yesterday`,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json<ApiError>().code).toBe("BAD_REQUEST");
    expect(response.json<ApiError>().message).toContain("is not an instant");
    // And it did not reach the store at all.
    expect(asked).toEqual([]);
  });

  // A repeated key arrives as an **array**, which is the shape
  // `series-request.ts` exists to refuse one route over — and a relationship
  // set is as of one moment.
  it("refuses a repeated asOf rather than picking one", async () => {
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    const response = await instance.inject({
      method: "GET",
      url: `${RELATIONSHIPS_PATH}?asOf=2026-08-01T13:30:00Z&asOf=2026-09-01T13:30:00Z`,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json<ApiError>().code).toBe("BAD_REQUEST");
    expect(asked).toEqual([]);
  });

  it("answers 503 when the store is unavailable, not an empty relationship set", async () => {
    // The distinction this product's own failure handling rests on: *we could
    // not read this* must not arrive as *there are no relationships*, which is
    // a well-formed body making a false claim.
    const instance = await barsServer({
      relationshipsFails: refusedConnection(),
    });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    expect(response.statusCode).toBe(503);
    expect(response.json<ApiError>().code).toBe("SERVICE_UNAVAILABLE");
  });

  it("sets no Cache-Control, and therefore carries no ETag", async () => {
    // Stated as a test because it is a decision rather than an oversight —
    // `installResponseValidator` computes an `ETag` only for a response whose
    // handler set `Cache-Control`, and the freshness lifetime this route would
    // want is a calendar derivation this task has no measurement for.
    const instance = await barsServer({ generation: generationWith(ONE_PAIR) });

    const response = await instance.inject({
      method: "GET",
      url: RELATIONSHIPS_PATH,
    });

    expect(response.headers["cache-control"]).toBeUndefined();
    expect(response.headers.etag).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// GET /market-data/anomaly-history — one security's own score, session by
// session (Task 8.7.2).
//
// Driven through the assembled server for this file's own stated reason:
// everything worth asserting is a property of the **serialised** response, and
// `fast-json-stringify` sits between the handler and the body — which is where
// the optional-figure decision lives. A `null` under a declared `"number"`
// reaches the wire as `0`, so *absent* has to be an **absent key** and the
// assertions below read the raw body rather than only the parsed one.
// ---------------------------------------------------------------------------

const HISTORY_PATH = "/market-data/anomaly-history";

const POLICY: StoredCompositePolicyFigures = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

/** A ranked answer at one ordinal, over a counted sample. */
function ranked(rank: number): FactorAnswer {
  return { state: "ranked", rank, aboveSample: false, sampleCount: 4_620 };
}

/** The payload-free arm every volume factor has written since `0017`. */
const NO_DISTRIBUTION: FactorAnswer = { state: "no-distribution" };

/**
 * One session, scored by **the real scorer** rather than by a hand-written
 * outcome.
 *
 * `scoreAnomaly` is the only way to obtain an `AnomalyScore` — the brand is not
 * exported and there is no constructor — so a fixture here is the product's own
 * arithmetic, which is exactly what makes `dominant` an assertion about the
 * route's derivation rather than about a literal somebody typed.
 */
function scoredSession(
  observedAt: string,
  answers: { price: FactorAnswer; excess: FactorAnswer },
  extra: Partial<SecurityAnomalyHistorySession> = {},
): SecurityAnomalyHistorySession {
  const full = { ...answers, volume: NO_DISTRIBUTION };

  return {
    observedAt: new Date(observedAt),
    policy: POLICY,
    outcome: scoreAnomaly(full),
    answers: full,
    ...extra,
  };
}

describe("GET /market-data/anomaly-history", () => {
  it("refuses a missing, repeated or malformed symbol with a 400", async () => {
    const instance = await barsServer();

    for (const query of ["", "?symbol=NVDA&symbol=AMD", "?symbol=nvda!"]) {
      const response = await instance.inject({
        method: "GET",
        url: `${HISTORY_PATH}${query}`,
      });

      expect(response.statusCode).toBe(400);
      expect(response.json<ApiError>().code).toBe("BAD_REQUEST");
    }

    // The store is never reached on a refused request, which is what keeps a
    // client's mistake from costing a query.
    expect(askedHistory).toEqual([]);
  });

  it("refuses an asOf that is not one readable instant", async () => {
    const instance = await barsServer();

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA&asOf=yesterday`,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json<ApiError>().message).toContain("not an instant");
  });

  it("answers 404 about the SECURITY, never about the data", async () => {
    const instance = await barsServer({ security: undefined });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=ZZZZ`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json<ApiError>().code).toBe("NOT_FOUND");
    // The universe is asked first, so a 404 does not depend on whether the
    // store happens to hold anything.
    expect(askedHistory).toEqual([]);
  });

  it("answers a tracked security with no scored session as a 200 with NO policy", async () => {
    // CI's and `marketpulse_bare`'s permanent state: 516 securities, zero bars,
    // no composite generation, for ever.
    const instance = await barsServer();

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(response.statusCode).toBe(200);

    const body = response.json<AnomalyHistoryResponse>();
    expect(isAnomalyHistoryResponse(body)).toBe(true);
    expect(body).toEqual({
      symbol: "NVDA",
      sessions: [],
      disagreed: 0,
      sessionCap: BASELINE_LOOKBACK_SESSIONS,
    });
    // The absence is the SHAPE: `policy` is an absent key, not a null and not
    // a zeroed object.
    expect(Object.keys(body)).not.toContain("policy");
  });

  it("hands the store the request's own clock and the derived cap", async () => {
    const asOf = new Date("2026-09-11T20:00:00.000Z");
    const instance = await barsServer({
      now: new Date("2026-12-29T12:00:00Z"),
    });

    await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA&asOf=${asOf.toISOString()}`,
    });

    expect(askedHistory).toEqual([
      {
        symbol: "NVDA",
        atOrBefore: asOf,
        sessions: BASELINE_LOOKBACK_SESSIONS,
      },
    ]);
  });

  it("defaults the bound to the route's own clock rather than omitting it", async () => {
    const now = new Date("2026-12-29T12:00:00.000Z");
    const instance = await barsServer({ now });

    await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(askedHistory[0]?.atOrBefore).toEqual(now);
  });

  it("carries a scored session's minted figures and its dominant factor", async () => {
    const instance = await barsServer({
      history: {
        sessions: [
          scoredSession(
            "2026-09-11T20:00:00.000Z",
            { price: ranked(99), excess: ranked(10) },
            { direction: "negative" },
          ),
        ],
        disagreed: 0,
      },
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    const body = response.json<AnomalyHistoryResponse>();
    expect(isAnomalyHistoryResponse(body)).toBe(true);

    // `round(40 × 99 / 100) = 40` and `round(35 × 10 / 100) = 4` — the price
    // term is the larger, so the dominant factor is `price` rather than a
    // literal this test typed.
    expect(body.sessions).toEqual([
      {
        observedAt: "2026-09-11T20:00:00.000Z",
        score: 44,
        band: "elevated",
        max: 75,
        dominant: "price",
        direction: "negative",
      },
    ]);
    expect(body.policy).toEqual(POLICY);
  });

  it("says `tied` rather than naming a factor where two contributions match", async () => {
    // `round(40 × 50 / 100) = 20` and `round(35 × 57 / 100) = 20`. Naming
    // either would be a claim the arithmetic does not support.
    const instance = await barsServer({
      history: {
        sessions: [
          scoredSession("2026-09-11T20:00:00.000Z", {
            price: ranked(50),
            excess: ranked(57),
          }),
        ],
        disagreed: 0,
      },
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(response.json<AnomalyHistoryResponse>().sessions[0]?.dominant).toBe(
      "tied",
    );
  });

  it("sends a session the pass ran without scoring as an entry with NO score", async () => {
    // AC 1's second state, and the one every landmark and every split-refused
    // security is permanently in. It must be a present, score-less entry: an
    // absent entry already means *no pass ran at all*.
    const instance = await barsServer({
      history: {
        sessions: [
          { observedAt: new Date("2026-09-11T20:00:00.000Z"), policy: POLICY },
        ],
        disagreed: 0,
      },
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=SPY`,
    });

    const body = response.json<AnomalyHistoryResponse>();
    expect(isAnomalyHistoryResponse(body)).toBe(true);
    expect(body.sessions).toEqual([{ observedAt: "2026-09-11T20:00:00.000Z" }]);

    // **The raw body, because `JSON.parse` is exactly what hides this**: a
    // `null` under a declared `"number"` reaches the wire as `0`, which is a
    // plausible composite score. There is no `score` key at all.
    expect(response.body).not.toContain("score");
    expect(response.body).not.toContain("null");
  });

  it("flags a session whose own pass applied different weights or floors", async () => {
    const instance = await barsServer({
      history: {
        sessions: [
          scoredSession("2026-09-11T20:00:00.000Z", {
            price: ranked(99),
            excess: ranked(10),
          }),
          {
            ...scoredSession("2026-09-10T20:00:00.000Z", {
              price: ranked(99),
              excess: ranked(10),
            }),
            policy: { ...POLICY, elevatedFloor: POLICY.elevatedFloor + 1 },
          },
        ],
        disagreed: 0,
      },
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    const body = response.json<AnomalyHistoryResponse>();
    // Derived against the NEWEST carried pass, which is the one the envelope's
    // own `policy` states — so the flag marks the session that disagrees with
    // what the region prints rather than with a bundle constant.
    expect(body.sessions[0]?.policyBreak).toBeUndefined();
    expect(body.sessions[1]?.policyBreak).toBe(true);
  });

  it("carries the disagreement count to the wire", async () => {
    const instance = await barsServer({
      history: { sessions: [], disagreed: 3 },
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(response.json<AnomalyHistoryResponse>().disagreed).toBe(3);
  });

  it("answers 503 when the store is unavailable", async () => {
    const instance = await barsServer({
      historyFails: refusedConnection(),
    });

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(response.statusCode).toBe(503);
    expect(response.json<ApiError>().code).toBe("SERVICE_UNAVAILABLE");
  });

  it("sets no Cache-Control, and therefore carries no ETag", async () => {
    const instance = await barsServer();

    const response = await instance.inject({
      method: "GET",
      url: `${HISTORY_PATH}?symbol=NVDA`,
    });

    expect(response.headers["cache-control"]).toBeUndefined();
    expect(response.headers.etag).toBeUndefined();
  });
});
