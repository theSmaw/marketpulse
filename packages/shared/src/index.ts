// The public surface of @marketpulse/shared. Consumers import from the package
// root only; deep imports into ./dist are not part of the contract.
//
// Note the `.js` extension on a `.ts` file. That is not a mistake: `nodenext`
// resolution requires the extension of the *emitted* file, and omitting it is a
// hard error (TS2835). Every relative import in this package looks like this.
export { isTicker, toTicker } from "./ticker.js";
export type { Ticker } from "./ticker.js";

// Market vocabulary shared with the interface. These are names, not values:
// the colours that present them live in apps/frontend and deliberately do not
// come from here — nothing about colour is domain knowledge.
export { ANOMALY_BANDS } from "./anomaly.js";
export type { AnomalyBand } from "./anomaly.js";
// The return baseline's vocabulary (Task 5.3.2): the depth of the window, the
// size of the breakpoint grid, the split ceiling and the one refusal word. The
// computation is the backend's; these are the numbers that must not be spelled
// twice, and `0013_return_baselines.sql` names this module as their home.
export {
  BASELINE_BREAKPOINT_COUNT,
  BASELINE_LOOKBACK_SESSIONS,
  BASELINE_MINIMUM_SAMPLE,
  PERCENTILE_REFUSALS,
  RETURN_BASELINE_REFUSALS,
  SPLIT_DISCONTINUITY_RATIO,
} from "./return-baseline.js";
export type {
  PercentileRefusal,
  ReturnBaselineRefusal,
} from "./return-baseline.js";
// The pairwise return correlation's vocabulary AND its arithmetic (Task
// 6.5.1) — the first derived quantity in this product that is about two
// securities. The arithmetic is here rather than in the backend because a
// correlation is a pure function of two series and needs no calendar, no grid
// and no handle; what is deliberately NOT here is the top-N selection, which
// is a property of a drawn surface and lives beside the pass.
export {
  CORRELATION_CONFIDENCE_Z,
  CORRELATION_LOOKBACK_SESSIONS,
  CORRELATION_MINIMUM_OVERLAP,
  CORRELATION_REFUSALS,
  correlationIsSignificant,
  pearsonCorrelation,
} from "./return-correlation.js";
export type {
  CorrelationOutcome,
  CorrelationRefusal,
  ReturnSeries,
} from "./return-correlation.js";
// The volume factor's vocabulary (Task 5.5.4). Six words, one list, because a
// producer picks one and a browser prints a sentence for it — and no two of
// them are the same sentence.
export { VOLUME_REFUSALS } from "./volume-baseline.js";
export type { VolumeRefusal } from "./volume-baseline.js";
// The excess-move factor's vocabulary, and the one home for *which fund this
// security is compared against* (Task 5.6.2). Three lists rather than two,
// because `inapplicable` is a third kind beside *refused* and *absent* — see
// the module for why the word is that one.
export {
  EXCESS_BASELINE_REFUSALS,
  EXCESS_FACTOR_REFUSALS,
  EXCESS_FACTOR_REFUSALS_COVER_THE_STORED_ONES,
  EXCESS_MOVE_INAPPLICABILITIES,
  excessMoveReference,
} from "./excess-move.js";
export type {
  ExcessBaselineRefusal,
  ExcessFactorRefusal,
  ExcessMoveInapplicability,
  ExcessMoveReference,
} from "./excess-move.js";
// What a move was measured FROM, and whether two of them may be subtracted
// (Task 5.6.2). **Moved out of `apps/frontend/src/market/` rather than
// copied** — ADR 0038 decision 2's *one implementation, two processes*, because
// a scored factor cannot inherit a refusal that lives in a browser.
export { basisOf, sharedBasis } from "./move-basis.js";
export {
  DISCONNECTED_AFTER_MS,
  OBSERVATION_INTERVAL_MS,
  STALE_AFTER_MS,
  feedStatusFrom,
  worseFeedStatus,
} from "./feed-liveness.js";
export type { FeedLiveness, FeedStatusInputs } from "./feed-liveness.js";
export { FEED_STATUSES } from "./feed-status.js";
export type { FeedStatus } from "./feed-status.js";
// The connection words (Task 3.3.3). Beside the feed's, because the two answer
// different questions that fail independently — Task 1.12.4's two-indicators
// argument, applied a fourth time.
export {
  CONNECTION_DESCRIPTIONS,
  CONNECTION_SENTENCES_WITHOUT_DATA,
  CONNECTION_STATUSES,
  NOT_CONFIGURED_DESCRIPTION,
  REPLAYING_DESCRIPTION,
  connectionWordFor,
} from "./feed-words.js";
export { EXTENDED_HOURS_WORDS } from "./feed-words.js";
export { FEED_SERVES } from "./market-provenance.js";
export type { ConnectionWordInputs } from "./feed-words.js";
// The browser protocol (Task 3.3.1). Named exports rather than a star, matching
// this file's habit — and the serialiser is exported beside the messages
// deliberately: it is the mechanism that makes a socket message as safe as an
// HTTP response, and hiding it would invite the next protocol to use
// `JSON.stringify`.
export {
  MARKET_STREAM_CLIENT_MESSAGE_TYPES,
  MARKET_STREAM_CLOSE,
  MARKET_STREAM_MESSAGE_TYPES,
  MARKET_STREAM_PATH,
  MARKET_STREAM_PROTOCOL_VERSION,
  WIRE_RETURN_REFUSALS,
  decodeMarketStreamClientMessage,
  decodeMarketStreamMessage,
  encodeMarketStreamClientMessage,
  encodeMarketStreamMessage,
  fromWireObservation,
  sameWireFeedState,
  toWireObservation,
  toWireObservations,
} from "./market-stream-protocol.js";
export type {
  BarsMessage,
  DecodedMessage,
  FeedMessage,
  MarketStreamClientMessage,
  MarketStreamMessage,
  MarketStreamMessageType,
  OverviewMessage,
  ReturnMessage,
  SnapshotMessage,
  SubscribeMessage,
  WireAnomalyBands,
  WireFeedState,
  WireMarketBreadth,
  WireMarketMovers,
  WireMarketOverview,
  WireObservation,
  WireObservedBreadth,
  WireObservedSpan,
  WireObservedFigure,
  WireMeasuredReturn,
  WireObservedMovers,
  WireObservedUnusual,
  WireOverviewFigure,
  WireRefusedPercentile,
  WireRefusedReturn,
  WireRefusedVolume,
  WireReturnComparison,
  WireReturnEndpoint,
  WireReturnPercentile,
  WireReturnRefusal,
  WireSessionBreadth,
  WireSessionMovers,
  WireSessionUnusual,
  WireStoredFigure,
  WireSymbolReturn,
  WireUnknownFigure,
  WireUnusualActivity,
  WireUnusualBaseline,
  WireUnusualCohort,
  WireUnusualGeneration,
  WireUnusualRefusals,
  WireUnusualRow,
  WireVolumeComparison,
  WireVolumeRate,
} from "./market-stream-protocol.js";
// The order a list of price percentiles goes in (Task 5.4.2) — a SIBLING of
// `sector-ranking.ts` rather than a widening of it, because an ordinal and a
// move are two quantities that share a shape. `one-comparator-for-the-order-of-
// a-percentile` holds it to one home.
export {
  UNUSUAL_ROWS,
  compareByPercentile,
  isRankedByPercentile,
  percentileOrdinal,
  selectByPercentile,
} from "./percentile-ranking.js";
export type {
  PercentileOrdinal,
  PercentileRanked,
} from "./percentile-ranking.js";
// How this product spells a price, a percentage, a signed count and a figure
// in points — moved out of `apps/frontend/src/market/price-format.ts` on
// 2026-11-23 (Task 7.3.1), because Story 7.3's `Finding.claim` is a sentence
// the BACKEND prints carrying figures the security page already draws. That
// file re-exports them, so no frontend call site moved.
export {
  MINUS,
  formatChangePercent,
  formatCount,
  formatPrice,
  formatSignedCount,
  formatSignedPoints,
} from "./price-format.js";
// The composite score, its explanation and the band floors (Task 5.6.3). It is
// in this package because `eslint.config.mjs` scopes the four clock rules to
// `packages/shared/src/**`, which makes AC 12's *reads no clock, socket or
// handle* a lint error rather than a reading. The brand is NOT exported and
// there is no constructor: a clause is mintable only in `composite-score.ts`.
export {
  ANOMALY_BAND_FLOORS,
  BAND_FLOORS_COVER_THE_BANDS,
  COMPOSITE_FACTORS,
  COMPOSITE_FACTOR_REFUSALS,
  FACTOR_ANSWER_STATES,
  FACTOR_ANSWER_STATES_COVER_THE_ARMS,
  FACTOR_WEIGHTS,
  bandOf,
  readAnomalyScore,
  readFactorAnswer,
  scoreAnomaly,
  toWireAnomalyScore,
} from "./composite-score.js";
export type {
  AbsentClause,
  AnomalyOutcome,
  AnomalyScore,
  CompositeFactor,
  FactorAnswer,
  FactorAnswerState,
  FactorClause,
  FactorInapplicability,
  FactorRefusal,
  UnscoredAnomaly,
  WireAbsentClause,
  WireAnomalyOutcome,
  WireAnomalyScore,
  WireFactorClause,
  WireUnscoredAnomaly,
} from "./composite-score.js";
// The composite score's order — a THIRD sibling of `sector-ranking.ts` and
// `percentile-ranking.ts` rather than a widening of either, because neither
// existing guard's pattern can see `a.score - b.score`.
// `one-comparator-for-the-order-of-a-composite-score` holds it to one home.
export {
  compareByScore,
  isRankedByScore,
  selectByScore,
} from "./score-ranking.js";
export type { ScoreRanked } from "./score-ranking.js";
// **The cohort rule** (Task 5.6.7) — AC 3 arriving at a ranked surface: two
// composite scores are comparable iff computed over the same factor set, so a
// ranked region ranks within one cohort, names it, and counts the others. It is
// the complement of `score-ranking.ts` rather than a part of it — that module
// compares two scores on one scale, this one decides which scale.
export {
  cohortKeyOf,
  cohortOf,
  selectLargestCohort,
} from "./composite-cohort.js";
export type {
  AnomalyCohort,
  AnomalyCohortKey,
  CohortSelection,
} from "./composite-cohort.js";
export { asInstant, asIs, toWire } from "./wire-serialiser.js";
export type { JsonValue, WireFields } from "./wire-serialiser.js";
// What a security IS in this product, and every vocabulary that describes one
// (Task 2.3.2, completing what Task 2.2.4 started with SECURITY_KINDS alone).
// Here rather than in apps/backend for two reasons that are not the same one:
// the `securities` table's `check` constraints need a source of truth that is
// not the constraint (apps/backend/migrations/README.md), and Epics 4, 5, 6, 7
// and 9 all read this vocabulary, so it is a fact both sides depend on rather
// than a fact about one process's transport. The ROW type stays in
// apps/backend/src/schema.ts and is deliberately a different type.
export {
  ETF_KINDS,
  isEtf,
  isSecurity,
  SECTOR_ETFS,
  SECTOR_LABELS,
  SECTORS,
  SECURITY_FIELD_GROUP,
  SECURITY_FIELD_GROUPS,
  SECURITY_KINDS,
  SECURITY_STATUSES,
} from "./security.js";
export type {
  EquitySecurity,
  EtfKind,
  EtfSecurity,
  IndexEtfSecurity,
  Sector,
  SectorEtfSecurity,
  Security,
  SecurityFieldGroup,
  SecurityKind,
  SecurityStatus,
} from "./security.js";

// The wire contract for GET /securities (Task 2.4.2). A separate file from
// security.ts on purpose: that one says what a security IS and every epic reads
// it, this one says what one RESPONSE looks like and only the two ends of this
// API do. `isSecuritiesResponse` arrived with Task 2.4.3's frontend rather than
// with the contract, which is Task 1.7.3's rule that a predicate ships with its
// first reader — and `isSecurity` beside it was already the hard half, so what
// this one checks is the envelope and nothing about a row.
export { isSecuritiesResponse } from "./securities-response.js";
export type {
  FieldGroupProvenance,
  SecuritiesProvenance,
  SecuritiesResponse,
  SecurityCoverage,
  SecurityLastClose,
} from "./securities-response.js";

// The wire contract with the API: the shape every error response takes, and the
// name of the header that correlates any response with its log records. Both
// are here for the same reason — the backend writes them and Story 1.12's
// frontend reads them, and a wire format described in two places is a wire
// format that will disagree with itself.
export {
  API_ERROR_CODES,
  apiError,
  isApiError,
  isRetryableApiErrorCode,
  RETRYABLE_API_ERROR_CODES,
} from "./api-error.js";
export type { ApiError, ApiErrorCode } from "./api-error.js";
export { REQUEST_ID_HEADER } from "./request-id.js";

// The health endpoint's wire contract (Task 1.12.1). It lived in
// apps/backend/src/routes/health.ts until this story needed the frontend to
// compile against the same definition rather than a second copy of it — and
// importing it back is what makes apps/backend's long-standing declared
// dependency on this package honest.
export { HEALTH_STATUSES, isHealthResponse } from "./health.js";
export type { HealthResponse, HealthStatus } from "./health.js";

// What a *client* concludes about the backend, which is a different fact from
// what the backend said about itself: "unreachable" is the absence of a
// response, which no server can report about itself, and "degraded" is a
// judgement about an answer that did arrive. Two vocabularies, deliberately —
// see backend-status.ts for why widening HealthStatus would have been wrong.
export { BACKEND_DEGRADED_CAUSES, BACKEND_STATUSES } from "./backend-status.js";
export type { BackendDegradedCause, BackendStatus } from "./backend-status.js";

// The one conversion boundary between a UTC instant and market-local time
// (Task 2.5.2). Story 2.5's acceptance criterion 2 is that nothing outside
// `market-time.ts` performs that conversion, and it is held by a grep in
// `market-time.test.ts` plus the rule written beside the module's own exports —
// the same way `api-client.ts` holds "one file calls fetch" and `securities.ts`
// holds Epic 13's temporal seam. It is here rather than in `apps/backend`
// because Story 2.8's ingestion (which minutes should have bars) and Story
// 2.12's chart axis (where to draw a session boundary) are on opposite sides of
// the wire and must not have two copies of it.
//
// It deliberately knows nothing about holidays or sessions — those are Tasks
// 2.5.3 and 2.5.4 — because the two fail differently: a wrong row in the
// calendar is wrong one day a year, a wrong conversion is wrong twice a year
// for everything.
export {
  instantFromMarketTime,
  isMarketDate,
  marketDateAt,
  marketOffsetAt,
  MarketTimeError,
  marketWallClockAt,
  toMarketDate,
  toMarketTimeOfDay,
} from "./market-time.js";
export type {
  MarketDate,
  MarketOffset,
  MarketTimeErrorReason,
  MarketTimeOfDay,
  MarketWallClock,
} from "./market-time.js";

// The trading calendar as data (Task 2.5.3): every day the US equity market is
// shut and every day it closes early, 2024-2028. A TABLE rather than a rule set,
// because Good Friday is Easter-derived and a rule set that gets the other nine
// right looks correct for eleven months of every year — and because the table
// holds a row no rule can produce at all (2025-01-09, the National Day of
// Mourning). Beside `market-time.ts` rather than inside it, because the two fail
// differently: a wrong conversion is wrong twice a year for everything, a wrong
// row here is wrong on one day a year.
//
// A date outside the covered range is a REFUSAL naming the range and the file,
// never a silent "no holidays that year" — which would turn every 2029 holiday
// into a phantom trading session. That is Story 2.5's acceptance criterion 4.
//
// It knows nothing about sessions: no `isMarketOpen`, no bounds, no "last N
// days". Those are Task 2.5.4, built on top of this.
export {
  assertWithinMarketCalendar,
  MARKET_CALENDAR,
  MARKET_CALENDAR_EXCEPTION_KINDS,
  MARKET_CALENDAR_PROVENANCE,
  MARKET_CALENDAR_RANGE,
  MarketCalendarRangeError,
  marketCalendarExceptionOn,
  marketEarlyCloseOn,
} from "./market-calendar.js";
export type {
  MarketCalendarException,
  MarketCalendarExceptionKind,
  MarketEarlyClose,
  MarketFullClosure,
} from "./market-calendar.js";

// What a trading SESSION is, and the questions the rest of the product asks
// about one (Task 2.5.4). This is the module Story 2.5 exists for: Story 2.8
// asks which minutes should have bars, Story 2.12 where the x-axis starts and
// stops, Story 2.13 for "the last N sessions", and Epic 13 for the session state
// at a replayed instant.
//
// It composes the two modules above it and adds the one thing neither knows:
// `market-time.ts` converts and knows nothing about holidays, `market-calendar.ts`
// knows which days are exceptional and deliberately nothing about Saturdays —
// turning its `undefined` into a session is this module's job.
//
// The state at an instant is a DISCRIMINATED UNION and not a boolean, because
// `isMarketOpen()` collapses four things a user needs to tell apart: 04:00 on a
// normal Tuesday, Christmas Day, Sunday, and 14:00 on a half day that has
// already shut. Task 2.5.5 renders that difference in the header.
//
// Nothing here reads the clock, and that ABSENCE is Epic 13's seam: a pure
// function of an instant is already replay-ready, so there is no `Clock`
// interface to inject. Walking off the end of the 2024-2028 calendar PROPAGATES
// the refusal rather than truncating — a short list of sessions is a wrong
// answer wearing the shape of a right one.
// `MARKET_SESSION_CACHE_DATES` and `marketSessionCacheEntries` are the memo's
// bound and its size (Task 2.13.3). They are exported for the bound's own test
// rather than for a consumer: the memo itself has no API — `marketSessionOn`
// simply costs what a map lookup costs the second time it is asked.
export {
  lastMarketSessions,
  lastOpenedMarketSession,
  MARKET_SESSION_CACHE_DATES,
  marketSessionCacheEntries,
  MARKET_SESSION_CLOSE,
  MARKET_SESSION_OPEN,
  MARKET_SESSION_STATUSES,
  marketSessionOn,
  marketSessionsBetween,
  marketSessionStateAt,
  nextMarketSession,
  previousMarketSession,
} from "./market-session.js";
export { extendedHoursAt } from "./market-session.js";
export type { ExtendedHours } from "./market-session.js";
export type {
  MarketSession,
  MarketSessionState,
  MarketSessionStatus,
} from "./market-session.js";

// What a price observation IS, and the intervals one may be asked for (Task
// 2.6.2). Here rather than in `apps/backend` because Story 2.12's chart axis and
// Story 2.8's ingestion are on opposite sides of the wire and must not hold two
// copies of it — `market-session.ts`'s reason, and Story 1.12's rule applied
// honestly rather than as a slogan. What deliberately does NOT come here is the
// `MarketDataProvider` interface: the frontend may know the NAME of a provider,
// because it renders it, and may not know the SHAPE of one, because that is a
// thing which holds a credential and makes vendor network calls (PROVIDER.md
// §1.2).
//
// `Bar` is six fields and no more, and the two that were declined have named
// triggers rather than being forgotten. `startsAt` is named for the end of the
// interval it marks, because a one-minute systematic error is invisible on a
// chart and wrong in every anomaly calculation. Prices are `number` and the
// guard that comes with that is prose: an aggregate over prices is computed in
// SQL over `numeric`, never in JavaScript over this type.
//
// The symbol, the timeframe and the provenance of a series all live on the
// SERIES rather than on a bar — Task 2.6.3 builds it, and criterion 3 is that
// there is no code path producing a bar without provenance.
export { TIMEFRAMES } from "./bar.js";
export type { Bar, Timeframe } from "./bar.js";

// The change between a stored close and a price — one implementation, called
// by **two processes** since 2026-09-26 (Task 4.2.3). It lived in
// `apps/frontend/src/components/UniverseTable/last-close.ts` from Task 2.9.7
// until Story 4.2's backend join became its third consumer, and it is here
// for `market-time.ts`'s reason rather than for tidiness: a second
// implementation on the other side of the wire would carry the *same-session*
// branch or it would not, and the version that does not produces 518
// correctly-formatted numbers saying the market did not move.
//
// It knows nothing about spelling a figure — `formatPrice` and
// `formatChangePercent` are the frontend's, because a spelling is a property
// of a surface. **`directionOf` was in that sentence until 2026-10-07 and is
// not any more** (Task 4.4.2): deciding which of three buckets a move falls
// into is not a spelling, breadth counts those buckets server-side, and the
// vocabulary is two lines below. `commonSession` deliberately stayed behind:
// it is a question about one view of one response, not about the arithmetic.
export {
  PERCENT_DISPLAY_DECIMALS,
  changeFromClose,
  changePercent,
} from "./live-change.js";
export type { LiveChange } from "./live-change.js";

// Which of three buckets a move falls into, and the one rounding that decides
// it (Task 4.4.2). **Here rather than in the browser that draws an arrow**,
// for the reason the comparator below is here: breadth is counted over 518
// figures server-side, so the browser's copy could never have been the rule —
// and the frontend's `market/price-format.ts` re-exports these three names, so
// every component that imported them still does.
export {
  PRICE_DIRECTIONS,
  directionOf,
  displayedPercent,
} from "./price-direction.js";
export type { PriceDirection } from "./price-direction.js";

// How a figure's move is read, how two of them are ordered, how eleven sector
// benchmarks are ranked and how the two ends of 503 are selected (Tasks 4.3.4
// and 4.5.2). **Shared rather than the browser's** for the reason
// Story 4.5 ranks server-side: a top-N over 518 computed in a browser means
// shipping the ranking's input to every tab, so a browser-side comparator could
// never be the rule — and the ladder is on the server so every reader shares one
// scale rather than one per tab.
export {
  MOVERS_PER_SIDE,
  SECTOR_BY_ETF,
  compareByMove,
  isRankedByMove,
  moveRankingKey,
  rankSectorFigures,
  sectorOfEtf,
  selectMovers,
  selectMoversBy,
} from "./sector-ranking.js";
export type { MoverSelection, RankedEnds } from "./sector-ranking.js";
export {
  SECTOR_LADDER_STEPS,
  fitSectorLadder,
  isSectorLadderStep,
  ratchetSectorLadder,
} from "./sector-ladder.js";
export type { SectorLadder, SectorLadderStep } from "./sector-ladder.js";

// The window a request is made over (Task 2.6.2). One type rather than two
// parameters, because two can be swapped at a call site and nothing notices;
// BRANDED, because a bare interface fixes only the positional half of that and
// lets an object literal skip the constructor entirely. Half-open, `[start,
// end)`, which is what makes adjacent windows tile without a duplicated bar at
// the seam — Story 2.8's backfill does that thousands of times, and a duplicate
// there is a real corruption rather than a cosmetic one.
export { toTimeRange } from "./time-range.js";
export type { TimeRange } from "./time-range.js";

// Where a price series came from, and what has been done to its numbers (Task
// 2.6.3). This is the story's product-weight decision rather than its
// engineering one: invariant 6 and §7.1 require the feed to be DISPLAYED and
// require us not to imply full US-market coverage, and §35 lists "hide data
// provenance" among the things this product must not do. So provenance is a
// field on the DATA and not a caption on a component — a caption is true of the
// component, and it is unchanged and wrong the moment Story 2.8 stitches stored
// bars onto fresh ones.
//
// A record names a LIST of sources for exactly that reason. Sources may
// disagree about FEED and that is reported truthfully; they are REFUSED if they
// disagree about ADJUSTMENT, because raw and split-adjusted prices are on two
// different scales and an array holding both has a step in it that is an
// artefact of our own stitching. `SeriesProvenance` is branded so that refusal
// is a mechanism rather than an instruction: `mergeSeriesProvenance` is the only
// way to obtain a multi-source record, and it always checks.
//
// The feed's user-facing words live here too, beside the vocabulary, because a
// renderer deriving a sentence from a slug and a lookup table of its own is two
// vocabularies for one fact. `Market feed: IEX` alone satisfies §7.1's letter
// and fails its intent — the sentence is the requirement, the label is the
// affordance.
//
// Since Task 2.14.3 there are TWO vocabularies with words — the feed's and the
// adjustment's — and one interface stating the rule they share, which is what
// keeps `split-adjusted` having no sentence a decision rather than an omission.
// `describeSeriesFeeds` is the third thing Story 2.14 needed: the ordered
// stretches of a stitched series, as a structure rather than a sentence, so the
// source note and the chart's text alternative render the same facts in their
// own media instead of each assembling a copy.
export {
  ADJUSTMENT_DESCRIPTIONS,
  ADJUSTMENTS,
  describeSeriesFeeds,
  describeSilence,
  distinctSeriesFeeds,
  FEED_REACH,
  MARKET_FEED_DESCRIPTIONS,
  MARKET_FEEDS,
  mergeSeriesProvenance,
  PROVIDER_IDS,
  PROVIDER_SERVES,
  toSeriesProvenance,
} from "./market-provenance.js";
export type {
  Adjustment,
  BarSource,
  MarketFeed,
  MarketFeedDescription,
  ProviderId,
  ProvenanceDescription,
  SeriesFeedStretch,
  SeriesProvenance,
} from "./market-provenance.js";

// The wire contract for GET /market-data (Task 2.6.7) — one question, asked
// once per page load: which market feed is this deployment reading? A separate
// file from market-provenance.ts for securities-response.ts's reason: that one
// says what provenance IS and every epic reads it, this one says what one
// RESPONSE looks like and only the two ends of this API do.
//
// The body is ONE field. `provider` is deliberately absent because nothing
// reads it: every provider declares its feed, so `feed === null` happens
// exactly when none is configured, and what §7.1 requires on screen is the feed
// rather than the vendor. It arrives with its first reader, Story 2.14, off
// SeriesProvenance where it already travels per series.
export { isMarketDataResponse } from "./market-data-response.js";
export type { MarketDataResponse } from "./market-data-response.js";

// **Which securities move together, as one nightly pass measured it** (Task
// 6.5.2) — `GET /market-data/relationships`. In `/market-data`'s namespace
// because its subject is the market rather than a security, and in this package
// because both ends read it: the route builds the body and the topology's own
// merge takes its rows field-for-field.
//
// The shape's one judgement is that `pass` is an **absent field** rather than a
// present `null`, which is what makes *no pass has ever run* (CI, for ever) a
// different answer from *the pass ran and retained nothing* — ADR 0029's first
// rule, and the reason a graph that joined only the row table would under-report
// and look correct.
export { isRelationshipsResponse } from "./relationships-response.js";
export type {
  CorrelationPayload,
  RelationshipsPassPayload,
  RelationshipsResponse,
} from "./relationships-response.js";

// **One security's own composite score, session by session** (Task 8.7.2) —
// `GET /market-data/anomaly-history`, which fills the security page's last
// placeholder region. In `/market-data`'s namespace because its subject is a
// measurement over stored bars, and in this package because both ends read it.
//
// Two judgements are the shape's: `policy` is an **absent field** rather than a
// present `null`, so *no pass has ever run* (CI, for ever) is a different answer
// from *passes ran and never scored this one*; and a session the pass ran
// without scoring this security is an **entry with no score** rather than a
// missing entry, because the missing entry already means *no pass ran at all*.
export {
  COMPOSITE_DOMINANCE,
  isAnomalyHistoryResponse,
} from "./anomaly-history-response.js";
export type {
  AnomalyHistoryPolicyPayload,
  AnomalyHistoryResponse,
  AnomalyHistorySessionPayload,
  CompositeDominance,
} from "./anomaly-history-response.js";

// A run of bars that cannot exist without saying where it came from (Task
// 2.6.3), which is Story 2.6's acceptance criterion 3 made structural rather
// than conventional. `BarSeries` is branded and `toBarSeries` is the only way to
// obtain one: a required field alone already makes a series without provenance
// uncompilable, and the brand buys the half a required field cannot, which is
// that a hand-written literal skips every coherence check — the source bar
// counts summing to the bars, the bars ascending, the covered range agreeing
// with both the bars and the request.
//
// Coverage lives on the SERIES rather than on a response envelope, on the
// argument that made provenance not a caption: an envelope is a fact about one
// HTTP exchange and a series outlives it. It says how far an answer REACHES,
// not whether it is dense — telling a thin name's missing minute from a failed
// fetch is Story 2.8's gap handling.
export { toBarSeries } from "./bar-series.js";
export type {
  BarSeries,
  BarSeriesInput,
  SeriesCoverage,
} from "./bar-series.js";

// The wire contract for GET /market-data/bars (Task 2.9.3). A separate file
// from bar.ts, bar-series.ts and market-provenance.ts for securities-response.ts's
// reason: those say what a bar, a series and its provenance ARE and three later
// epics read them, this one says what one RESPONSE looks like and only the two
// ends of this API do.
//
// The types are wire TWINS of the domain types rather than the domain types
// themselves, and that is structural rather than stylistic: `BarSeries`,
// `SeriesProvenance` and `TimeRange` are branded, so nothing parsed out of JSON
// is one of them, and a brand is a `unique symbol` key that no response schema
// can carry. `Date` is not a wire type either — every instant here is an ISO
// 8601 UTC string with the `Z`, and there is no timezone in the payload.
// `BarSource` is deliberately NOT twinned: all four of its fields are already
// JSON-native, so a copy would agree with the original only until one is edited.
//
// An envelope rather than a bare series, because MARKET-DATA-API.md §7 requires
// the response to be able to say the security is UNTRACKED — `status` is not
// filtered on this path, and a 404 for a symbol whose bars we hold would be a
// lie about our own data. `isBarSeriesResponse` arrived with Task 2.10.3's
// `getBarSeries` rather than with the contract, which is Task 1.7.3's rule that
// a predicate ships with its first reader — held for the third time.
//
// It is strict about every CLOSED VOCABULARY (feed, provider, adjustment,
// timeframe, security status) and lenient about everything else, on the line
// "would an unrecognised value be rendered?": a feed this bundle has no words
// for is invariant 6's caption problem arriving through the one door left open,
// where an instant it cannot parse fails locally and visibly. It accepts the
// two shapes that look like failures and are answers — `bars: []` and a null
// `covered` — and it checks SHAPE and never COHERENCE, so an `unreadable-body`
// from this endpoint means a wrong host or a vocabulary this bundle predates,
// never that the numbers disagree with each other.
export { isBarSeriesResponse } from "./bar-series-response.js";
export type {
  BarPayload,
  BarSeriesPayload,
  BarSeriesResponse,
  SeriesCoveragePayload,
  SeriesProvenancePayload,
  TimeWindowPayload,
} from "./bar-series-response.js";

// **The market topology as domain data, and where each node sits** (Task
// 6.1.1). In this package rather than in `apps/frontend/src/topology/` because
// two processes read it: the renderer draws it, and Epic 7's
// `get_related_securities` and `highlight_graph_nodes` answer questions about
// it server-side — so a model carrying a graphology `Graph` or an
// `HTMLElement` would drag a browser structure into a Fastify server. It is
// also what makes Story 6.1's renderer comparison honest: both candidates read
// ONE graph and ONE layout, so a frame-rate difference is the drawing rather
// than two different pictures.
//
// The layout's coordinates are **abstract units, never pixels** — a pixel is a
// fact about a viewport, and fitting one to a box is the frontend's job from a
// `ResizeObserver`. `no-renderer-type-in-the-graph-model` and
// `no-random-in-the-shared-model` hold both halves of that mechanically.
export {
  TOPOLOGY_EDGE_KINDS,
  TOPOLOGY_HUB,
  buildTopologyGraph,
  withCorrelationEdges,
} from "./topology.js";
export type {
  TopologyCluster,
  TopologyCorrelation,
  TopologyCorrelationEdge,
  TopologyEdge,
  TopologyEdgeKind,
  TopologyGraph,
  TopologyMembershipEdge,
  TopologyNode,
} from "./topology.js";
export {
  TOPOLOGY_CLUSTER_DENSITY,
  TOPOLOGY_GOLDEN_ANGLE,
  TOPOLOGY_NODE_FOOTPRINT,
  TOPOLOGY_RING_RADIUS_X,
  TOPOLOGY_RING_RADIUS_Y,
  buildTopologyLayout,
  topologyClusterRadius,
} from "./topology-layout.js";
export type {
  TopologyLayout,
  TopologyLayoutOptions,
  TopologyPlacement,
} from "./topology-layout.js";

// Epic 7's own domain model (Task 7.1.1): the investigation/step lifecycle
// as two SEPARATE status vocabularies, the analytical-tool outcome union,
// and the event protocol's own ten names — a subset of six fully typed
// here, the rest reserved as names for the stories that ship them.
export {
  INVESTIGATION_EVENT_TYPES,
  INVESTIGATION_STATUSES,
  INVESTIGATION_STATUS_LABEL,
  STEP_FAILURE_REASONS,
  STEP_STATUSES,
  STEP_STATUS_LABEL,
  TERMINAL_EVENT_TYPES,
  THE_TWO_TOOL_VOCABULARIES_ARE_DISJOINT,
  TOOL_INAPPLICABILITIES,
  TOOL_INAPPLICABILITIES_COVER_THE_EXCESS_ONES,
  TOOL_NAMES,
  TOOL_REFUSALS,
  TOOL_REFUSALS_COVER_THE_EXCESS_ONES,
  TOOL_REFUSALS_COVER_THE_PERCENTILE_ONES,
  isInvestigationListResponse,
  isTerminalEventType,
  toInvestigationId,
  toStepId,
  toWireInvestigation,
  toWireInvestigationEvent,
  toWireInvestigationSummary,
  toWireStep,
} from "./investigation.js";
// `/`'s `Current investigations` region (Task 7.6.1) — the selection rule, its
// row count and its order check, on `sector-ranking.ts`' own precedent. It
// reads a clock nowhere: the as-of instant is an argument.
export {
  CURRENT_INVESTIGATION_ROWS,
  IN_FLIGHT_INVESTIGATION_STATUSES,
  IN_FLIGHT_STATUSES_ARE_INVESTIGATION_STATUSES,
  isCurrentInvestigationOrder,
  isInFlightInvestigation,
  selectCurrentInvestigations,
} from "./current-investigations.js";
export type {
  CurrentInvestigations,
  CurrentInvestigationsOptions,
  RankableInvestigation,
} from "./current-investigations.js";
// Epic 7's findings and their evidence (Task 7.3.1) — `PRODUCT_SPEC.md`
// §15/§16 and invariant 5's own domain model rather than prose. The brand is
// NOT exported and there is no constructor beyond the two mint sites:
// `two-mint-sites-for-a-finding` holds that. There is deliberately no
// `readFinding` — see `finding.ts`'s header for why this is the one place the
// `composite-score.ts` analogy breaks.
export {
  CLAIM_CEILING,
  CONFIDENCE_LEVELS,
  EVIDENCE_KINDS,
  FINDING_TYPES,
  FINDING_TYPE_FOR_TOOL,
  SYNTHESIS_CONFIDENCE,
  createEvidencedFinding,
  createSynthesisFinding,
  createUnevidencedFinding,
  synthesisConfidence,
  toFindingId,
  toWireFinding,
} from "./finding.js";
export type {
  Confidence,
  Evidence,
  EvidenceFacts,
  EvidenceId,
  EvidenceKind,
  EvidencedFinding,
  Finding,
  FindingId,
  FindingStamp,
  FindingType,
  StepFinding,
  SynthesisFinding,
  UnevidencedFinding,
} from "./finding.js";
// The one home for *the composed claim's own sentence* (Task 8.6.3) — a module
// of its own rather than a fourth grammar inside `finding-claim.ts`, because
// that file imports a number formatter and this one must be able to say, and
// have checked, that it cannot reach one.
export {
  SYNTHESIS_CLAUSES,
  SYNTHESIS_RELATIONS,
  SYNTHESIS_RELATION_FOR,
  composedConfidence,
  synthesisClaim,
} from "./synthesis-claim.js";
export type { SynthesisRelation, SynthesisSide } from "./synthesis-claim.js";
// The one home for *what a reader is told an evidence item came from* (Task
// 8.2.1, Story 8.2's AC 7). Separate from `finding.ts` because it reads
// `market-provenance.ts`' feed words rather than the finding vocabulary, and
// because that file already carries four vocabularies and two mint sites.
export { describeEvidenceSource } from "./evidence-source.js";
// The one home for *what a reader is told when a claim gathered nothing* (Task
// 8.2.3) — `describeEvidenceSource`'s sibling, and a SECOND grammar for the
// refusal word rather than a second home for it: the claim says what question
// went unanswered, this says therefore nothing was gathered. See that module's
// header for why reusing `TOOL_REFUSAL_CLAIMS` would be one fact with two homes
// on one row.
export {
  EVIDENCE_ABSENCE_READS,
  NO_EVIDENCE_RECORDED,
  describeEvidenceAbsence,
} from "./evidence-absence.js";
// The one home for *why the comparison region is drawing a sentence rather
// than a chart* (Task 8.5.2) — `describeEvidenceAbsence`'s sibling one level
// up: that module describes a read that did not happen, this one describes a
// picture that cannot be drawn for a claim whose read happened perfectly well.
// Two different absences (a group fact with no subject, a rate measured against
// a stored statistic) and a refusal, in `NO_COMPARISON`'s own register and with
// no population literal anywhere.
export {
  COMPARING_FINDING_TYPES,
  COMPARISON_NO_CHART_REASONS,
  COMPARISON_REFUSED,
  NO_CHART_FINDING_TYPES,
  NO_CHART_FOR_THIS_CLAIM,
  describeComparisonAbsence,
  isComparingFindingType,
  isSingleSeriesFindingType,
} from "./comparison-absence.js";
export type { ComparisonAbsence } from "./comparison-absence.js";
// The claim's own short grammar (Task 7.3.1) — the half of the claim
// vocabulary that FAILED Gate 1's per-string test, because the breadth
// region's own footer is a multi-clause sentence and a claim is one line under
// a one-line ceiling (72 characters until 2026-12-27, 104 since — see
// `CLAIM_CEILING`'s own amendment; no figure is spelled here, because one that
// is would be a second home for it).
export {
  FINDING_SUBJECTS,
  TOOL_INAPPLICABILITY_CLAIMS,
  TOOL_REFUSAL_CLAIMS,
  breadthClaim,
  inapplicableClaim,
  industryBreadthClaim,
  refusalClaim,
} from "./finding-claim.js";
// Invariant 2's own vocabulary (Task 7.4.1, ADR 0051) — the typed application
// state an agent manipulates, shipped first by a deterministic producer so the
// `validate → permission-check → execute → record` pipeline exists before
// anything that cannot be reasoned about drives it. In this package because
// both ends read it: the backend mints and permission-checks a command, the
// browser executes it against the trusted topology component it already has.
// **No coordinates in it, in either direction** — both sides re-derive the
// closed-form layout from the symbols alone (ADR 0048 Decision 3).
export {
  WORKSPACE_COMMAND_REFUSALS,
  WORKSPACE_COMMAND_TYPES,
  toWireWorkspaceCommand,
  toWireWorkspaceCommandOutcome,
} from "./workspace-command.js";
export type {
  HighlightNodesCommand,
  WorkspaceCommand,
  WorkspaceCommandOutcome,
  WorkspaceCommandRefusal,
  WorkspaceCommandType,
} from "./workspace-command.js";
export type {
  CancelledStep,
  CompletedStep,
  FailedStep,
  Investigation,
  InvestigationEvent,
  InvestigationEventType,
  InvestigationId,
  InvestigationListResponse,
  InvestigationSummary,
  InvestigationMode,
  InvestigationStatus,
  QueuedStep,
  RunningStep,
  Step,
  StepFailureReason,
  StepId,
  StepStatus,
  ToolInapplicability,
  ToolName,
  ToolOutcome,
  ToolRefusal,
  WireInvestigationSummary,
  WireToolOutcome,
} from "./investigation.js";
