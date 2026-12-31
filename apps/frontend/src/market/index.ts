// The `market` module — this application's first feature module under
// PRODUCT_SPEC.md §26's boundaries, and **the precedent for the seven that
// follow it** (Task 2.10.4).
//
// Epics 3 to 11 add `topology`, `charts`, `anomalies`, `investigations`,
// `replay`, `filings` and `shared`. Where the first one goes and what leaves it
// is therefore worth deciding once and writing down, rather than being settled
// seven times by whoever needs the second one.
//
// ## Where it sits, and why not literally where §26 draws it
//
// §26 draws `app/market/{data,models,state}`. This tree has no `app/` — the
// application *is* `apps/frontend/src`, which is flat today: `components/`,
// `routes/`, `styles/`, and the hooks and helpers at the root. Nesting one more
// `app/` inside `src/` would be a directory whose only content is the word
// "app", which is the shape of a convention copied rather than applied.
//
// So a feature module is **a directory under `src/`, sibling to `components/`
// and `routes/`**, named for its domain. That is the rule the next seven
// inherit.
//
// §26's three sub-namespaces are a *shape for a module big enough to need
// them*. This one is three files, and `data/`, `models/` and `state/`
// directories holding one file each would be five directories of ceremony over
// 400 lines of code. They are spelled as filenames instead —
// `bar-series-payload.ts` is the data edge, `bar-series-view.ts` is the state —
// and a directory arrives when a namespace has more than a couple of files in
// it. `CLAUDE.md`'s "do not scaffold ahead of the current step" is the whole
// argument.
//
// ## What leaves the module, and what enforces it
//
// **This file is the module's API.** §26's rule — the one that matters — is
// that a feature module exposes a domain-level API rather than reaching into
// another's internals, and a barrel is the mechanism: what is re-exported here
// is public, and everything else in the directory is the module's business.
//
// It is not a convention somebody remembers. `eslint.config.mjs` carries a
// `no-restricted-imports` block forbidding any file outside `src/market/` from
// importing anything under it except this file, because a stated invariant that
// nothing checks quietly stops being true — this repository has watched that
// happen and wrote it down.
//
// ## What is deliberately NOT in here
//
// **The four existing hooks stay where they are.** `use-backend-health.ts` and
// `use-market-clock.ts` are chrome rather than market domain — a service's
// health and a wall clock are facts about the deployment and the day, not about
// the market's data. `use-securities.ts` genuinely is market domain and is a
// candidate; moving it is a change with **no user in it**, it would touch a
// route, a component, two test files and a story to relocate a file that works,
// and this task's job is to establish the module rather than to reorganise
// around it. The judgement is recorded here so the next reader knows it was
// taken rather than missed. It moves when something else has to move anyway.
//
// **`bar-series-query.ts` stays at the root too**, for the same reason and one
// more: Task 2.10.3 shipped it, `api-client.ts` imports it, and its header is
// referenced from two documents by path. Its types are re-exported below, so a
// consumer of this module gets one import for *what we ask for* and *what we
// know about the answer* without the file moving.

export { toDomainSeries } from "./bar-series-payload.js";
// The chart layer's arithmetic (Task 2.12.3). Scales, a price domain, ticks and
// the market gap, all of it pure and none of it aware that a DOM exists —
// `CHARTING.md` §1 chose hand-built SVG with no charting dependency, so this is
// the whole of what a renderer is handed.
export { chartDensity } from "./chart-density.js";
export type { ChartDensity } from "./chart-density.js";
export {
  READING_ANNOUNCEMENT_DELAY_MS,
  READING_ANNOUNCEMENT_MIN_GAP_MS,
  barChangePercent,
  clearedAnnouncement,
  formatBarInstant,
  readingAnnouncement,
} from "./chart-reading.js";
export {
  clampToRange,
  linearScale,
  nearestSlot,
  scaleSlot,
  scaleValue,
  slotScale,
  unscaleSlot,
  unscaleValue,
} from "./chart-scale.js";
export type { LinearScale, SlotScale } from "./chart-scale.js";
export {
  formatSessionDate,
  formatSessionTime,
  nearestPlaced,
  placeBars,
  positionOfInstant,
  seamSlots,
  timeAxis,
  timeTicks,
} from "./chart-time-axis.js";
export type {
  AxisPosition,
  AxisSession,
  PlacedBar,
  TimeAxis,
  TimeTick,
  TimeTickOptions,
} from "./chart-time-axis.js";
export {
  FLAT_DOMAIN_FRACTION,
  PRICE_DOMAIN_PAD,
  priceDomain,
  valueTicks,
} from "./chart-value-axis.js";
export type { ValueTick } from "./chart-value-axis.js";
// Volume's value domain and the one label its gutter writes (Task 2.13.3). A
// sibling of the price axis rather than a reuse of it: a column grows from a true
// zero, where a line needs room above and below itself.
export {
  FLAT_VOLUME_TOP,
  volumeDomain,
  volumePeak,
  volumePeakBar,
  volumePeakLabel,
} from "./chart-volume-axis.js";
export {
  PRICE_DIRECTIONS,
  directionOf,
  formatChangePercent,
  formatPrice,
  formatSignedCount,
} from "./price-format.js";
export type { PriceDirection } from "./price-format.js";
// The windows this product offers, and the one home of the timeframe mapping
// (Task 2.13.3, `VOLUME-AND-WINDOW.md` §2.2). The control that renders these
// labels is Task 2.13.6's and reads them from here.
export {
  DEFAULT_WINDOW_SESSIONS,
  MAX_MINUTE_SESSIONS,
  SESSIONS_PARAM,
  TIME_WINDOWS,
  describeSessionCount,
  seriesWindowFor,
  timeframeForSessions,
  windowForSessions,
  windowLabelFor,
  windowPhrase,
} from "./time-window.js";
export type { TimeWindow } from "./time-window.js";
// How a volume is spelled, written and spoken (Task 2.13.3). The axis and any
// summary abbreviate; the readout states the exact integer.
export {
  formatVolume,
  formatVolumeExact,
  spokenVolume,
} from "./volume-format.js";
export {
  BAR_SERIES_FAILURES,
  toBarSeriesView,
  toRetryingBarSeriesView,
  toStaleBarSeriesView,
} from "./bar-series-view.js";
export type {
  BarSeriesFailure,
  BarSeriesView,
  PopulatedBarSeries,
} from "./bar-series-view.js";
export {
  SEARCH_ANNOUNCEMENT_DELAY_MS,
  SEARCH_ANNOUNCEMENT_MIN_GAP_MS,
  searchAnnouncement,
} from "./search-announcement.js";
export type { SearchCorpus } from "./search-announcement.js";
export {
  MATCH_TIERS,
  SECURITY_MATCH_LIMIT,
  matchSecurities,
} from "./security-match.js";
export type {
  MatchEmphasis,
  MatchTier,
  SecurityMatch,
  SecurityMatches,
} from "./security-match.js";
// What is on screen as opposed to what came back (Task 2.13.7). The transitions
// are exported for the fixture module, which collapses a recorded body through
// the **real** one rather than hand-building a state a story could not reach.
export {
  barSeriesScreen,
  toBarSeriesState,
  toRequestedBarSeriesState,
} from "./held-series.js";
export type {
  BarSeriesScreen,
  BarSeriesState,
  HeldSeries,
} from "./held-series.js";
export { useBarSeries } from "./use-bar-series.js";
export type { BarSeriesSource } from "./use-bar-series.js";

// **The live edge** (Task 3.9.2). The pure merge is exported beside the hook
// because the rule it holds — *replace in place by instant, never append* — is
// a fact about data and is tested without a browser.
export { withLiveBars } from "./live-series.js";
export { useLiveSeries } from "./use-live-series.js";

// The cache itself is deliberately **not** exported. It is an implementation
// detail of the hook — nothing outside this module should be able to read a
// series without asking for one, which is the rule that keeps *every read is
// accompanied by a request* true (`FRONTEND-STATE.md` §2) rather than merely
// stated.
//
// **One function off it is, and only one** (Task 2.10.6): the reset. It can
// forget and it cannot read, so the invariant above is untouched, and what it
// buys is that `src/test-setup.ts` — which is outside this module and reaches it
// only through this file — can clear a module-level singleton between tests. The
// argument for exporting a test-only function at all, and the `eslint.config.mjs`
// exemption that was rejected instead, are in `series-cache.ts` beside it.
export { clearBarSeriesCache } from "./series-cache.js";

// Re-exported rather than moved — see the header. A consumer asking for a
// series and a consumer holding one should not need to know that the request
// type predates the module.
export { barSeriesQuery } from "../bar-series-query.js";
export type { BarSeriesRequest, SeriesWindow } from "../bar-series-query.js";

// The live market feed (Task 3.3.4). **The transport is deliberately NOT
// exported**: nothing outside this module should be able to open a socket, which
// is the same rule that keeps `series-cache.ts` private — every read comes with
// a request, and here every connection comes with the state that interprets it.
//
// The pure halves are exported because they are what a test and a story hold: a
// view a component can render without a socket existing.
export {
  advanceLiveFeed,
  firstUnreadable,
  initialLiveFeed,
  liveFeedView,
  sameLiveFeedView,
  startedLiveFeed,
} from "./live-feed.js";
export type {
  LiveFeedConnection,
  LiveFeedEvent,
  LiveFeedInputs,
  LiveFeedView,
  SymbolReturnView,
} from "./live-feed.js";
// What counts as an arrival — one home, two surfaces (Task 3.6.2).
export { arrivalKey, observationIdentity } from "./arrival.js";

export { LIVE_FEED_TICK_MS, useLiveFeed } from "./use-live-feed.js";
export type { UseLiveFeedOptions } from "./use-live-feed.js";

// **The four index proxies, read off the overview frame** (Task 4.2.5). The
// pure half is exported beside nothing else because the component that draws it
// lives under `src/components/` and this module's `index.ts` is its only API.
export { marketProxyStrip } from "./market-proxies.js";
export type {
  MarketProxyStrip,
  ProxyCell,
  ProxyChange,
  ProxyReading,
} from "./market-proxies.js";

// **The eleven sector benchmarks, read off the overview frame** (Task 4.3.5),
// beside the signed bar's arithmetic. The same shape as `market-proxies.ts` one
// region along: the pure half is exported and the component that draws it lives
// under `src/components/`.
export {
  RESERVED_SECTORS,
  SECTOR_CLAIM,
  rowsInPinnedOrder,
  sectorPerformance,
} from "./sector-performance.js";
export type {
  RankedReading,
  RankedStatus,
  SectorMove,
  SectorPerformance,
  SectorRow,
} from "./sector-performance.js";
// **Breadth's read side** (Task 4.4.5, `The breadth ledger.dc.html`). Four
// counts, a fraction per band and four strings, from the overview frame's own
// section — the same split as the two regions above: the pure half is here and
// `BreadthLedger` draws it.
export { RESERVED_BREADTH, marketBreadth } from "./market-breadth.js";
export type {
  BreadthBucket,
  BreadthNet,
  BreadthRow,
  MarketBreadth,
} from "./market-breadth.js";
// **The two movers lists** (Task 4.5.3) — the shape the region draws and the
// padding that keeps it one height, and since Task 4.5.5 the reader over the
// frame's own section. `moverSymbols` is the subscription's half: a section
// that draws an arrival mark owes `MarketOverview.tsx`' symbol key a line.
export {
  NAME_NOT_ARRIVED,
  RESERVED_MOVERS,
  marketMovers,
  moverSymbols,
  withHeldRows,
} from "./movers.js";
export type { MarketMovers, MoversClaim } from "./movers.js";
// **`Unusual activity`'s read side** (Task 5.4.3) — the ranked rows, the
// padding that keeps the region one height, and the subscription's share of
// the symbols. The same split as the four regions above: nothing here ranks
// and nothing here computes an ordinal.
export {
  NOTHING_RANKED,
  RESERVED_UNUSUAL,
  unusualActivity,
  unusualSymbols,
  withHeldUnusualRows,
} from "./unusual-activity.js";
export type { UnusualActivity } from "./unusual-activity.js";
// **The one clause two regions state about the same set** (Task 4.5.6). Breadth
// counts it and `Movers` ranks a selection from it, and the owner's Gate 1
// decision is that both say so — so the words have one home and the two
// sentences cannot disagree about the window, the session, the set or the
// count.
export {
  countInWords,
  describeMeasuredSet,
  measuredWindow,
} from "./measured-set.js";
export type { MeasuredQualifier, MeasuredSet } from "./measured-set.js";
// **`Anomaly history`'s read side** (Task 8.7.2) — the record strip's 60-slot
// frame and its four per-column states, the fixed arity of the named list, and
// the scale the printed floor rule is measured against. The same split as the
// regions above: nothing here fetches and nothing here mints a score.
export {
  ANOMALY_HISTORY_ROWS,
  ANOMALY_HISTORY_RULES,
  ANOMALY_HISTORY_SLOTS,
  LADDER_LEFT_LABEL_MAX,
  RESERVED_ANOMALY_HISTORY,
  anomalyHistory,
} from "./anomaly-history.js";
export type {
  AnomalyHistory,
  AnomalyHistoryRow,
  AnomalyHistorySlot,
  AnomalyHistorySlotKind,
} from "./anomaly-history.js";
// **What that region HOLDS, and what it does not** (Task 8.7.3; the span clause
// 8.7.4) — AC 2's four denominator clauses, AC 6's three distinct absences and
// AC 3's policy bound: whether the weights and band floors held still across
// the drawn record, which is the only thing in this product that reads
// `policyBreak`. A new module rather
// than a third reader of `measured-set.ts`: that one's population is securities
// at one instant and this one's is sessions for one security, and its reach
// clause adds an observation interval a session's close must never be given.
export {
  NOTHING_SCORED_YET,
  NO_SCORED_SESSIONS,
  ONE_SET_OF_FIGURES,
  THE_FIGURES_CHANGED,
  landmarkNotScored,
  scoredSessions,
  scoredSessionsBound,
} from "./scored-sessions.js";
export type { ScoredSessionsAccount } from "./scored-sessions.js";
export { barFraction, ladderClause, ladderTicks } from "./ranked-bar.js";
export type { BarScaleStep, LadderTick } from "./ranked-bar.js";
// **`Relative performance`'s read side** (Task 5.1.3) — three moves, two
// differences and the basis predicate that refuses the subtraction, from
// figures already on the page. The same split as the three regions above: the
// pure half is here and `RelativePerformance` draws it. The rung set is this
// region's own and is deliberately not `SectorLadderStep`, which is on the
// wire; see `relative-performance.ts`.
export {
  NO_COMPARISON,
  REFERENCE_CLAIM,
  RELATIVE_RUNGS,
  RESERVED_RELATIVE,
  fitRelativeRung,
  relativePerformance,
  sharedBasis,
  subjectFigure,
} from "./relative-performance.js";
export type {
  RelativeComparison,
  RelativeEntry,
  RelativeExcess,
  RelativePerformance,
  RelativeRole,
  RelativeRung,
  RelativeSubject,
} from "./relative-performance.js";

// **The 5-minute return's read side** (Task 5.2.3) — the first figure in
// `Abnormal-move indicators`, spelled from a frame the backend computed over a
// trailing window no browser holds. The same split as the four regions above:
// the pure half is here and `AbnormalMove` draws it.
export {
  NO_RETURN,
  RESERVED_RETURN,
  RETURN_LABEL,
  fiveMinuteReturnIndicator,
} from "./five-minute-return.js";
export type { ReturnIndicator, ReturnFigure } from "./five-minute-return.js";

// **The volume multiple's read side** (Task 5.5.4) — the SECOND indicator of
// `Abnormal-move indicators`, spelled from the same frame. Its indicator is built
// whatever the return did, because the two figures refuse independently.
export {
  RESERVED_VOLUME,
  VOLUME_LABEL,
  formatMultiple,
  volumeRatioIndicator,
  volumeSample,
} from "./volume-ratio.js";
export type { VolumeIndicator } from "./volume-ratio.js";

// **The composite score's read side** (Task 5.6.5) — the FIRST band of
// `Abnormal-move indicators` and the first 0–100 figure this product draws,
// spelled from the explanation the frame carries. Nothing here adds: the score
// is the sum of the published contributions and `readAnomalyScore` has already
// refused any frame where it is not.
//
// **And its narrow sibling** (Task 8.3.1) — one word for a header, which the
// investigation workspace draws beside its subject's ticker. A sibling in the
// same module rather than a second file: the landmark sentence and `NO_SCORE`
// are the strings the security page's own ledger draws, and a second home for
// either would be invisible until the two disagreed.
export {
  BAND_WORD_ABSENCES,
  NO_SCORE,
  RESERVED_BAND_WORD,
  RESERVED_SCORE,
  SCORE_DISCLAIMER,
  SCORE_LABEL,
  SCORE_SCALE,
  anomalyBandWord,
  anomalyScoreBand,
} from "./anomaly-score.js";
export type {
  AnomalyBandWord,
  AnomalyScoreBand,
  ScoreLedgerRow,
} from "./anomaly-score.js";
