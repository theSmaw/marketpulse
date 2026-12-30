// The entrypoint: the only file that knows there is a process, an
// environment, and a socket. The application itself is server.ts.
//
// Configuration was read inline here until Task 1.6.2, deliberately: Story
// 1.2's criterion was "a configurable port", which two `process.env` reads
// satisfy, and replacing two reads is far easier than unpicking an abstraction
// invented before there was anything to configure. config.ts now owns it — the
// readers, the defaults, the range check and the declaration of what this
// application reads. What stayed here is the half that is genuinely about the
// process: catching the error and exiting.

import process from "node:process";

import { ConfigError, loadConfig, loadEnvFile } from "./config.js";
import type { Config } from "./config.js";
import {
  closeDatabasePool,
  createCachedDatabaseCheck,
  createDatabasePool,
  pingDatabase,
} from "./database.js";
import {
  isMarketOpen,
  readFeedDiagnostic,
  readFeedState,
} from "./feed-diagnostic.js";
import {
  MARKET_STREAM_PATH,
  buildTopologyGraph,
  buildTopologyLayout,
  excessMoveReference,
  isTicker,
  marketDateAt,
  toTicker,
  toWireAnomalyScore,
} from "@marketpulse/shared";
import type { ExcessMoveReference, Ticker } from "@marketpulse/shared";

import { registerMarketGateway } from "./market-gateway.js";

import type { SymbolFigures } from "./market-gateway.js";
import type { MarketDataStream } from "./market-data-stream.js";
import {
  createCurrentMarketState,
  snapshotOf,
} from "./current-market-state.js";
import { createTrailingWindow } from "./trailing-window.js";
import { RETURN_SPAN_MINUTES } from "./five-minute-return.js";

import type { FiveMinuteReturn } from "./five-minute-return.js";
import { toWireSymbolReturn, toWireVolume } from "./five-minute-return-wire.js";
import { STREAM_SYMBOLS, createMarketStream } from "./market-stream.js";
import { buildMarketOverview, overviewPassOf } from "./market-overview.js";

import type { OverviewPass } from "./market-overview.js";
import { createLatestOverviewPass } from "./latest-overview-pass.js";
// The composite's one producer (Task 5.6.4) — three factors' own answers in,
// one scored outcome out. Nothing is computed there and nothing is computed
// here: `scoreAnomaly` holds the arithmetic, in `packages/shared`, where the
// four clock rules make AC 12's *reads no clock, socket or handle* a lint
// error rather than a reading.
import { compositeAnomaly } from "./market-composite.js";
import { EXCESS_REFERENCE_KIND } from "./excess-move-baseline.js";
import { createExcessBaselineStore } from "./excess-move-baseline-store.js";
import { createExcessBaselineCache } from "./excess-move-baseline-cache.js";
// The ladder's cell, beside the producer because it IS the producer's state:
// the rung is a fact about the sequence of frames this process has sent, not
// about the frame it is building.
import { createSectorLadderRatchet } from "./sector-ladder-ratchet.js";
import { createLastClosesCache } from "./last-closes-cache.js";
import {
  eligibleMoves,
  industryBreadth,
  marketBreadth,
} from "./market-breadth.js";
import { unusualActivity } from "./market-unusual.js";
import {
  UNIVERSE,
  equityTickers,
  indexProxyTickers,
  industryMemberships,
  sectorEtfTickers,
  trackedTickers,
} from "./universe.js";
import { streamLogTo } from "./stream-log.js";
import { ReplayDuringSessionError } from "./replay-stream.js";
import { resolveMarketData } from "./market-data.js";
import { createLiveBarWriter } from "./live-bar-writer.js";
import { createBarAttemptsRepository } from "./bar-attempts.js";
import { createMarketBarsRepository } from "./market-bars.js";
// The baseline's cost, measured by the replica because nothing else can reach
// the deployed store (Task 5.3.2).
import { readBaselineCost } from "./baseline-cost.js";
import {
  BASELINE_FEED,
  createReturnBaselineStore,
} from "./return-baseline-store.js";
import { createReturnBaselineCache } from "./return-baseline-cache.js";
import { createVolumeBaselineCache } from "./volume-baseline-cache.js";
import { createVolumeBaselineStore } from "./volume-baseline-store.js";
import { volumeRateOf } from "./volume-ratio.js";
import { createSessionCompositeCache } from "./session-composite-cache.js";
import { createSessionCompositeStore } from "./session-composite-store.js";
import { createSessionPercentileCache } from "./session-percentile-cache.js";
import { createSessionPercentileStore } from "./session-percentile-store.js";
import { SAMPLE_SPAN_MINUTES } from "./return-baseline.js";

import type {
  BaselineComparison,
  PercentileAnswer,
  ReturnPercentile,
} from "./return-percentile.js";
import { createRelationshipsCache } from "./relationships-cache.js";
import { createReturnCorrelationStore } from "./return-correlation-store.js";
import { createDiagnosticsRoutes } from "./routes/diagnostics.js";
import { createInvestigationRoutes } from "./routes/investigations.js";
import { createMarketDataRoutes } from "./routes/market-data.js";
import { createSecuritiesRoutes } from "./routes/securities.js";
import { createSecurityAnomalyHistoryStore } from "./security-anomaly-history-store.js";
import { createSecuritiesRepository } from "./securities.js";
import { buildServer } from "./server.js";
import { createInvestigationStore } from "./investigation-store.js";
import { createScriptedAgentProvider } from "./scripted-agent-provider.js";
import { createRelatedSecuritiesAnswerer } from "./related-securities.js";
import { createHighlightPeersProducer } from "./workspace-command-pipeline.js";
import { createIndustryMoveSynthesiser } from "./finding-synthesiser.js";
import { toRunnableTool } from "./analytical-tool.js";
import {
  createSecuritySnapshotTool,
  toSecuritySnapshotFinding,
  toWireSecuritySnapshot,
} from "./tool-security-snapshot.js";
import {
  createReturnPercentileTool,
  toReturnPercentileFinding,
  toWireReturnPercentile,
} from "./tool-return-percentile.js";
import {
  createVolumeRatioTool,
  toVolumeRatioFinding,
  toWireVolumeRatio,
} from "./tool-volume-ratio.js";
import {
  createCompareSecuritiesTool,
  toCompareSecuritiesFinding,
  toWireCompareSecurities,
} from "./tool-compare-securities.js";
import {
  createMarketBreadthTool,
  toMarketBreadthFinding,
  toWireMarketBreadthReading,
} from "./tool-market-breadth.js";
import {
  createIndustryBreadthTool,
  toIndustryBreadthFinding,
  toWireIndustryBreadthReading,
} from "./tool-industry-breadth.js";
import {
  createRollingCorrelationTool,
  toRollingCorrelationFinding,
  toWireRollingCorrelation,
} from "./tool-rolling-correlation.js";
import { readPriceAnomaly } from "./price-anomaly.js";
import { readPeerComparison } from "./peer-comparison.js";

import type { PriceAnomalySources } from "./price-anomaly.js";
import type { PeerComparisonSources } from "./peer-comparison.js";

// Declared before the try rather than assigned inside it, because everything
// below the catch needs it and the catch never returns. TypeScript follows
// that: `process.exit()` is typed `never`, so the assignment is definite and
// no `!` is needed.
let config: Config;

try {
  // The .env file, if there is one, before anything reads the environment.
  // Both calls are here rather than inside config.ts's own module body for the
  // same reason: this is the file that is allowed to touch the process.
  loadEnvFile();
  config = loadConfig();
} catch (error) {
  // Fail before the logger exists, so this goes to stderr as a plain line
  // rather than as a Fastify log record. The message names each offending
  // variable and the value it was given; a Node bind error names neither. It
  // can be several lines now — loadConfig() reports every bad key at once
  // rather than the first.
  //
  // The exit lives here and not in config.ts: a configuration module that
  // calls process.exit cannot be tested and cannot be reused.
  process.stderr.write(
    `${error instanceof ConfigError ? error.message : String(error)}\n`,
  );
  process.exit(1);
}

const app = buildServer({
  logLevel: config.logLevel,
  logFormat: config.logFormat,
  corsOrigin: config.corsOrigin,
});

// The pool, created here rather than inside buildServer() (Task 2.1.4).
//
// It is a process resource with a lifecycle — it is opened once, it has to be
// closed inside the drain below, and every test that builds a server would
// otherwise have to supply or fake one. It stayed out of the factory because
// nothing served data; **Task 2.4.2's `/securities` does, and it still stays
// out** — see database.ts's header, where the reversal trigger is restated as a
// condition rather than a story, and routes/securities.ts for why that route is
// registered below rather than inside `buildServer()`.
//
// This opens no socket. `new Pool()` is lazy, so construction cannot fail and
// cannot delay startup, which is why reachability needs the explicit probe
// after listen() below rather than a `try` around this line.
const database = createDatabasePool(config.database, app.log);

// ---------------------------------------------- what this backend knows now
//
// **Constructed whether or not a stream exists**, for the gateway's own reason
// (Task 3.3.2): a deployment with `MARKET_DATA_PROVIDER=none` must be able to
// answer *nothing observed* honestly rather than not answer at all. An empty
// current state is the TRUE answer after a restart (§11.1), not a degraded one.
//
// **Moved here from beside the gateway/stream (Task 7.1.3), ahead of
// `app.listen()` rather than after it.** Every other reader of this object —
// the gateway, the trailing window, the five-minute return — is wired up
// after `listen()` because none of them is a Fastify plugin: the gateway
// attaches to `app.server`'s own `upgrade` event directly, which Fastify's
// "already booted" rule does not cover. The security-snapshot tool is read
// by a genuine `app.register()`ed route (`routes/investigations.ts`), and
// that family of registrations must complete before `listen()` — the same
// constraint `/diagnostics` and `/securities` are already under. Moving the
// object itself, rather than threading a mutable binding through a closure
// the way `marketStream` below does, is safe only because construction here
// has no runtime dependency of its own to wait for.
const currentMarketState = createCurrentMarketState();

// **The latest pass the one producer computed, beside the state it was
// computed from** (Task 7.2.5, ADR 0038's 2026-11-19 amendment).
//
// Here for `currentMarketState`'s own reason, both halves of it: it is a
// sibling of the state rather than a possession of the gateway — which
// decides *when* a browser is told something and must not decide *what* is
// true — and it is constructed ahead of `app.listen()` because
// `get_market_breadth` is read by an `app.register()`ed route and that family
// of registrations must complete first.
//
// It is **not** a cache and **not** a second producer: the join still runs
// exactly where it always did, and this holds its answer so a consumer that
// cannot attach a WebSocket can read one rather than recomputing. A second
// `buildMarketOverview` call site is refused by
// `one-producer-of-the-overview-aggregate`, and recomputing is also the one
// call shape Epic 13's replay has to refuse.
const latestOverviewPass = createLatestOverviewPass();

// The diagnostic surface, and the answer to Story 2.1's fourth open decision
// (Task 2.1.7). `/health` is untouched; see routes/diagnostics.ts for the whole
// argument, and note the ordering that puts this line here rather than inside
// `buildServer()`: the pool takes `app.log`, so the app exists before the pool
// and the pool before the route that reads it.
//
// `app.register()` is synchronous — it queues the plugin and defers loading to
// `ready()`/`listen()` — so registering after the factory has returned and
// before the `listen()` below is registration at the ordinary time, not a late
// one. Verified by the route answering.
//
// The check is **bounded here rather than in the handler**: one query per
// DIAGNOSTIC_CACHE_TTL_MS and one in-flight query whatever the caller count,
// which is what makes a public unauthenticated endpoint safe to point at a
// 35-connection ceiling with no PgBouncer under it.
/**
 * The market stream, once one is started below.
 *
 * **Declared here rather than beside its construction**, because
 * `/diagnostics/feed` is registered above and its closure has to be able to see
 * it. `undefined` until the socket is opened after `listen()`, and `undefined`
 * for ever when the configuration selects `none` — which
 * `readFeedDiagnostic` reports as `null` rather than as a healthy default.
 */
let marketStream: MarketDataStream | undefined;

app.register(
  createDiagnosticsRoutes(
    createCachedDatabaseCheck(database),
    () =>
      // The ledger and not the bars. `bar_coverage` is a few hundred rows however
      // many bars exist; `max(observed_at) group by security_id` is ~345k rows at
      // `1d` and fifty million at `1m`. `store-freshness.ts` carries the argument.
      //
      // **`listTrackedCoverage` and not `listCoverage` since Task 2.8.13**: this
      // reader asks whether the backfill is keeping up with the universe we
      // track **now**, which is `UNIVERSE.md` §12.2's `active` side of the
      // table. `/securities` keeps the unfiltered read, deliberately.
      createMarketBarsRepository(database).listTrackedCoverage(),
    // The second ledger, and the one that tells *the market had nothing* from
    // *we are behind*. Sparse: empty when everything is well.
    () => createBarAttemptsRepository(database).listAttempts(),
    // **What this deployment is CONFIGURED to serve, reported whether or not a
    // stream exists** (Task 3.2.8, ADR 0030 §8). Epic 3 has no stream running in
    // the process yet — Story 3.3 starts one — so `status`, `feed` and
    // `observedAt` are `null` today and the configured `provider` is the half
    // that already means something.
    //
    // **And that half is the half `check-deployed.mjs` needs first**: §7c fails
    // at ANY hour if the deployed feed is `replay`, which is answerable from the
    // configuration alone. The connection half becomes real when Story 3.3
    // registers a stream, and this shape does not change when it does.
    () => readFeedDiagnostic(config, new Date(), marketStream),
    // **The one measurement no machine outside Azure can take** (Task 5.3.2,
    // amended in by Task 5.3.1): what the 60-session baseline read costs on the
    // deployed store, and how many rows of each tape its window holds. The
    // laptop that would otherwise have measured it cannot reach port 5432 at
    // all, and `baseline-cost.ts` carries the owner's ruling that AC 1's
    // *not in a route* governs COMPUTING the baseline rather than measuring it.
    //
    // It never runs the pass, and it is O(one security).
    (symbol) => readBaselineCost(createReturnBaselineStore(database), symbol),
  ),
);

// The first route in this application that serves data (Task 2.4.2), and the
// second registered here rather than inside `buildServer()`. The ordering that
// forces it is the same one: the repository is built over the pool, the pool
// takes `app.log`, so neither can be an argument to the call that creates the
// logger. `routes/securities.ts` carries the whole decision, including the
// three ways out that were rejected and what `server.test.ts` does about the
// route-table walk.
//
// There is deliberately **no bound** on this one, unlike the diagnostic above.
// That check exists to be polled by an operator against a public unauthenticated
// endpoint on a 35-connection ceiling; this is a page load, and a TTL invented
// before Story 2.10 has decided how the client caches would be a second cache
// nobody asked for. Story 2.10's is the layer that gets to want one.
//
// **Amended 2026-09-10 by Task 2.9.8: "it is cached by nothing yet" is no
// longer true, and the conclusion is unchanged.** That route now carries an
// `ETag` and answers a conditional request with a `304`, which saves the ~190 kB
// body and not the four reads behind it — so there is still no server-side
// answer cache here and still no bound on the work. `routes/securities.ts`
// records why the validator was taken and the freshness lifetime was not.
//
// Two repositories since Task 2.8.9, because the response now carries what the
// bar ledger says about each security. Both are built over the same pool and
// neither exports its `Kysely` handle — see `securities.ts`'s header for why
// that arrangement is the one thing here that cannot be repaired later.
app.register(
  createSecuritiesRoutes(
    createSecuritiesRepository(database),
    createMarketBarsRepository(database),
  ),
);

// Which market feed this deployment reads (Task 2.6.7), and the route that
// ends the chrome's hard-coded `DISCONNECTED`.
//
// Registered here rather than in `buildServer()` and it is the one of the three
// that had a choice: `resolveMarketData` reads the frozen configuration and
// constructs a provider, so neither the pool nor `app.log` is in its way. What
// decided it is that the alternative is a required `ServerOptions` field and a
// change to every test that builds a server, to move one registration by one
// file — against one rule that already holds: `/health` needs nothing and lives
// in the factory, a route with a dependency is registered where its dependency
// is constructed.
//
// `resolveMarketData` is called once, here, rather than per request. Under the
// default `MARKET_DATA_PROVIDER=none` it returns no provider at all — absence
// rather than a null object, argued in `market-data.ts` — and the route reports
// that as a `null` feed. `GET /market-data/bars` still serves stored history in
// that deployment: no provider means no live tail, not no data.
//
// **Since Task 2.9.6 this plugin carries `GET /market-data/bars` too, and that
// route does need the pool** — so the choice the note above describes is closed
// by the second route rather than by preference, and the registration stays
// here for the same reason `/securities` does. The repositories are built over
// the same pool as every other reader and neither exports its handle.
app.register(
  createMarketDataRoutes({
    marketData: resolveMarketData(config),
    bars: createMarketBarsRepository(database),
    securities: createSecuritiesRepository(database),
    // **Which securities move together, for `/market-data/relationships`**
    // (Task 6.5.2). The fifth member of ADR 0044's cache family and the first
    // that serves a ROUTE rather than the socket's own callback — so it is
    // awaited and its failures reach a reader as a 503 rather than being
    // swallowed. There is exactly one of it, built over the same pool as every
    // other reader, and it exports no handle.
    //
    // **Not loaded at startup**, which is where it diverges from its four
    // siblings: they are read by a path that cannot await, so the first batch
    // after a deploy would otherwise draw no figure at all. This one is read by
    // a request that can wait for it, and a cold replica's first page load
    // paying one query is a better trade than every replica querying a table
    // nothing may ask about on four of the five routes.
    relationships: createRelationshipsCache({
      store: createReturnCorrelationStore(database),
    }),
    // **One security's own composite score, session by session, for
    // `/market-data/anomaly-history`** (Task 8.7.2) — the read that fills the
    // security page's last placeholder region.
    //
    // **Not cached**, which is where it diverges from `relationships` above:
    // that one serves the same whole-market generation to every visitor, so one
    // read answers every request; this one is keyed on **which security is on
    // screen**, so a cache would be a map of up to 516 answers refreshed on a
    // schedule nothing here has a figure for. The read itself is an
    // `Index Scan Backward` over an existing unique btree on a 184 kB table —
    // the measurement that struck Story 8.7's AC 4 at Gate 1 — so the cache
    // would be buying back a cost nobody has measured as one. The condition for
    // adding one is the first reader of this route that is not one request per
    // security page.
    anomalyHistory: createSecurityAnomalyHistoryStore(database),
  }),
);

// Story 7.1's engine, behind its own route pair (Task 7.1.3). Registered
// here — needing `currentMarketState`, the same reason `/securities` is
// registered here rather than in `buildServer()` — and `createInvestigation
// Routes` returns `{ plugin, closeStreams }` rather than a plain
// `FastifyPluginCallback`, because an open SSE connection is a resource this
// process has to be able to end on its own at shutdown; see
// `registerInvestigationStreamCloser` and `shutdown()` below.
//
// The investigation store and the scripted provider are both long-lived for
// the process, not per-request — `investigation-store.ts`'s own 200-entry cap
// is a process-lifetime bound. `now: () => new Date()` is the one place that
// reads the real clock: `scripted-agent-provider.ts` takes it as a required
// dependency rather than reading `Date.now()` itself, precisely so this is
// the only line that can.
//
// Each tool is wired through `toRunnableTool` so the provider never learns
// any tool's own `Input`/`Output` shape — `buildInput` takes the
// investigation's first (and, today, only) subject symbol, and each tool's
// own `toWire…` is what a `TOOL_CALL_COMPLETED` event's `outcome` carries.
const investigationStore = createInvestigationStore();

/**
 * **The topology layout this process answers about, built once** (Task 7.4.1).
 *
 * `buildTopologyGraph`/`buildTopologyLayout` are pure and total over `UNIVERSE`
 * — typechecked data compiled into this process — so the 516-node layout cannot
 * change while the process runs and is not work to repeat per investigation.
 *
 * It is a **memoised function** rather than a module-level constant so the
 * ~516-node wedge-and-spiral layout is not computed on a process that serves
 * HTTP and never runs an investigation — Task 4.8.11's lesson about paying for
 * an answer nobody asked for. **It is not a claim that this module is cheap to
 * load**, which the first draft of this comment said and was wrong about:
 * `createRelatedSecuritiesAnswerer` two declarations below builds its own
 * membership graph eagerly at module scope, and this file is the server's
 * entrypoint, so nothing that is not already starting a server evaluates
 * either. The laziness buys the layout pass specifically, which is the more
 * expensive of the two.
 *
 * The membership graph is deliberately NOT shared with
 * `createRelatedSecuritiesAnswerer`'s own: that one merges the measured edges
 * per call and this one must stay weight-blind and filter-blind, which is ADR
 * 0048 Decision 3 and the reason the server's placements and the browser's
 * agree at all. Two builds of a pure function over one input are byte-identical
 * — which is the whole guarantee — so this is a second *evaluation*, never a
 * second home for a fact.
 */
const topologyLayout = (() => {
  let held: ReturnType<typeof buildTopologyLayout> | undefined;
  return () => {
    held ??= buildTopologyLayout(buildTopologyGraph(UNIVERSE));
    return held;
  };
})();

/**
 * **`get_related_securities`, and its own `RelationshipsCache`** (Task 7.4.1).
 *
 * A **second, independent** instance beside `/market-data/relationships`' own,
 * which is `index.ts`'s established convention for ADR 0044's cache family:
 * one instance per consumer, each over the same pool, none exporting a handle.
 * Sharing the route's would couple an investigation's answer to whether a
 * browser had asked for the relationships graph recently — two consumers with
 * different cadences and different failure obligations (that one answers a
 * reader with a 503; this one refuses a step).
 */
const relatedSecurities = createRelatedSecuritiesAnswerer({
  securities: UNIVERSE,
  relationships: createRelationshipsCache({
    store: createReturnCorrelationStore(database),
  }),
});

const investigationProvider = createScriptedAgentProvider({
  store: investigationStore,
  now: () => new Date(),
  // **Invariant 2's one producer, V1** (Task 7.4.1, ADR 0051): the highlight
  // that follows the peer-comparison step, matched on that tool's own name
  // rather than on its position in the pipeline. The permission stage's
  // capability set is `ORCHESTRATOR_CAPABILITY` by default — read there rather
  // than spelled here, so Epic 10's producer arrives as a second capability
  // beside it rather than as a widening of this one.
  workspaceCommands: [
    createHighlightPeersProducer({
      related: relatedSecurities,
      layout: topologyLayout,
    }),
  ],
  // **The one composed claim, asked once after the pipeline** (Task 8.6.3) —
  // the subject's own move set against its industry group's breadth, which is
  // this epic's exit criterion. Its only input beyond the findings is the same
  // curated membership map the industry-breadth step counts over, reached
  // through a lambda for `createIndustryBreadthTool`'s own reason: nothing is
  // read until a run actually reaches the end of its pipeline, which is long
  // after this module finished evaluating.
  synthesis: createIndustryMoveSynthesiser(
    (symbol) => industryMembersOf.get(symbol)?.industry,
  ),
  // **Where a producer's own failure is reported**, so a highlight path that
  // could not read the correlation generation degrades locally and visibly
  // rather than silently. `bind` because Fastify's logger methods read `this`.
  warn: app.log.warn.bind(app.log),
});

/**
 * **The investigation's own subject, as every tool's `buildInput` needs it.**
 *
 * One home since Task 7.2.2, because the pipeline has more than one tool and
 * a copy of this per tool is a second place to decide what an empty subject
 * list means.
 *
 * Thrown rather than refused: every investigation this route creates is
 * minted with exactly one subject, so reaching this is a programmer error
 * rather than a market condition — and a tool refusal is this product's
 * vocabulary for an HONEST absence, which this is neither. Task 7.2.1's
 * `finally` is what keeps a throw from stranding the run.
 */
const theSubjectSymbol = (subjectSymbols: readonly Ticker[]): Ticker => {
  const [symbol] = subjectSymbols;
  if (symbol === undefined) {
    throw new Error(
      "an investigation's subjectSymbols must carry at least one symbol",
    );
  }
  return symbol;
};

/**
 * **The fund this product means by *the market*, with one home** (Task
 * 7.2.6).
 *
 * Story 7.2's Gate 1 resolved the epic's *compare market* step as a
 * correlation against the broad-market proxy, and `SPY` is the first of
 * `PRODUCT_SPEC.md` §6's four. It is written once, here, because
 * `calculate_rolling_correlation` is a general pair tool by design — a
 * second spelling of this would be a second answer to *compared against
 * what*, on a figure whose whole meaning is which pair it was taken over.
 */
const BROAD_MARKET_SYMBOL = toTicker("SPY");

const investigationTools = [
  toRunnableTool(
    createSecuritySnapshotTool(currentMarketState),
    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),
    toWireSecuritySnapshot,
    toSecuritySnapshotFinding,
  ),
  // **Story 7.2's first of five — the price-anomaly step** (Task 7.2.2). The
  // sources are the same two reads `symbolReturn` makes a few hundred lines
  // below, through the one shared producer, so the investigation and the
  // market-stream frame cannot disagree about this security's percentile.
  // The lambdas are what let this sit here, above `trailingWindows` and
  // `baselines`' own declarations: nothing is read until a tool actually
  // runs, which is long after this module finished evaluating.
  toRunnableTool(
    createReturnPercentileTool({
      windowOf: (symbol) => trailingWindows.read(symbol),
      baselineOf: (symbol, asOf) =>
        baselines.baselineAsOf(marketDateAt(asOf)).get(symbol),
      grid: { spanMinutes: SAMPLE_SPAN_MINUTES, feed: BASELINE_FEED },
    }),
    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),
    toWireReturnPercentile,
    toReturnPercentileFinding,
  ),
  // **Story 7.2's second of five — the volume-anomaly step** (Task 7.2.3),
  // in the order `EPIC.md` names: price anomaly, volume anomaly, peer
  // comparison, market breadth, correlation. It takes no sources at all,
  // because `volumeFactorAnswer()` takes no argument: there is no stored
  // distribution of this quantity for any security, so there is nothing to
  // read and the step completes by refusing honestly on every machine.
  toRunnableTool(
    createVolumeRatioTool(),
    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),
    toWireVolumeRatio,
    toVolumeRatioFinding,
  ),
  // **Story 7.2's third of five — the peer-comparison step** (Task 7.2.4),
  // described on the checklist as `Compare against sector benchmark`. The
  // sources are the same three reads `symbolReturn` makes through the one
  // shared producer (`peer-comparison.ts`), so the investigation and the
  // market-stream frame's own composite cannot disagree about which fund
  // this security is differenced against, nor about the instant both legs
  // were read at. The `Input` is `{ symbol }` alone — the benchmark is
  // `excessMoveReference`'s to decide, never an argument.
  toRunnableTool(
    createCompareSecuritiesTool({
      referenceOf: (symbol) => excessReferenceOf.get(symbol),
      windowOf: (symbol) => trailingWindows.read(symbol),
      baselineOf: (symbol, asOf) =>
        excessBaselines.baselineAsOf(marketDateAt(asOf)).get(symbol),
      grid: { spanMinutes: SAMPLE_SPAN_MINUTES, feed: BASELINE_FEED },
    }),
    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),
    toWireCompareSecurities,
    toCompareSecuritiesFinding,
  ),
  // **Story 7.2's fourth of five — the market-breadth step** (Task 7.2.5),
  // and the only tool in the pipeline whose subject is not the investigated
  // security at all. `buildInput` is `() => ({})` rather than a symbol:
  // breadth is a group fact over the whole tracked universe, and the input
  // type carrying no ticker is what makes AC 5's *never a verdict on the
  // investigated security* structural rather than a convention.
  //
  // The source is the holder two hundred lines above — the latest pass the
  // one producer computed — so this step's figure and `/`'s own
  // `Market breadth` region are the same number from the same pass at the
  // same instant, never two homes for one fact.
  toRunnableTool(
    createMarketBreadthTool(latestOverviewPass.read),
    () => ({}),
    toWireMarketBreadthReading,
    toMarketBreadthFinding,
  ),
  // **Story 8.6's industry-breadth step** (Task 8.6.1) — the seventh tool, and
  // **inserted here rather than appended** on purpose: two populations of one
  // quantity read as siblings only when they are adjacent, which is what tells
  // a reader of a seven-row checklist what the difference between these two
  // rows is. Appending it would have put the market-wide count and the
  // group-scoped one either side of a correlation against `SPY`.
  //
  // Both sources arrive as arguments. The pass is the same holder the row
  // above reads, so the two counts are a subset and a superset of ONE
  // eligibility pass rather than two answers at two instants; the membership
  // map is the curated file's, resolved once a thousand lines below and
  // reached through a lambda for the same reason `excessReferenceOf` is.
  //
  // `buildInput` carries the subject's ticker — unlike the row above, whose
  // input carries none — because the subject **scopes the population**. The
  // guarantee Story 7.2's AC 5 holds there by an absent input is held here by
  // an absent output instead: `IndustryBreadthReading` declares no symbol, no
  // score, no rank and no band.
  toRunnableTool(
    createIndustryBreadthTool(latestOverviewPass.read, (symbol) =>
      industryMembersOf.get(symbol),
    ),
    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),
    toWireIndustryBreadthReading,
    toIndustryBreadthFinding,
  ),
  // **Story 7.2's fifth of five — the compare-market step** (Task 7.2.6), and
  // the only tool in the pipeline that reads a database.
  //
  // `buildInput` is where `SPY` is resolved, and that is the decision rather
  // than a convenience: the tool is a general **pair** function so Epic 10's
  // `get_related_securities`-driven comparisons reuse it unchanged, and
  // *which fund this product calls the broad market* is a product decision
  // with exactly one home — here, beside the wiring, rather than inside a
  // tool where a reader asking "compared against what?" would have to go
  // looking. It is `indexProxyTickers()`' own first entry by
  // `PRODUCT_SPEC.md` §6's order, spelled out because a positional read of
  // that list would move the market reference the day somebody reorders §6.
  toRunnableTool(
    createRollingCorrelationTool(createReturnBaselineStore(database)),
    (subjectSymbols) => ({
      symbol: theSubjectSymbol(subjectSymbols),
      against: BROAD_MARKET_SYMBOL,
    }),
    toWireRollingCorrelation,
    toRollingCorrelationFinding,
  ),
];
const investigationRoutes = createInvestigationRoutes({
  store: investigationStore,
  provider: investigationProvider,
  tools: investigationTools,
  // The SSE route hijacks its reply, which bypasses `registerCors`'s own
  // hook exactly as it bypasses the `onRequest` hook that sets the
  // correlation-id header — see `routes/investigations.ts`'s own comment
  // beside where this is written back onto the hijacked response by hand.
  corsOrigin: config.corsOrigin,
});
app.register(investigationRoutes.plugin);
// `registerInvestigationStreamCloser` itself is declared further down,
// beside `closeInvestigationStreams` — calling it here would be a
// reference to a `let` binding before its own declaration runs. The call
// is placed immediately after that declaration instead, a few hundred
// lines below; `investigationRoutes` is already in scope by then.

// Signal handling lives here rather than in buildServer(), because it is a
// property of this process, not of the application. A factory that installs
// process-wide handlers is a surprise for anything building two instances,
// which Story 1.9's tests will.

// Five seconds. Two constraints, and this sits inside both.
//
// Above: Docker's `stop` grace period is 10s and Kubernetes'
// terminationGracePeriodSeconds is 30s, so a 5s drain finishes well before
// either orchestrator escalates to SIGKILL. Story 1.11 picks the orchestrator
// and may lower this; it should not need to raise it.
//
// Below: Task 1.2.2 established that `node --watch` sends SIGTERM and then
// waits for the child *indefinitely* — there is no supervisor timeout for this
// to sit inside, so this is the only thing standing between a bug in the
// handler and a dev loop that stops restarting. Every drained second is added
// to every save, and 5s is short enough to read as "something is wrong" rather
// than as a slow rebuild.
//
// Nothing this server serves takes measurable time, so in practice the drain
// is milliseconds and the ceiling never fires. It exists for the request that
// never finishes.
const SHUTDOWN_TIMEOUT_MS = 5000;

let shuttingDown = false;

/**
 * How the market socket is closed on the way out (Task 3.2.5).
 *
 * **A registered closer rather than a module-level stream handle**, because
 * `index.ts` is the process: whatever opens the socket registers how to shut
 * it, and this file stays the only thing that decides *when*.
 *
 * `LIVE-DATA.md` §12.2 is why it exists at all. The socket's lifecycle is the
 * process's — opened at boot, never scheduled — and the closing half is the
 * load-bearing one:
 *
 * | The stopping process | The overlap lasts | Because |
 * | --- | --- | --- |
 * | Closes its socket on `SIGTERM` | **<= 5 s** | Bounded by `SHUTDOWN_TIMEOUT_MS` |
 * | Dies without closing | **Unbounded, up to hours** | §6.4 measured a half-open socket surviving **4 h 21 min** |
 *
 * The free plan allows **one** connection and §8.2 measured that **the
 * incumbent wins** — so a rolling deploy has the outgoing replica holding the
 * only permitted connection while the incoming one is refused `406`. **The
 * close is not politeness; it is what bounds the outage.**
 */
let closeMarketStream: (() => void) | undefined;

/**
 * How the browser gateway is closed (Task 3.3.2).
 *
 * Separate from the stream's closer because they close **different things in a
 * decided order**: the gateway says goodbye to browsers and stops accepting
 * them; the stream hangs up on Alpaca. Doing the gateway first means a browser
 * is told the feed is going away by a process that still has a feed, rather
 * than inferring it from a socket that vanished.
 */
let closeMarketGateway: (() => Promise<void>) | undefined;

export function registerMarketGatewayCloser(close: () => Promise<void>): void {
  closeMarketGateway = close;
}

export function registerMarketStreamCloser(close: () => void): void {
  closeMarketStream = close;
}

/**
 * How every open investigation SSE stream is ended (Task 7.1.3).
 *
 * A third closer rather than a widening of either above, because it closes a
 * **different kind of thing**: the gateway and the stream are each one
 * long-lived upstream connection with its own closer called once; this one
 * ends however many open, hijacked HTTP responses `routes/investigations.ts`
 * is currently holding, which is zero most of the time and unbounded in
 * principle. `reply.hijack()` takes a response out of Fastify's own
 * connection bookkeeping (`http-compression.ts` records the same mechanism
 * from the compression plugin's side), so nothing else here would ever end
 * one — `app.close()`'s drain would otherwise wait on it for as long as the
 * client stays attached, which is indefinite. **Corrected 2026-11-18 (Task
 * 7.2.1): this used to read "for a stream with no keepalive in this story"
 * — the stream now has one, and the conclusion is unchanged and if anything
 * stronger, because a keepalive is a reason a client stays attached rather
 * than a reason it stops.** The keepalive's own timer is `unref`'d, so it
 * is never itself the thing holding the drain open.
 */
let closeInvestigationStreams: (() => void) | undefined;

export function registerInvestigationStreamCloser(close: () => void): void {
  closeInvestigationStreams = close;
}

// The call itself, deferred to here from beside `app.register
// (investigationRoutes.plugin)` far above — this is the first point after
// this function's own declaration where a `let` reference is valid rather
// than a `ReferenceError` thrown at module load. `investigationRoutes`
// stays in scope from its own `const`.
registerInvestigationStreamCloser(investigationRoutes.closeStreams);

async function shutdown(signal: NodeJS.Signals): Promise<never> {
  // A second signal means "I meant it" — the conventional Ctrl-C behaviour.
  // Exit immediately and non-zero, because work in flight was dropped and a
  // zero exit would claim otherwise.
  if (shuttingDown) {
    app.log.warn(
      { signal },
      "second signal during shutdown, exiting immediately",
    );
    process.exit(1);
  }
  shuttingDown = true;

  app.log.info({ signal }, "signal received, shutting down");

  // Not unref'd. An unref'd timer would let the process exit before the
  // ceiling fires if the only thing keeping the loop alive were itself
  // unref'd; every path below clears it, so holding the loop open costs
  // nothing.
  const ceiling = setTimeout(() => {
    app.log.error(
      { signal, timeoutMs: SHUTDOWN_TIMEOUT_MS },
      "shutdown timed out, forcing exit",
    );
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  // **The browser gateway closes BEFORE the drain, and that ordering is a
  // measurement rather than a preference** (Task 3.3.2).
  //
  // §12.2 says a shutdown owes a connected browser a `feed` message saying the
  // feed is going away and **then** a close — and a message can only be sent
  // down a socket that is still alive. It was placed after `app.close()`
  // first, and **the browser received nothing at all**: no goodbye, no close,
  // just a socket that stopped. Measured against the built server.
  //
  // The cause is Fastify rather than Node. A bare `server.close()` does **not**
  // destroy an upgraded socket — probed directly, it leaves `readyState` at
  // `OPEN` and does not even resolve while one is attached — but `app.close()`
  // resolves, so Fastify is forcing those connections shut. By the time a
  // closer placed after it ran, there was nothing left to speak to.
  //
  // So: goodbye first, while the process is entirely alive, and the drain
  // afterwards has fewer connections to wait for.
  try {
    await closeMarketGateway?.();
    app.log.debug("market gateway closed");
  } catch (error) {
    app.log.warn({ err: error }, "error while closing the market gateway");
  }

  // **Ahead of `app.close()`, for the reason stated beside the registrar
  // above**: a hijacked SSE response is invisible to Fastify's own close,
  // so an open stream has to be ended here or `app.close()`'s drain waits
  // on it for as long as the client stays attached. Synchronous — ending a
  // handful of local responses costs nothing worth awaiting — and inside a
  // `try` for the same reason every closer here is: a stream that throws on
  // end is already gone.
  try {
    closeInvestigationStreams?.();
    app.log.debug("investigation streams closed");
  } catch (error) {
    app.log.warn({ err: error }, "error while closing investigation streams");
  }

  try {
    // Fastify's own close stops the listener and drains in-flight requests.
    // Idle keep-alive connections do not delay it: measured against this
    // server, close() resolved in under a millisecond with an idle keep-alive
    // socket open. That is Node's doing, not Fastify's — see server.ts.
    await app.close();
  } catch (error) {
    clearTimeout(ceiling);
    app.log.error(error, "error while shutting down");
    process.exit(1);
  }

  // Marks the point the HTTP side finished draining, and it exists because a
  // test needed it rather than because a reader does — see the `debug` record
  // below for the general argument. **Without this line the ordering the next
  // paragraph is about cannot be asserted at all**: a pool closed before
  // `app.close()` still sits between `signal received` and `shutdown complete`,
  // so a test written against those two bounds passes on the broken order.
  // Measured, by writing the test that way first and then making the break: it
  // stayed green. Two records bounding the step are what make the position
  // observable.
  app.log.debug("http drained");

  // **The market socket closes here — ahead of the pool and inside the
  // ceiling**, which is where `LIVE-DATA.md` §12.2 puts it.
  //
  // Synchronous, and inside a `try`, on purpose. `ws`'s `close()` starts a
  // handshake rather than finishing one, and §8.5 measured what finishing
  // costs: **~240 ms** against a live socket and **~30 s** against one already
  // dead. Awaiting it would let a corpse consume six times the whole shutdown
  // ceiling — so the request is what bounds the outage, and the ceiling above
  // covers the rest. A socket that throws on close is already gone.
  //
  // **What a connected browser is owed — a `feed` message saying the feed is
  // going away, then a close (§12.2) — is NOT here**, and that is a scope line
  // rather than an omission: no browser can reach this feed until Story 3.3
  // builds the fan-out. That story owns the message.
  try {
    closeMarketStream?.();
    // Beside the step it marks, for the reason the records below give: a marker
    // that does not travel with its step is not a marker.
    app.log.debug("market stream closed");
  } catch (error) {
    app.log.warn({ err: error }, "error while closing the market stream");
  }

  // The pool closes **after** `app.close()` has resolved, and the ordering is
  // the decision rather than an implementation detail: `app.close()` stops the
  // listener and drains requests that are still in flight, and a pool closed
  // before that would pull the connections out from under them. The failure
  // that produces does not look like an error — it looks like a request that
  // returned a 500 during a shutdown, which is the hardest kind to attribute.
  //
  // It is inside the ceiling on purpose too. `pool.end()` waits for checked-out
  // clients to be released, so a route holding one is a slow shutdown, and the
  // 5-second timer above is what turns that into a level-50 record naming the
  // timeout rather than a process that never leaves. Measured on this server
  // with an idle pool: `end()` resolves in well under a millisecond, so the
  // drain's recorded ~100 ms signal-to-exit is unmoved.
  try {
    await closeDatabasePool(database);

    // Emitted **here**, immediately after the close it describes, rather than
    // beside `shutdown complete` below — and that placement is the assertion
    // working rather than a formatting choice. The record was originally a
    // separate statement further down, and moving the close to the wrong side
    // of `app.close()` left the record where it was, so the ordering test
    // stayed green against the broken order. A marker that does not travel with
    // the step it marks is not a marker. See the two `debug` records' shared
    // note below.
    app.log.debug("database pool closed");
  } catch (error) {
    // Not fatal, and not an early return. The HTTP side has already drained
    // cleanly at this point, so a pool that will not close is a resource
    // problem in a process that is about to stop existing — worth a record, not
    // worth turning a clean exit 0 into a 1 and telling an orchestrator that
    // requests were dropped when none were.
    app.log.warn({ err: error }, "error while closing the database pool");
  }

  // The two `debug` records above are the first this application has ever
  // emitted below `info`, and they are there for a reason rather than for
  // symmetry. Task 1.7.1 recorded that `LOG_LEVEL=debug` "currently shows
  // nothing `info` does not — the variable is real and its lower half is
  // empty"; this fills it, and what it buys is that the **ordering** of the
  // drain becomes assertable from outside the process. The pair matters rather
  // than either line: `http drained` and `database pool closed` bracket the
  // pool's close, and each sits immediately beside the step it marks, so a
  // close moved to the wrong side of `app.close()` takes its record with it and
  // the order changes. At `info` both cost nothing and print nothing.

  clearTimeout(ceiling);
  app.log.info("shutdown complete");
  process.exit(0);
}

// `void`: the handler returns a promise that nothing can await, and the
// signature is `Promise<never>` because every path ends in process.exit.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    void shutdown(signal);
  });
}

// Crashes: what escapes the request lifecycle entirely (Task 1.7.5).
//
// These are not "the server had an error" — Task 1.7.4 owns that, and an error
// thrown inside a route never reaches here at all: the error handler catches
// it, answers an `ApiError` and writes a level-50 record carrying the stack
// under that request's `reqId`. What reaches here is what has no request to
// belong to — a timer, a stray promise, a callback in a library — and by the
// time it does, the process is not the program it was.
//
// The baseline this replaces is not silence, which is worth being precise
// about. Node 24 already prints a stack for both events and exits 1. What it
// does not do is put that stack in the **log stream**: it goes to stderr as
// raw text with no level, no timestamp, no pid and nothing an aggregator can
// index, while every other record this process writes goes to stdout as JSON.
// A deployment collecting stdout loses the crash and keeps everything else.
// Measured on both events; the two are also indistinguishable from each other
// on stderr, which the `event` field below fixes.
function crash(
  event: "uncaughtException" | "unhandledRejection",
  error: unknown,
): void {
  // The one deliberate exception to LOG_LEVEL in this application, and it is
  // stated as one rather than left to be discovered.
  //
  // Task 1.7.1 admitted `silent` on purpose, for Story 1.9's test runner, and
  // `warn` and above already make a healthy server completely silent. Without
  // this line, `LOG_LEVEL=silent` would give a process that dies leaving
  // **nothing at all** — not even the stack on stderr, because these handlers
  // are what replaced Node's default behaviour. That is strictly worse than
  // the failure this task exists to fix.
  //
  // The rule, in two clauses: **ordinary traffic obeys the level; the process
  // dying does not.** Task 1.7.4 is the other half — it logs a 4xx at `info`
  // precisely so a server answering 404s stays silent at `warn`.
  //
  // Mutating the level rather than writing our own stderr line keeps one
  // rendering of a log record: same serialisers, same format, and `pretty`
  // still pretty. Measured from `silent` and from `warn`, in both formats.
  //
  // Restored immediately afterwards, and that is not tidiness — the mutation
  // is otherwise permanent for the rest of the process's life. On the
  // `shuttingDown` path below, the drain carries on logging after this
  // returns, and a level left at `fatal` swallows its `shutdown complete` and
  // (worse) the ceiling's level-50 `shutdown timed out, forcing exit`. Both
  // observed: the first version of this function lost `shutdown complete` from
  // a crash-during-drain run. The exception is exactly one record wide.
  const previousLevel = app.log.level;
  app.log.level = "fatal";

  // `err` unnormalised. A rejection's reason need not be an `Error`, and pino
  // renders a bare string as `"err":"…"` rather than failing — verified.
  // Wrapping it in `new Error(String(reason))` would manufacture a stack
  // pointing at this file, which is a worse lie than having none.
  app.log.fatal({ err: error, event }, "process crashed, exiting");

  app.log.level = previousLevel;

  // A crash during a shutdown does not start a second one. The drain owns the
  // `shuttingDown` flag and the 5-second ceiling above; returning here leaves
  // both intact, and the ceiling is what guarantees this path still reaches
  // `process.exit()` — the property `node --watch` depends on, since it waits
  // for the child indefinitely.
  if (shuttingDown) {
    return;
  }

  // No drain. `app.close()` on a process whose state is by definition unknown
  // is a second failure stacked on the one being reported, and it would serve
  // in-flight requests from a program that has already proved it is not the
  // program you thought. So in-flight requests are dropped deliberately: a
  // client mid-request gets a reset connection rather than an `ApiError`,
  // which is the one hole in the shape Task 1.7.4 made universal.
  //
  // Exit 1, like every other failure path here — bad configuration, failed
  // listen, shutdown timeout, second signal. A distinct code would say nothing
  // the record above does not, and no orchestrator exists yet to want one.
  process.exit(1);
}

// Both events, treated the same. An `uncaughtException` leaves the process in
// an unknown state by definition, so continuing is not an option; a rejection
// is arguably softer, but two behaviours is two things to remember and Node's
// own default already treats them alike. What would change this is a rejection
// source that is known-benign and frequent — and the answer to that is to
// handle it where it is thrown, not to weaken this.
process.on("uncaughtException", (error) => {
  crash("uncaughtException", error);
});
process.on("unhandledRejection", (reason) => {
  crash("unhandledRejection", reason);
});

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  // Deliberately *not* routed through the shutdown path above. A failed listen
  // has no socket bound and no requests in flight, so close() would drain
  // nothing; worse, it would run Fastify's onClose hooks against a server that
  // never started, which is a second failure mode stacked on top of the one
  // being reported. Verified that the log line survives the immediate exit:
  // starting a second server on a busy port prints the EADDRINUSE record
  // before the process leaves, so there is no buffered-output problem to fix.
  app.log.error(error, "server failed to start");
  process.exit(1);
}

// Is the database reachable? Asked once, after the server is already listening,
// and **the answer never stops this process** (Task 2.1.4).
//
// The order matters and was chosen rather than inherited. Probing before
// `listen()` would put a network round trip — up to CONNECT_TIMEOUT_MS of it —
// in front of the socket being bound, so a slow or absent database would delay
// the moment `/health` starts answering, which is what the platform's startup
// probe is waiting for. Probing after means the server is serving before the
// question is even asked, and the report arrives in the log a few milliseconds
// later.
//
// It is `await`ed rather than floated, so the startup log ends in a known state
// and `index.process.test.ts` can assert on what was written without waiting on
// a line. A closed port answers in ~3 ms; only a socket that accepts and never
// answers takes the full deadline, and that case is exactly what
// CONNECT_TIMEOUT_MS exists for.
//
// **A failure here is a `warn`, not an `error`, and not an exit.** Three
// reasons, in order of weight. A process that exits because Postgres is down is
// a crash-loop on a platform whose liveness probe restarts the replica — and
// Task 2.1.1 recorded that a Burstable server can make itself unreachable by
// exhausting its CPU credits, so this is a state the database can enter on its
// own under Story 2.8's backfill. `pnpm verify` and `test:process` both run
// with nothing listening, and that property is older than this task. And the
// level is `warn` because this server is still healthy by `/health`'s own
// definition: `error` is what Task 1.7.4 reserves for a failure this server
// produced, and the repository's standing property is that at `warn` and above
// a healthy server is silent — a database that is down is the first thing worth
// breaking that silence for without claiming the server itself failed.
const ping = await pingDatabase(database);

if (ping.ok) {
  app.log.info(
    {
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      auth: config.database.auth,
      ssl: config.database.ssl,
      ms: Math.round(ping.ms * 100) / 100,
    },
    "database reachable",
  );
} else {
  // The address is logged and the credential is not — there is no field here
  // that could carry one, which is the shape `apiError()` uses on the wire.
  // `pg` was measured not to put the password into its own error messages
  // either, on a refused connection and on a rejected authentication; Task
  // 2.1.6 re-takes that against an Entra token, which is a different code path
  // and a much worse thing to leak.
  app.log.warn(
    {
      err: ping.error,
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      auth: config.database.auth,
      ssl: config.database.ssl,
    },
    "database unreachable, continuing without it",
  );
}

// ---------------------------------------------------------------- the feed
//
// **The market stream, started after the server is listening** (Task 3.2.9,
// `LIVE-DATA.md` §12.2: the socket's lifecycle is the process's).
//
// After `listen()` for the same reason the database ping is: a socket dialled
// before the port is bound puts a network round trip in front of the moment
// `/health` starts answering, which is what the platform's startup probe waits
// for. Nothing here blocks the server from serving.
//
// **A failure to start is not a failure to run, except once — and the exception
// is the interesting half.** `createMarketStream` throws for a replay refused
// during a session (ADR 0030 §7f), because a developer who left
// `MARKET_DATA_PROVIDER=replay` in their `.env` must find out rather than
// quietly build against a recording. Everything else is caught here: §8.4
// measured that a refused Alpaca socket stays OPEN and that every error is a
// FRAME rather than a closure, and §8.2 that `406 connection limit exceeded`
// happens on EVERY deploy by design. A process that exited on a refused socket
// would fail to start on every rollout — and `deploy.yml` fails a rollout whose
// container restarted, so it would turn a routine overlap into a failed
// release.
try {
  marketStream = createMarketStream(config, {
    bars: createMarketBarsRepository(database),
    // **The eleven events finally reach production** (Task 3.11.3). Until
    // 2026-09-25 nothing passed an `onLog`, so `createAlpacaStream` fell back
    // to its `noop` — which is why a dead feed ran for about forty hours unseen
    // from 2026-09-19 and why nobody can say what recovered it.
    //
    // `app.log` rather than a logger of our own: the correlation-id logger is
    // already the one thing that reaches the platform, and a second sink would
    // be a second place to look.
    onLog: streamLogTo(app.log),
  });
} catch (error) {
  if (error instanceof ReplayDuringSessionError) {
    // The one case that stops the process, and it stops it LOUDLY. Exit 1 like
    // every other refusal here; the message names the guard and the ADR.
    app.log.fatal(
      { err: error },
      "refusing to start a replay during a session",
    );
    process.exit(1);
  }
  throw error;
}

// ------------------------------------------------------ the recent past, too
//
// **A SIBLING of the object above, not a widening of it** (Task 5.2.1, the
// owner's Gate 1 decision 2, with `market-overview.ts`'s precedent behind it).
// `currentMarketState` is latest-only by Story 3.5's measured decision, and a
// 5-minute return needs the bar from five minutes ago — so something in this
// process has to hold it.
//
// **Constructed whether or not a stream exists**, for the same reason the state
// above is: an empty window is the TRUE answer after a restart, and
// `observed 0 of 5` is a figure's legitimate value rather than a degraded one.
// Gate 1 decision 3 is that there is deliberately **no store-backed fill** at
// cold start.
const trailingWindows = createTrailingWindow();

// ------------------------------------------------------------- the gateway
//
// **Registered whether or not a stream exists** (Task 3.3.2), and that is the
// decision rather than an oversight: a browser connecting to a deployment with
// `MARKET_DATA_PROVIDER=none` must receive an honest `snapshot` saying *nothing
// observed, no feed* rather than a refused upgrade. A refused connection is
// indistinguishable from a broken one, which is the ambiguity §11.2 exists to
// remove — and §36 forbids a surface that collapses rather than degrading.
//
// **It is registered BEFORE the subscription since Task 3.5.2**, because the
// subscription now feeds it. The alternative — subscribe first and reach the
// gateway through a mutable reference filled in later — is precisely the shape
// that put the deployed backend into `CrashLoopBackOff` for two days on
// 2026-09-19: *a mutable reference driven by callbacks bound to a previous
// instance of the thing it points at*. Ordering the construction is free;
// late-binding a callback target is not.
//
// **The snapshot is the current market state since Task 3.5.4**, which deletes
// the largest undesigned visual event in the product: before it, every page
// load rendered `LAST SESSION CLOSE` and then — up to a minute later — the
// identity block changed all three of its lines at once.
//
// §11.1's omission semantics are what keep this honest AND small: an entry
// exists only for a security actually **observed**, so a freshly restarted
// process sends almost nothing and `{}` stays the TRUE answer rather than a
// degraded one. *Present but empty* is unspellable at the source.
// ------------------------------------------------------- the aggregate seam
//
// **Where an aggregate over the universe is computed** (Story 4.2, Task
// 4.1.1's decision 1): once, here, beside the map it reads — never per page
// and never in a browser. `PRODUCT_SPEC.md` §5.1 is the reason it cannot be
// the browser's: every number a user sees comes from deterministic backend
// code, and §17's analytical tools are backend tools, so Epic 5's scores
// could not live there either.
//
// **The closes are cached and the observations are not**, which is the whole
// shape of the seam: `currentMarketState` is written by the socket and read
// synchronously, and the denominator is a 518-row database read that changes
// once a night. `last-closes-cache.ts` holds the second so the producer below
// can be called from inside the socket's own callback without an `await`.
const lastCloses = createLastClosesCache({
  bars: createMarketBarsRepository(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

/**
 * **The one call site of `buildMarketOverview` in shipped backend code**, held
 * there by `one-producer-of-the-overview-aggregate`.
 *
 * `new Date()` is read **here** rather than inside the builder, which is the
 * module's own temporal rule: it takes `asOf` as an argument, reads no clock,
 * and is therefore already replay-ready. Under a replay this line is the one
 * that changes.
 */
const sectorLadder = createSectorLadderRatchet();

// **The two symbol sets, resolved once.** Both are derived from `UNIVERSE` by
// `kind`, so they are constant for the life of the process, and the membership
// set below is what splits one call's answer into two sections.
const proxySymbols = indexProxyTickers();
const sectorSymbols = sectorEtfTickers();
const isSectorSymbol = new Set<string>(sectorSymbols);

/**
 * **What the join is asked about, and which of its answers is the proxy
 * strip's — written as one pair because they are one decision** (Task 4.4.1).
 *
 * Until 2026-10-07 the proxy section was taken as
 * `!isSectorSymbol.has(entry.symbol)`, and the two lines lived twelve apart.
 * That is a **negative** membership test over a list somebody is about to
 * widen: Story 4.4's breadth count needs the join to see the 503 equities, and
 * against a negative split **every non-sector security lands in `figures`** —
 * hundreds of cells in a strip designed for four, a ~56 KB frame, and
 * `market-proxies.ts`' five folds (`newest`, `sharedBasis`,
 * `sharedClosingSession`) computing over 507 entries. No compile error, no
 * failing test, and every number on screen individually correct.
 *
 * So both sections are positive membership now, and the two statements are
 * adjacent so that widening the first without reading the second takes an
 * effort. `pnpm break the-proxy-section-is-taken-negatively` performs exactly
 * that edit.
 *
 * **And it was widened, on 2026-10-07 by Task 4.4.4: the join now sees all
 * 518.** Breadth is the first consumer that needs the whole universe, and
 * every one of the three sections below names its own set — the four proxies,
 * the eleven benchmarks, and the 503 equities the count is taken over. The
 * flood the paragraph above predicted is now a **live** tripwire rather than a
 * latent one: `overview-frame-sections.spec.ts` asserts, on a frame off this
 * product's own server, that `figures` carries exactly four, and with the
 * negation restored it carries **507** (measured by `pnpm break
 * a-section-is-handed-the-join-whole`).
 *
 * `trackedTickers()` is `active` only, which is `UNIVERSE.md` §12.2's rule for
 * a computation over *the market we track now* — the same side of it
 * `STREAM_SYMBOLS` and `current-market-state.ts` are on, and the reason no
 * literal count appears anywhere here.
 */
const overviewSymbols = trackedTickers();
const isProxySymbol = new Set<string>(proxySymbols);
const isEquitySymbol = new Set<string>(equityTickers());

/**
 * **The producer the gateway is given — one pass over the market, which is the
 * frame plus the per-symbol figures it was built from** (Task 5.6.4).
 *
 * It was `(): WireMarketOverview` until 2026-10-23 and the join below is
 * **unchanged**: `overviewSymbols` is `trackedTickers()`, so this call already
 * computed every security's entry and the three `filter`s below already threw
 * ~501 of them away. What the pass adds is a way for the one consumer that
 * needs two of those figures — the excess-move factor, which **differences**
 * them — to reach them without a second join and therefore without a second
 * `asOf`. No new arithmetic and no new cost; see `OverviewPass`.
 */
const marketOverview = (): OverviewPass => {
  const asOf = new Date();
  const marketOpen = isMarketOpen(asOf);

  // **One call, for two sections** —
  // `one-producer-of-the-overview-aggregate` permits exactly one, and the
  // reason is Task 4.1.1's decision 1 rather than tidiness: the aggregate is
  // computed once where `currentMarketState` already lives, and a second call
  // beside this one is the shape the real regression takes.
  const entries = buildMarketOverview({
    symbols: overviewSymbols,
    observations: currentMarketState.all(),
    closesAsOf: lastCloses.closesAsOf,
    asOf,
  });

  // **Split by POSITIVE membership, never by a slice and never by a negation.**
  // A fifth index proxy — or a twelfth sector, which `SECTOR_ETFS` makes a
  // compile error to add without its fund — would silently shift a boundary
  // written as `entries.slice(4)`, and the symptom is a sector ETF in the proxy
  // strip with every number on it correct.
  //
  // And *not a sector* is not a definition of *a proxy*: it is a definition of
  // *everything else*, which is the whole universe the moment the join is
  // widened. Each section names the set it is about; only breadth reads the
  // answer whole. See `overviewSymbols` above for what that cost before it was
  // repaired.
  // **The 503 companies, and nothing that holds them** — the owner's Gate 1
  // decision for Story 4.4, and a POSITIVE membership test for the reason the
  // two sections below are: *not a fund* is a definition of everything else.
  // A count over all 518 includes `SPY` and the eleven sector SPDRs **beside
  // their own constituents**, which makes this region and `Market proxies`
  // non-independent — in a one-sided market all fifteen fall the same way —
  // and shifts the figure by up to ~2.9 points with every number on screen
  // individually correct. `breadth-is-counted-over-the-equities-alone` holds
  // both halves of this: the binding names the set, and the section names the
  // binding.
  const equities = entries.filter((entry) => isEquitySymbol.has(entry.symbol));

  // **One eligibility pass over that set, consumed twice** (Task 4.5.4) —
  // *who has a measurable move, on which basis*. `Market breadth` tallies it
  // and `Movers` ranks it, so the count and the ranked list beside it are not
  // two filters that agree: they are one array. A second call to this is the
  // real regression — `topMovers(eligibleMoves(entries, …))` typechecks, runs,
  // and produces five plausible rows over the wrong population with a
  // denominator that disagrees with the region above it.
  // `breadth-is-counted-over-the-equities-alone` permits exactly one.
  const eligible = eligibleMoves(equities, { asOf, marketOpen });

  // **A SECOND PASS PLUS AN INTERSECTION, downstream of the one above** (Task
  // 5.4.2) — never a split of it. `Unusual activity`'s predicate is narrower
  // than breadth's, not different: heard from inside the same cutoff, **and**
  // holding two bars exactly the span apart, **and** holding a comparable
  // baseline. So it is handed the pass's answer and reads it; the array
  // `marketBreadth` tallies and `topMovers` ranks is byte-identical whether
  // this line is here or not, which `market-unusual.test.ts` asserts on the
  // **producer** because the wire cannot see a defect in one.
  //
  // **The generation is resolved once, not 501 times.** `baselineAsOf` is also
  // the cache's refresh trigger, so asking it per security would evaluate a
  // refresh condition 501 times per applied batch.
  const generation = baselines.baselineAsOf(marketDateAt(asOf));

  // **The last completed session's ranking, resolved once** (Task 5.4.5) —
  // `generation`'s shape for `generation`'s reason: asking the cache is also
  // what triggers its refresh. It is read by the producer **only** on the
  // session basis, and asked for unconditionally because a condition here
  // would be a second copy of the basis decision, which `eligibleMoves` has
  // already taken.
  const lastSession = sessionRankings.rankingAsOf(marketDateAt(asOf));

  // **The stored composite ranking, resolved once** — `lastSession`'s shape for
  // `lastSession`'s reason: asking the cache is also what triggers its refresh.
  const lastComposite = sessionComposites.rankingAsOf(marketDateAt(asOf));

  // **The excess-move generation, resolved once per batch rather than 501
  // times** — `generation`'s own argument over the second of the two tables a
  // composite reads.
  const excessGeneration = excessBaselines.baselineAsOf(marketDateAt(asOf));

  // **Recorded by being returned** (Task 7.2.5) — the producer's own `return`
  // IS the write, so there is no way to compute a pass this process then does
  // not hold. `one-writer-of-the-latest-overview-pass` counts write sites
  // rather than files: the regression it guards is a second `recordPass(` added
  // beside this one, which would make *the latest pass* mean two things.
  return latestOverviewPass.recordPass(
    overviewPassOf(
      {
        proxies: entries.filter((entry) => isProxySymbol.has(entry.symbol)),
        sectors: entries.filter((entry) => isSectorSymbol.has(entry.symbol)),
        breadth: marketBreadth(eligible),
        movers: eligible,
        // **A SECOND PASS PLUS AN INTERSECTION, downstream of the one above**
        // (Task 5.4.2) — never a split of it. `Unusual activity`'s predicate is
        // narrower than breadth's, not different: heard from inside the same
        // cutoff, **and** holding two bars exactly the span apart, **and** holding
        // a comparable baseline. So it is handed the pass's answer and reads it;
        // the array `marketBreadth` tallies and `topMovers` ranks is
        // byte-identical whether this section is here or not, which
        // `market-unusual.test.ts` asserts on the **producer** because the wire
        // cannot see a defect in one.
        //
        // **Written here rather than bound above, because a section that is passed
        // by shorthand is a section `each-overview-section-names-its-own-set`
        // cannot read at all** — there is no value beside the name. That check
        // walks this property's whole object since Task 5.4.2 and requires it to
        // name the one pass.
        unusual: unusualActivity({
          moves: eligible,
          windowOf: trailingWindows.read,
          baselineOf: (symbol) => generation.get(symbol),
          // Both read from the producers that own them rather than spelled, which
          // is `symbolReturn`'s own pairing one screen over: the stride belongs to
          // the sampler and the tape to the store's own `where`.
          grid: { spanMinutes: SAMPLE_SPAN_MINUTES, feed: BASELINE_FEED },
          asOf,
          // **Which fund each security's excess move is differenced against**, from
          // the one shared resolver `symbolReturn` reads — so the ranked region and
          // the security page cannot disagree about a benchmark.
          referenceOf: (symbol) => excessReferenceOf.get(symbol),
          // **The excess factor's own generation, resolved once** — `generation`'s
          // shape and its reason: `baselineAsOf` is also the cache's refresh
          // trigger, and 501 evaluations of a refresh condition per applied batch
          // is a cost nothing asked for.
          excessBaselineOf: (symbol) => excessGeneration.get(symbol),
          // **The out-of-hours answer, and it is READ rather than held** (Task
          // 5.4.5): one row per security per session written by `pnpm baselines`,
          // so a restarted replica — which is every merge — draws the last
          // session's ranking instead of an empty region. `undefined` is a store
          // with no session written, which is CI's permanent state.
          ...(lastSession === undefined ? {} : { sessionRanking: lastSession }),
          // **The stored COMPOSITE, beside the stored percentile and never instead
          // of it** (Task 5.6.7). The composite rows carry the score and the
          // factor answers; the percentile rows carry the signed closing move the
          // direction glyph needs and the `eligible` count the footer states.
          // `0017` §2 keys both tables on the same session's close for exactly
          // this, and the producer refuses to mix two sessions' halves.
          ...(lastComposite === undefined
            ? {}
            : { compositeRanking: lastComposite }),
        }),
        // **The join's whole answer, beside the three selections taken out of
        // it** (Task 4.8.12) — the frame's `observedAt` is folded from this and
        // not from the sections, because breadth and the movers are computed over
        // 503 equities whose own instants never travel. A fold over `figures`
        // would date the screen by its four proxies and would be **silent** on a
        // frame whose proxies are stored while five hundred equities are live.
        entries,
        sectorLadderStep: (ranked) => sectorLadder.stepFor(ranked, asOf),
        asOf,
      },
      // **How a group's breadth is counted, injected rather than imported by
      // the pass's own module** (Task 8.6.1, amended at review) —
      // `closesAsOf`, `sectorLadderStep` and `referenceOf` above are the same
      // idiom at the same seam. `index.ts` is already a permitted home for
      // every counting name, so naming it here costs
      // `breadth-is-counted-over-the-equities-alone` no exemption at all; an
      // import inside `market-overview.ts` would have cost it one, and would
      // have been the repository's first value-import cycle.
      industryBreadth,
    ),
  );
};

// **Loaded at startup, and it does not block the server** (Task 4.2.4). A
// deployment whose database is unreachable still serves — the paragraph above
// `pingDatabase` argues that at length — and an overview with no closes is a
// live price with no measurable move, which is an honest partial answer
// rather than a failure. The refresh condition lives in the cache.
void lastCloses.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      { securities: lastCloses.size() },
      "last closes loaded for the market overview",
    );
  },
  (error: unknown) => {
    app.log.warn({ err: error }, "last closes could not be loaded");
  },
);

/**
 * **The 60-session return baseline, held in memory** (Task 5.3.3, ADR 0044).
 *
 * `lastCloses`' shape and `lastCloses`' reason, one row of this file up: a
 * derived aggregate that changes once a night, read by a path that must not
 * `await`, because {@link symbolReturn} is called from inside the socket's own
 * callback. The cache owns the refresh condition and never throws; what this
 * line owns is that there is exactly one of it.
 */
const baselines = createReturnBaselineCache({
  store: createReturnBaselineStore(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

// **Loaded at startup, and it does not block the server** — `lastCloses`'
// argument unchanged. A replica with no generation stored draws every figure
// with no percentile beside it, which is an honest partial answer rather than
// a failure, and is CI's permanent state.
void baselines.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      { securities: baselines.size(), through: baselines.heldThrough() },
      "return baselines loaded for the price percentile",
    );
  },
  (error: unknown) => {
    app.log.warn({ err: error }, "return baselines could not be loaded");
  },
);

/**
 * **The 60-session volume baseline, held in memory** (Task 5.5.4, ADR 0044).
 *
 * `baselines`' shape and `baselines`' reason, one row of this file up — and one
 * thing of its own worth knowing: **on every machine without a provider this
 * cache is empty for ever**, because the nightly pass writes no row for a
 * security with no `iex` bar in the window. That is Gate 1 decision 1's
 * accepted outcome, and it is why the volume band's shipped state everywhere
 * today is `no-same-tape-baseline` rather than a figure.
 */
const volumeBaselines = createVolumeBaselineCache({
  store: createVolumeBaselineStore(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

// **Loaded at startup, and it does not block the server** — `baselines`'
// argument unchanged.
void volumeBaselines.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      {
        securities: volumeBaselines.size(),
        through: volumeBaselines.heldThrough(),
      },
      "volume baselines loaded for the volume multiple",
    );
  },
  (error: unknown) => {
    app.log.warn({ err: error }, "volume baselines could not be loaded");
  },
);

/**
 * **The last completed session's ranking, held in memory** (Task 5.4.5, ADR
 * 0044).
 *
 * `baselines`' shape and `baselines`' reason, one row of this file up: a
 * derived aggregate that changes once a night, read by the overview join, which
 * runs inside the socket's own callback and must not `await`. The cache owns
 * the refresh condition and never throws; what this line owns is that there is
 * exactly one of it.
 */
const sessionRankings = createSessionPercentileCache({
  store: createSessionPercentileStore(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

// **Loaded at startup, and it does not block the server** — `baselines`'
// argument unchanged. A replica with no session stored draws the region's own
// honest-nothing sentence out of hours, which is an honest partial answer
// rather than a failure, and is CI's permanent state.
void sessionRankings.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      {
        securities: sessionRankings.size(),
        through: sessionRankings.heldThrough(),
      },
      "session ranking loaded for unusual activity",
    );
  },
  (error: unknown) => {
    app.log.warn({ err: error }, "session ranking could not be loaded");
  },
);

/**
 * **The 60-session excess-move baseline, held in memory** (Task 5.6.4, ADR
 * 0044) — the **fourth** of these.
 *
 * `baselines`' shape and `baselines`' reason: a derived aggregate that changes
 * once a night, read by a path that must not `await`, because
 * {@link symbolReturn} is called from inside the socket's own callback. The
 * cache owns the refresh condition and never throws; what this line owns is
 * that there is exactly one of it.
 *
 * **Its store's read is pinned to one reference form** — `0016`'s key carries
 * the reference, and the cache is keyed on the ticker, which is sound only
 * because of that pin. The reader's half is in `excess-move-factor.ts`.
 */
const excessBaselines = createExcessBaselineCache({
  store: createExcessBaselineStore(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

// **Loaded at startup, and it does not block the server** — `baselines`'
// argument unchanged. A replica with no generation stored refuses this factor
// for every security with `0 of 2,500 excess moves`, which is an honest
// partial answer rather than a failure, and is CI's permanent state.
void excessBaselines.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      {
        securities: excessBaselines.size(),
        through: excessBaselines.heldThrough(),
        reference: EXCESS_REFERENCE_KIND,
      },
      "excess-move baselines loaded for the relative-move factor",
    );
  },
  (error: unknown) => {
    app.log.warn({ err: error }, "excess-move baselines could not be loaded");
  },
);

/**
 * **The last completed session's composite ranking, held in memory** (Task
 * 5.6.7) — the reader `0017` was written for, and the first thing that reads
 * `session_composite_scores`.
 *
 * `sessionRankings`' shape beside it and its reason, with one addition that is
 * this cache's own: its read is a **mint per row** rather than a parse —
 * `scoreAnomaly` is applied to each row's three stored factor answers and the
 * stored `score`, `band` and `max` are read only to be disagreed with (`0017`
 * §5). So the fifteen-minute refresh floor is doing more work here than in its
 * three siblings, and the cache holds the ranking rather than a map because the
 * region's footer and its ten rows are one answer.
 *
 * **Loaded at startup off the hot path, like the four beside it**, because the
 * overview join runs inside the socket's own callback where an unhandled
 * rejection is a crashed process — so the serving read is synchronous and
 * never throws.
 */
const sessionComposites = createSessionCompositeCache({
  store: createSessionCompositeStore(database),
  warn: (fields, message) => {
    app.log.warn(fields, message);
  },
});

void sessionComposites.load(marketDateAt(new Date())).then(
  () => {
    app.log.info(
      {
        securities: sessionComposites.size(),
        through: sessionComposites.heldThrough(),
      },
      "session composite scores loaded for the unusual-activity ranking",
    );
  },
  (error: unknown) => {
    app.log.warn(
      { err: error },
      "session composite scores could not be loaded",
    );
  },
);

/**
 * **What this gateway answers about a focus it does not track** — nothing
 * observed, nothing to divide, and no explanation.
 *
 * Nothing was observed, so there is nothing observed to carry beside the word
 * (Task 5.2.4) — and nothing to divide, which the volume half says in its own
 * vocabulary rather than borrowing this one's. The score is `null` for ADR
 * 0029's reason: an explanation listing three refusals about a security this
 * process does not track is a fully-formed claim about nothing.
 */
const NOTHING_FOR_AN_UNTRACKED_FOCUS: SymbolFigures = {
  return: { measured: false, refusal: "nothing-observed", seen: null },
  volume: {
    measured: false,
    refusal: "no-bar-in-bucket",
    sampleCount: 0,
    observed: 0,
    spanMinutes: RETURN_SPAN_MINUTES,
  },
  score: null,
};

/**
 * **Which fund each tracked security is differenced against, resolved once for
 * the life of the process** (Task 5.6.4).
 *
 * `compute-baselines.ts`' arrangement and its argument: `kind` and `sector` are
 * **curated** facts, `pnpm universe` converges the store on this file, and
 * `deploy.yml` loads it before either half of the code rolls — so the universe
 * is the right source for *which benchmark*, and the resolver is
 * `excessMoveReference`, which the drawn region reads too. A second branch here
 * would be a security scored against the wrong fund on one surface only.
 *
 * It is a `Map` rather than a scan because `symbolReturn` asks per batch.
 */
const excessReferenceOf = new Map<string, ExcessMoveReference>(
  UNIVERSE.map((security) => [security.symbol, excessMoveReference(security)]),
);

/**
 * **Which active equities share each security's GICS industry group, resolved
 * once for the life of the process** (Task 8.6.1).
 *
 * {@link excessReferenceOf}'s shape and its argument, one curated fact over:
 * `industry` is curated, `pnpm universe` converges the store on this file, and
 * `deploy.yml` loads it before either half of the code rolls — so the universe
 * is the right source for *who is in this group*, and a second derivation
 * would be a count over a different population on one surface only.
 *
 * A `Map` rather than a scan because `get_industry_breadth` asks per press,
 * and the member sets are **shared** between every member of one group rather
 * than copied per security — which is also what makes the pass's own memo,
 * keyed on the group's name, hit for two subjects in one industry.
 */
const industryMembersOf = industryMemberships();

/**
 * **What the `return` frame says about the percentile, in the one shape
 * `toWireSymbolReturn` takes** — a rank, the refusal and its two numbers, or
 * nothing at all.
 *
 * Named rather than nested in the `return` below, and the three answers are
 * three different claims: a refused **figure** has nothing to rank so it
 * carries no comparison (the member does not exist on that arm); a refused
 * **baseline** carries its word and its counts; and a malformed distribution
 * carries nothing, because the database forbids one and there is no honest
 * sentence for a row this pass did not write.
 */
const percentileAnswerFor = (
  figure: FiveMinuteReturn,
  comparison: BaselineComparison,
  percentile: ReturnPercentile | undefined,
): PercentileAnswer | undefined => {
  if (!figure.measured) return undefined;
  if (!comparison.ranked) return comparison;
  return percentile === undefined ? undefined : { ranked: true, percentile };
};

/**
 * **Where the price-anomaly reading's two halves come from** (Task 7.2.2).
 *
 * The same object `calculate_return_percentile` is built with a few hundred
 * lines above, so the investigation step and the market-stream `return` frame
 * read one window and one baseline generation rather than two.
 *
 * **Both grid values are read from the producers rather than spelled**: the
 * stride belongs to the sampler and the tape to the store's own `where`, so
 * the sentence a reader sees cannot drift from what was counted. And the
 * baseline read takes `asOf` rather than closing over a clock —
 * `baselineAsOf` is also the cache's own refresh trigger, which the 15-minute
 * floor bounds, and under Epic 13's replay the instant is a past one.
 */
const priceAnomalySources: PriceAnomalySources = {
  windowOf: (symbol) => trailingWindows.read(symbol),
  baselineOf: (symbol, asOf) =>
    baselines.baselineAsOf(marketDateAt(asOf)).get(symbol),
  grid: { spanMinutes: SAMPLE_SPAN_MINUTES, feed: BASELINE_FEED },
};

/**
 * **Where the peer comparison's three reads come from** (Task 7.2.4).
 *
 * The same object `compare_securities` is built with a few hundred lines
 * above, so the investigation step and the market-stream frame's composite
 * read one pair of windows, one reference resolver and one excess-move
 * generation rather than two of each.
 *
 * `referenceOf` is the one shared resolver's answer, already resolved once
 * for the life of the process — never a second branch on `kind`/`sector`,
 * which would be a security scored against the wrong fund on one surface
 * only.
 */
const peerComparisonSources: PeerComparisonSources = {
  referenceOf: (symbol) => excessReferenceOf.get(symbol),
  windowOf: (symbol) => trailingWindows.read(symbol),
  baselineOf: (symbol, asOf) =>
    excessBaselines.baselineAsOf(marketDateAt(asOf)).get(symbol),
  grid: { spanMinutes: SAMPLE_SPAN_MINUTES, feed: BASELINE_FEED },
};

/**
 * **One security's 5-minute return, for the browser whose screen is about it**
 * (Task 5.2.3).
 *
 * The producer the gateway is given, and it is three lines because every
 * decision in it was taken elsewhere: the window holds the bars
 * (`trailing-window.ts`), the pure function picks the endpoints and refuses
 * (`five-minute-return.ts`), and the mapper carries the answer to the wire.
 * **Nothing here computes anything** — this is the wiring site, which is why
 * invariant 1's *the figure comes from deterministic code* has one home for
 * this figure rather than a second copy in a transport.
 *
 * **Synchronous, with no `await` and no I/O**, which is AC 7 held by there
 * being nothing to await: the gateway calls this from inside
 * `publishObservations`, which runs in the socket's own callback, where an
 * unhandled rejection is a crashed process. Gate 1 decision 3 — no
 * store-backed fill — is what keeps it that way.
 *
 * **`asOf` is read HERE and never travels onto the frame.** It selects the
 * newer endpoint and nothing else; the instants a reader is shown are the two
 * bars' own `startsAt`, so AC 5 — *it dates the observation, never the
 * computation* — is a property of what the frame carries rather than of a
 * renderer's discipline.
 *
 * **A focus that is not a ticker is answered rather than thrown on.** The
 * string came off a socket, `toTicker` throws on anything that is not one, and
 * a throw here would reach the socket's callback. `nothing-observed` is also
 * the literally true answer: nothing has been observed for a symbol that
 * cannot exist.
 */
const symbolReturn = (symbol: string): SymbolFigures => {
  // **A focus this process does not track is answered rather than thrown on.**
  // The string came off a socket; `toTicker` throws on anything that is not a
  // ticker and a throw here would reach the socket's callback.
  // `nothing-observed` is also the literally true answer — nothing has been
  // observed for a security we do not subscribe to — and the two halves say it
  // in their own vocabularies rather than borrowing each other's.
  //
  // **Widened from `!isTicker` by Task 5.6.4**, because the excess factor needs
  // this security's **benchmark**, which only the curated universe can resolve:
  // a well-formed ticker we do not describe has no resolvable reference at all.
  // `compute-baselines.ts` takes the same side of the same question for the
  // same reason — *we could not reach it*, which a universe load repairs,
  // rather than *the question does not arise*, which nothing repairs.
  //
  // **The score is `null` rather than an unscored outcome**, which is ADR
  // 0029's defer rule: an explanation listing three refusals about a security
  // this process does not track is a fully-formed claim about nothing.
  if (!isTicker(symbol)) return NOTHING_FOR_AN_UNTRACKED_FOCUS;

  const asOf = new Date();

  // **The move and its ranking, from the ONE shared producer** (Task 7.2.2).
  // `price-anomaly.ts` holds the four calls this site used to make inline —
  // the window read, `fiveMinuteReturn`, the baseline read and its narrowing,
  // and `returnPercentileOf` — because `calculate_return_percentile` needs
  // the identical assembly and a second copy of it is two homes for one
  // figure. Every judgement in it is still the owning module's; what moved is
  // the ORDER of the calls, and nothing else.
  const { figure, comparison, percentile } = readPriceAnomaly(
    priceAnomalySources,
    symbol,
    asOf,
  );

  // **The relative move, from the ONE shared producer** (Task 7.2.4).
  // `peer-comparison.ts` holds the four calls this site used to make inline —
  // the reference resolution, the benchmark's own window read, the
  // generation read and `excessMoveFactor` — because `compare_securities`
  // needs the identical assembly and a second copy of it is two homes for
  // one comparison. **Both legs are still read at one instant**, which is
  // what `one-instant-for-a-subject-and-its-benchmark` holds; what moved is
  // the file the pair sits in, and the pair is still one argument list.
  //
  // A focus the curated universe does not describe is answered here rather
  // than inside the producer: membership is a universe question, and the
  // score is `null` for ADR 0029's reason — an explanation listing three
  // refusals about a security this process does not track is a fully-formed
  // claim about nothing.
  const relative = readPeerComparison(peerComparisonSources, symbol, asOf);
  if (!relative.described) return NOTHING_FOR_AN_UNTRACKED_FOCUS;

  // **The volume multiple, from the SAME walk** (Task 5.5.4). It is computed
  // whatever the return did, because the two refuse independently: a window
  // with no bar exactly five minutes back has no return and may hold all five
  // minutes of volume. `volumeRateOf` is pure and takes the figure and the
  // row, so this site assembles rather than decides.
  //
  // **It is the domain answer rather than the wire one since Task 5.6.4**, and
  // the mapping has moved to the one `return` below: the composite's producer
  // is handed what `volumeRateOf` said, never a re-read of what was encoded.
  const volume = volumeRateOf(
    figure,
    volumeBaselines.baselineAsOf(marketDateAt(asOf)).get(symbol),
  );

  // **The composite, at the one site that holds all three factors** (Task
  // 5.6.4). Nothing is computed here: `market-composite.ts` translates each
  // factor's own vocabulary into the scorer's, and `scoreAnomaly` holds every
  // arithmetic in the score.
  //
  // The relative-move factor differences two returns over the SAME FIVE
  // MINUTES (repaired 2026-10-26, and the reason the producer above reads
  // both legs in one argument list): it shipped differencing two
  // `WireOverviewFigure`s — a session-to-date move either side of the
  // operator — against `0016`'s distribution of **five-minute** excesses, so
  // it contributed its full 35 of 100 for most of the universe and grew
  // through the session. `excess-move-factor.ts` carries the measurement.
  const score = compositeAnomaly({
    price: { figure, comparison, percentile },
    excess: relative.factor,
  });

  return {
    return: toWireSymbolReturn(
      figure,
      percentileAnswerFor(figure, comparison, percentile),
    ),
    volume: toWireVolume(volume),
    // **The named mapper, field by field** — ADR 0031 at a type the
    // serialiser's own `WireFields` mechanism cannot protect, because
    // `AnomalyScore` carries a symbol-keyed brand and `Object.keys` skips it.
    score: toWireAnomalyScore(score),
  };
};

const gateway = registerMarketGateway(app, {
  snapshot: () => snapshotOf(currentMarketState),
  overview: marketOverview,
  // **The holder's READ, never its `record`** (Task 7.2.5). The gateway kept
  // its own `lastBroadcastPass` until this task; it now reads the one the
  // producer writes, so there is one answer to *what was last computed* and
  // the gateway is back to deciding only *when* a browser is told it.
  latestOverviewPass: latestOverviewPass.read,
  symbolReturn,
  feedState: () => {
    const state = readFeedState(config, new Date(), marketStream);
    // `null` — no stream configured — reads as `disconnected` on the wire,
    // because the browser's vocabulary has three words and *not configured* is
    // not one of them. The `feed: null` beside it is what says which of the two
    // it is, and the chrome renders that distinction (Story 3.3's own grid).
    return { ...state, status: state.status ?? "disconnected" };
  },
});

registerMarketGatewayCloser(() => gateway.close());

app.log.info(
  { path: MARKET_STREAM_PATH },
  "market gateway listening for browsers",
);

// ------------------------------------------------- the ONE stream subscriber
//
// **One subscription, owned by the process** (Task 3.5.2). There were two
// until then — this one, discarding every observation, and a second inside
// `market-gateway.ts` that broadcast the raw batch. Two subscribers over one
// socket is not merely untidy: they held **different policies**, because the
// current market state drops a revision for a minute already passed so the
// latest observation never walks backwards, and the gateway's raw broadcast
// did not. They disagreed about what had happened, and nothing said which was
// authoritative.
if (marketStream === undefined) {
  // `none`, the default. Serves nothing, says so, and does not pretend the
  // absence is a failure — `PROVIDER.md` §5.3's rule that invented prices must
  // never be reachable by forgetting to configure something.
  app.log.info(
    { provider: config.marketDataProvider },
    "no market stream configured",
  );
} else {
  const stream = marketStream;

  // **The store's half of the live session** (Story 3.8, Task 3.8.3). It takes
  // its own repository handle rather than sharing the read path's, which is
  // `market-bars.ts`'s seam rule: a caller depends on the questions it can ask
  // and never on a handle.
  const liveBarWriter = createLiveBarWriter({
    bars: createMarketBarsRepository(database),
    warn: (fields, message) => {
      app.log.warn(fields, message);
    },
  });

  const unsubscribe = stream.subscribe(STREAM_SYMBOLS, {
    // **The state writes first, and the gateway publishes what it applied.**
    //
    // Broadcasting `observations` rather than the return value would restore
    // exactly the divergence this task exists to remove — the browser would
    // receive a superseded revision that this process had just rejected, and
    // Story 3.4's arrival mark fires on observation *content*, so the stale
    // correction would both move the number and mark it as news.
    //
    // Single-sourced **by construction rather than by agreement**: there is no
    // path from the socket to a browser that does not pass through the state.
    onObservations: (observations) => {
      const observed = currentMarketState.observe(observations);

      // **The trailing window, and all three of these are load-bearing**
      // (Task 5.2.1).
      //
      // **`observed.applied` rather than `observations` or `observed.tracked`.**
      // `applied` is the list the state above has already dropped every
      // superseded bar from, so the never-walk-backwards rule is **inherited
      // here rather than re-implemented**. A window fed `tracked` would
      // receive revisions for minutes already passed and would have to make
      // that judgement a second time — two policies over one stream, which is
      // exactly the defect Task 3.5.2 removed.
      //
      // **BEFORE `publishObservations`, and this is not stylistic.** That
      // method returns early when `clients.size === 0`. A window written after
      // it would be **empty on every deployment with nobody watching**, and
      // whether this product can answer *what was NVDA's move over the last
      // five minutes* would depend on whether somebody else happened to have a
      // tab open.
      //
      // **Synchronous — no `await`, no promise, no I/O.** AC 7 is satisfied by
      // there being nothing to await rather than by a `.catch()`: this callback
      // belongs to the socket, and an unhandled rejection here takes the
      // process down on a liveness-probed platform. Contrast the store write
      // below, which has I/O and therefore has both nets.
      trailingWindows.record(observed.applied);

      gateway.publishObservations(observed.applied);

      // **And then the store — after the broadcast, never before it, and from
      // the OTHER list since Task 3.8.7.** Story 3.8's writer turns these into
      // rows in `market_bars`, so a page reloaded mid-session reads today from
      // the store rather than rebuilding from the socket (`LIVE-SESSION.md`).
      //
      // **`tracked` rather than `applied`, and the difference is one case.**
      // A revision for a minute already passed is not news — the state drops
      // it, correctly, because applying it would walk the latest observation
      // backwards and every reader would watch the price jump. It is still
      // **true**, and §14.1 measured 35.3% of revisions changing the close.
      // The store is the only place it can land, and Story 3.5's close said
      // that in as many words: without this, stored history is permanently
      // and knowably wrong for a fraction of bars and nothing ever reports it.
      //
      // **What this costs is a guarantee narrowed rather than withdrawn.**
      // The store and every browser still agree about the *latest* observation
      // of each security — `applied` is still the only thing broadcast — and
      // they now deliberately differ about *past* minutes, where the store is
      // right. That is the product's own model rather than a compromise: a
      // live surface reports what is news, and the record reports what was
      // true.
      //
      // **`void` rather than `await`, and the rejection handled rather than
      // hoped away.** This callback belongs to the socket: awaiting a database
      // round trip here would hold up every browser's price for the length of
      // it, and an unhandled rejection would take the process down on a
      // liveness-probed platform. The writer catches per security already;
      // this is the second net, for the failure that is the pool rather than
      // the series.
      void liveBarWriter.store(observed.tracked).then(
        (report) => {
          if (report.inserted + report.corrected > 0) {
            app.log.debug(
              {
                securities: report.securities,
                inserted: report.inserted,
                corrected: report.corrected,
                unchanged: report.unchanged,
                pending: report.pending,
                elapsedMs: report.elapsedMs,
              },
              "live bars stored",
            );
          }
        },
        (error: unknown) => {
          app.log.warn({ err: error }, "live bar write failed");
        },
      );
    },
    onConnectionChange: (connection) => {
      app.log.debug(
        { phase: connection.phase, symbols: connection.subscribedSymbols },
        "market stream connection changed",
      );
      gateway.publishFeedState();
    },
  });

  // **The closer the shutdown sequence has been waiting for since Task 3.2.5.**
  // Until that line, `index.ts` called a registered closer that nothing ever
  // registered — the deliberate `SIGTERM` close was dead code, and its process
  // test passed because it asserts the shutdown path REACHES the close, which
  // it did, with nothing behind it.
  //
  // **It is now the only unsubscribe in the process.** The gateway no longer
  // holds one, so the decided order in `shutdown()` — gateway first, then the
  // stream — is a statement about two different things rather than a race
  // between two handles on the same socket.
  registerMarketStreamCloser(unsubscribe);

  app.log.info(
    { provider: stream.id, feed: stream.feed, symbols: STREAM_SYMBOLS.length },
    "market stream started",
  );
}
