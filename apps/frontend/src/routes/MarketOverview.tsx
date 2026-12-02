import { useEffect, useMemo, useRef } from "react";

import type { Bar, Ticker } from "@marketpulse/shared";

import {
  BreadthLedger,
  BreadthLedgerReservation,
} from "../components/BreadthLedger/BreadthLedger.js";
import { Button } from "../components/Button/Button.js";
import {
  CurrentInvestigations,
  CurrentInvestigationsReservation,
} from "../components/CurrentInvestigations/CurrentInvestigations.js";
import { MarketProxyStrip } from "../components/MarketProxyStrip/MarketProxyStrip.js";
import { MarketTopology } from "../components/MarketTopology/MarketTopology.js";
import type { MarketTopologyHandle } from "../components/MarketTopology/MarketTopology.js";
import {
  Movers,
  MoversMeta,
  MoversReservation,
} from "../components/Movers/Movers.js";
import { OverviewSourceNote } from "../components/OverviewSourceNote/OverviewSourceNote.js";
import { Region } from "../components/Region/Region.js";
import {
  anomalyTreatmentsFromWire,
  unscoredAnomalyTreatments,
  useTopologyFilter,
} from "../topology/index.js";
import { BandFilter } from "../components/BandFilter/BandFilter.js";
import { SectorFilter } from "../components/SectorFilter/SectorFilter.js";
import {
  SectorPerformance,
  SectorPerformanceMeta,
  SectorPerformanceReservation,
} from "../components/SectorPerformance/SectorPerformance.js";
import {
  Unusual,
  UnusualMeta,
  UnusualReservation,
} from "../components/Unusual/Unusual.js";
import { useOrderHold } from "../components/OrderHeldBadge/use-order-hold.js";
import {
  marketBreadth,
  marketMovers,
  sectorPerformance,
  unusualActivity,
  type LiveFeedView,
} from "../market/index.js";
import { currentInvestigations } from "../investigations/index.js";
import type { WorkspaceHighlightCommand } from "../investigations/index.js";
import { useInvestigationsList } from "../use-investigations-list.js";
import type { MarketFeedView } from "../use-market-feed.js";
import { useRelationships } from "../use-relationships.js";
import { useSecurities } from "../use-securities.js";
import styles from "./MarketOverview.module.css";

// PRODUCT_SPEC.md §8.1 — "What is happening?", and the spec's landing screen,
// which is why it is the route at `/`.
//
// **Story 1.4's render check was here until 2026-09-25, and Task 4.1.4 removed
// it.** It had been in this file since Task 1.5.2 — three labelled modules, a
// four-row table, an anomaly band list and a feed list, all of it hard-coded —
// and it proved something real: that the token layer, the semantic market
// colours and five components reached the browser through the bundler rather
// than only through Storybook.
//
// **What it also did was put four invented securities with invented prices on
// the landing page of a product whose entire discipline is that a claim about
// data requires data** (ADR 0029). That is `PRODUCT_SPEC.md` §5.6's *scaffold
// with data in it*, literally, on the one screen §40 says a first-time viewer
// has to understand in about a minute.
//
// **The load-bearing half was kept and made mechanical.** This file's own
// comment said the `@marketpulse/shared` import here was *the only thing
// proving the workspace dependency resolves through the bundler as well as
// through `tsc`, and the two use entirely different resolvers*. Task 4.1.4
// checked that claim instead of inheriting it: **27 files in this application
// now carry a value import from that package**, so the check stopped being the
// only proof somewhere around Epic 2 and nobody noticed. What was never true is
// that anything *asserted* it — so `pnpm invariants` now does, over the built
// bundle, with a `pnpm break` entry proving it goes red.
//
// Everything below is §9's regions. **One of them holds figures since
// 2026-09-26** — `Market proxies`, Story 4.2's — and sectors are 4.3's, breadth
// 4.4's and the movers 4.5's, each still saying so on screen.

export interface MarketOverviewProps {
  /**
   * What the socket has said. `App` owns it, for the reason recorded there: a
   * hook that makes a network request is called in `App`.
   *
   * Optional, because three of the five routes are rendered without it and a
   * story renders this route with nothing at all. The strip's own first-paint
   * state is what an absent frame looks like, so there is no second answer.
   */
  readonly liveFeed?: LiveFeedView | undefined;
  /** See `SecurityExplorer`'s: the page declares what it needs prices for. */
  readonly onLiveSymbols?: ((symbols: readonly string[]) => void) | undefined;
  /**
   * What the chrome claims about this deployment's feed, threaded in rather
   * than fetched again (Task 4.2.7).
   *
   * The source note needs it to avoid claiming a second time what the status
   * bar already claims — `PROVENANCE.md` §1.3 — and `App`'s rule is that a
   * hook making a network request is called there. Optional for the same
   * reason `liveFeed` is: a story renders this route with nothing at all, and
   * `checking` is what an absent answer looks like.
   */
  readonly marketFeed?: MarketFeedView | undefined;
  /**
   * **The one `WorkspaceCommand` this product produces, as `App` holds it**
   * (Task 7.4.2) — invariant 2's typed instruction, arriving at the trusted,
   * pre-existing component that executes it.
   *
   * `App` owns it for the reason recorded there: it is the one element that
   * outlives the navigation from the security page that produced the command
   * to the screen that draws it. **This route does not execute it either** —
   * it hands it to `MarketTopologyHandle.setHighlight` from an effect, which
   * is where every imperative command to that region goes.
   *
   * Optional for `liveFeed`'s reason: three of the five routes are rendered
   * without it and a story renders this route with nothing at all.
   * `undefined` is *nothing has been commanded*, which is the state every
   * session is in until a reader runs something.
   */
  readonly workspaceCommand?: WorkspaceHighlightCommand | undefined;
  /**
   * **The reader cleared the highlight on the graph** — `Escape`, or a click
   * on empty canvas (Task 7.4.3, Story 7.4's AC 8).
   *
   * The command's one home is `App`'s own holder, so a gesture on this screen
   * has to reach it: the region clears its own ink immediately (so the
   * gesture needs no round trip to take effect) and this is how the holder
   * learns to stop holding it. Reported rather than decided here — this route
   * owns no part of the command's lifetime, exactly as it owns no part of the
   * live feed's.
   *
   * Optional for `workspaceCommand`'s reason: three routes render this
   * component without it and a story renders it with nothing at all. Absent
   * means *nobody is holding a command*, in which case there is nothing above
   * this screen for a reader's gesture to correct.
   */
  readonly onHighlightCleared?: (() => void) | undefined;
}

export function MarketOverview({
  liveFeed,
  onLiveSymbols,
  marketFeed,
  workspaceCommand,
  onHighlightCleared,
}: MarketOverviewProps = {}) {
  const overview = liveFeed?.overview;
  const observations = liveFeed?.observations ?? EMPTY_OBSERVATIONS;
  const fromSnapshot = liveFeed?.fromSnapshot ?? EMPTY_SNAPSHOT;

  /**
   * **The way back from a drag or a zoom, with no reload** (Task 6.2.3).
   * `Reset view` lives in `Region`'s `meta` slot — outside `MarketTopology`'s
   * own render tree — so reaching the mounted renderer from there needs an
   * imperative handle rather than a prop: there is no STATE here to hold
   * and re-pass, only a command aimed at a resource the component already
   * owns.
   */
  const topology = useRef<MarketTopologyHandle>(null);

  /**
   * **Which sector of the market the topology draws, read out of the address**
   * (Task 6.8.1).
   *
   * One reader on this route, handed to **two** consumers — the control in the
   * region's own chrome and the region itself — which is why it is read here
   * rather than inside either of them: two readers of one parameter are two
   * places for the default and the decoding to disagree, which is
   * `FRONTEND-STATE.md` §3's whole reason for the one-reader rule.
   *
   * It changes on a reader's press and never on a live batch, so the three
   * memo boundaries below are unaffected.
   */
  const topologyFilter = useTopologyFilter();

  /*
   * **The sector rows, derived once per frame — the first of this task's two
   * memo boundaries** (AC 6, and Task 3.6.5's two boundaries are the
   * precedent). `RankedList` and its `Row` are the second and third.
   *
   * The boundary earns its keep on this route rather than in theory: Task 3.6.5
   * measured the backend-health poll re-rendering this tree every 30 s and the
   * live feed costing 46–49 ms of script a minute, and Stories 4.4 and 4.5 land
   * two more regions on the same page. `liveFeed` is a new object on every tick
   * whether or not the aggregate moved, so the dependency is the **frame**
   * rather than the view: `sameLiveFeedView` keeps `overview`'s identity stable
   * across ticks that did not change it.
   *
   * `observations` is in the dependency list because the arrival mark reads it,
   * and that is the one input that genuinely changes every burst.
   */
  const sectors = useMemo(
    () => sectorPerformance(overview, observations, fromSnapshot),
    [overview, observations, fromSnapshot],
  );

  /*
   * **The order the sector list is holding, if a reader is in the region**
   * (Task 4.3.6).
   *
   * It is here because the region's head and the region's contents are two
   * different slots of one `<Region>`, and a badge that said `ORDER HELD` over a
   * list that was re-ordering is the two-speakers-disagreeing defect this screen
   * has already paid for once. One value, read by both.
   */
  const sectorHold = useOrderHold(sectors?.rows);

  /*
   * **Breadth, derived once per frame — the route's second memo boundary**
   * (Task 4.4.5).
   *
   * Memoised on `overview`'s **identity** and not on `liveFeed`, which is a new
   * object on every tick whether or not the aggregate moved: `sameLiveFeedView`
   * keeps the frame's identity stable across ticks that did not change it, so a
   * burst that carries no new overview re-renders nothing in this region.
   *
   * `observations` is deliberately **not** a dependency, unlike the sector
   * rows'. There is no arrival mark here and nothing per-security to hang one
   * off — `The breadth ledger.dc.html` §12 — so the one input that changes
   * every burst is one this region does not read.
   */
  const breadth = useMemo(() => marketBreadth(overview), [overview]);

  /*
   * **The company names, and they are the one thing on this screen that does
   * not come off the socket** (Task 4.5.5).
   *
   * A mover row prints a ticker and the company's name beside it, and the
   * overview frame carries **no name**: `WireOverviewFigure` is a symbol, a
   * state and a figure. The names live in `securities`, which reaches a browser
   * through the request this hook already makes for the Security Explorer, so
   * this route reads the same answer rather than growing a second source for
   * one fact.
   *
   * ## What it costs, measured rather than assumed
   *
   * `GET /securities` against the dev pair on 2026-10-08: **190,701 bytes, and
   * 20,034 with gzip**, in 124 ms, with an `ETag` and `cache-control: private,
   * no-cache` — so a second load revalidates to a 304. It is the landing
   * page's **only** HTTP request for market data and it is made for ten
   * strings, which is the honest statement of the trade.
   *
   * ## Why not on the frame, and why not a narrower endpoint
   *
   * A name never changes and the aggregate is rebuilt up to sixteen times a
   * minute, so putting ten names on it would re-send immutable data at the
   * cadence of the most volatile thing on the page — and they would have to
   * hang off `WireOverviewFigure`, which the proxy and sector sections share
   * and neither needs. A `GET /securities/names` endpoint is the third option
   * and it is premature: there is one consumer, and the response it would
   * narrow is already cached and revalidated.
   *
   * **Reversal trigger**: the first surface on this screen needing a *second*
   * field from the universe — a sector, a kind, an exchange. At that point the
   * universe is this page's dependency rather than one region's context, and
   * the three options are owed a comparison with a measurement.
   *
   * **It fired, silently, at Task 6.3.3 — found and recorded here at Story
   * 6.4's close rather than when it happened.** `equitySymbols` below reads
   * `security.kind`, a second field off the same universe, for the anomaly
   * band's `unscored` fallback population. The condition's own "at that
   * point" clause did not follow: `equitySymbols` is a second, independent
   * `useMemo` over `universe` rather than the universe becoming a page-wide
   * dependency something else reaches through, so the comparison the trigger
   * says is owed was never taken. Left as a finding rather than repaired —
   * two narrow memos reading two different fields off one map is not yet the
   * shape the trigger was written to catch, and re-deriving the comparison
   * now, after the fact and with no third reader waiting on it, would be
   * solving a problem this file does not have.
   *
   * ## The failure is quiet, by construction
   *
   * `useSecurities` never throws and this route never reads its failure state:
   * an unreachable universe leaves the map empty, every mover row's name track
   * is **blank room**, and the region keeps every figure it had. The name is
   * context; the ticker is the identifier, and it is on the row either way.
   *
   * **It was *labelled with its own ticker* until 2026-10-11** — which drew
   * the identifier twice in adjacent tracks, with the price column between
   * them dropped at 390. See `movers.ts`' `NAME_NOT_ARRIVED` (Task 4.7.5).
   * And the state is a **race** as much as a failure: the aggregate arrives
   * inside the socket's upgrade handler while this request measured 124 ms,
   * so a cold load paints movers with an empty map as a matter of course.
   * **No sentence, no retry and no `Try again` here** — Story 3.10's rule that
   * every surface but the one that owns a fact stays quiet, and the row would
   * otherwise grow an error state over a missing word.
   */
  const { view: universe, retry: retryUniverse } = useSecurities();

  /**
   * **The measured edge layer, fetched once** (Task 6.5.2) — read by one
   * region and so fetched here beside the universe rather than inside it,
   * which is this route's own arrangement for every other region's data.
   *
   * There is no retry and no failure rendering at this level on purpose: a
   * measurement that could not be read costs the topology one clause of its
   * accessible sentence and nothing else, because the graph is a function of
   * the universe and the correlation set is merged into it.
   */
  const relationships = useRelationships();
  const names = useMemo(
    () =>
      universe.state === "loaded"
        ? new Map(
            universe.securities.map((security) => [
              security.symbol,
              security.name,
            ]),
          )
        : EMPTY_NAMES,
    [universe],
  );

  /**
   * The 501 equities, by symbol — the population Task 6.3.3's `unscored`
   * fallback is scoped to (AC 4; the fifteen sector-ETF/proxy/hub nodes are
   * never in it, same exclusion Task 6.3.1's wire section already made and
   * Task 6.3.2's renderer already honours).
   */
  const equitySymbols = useMemo(
    () =>
      universe.state === "loaded"
        ? universe.securities
            .filter((security) => security.kind === "equity")
            .map((security) => security.symbol)
        : EMPTY_EQUITY_SYMBOLS,
    [universe],
  );

  /**
   * **The live anomaly band reaches the graph** (Task 6.3.3) — AC 4 and
   * AC 5's own stateful policy, kept in a `useRef` rather than React state
   * because it is a record of what has already been APPLIED to an
   * imperative resource, not a value this render derives.
   *
   * - `overview.anomalyBands` present → always apply it, and remember a
   *   real section has now been seen.
   * - `overview` present, `anomalyBands` absent, nothing real seen yet →
   *   this is the first word this route has ever had about scoring, and
   *   the word is "nothing was scored" — every equity draws `unscored`
   *   (AC 4: CI's permanent state, and the first ~46 s of a cold deploy).
   * - `overview` present, `anomalyBands` absent, a real section seen
   *   before → **do nothing** (AC 5: a rollback, a previous image, or two
   *   nightly tables a session apart never blanks what is already drawn).
   * - `overview` absent (the first paint, before any live frame has
   *   arrived at all) → do nothing; the renderer's own mount-time default
   *   is `normal`, exactly Story 6.2's shipped look, which is the correct
   *   picture for a few hundred milliseconds nobody has asked anything of
   *   yet.
   */
  const appliedRealAnomalyBands = useRef(false);

  /**
   * **Forgotten on a fresh universe, because the renderer itself is.** A
   * retry that succeeds gives `MarketTopology` a new `securities` array,
   * which re-runs ITS mount effect and mounts a brand new renderer whose
   * own default is `normal` for everyone — the same as any other fresh
   * mount. Without this, a reader who retries after this route had already
   * applied the `unscored` fallback once would be stuck on that renderer's
   * default `normal` look until the next frame happened to carry a REAL
   * section, which on CI is never.
   */
  useEffect(() => {
    appliedRealAnomalyBands.current = false;
  }, [universe]);

  useEffect(() => {
    if (overview === undefined) return;

    if (overview.anomalyBands !== undefined) {
      appliedRealAnomalyBands.current = true;
      topology.current?.setBands(
        anomalyTreatmentsFromWire(overview.anomalyBands),
      );
      return;
    }

    if (appliedRealAnomalyBands.current) return;

    appliedRealAnomalyBands.current = true;
    topology.current?.setBands(unscoredAnomalyTreatments(equitySymbols));
  }, [overview, equitySymbols]);

  /**
   * **The graph's own decaying mark, fired by `observations` advancing**
   * (Task 6.7.2, Open Decision 1) — never by `overview`'s own identity,
   * which changes on every one of the gateway's up-to-16-a-minute
   * recomputes whether or not any price actually moved
   * (`sameLiveFeedView`'s own docblock: *an aggregate whose figures are
   * byte-identical to the last one still reports a change*). `observations`
   * is the opposite: `withObservations` returns a genuinely new `Map`
   * reference only when a bar actually arrived, and the same reference
   * otherwise — the one signal on this frame that means *a live batch
   * reached this browser* rather than *the join ran again*.
   *
   * **The first change is skipped, not marked.** The connection's initial
   * snapshot is the first write to `observations` this component ever
   * sees, and a snapshot is *what we already held when you connected*,
   * never news (`arrival.ts`'s own rule for exactly this question, one
   * surface over). A later reconnect's snapshot is not told apart from an
   * ordinary burst here, and that is accepted rather than overlooked: fresh
   * data did reach the browser, the mark reads as *the market just
   * breathed*, and the direction of the error is the safe one — the same
   * trade `sameLiveFeedView` itself makes, for the same reason.
   */
  const markedFirstObservations = useRef(false);

  useEffect(() => {
    if (!markedFirstObservations.current) {
      markedFirstObservations.current = true;
      return;
    }

    topology.current?.markBurst();
  }, [observations]);

  /**
   * **The plate's own staleness and direction lines, kept current** (Task
   * 6.7.3, Open Decision 2 and the Task 6.6.2 hand-off) — a sibling effect
   * to the one above rather than the same one, because this fires on EVERY
   * `observations` change including the first: the plate needs the
   * connection's own initial snapshot available the instant a reader
   * selects a node, which is before any burst this route would ever mark.
   */
  useEffect(() => {
    topology.current?.setObservations(observations);
  }, [observations]);

  /**
   * **The graph lights up** (Task 7.4.2) — the first moment in this product
   * where starting an investigation on one page visibly changes another.
   *
   * `setBands`', `markBurst`'s and `setObservations`' exact shape, and the
   * fourth reason for it is this one's own: a command is a **command**, aimed
   * at an imperative resource this route does not own, and
   * `MarketTopology.tsx`'s declined `React.memo` boundary stays closed by
   * construction only while that region takes no prop of this kind at all —
   * its module docblock's fifth evaluation.
   *
   * **It fires on mount, which is the ordinary case rather than an edge
   * one.** A reader presses `Investigate` on `/securities/NVDA` and arrives
   * here seconds later, so the command is always older than this route. The
   * handle is attached and the renderer mounted before this effect runs
   * (React runs a child's effects before its parent's), and `MarketTopology`
   * holds what it is told and re-applies it to a canvas that mounts later —
   * so the first frame a reader ever sees already carries the highlight.
   *
   * **`undefined` is passed as `null`, not skipped.** This region's
   * `setHighlight` is the one home for *what is highlighted*, and clearing is
   * the same call — so a holder that goes back to `undefined` (Task 7.4.3's
   * subject: a reader's gesture, a terminal event, a dead channel) reaches the
   * renderer through this same line rather than through a second one somebody
   * has to remember to write.
   */
  useEffect(() => {
    topology.current?.setHighlight(workspaceCommand ?? null);
  }, [workspaceCommand]);

  /*
   * **The two movers lists, derived once per frame — the route's third memo
   * boundary** (Task 4.5.5).
   *
   * The sector rows' dependency list exactly: the **frame** rather than
   * `liveFeed`, because `sameLiveFeedView` keeps the frame's identity stable
   * across ticks that did not move the aggregate, plus `observations`, which is
   * the one input that genuinely changes every burst — and this region draws an
   * arrival mark off it. `names` is the fourth, and it changes once per page.
   */
  const movers = useMemo(
    () => marketMovers(overview, observations, fromSnapshot, names),
    [overview, observations, fromSnapshot, names],
  );

  /*
   * **The order BOTH movers lists are holding — one pin across two lists**
   * (Task 4.5.7).
   *
   * ## One hold, and the per-list version is refused rather than unbuilt
   *
   * `Region.onReaderWithin` is the region's own signal: non-bubbling
   * `pointerenter`/`pointerleave` on the region box plus bubbling
   * `focusin`/`focusout`, so there is **no per-list signal** without adding
   * listeners to each `<ol>`. That is not the reason it is one hold. A
   * list-scoped hold is **row scoping one level up**: it lets the losers list
   * move out from under a pointer that is *approaching* it diagonally across
   * the region, which is the failure the whole treatment exists to prevent.
   *
   * ## Why the concatenation is here and `useOrderHold` is unchanged
   *
   * The hook pins *the order that was on screen when the reader arrived*, and
   * for this region that order is two lists. One concatenated array makes the
   * pin one value — gainers at `0..N-1`, losers at `N..2N-1` — and `Movers`
   * applies it to each list separately, so neither list's internal order is
   * perturbed by the other's presence in the pin. **Nothing in the hook or in
   * `rowsInPinnedOrder` needed a second mode**; what did need new code is what
   * happens to a member the pin has never seen, which is that function's own
   * recorded decision.
   *
   * **It depends on the lists' identity rather than on the frame**, so it
   * re-derives exactly when `movers` does — which is the memo boundary above,
   * once per frame that moved the aggregate.
   */
  const moverRows = useMemo(
    () =>
      movers === undefined ? undefined : [...movers.gainers, ...movers.losers],
    [movers],
  );
  const moversHold = useOrderHold(moverRows);

  /*
   * **The ranked unusual rows, derived once per frame — the route's fourth
   * memo boundary** (Task 5.4.3).
   *
   * The movers memo's dependency list exactly, for its reasons: the **frame**
   * rather than `liveFeed`, because `sameLiveFeedView` keeps the frame's
   * identity stable across ticks that did not move the aggregate; plus
   * `observations`, which is the one input that genuinely changes every burst
   * and is what this region's arrival mark is drawn off; plus `names`, which
   * changes once per page.
   */
  const unusual = useMemo(
    () => unusualActivity(overview, observations, fromSnapshot, names),
    [overview, observations, fromSnapshot, names],
  );

  /*
   * **The order this region is holding** — one pin, one list, and the hook is
   * unchanged (Task 5.4.3).
   *
   * **This is the first region where the badge is the reader's whole
   * explanation.** On `Movers` a re-order has a witness: an arrival disc
   * fires beside the ticker whose bar landed. A percentile can change with
   * **no bar for its security at all** — its peers moved, or the window
   * rolled — so a reader can watch five rows re-order with no mark anywhere on
   * the page accounting for it. That is why Task 5.4.3 repaired the badge's
   * re-taken pin in `Region` rather than re-pointing the disc at the figure: a
   * second meaning for one mark is this product's most-repeated defect.
   */
  const unusualHold = useOrderHold(unusual?.rows);

  /**
   * **What investigations this process holds** (Task 7.6.1) — the region's own
   * fetch, beside the universe and the relationships rather than inside the
   * component, which is this route's arrangement for every other region's
   * data.
   *
   * **It does not ride the overview frame, and that is Gate 1's decision**:
   * three independent shaping passes found that coupling would make this
   * region silent out of hours and permanently silent on CI, because the
   * aggregate's cadence is a fact about the market and an investigation is a
   * fact about this process. So this is the second independent request on this
   * screen, after `Market topology`'s own relationships read.
   *
   * **And the second source on this screen with a `retry` beside its view**
   * (Task 7.6.2), which is `useSecurities`' own shape: the hook polls itself
   * while something is in flight and stops when nothing is, so the one action
   * a reader is ever offered here is the failure state's `Try again`.
   */
  const investigations = useInvestigationsList();

  /*
   * **The region's rows, derived once per answer — the route's fifth memo
   * boundary** (Task 7.6.1).
   *
   * Its dependency list is **not** the four the siblings above share: this
   * region reads no observation and no aggregate, so neither `overview` nor
   * `observations` is in it. What it depends on is the list answer, which
   * changes once per settled request, and `names`, which changes once per
   * page — so this memo holds across every one of the 13.6–32.2 renders a
   * minute the live feed already commits on this route.
   *
   * **`investigations.view` rather than `investigations`** since Task 7.6.2:
   * the hook now hands back a source, and the `retry` callback beside the view
   * is `useCallback`-stable — but depending on the whole object would make
   * this memo's dependency a new record on every render of this route, which
   * at 13.6–32.2 renders a minute is the memo deleted rather than loosened.
   */
  const investigationRows = useMemo(
    () => currentInvestigations(investigations.view, names),
    [investigations.view, names],
  );

  /*
   * **The set is served and this route renders what it is given.** The overview
   * frame is not scoped to a subscription — the gateway broadcasts it — so the
   * symbols arrive before this page has asked for anything, and what it asks
   * for afterwards is exactly the set the frame reported. A four-symbol array
   * written here would be the second home for a list `PRODUCT_SPEC.md` §6
   * already owns and `indexProxyTickers` already derives.
   *
   * **EVERY section the frame carries, not just `figures` — repaired 2026-10-07
   * by Task 4.4.1, and it had been a shipped defect since Story 4.3.** The
   * eleven sector benchmarks ride in `overview.sectors`, this route asked for
   * the four proxies only, and the gateway scopes both `bars` and `snapshot` to
   * what a client asked for (`if (!wanted.has(…)) continue`). So
   * `observations.get("XLK")` was permanently `undefined` and the arrival mark
   * Story 4.3 designed, drew and tested **could never fire on the deployed
   * page**. It was invisible at every level below the browser, because the unit
   * tests hand `sectorPerformance` an observations map directly and the browser
   * specs furnish their own frames — so the only thing that can see it is a
   * spec that lets the real gateway answer, which is what
   * `overview-frame-sections.spec.ts` now does.
   *
   * The rule that replaces the old one: **a section added to this frame owes a
   * line here**, because a region that draws a live figure or an arrival mark
   * from `observations` is drawing from a map this effect fills.
   *
   * **Keyed on the joined string rather than on the frame**, which is not a
   * micro-optimisation: the gateway recomputes the overview up to sixteen times
   * a minute, every one of them a new array, and an effect that re-ran on each
   * would push a new array into `App`'s state and re-render the whole tree at
   * that rate. `use-live-feed` already depends on a joined string for the same
   * reason one layer down.
   *
   * **And SORTED, which the four-proxy version did not need to be.** `figures`
   * arrives in `PRODUCT_SPEC.md` §6's declared order and never moves; `sectors`
   * arrives **in rank order**, so it re-orders whenever two sector moves cross
   * — and `use-live-feed` keys its own resubscribe on `symbols.join(",")`, also
   * order-sensitive. Keyed on the frame's order, a re-rank would push a new
   * array into `App`'s state and send a fresh `subscribe` for an identical set,
   * up to sixteen times a minute. A subscription is a **set**: its order carries
   * no meaning, so the key must not either.
   *
   * **Measured rather than argued** (Task 4.4.1, a throwaway Playwright
   * instrument against the dev pair, deleted). Sixteen overview frames, each
   * carrying the eleven sectors in a different rank order:
   *
   * | key          | `subscribe` messages on load | …across sixteen re-ranks |
   * | ------------ | ---------------------------- | ------------------------ |
   * | sorted       | 2 (`[]`, then the fifteen)   | **0**                    |
   * | frame order  | 2                            | **16**                   |
   *
   * And the widening itself is free at this scale: forty bursts of fifteen
   * observations produced **no long task at all** — `PerformanceObserver`
   * reported zero `longtask` entries, so nothing came near
   * `PRODUCT_SPEC.md` §28's 50 ms. The cost this route has to respect is the
   * 518-row table's on the neighbouring page, not fifteen cells here.
   *
   * ## The movers' ten, added 2026-10-08 by Task 4.5.5 — and this section's
   * membership MOVES, which the other two do not
   *
   * `figures` arrives in `PRODUCT_SPEC.md` §6's declared order and never
   * changes membership; `sectors` re-orders but is always the same eleven, so
   * the sort above makes a re-rank free (measured at sectors: sixteen re-ranks,
   * **0** resubscribes). A top-N is different in kind — **who is in it is the
   * answer** — so every membership change sends a fresh `subscribe`, and
   * `market-gateway.ts` answers every `subscribe` with a snapshot **plus a full
   * `overviewMessage()` rebuild**, the ~3.9 ms join, per browser.
   *
   * ### Measured rather than reasoned, over three real sessions
   *
   * A throwaway instrument (deleted) replayed `market_bars` minute by minute
   * over the 503 tracked equities, reproducing the eligibility window and
   * running the **shipped** `selectMovers` at `MOVERS_PER_SIDE`, and counted
   * how often the ten-symbol set changed:
   *
   * | session    | minutes | membership changes | per minute | distinct names drawn |
   * | ---------- | ------- | ------------------ | ---------- | -------------------- |
   * | 2026-09-11 | 390     | 171                | **0.44**   | 39 of 514            |
   * | 2026-09-10 | 390     | 105                | **0.27**   | 39 of 514            |
   * | 2026-09-04 | 390     | 83                 | **0.21**   | 22 of 514            |
   *
   * The busiest ten-minute block of the three was **10 changes**, just after
   * the open, i.e. a peak near one a minute. So **the current top-N is
   * subscribed to**, and the cost is 0.21–0.44 rebuilds a minute against the
   * sixteen a minute the gateway performs anyway — **under 3%** of a load this
   * page already imposes, for a subscription that is exactly the set on screen.
   *
   * ### The alternative, and why it lost
   *
   * A **stable superset** — the monotonic union of every name the lists have
   * drawn since the page opened — was measured in the same run and is cheaper
   * on this one axis: **12–24 resubscribes a session** rather than 83–171,
   * because it settles after 22–39 distinct names. It was rejected because
   * every one of those names then streams bars this page draws nothing from,
   * for the rest of the session, and the subscription stops being *what this
   * screen is showing* — which is the one thing a reader of this effect can
   * check. A superset is also unbounded in principle: nothing says a volatile
   * session's union is 39 rather than 300.
   *
   * **Reversal trigger**, as a condition: a measured membership rate above
   * ~4 a minute sustained over a session — an order of magnitude on the
   * figures above, and the point at which the resubscribes overtake the
   * gateway's own cadence — **or** a second churning section on this frame,
   * because two of them multiply on one key rather than adding.
   *
   * ## Amended by Task 6.7.1 — 2026-11-10: superseded, by the Product Owner's
   * own choice rather than by either reversal trigger above firing
   *
   * Story 6.7's Gate 1 put the widening question to all six shaping roles,
   * who were unanimous that the per-section key above should stay — neither
   * trigger had fired, the measured resubscribe rate stayed under 3% of the
   * gateway's own load, and the topology's own `Intensity`/staleness facts
   * (Task 6.7.3) only need a node's data once it is *selected*, not before.
   * **The Product Owner chose to widen anyway**, to the full tracked
   * universe, so that selecting ANY of the 516 nodes — not only the ~25–30
   * this key ever named — has a live fact to show. That is a product
   * decision this file cannot re-argue; what follows is the design it
   * produced.
   *
   * Everything above this amendment is the reasoning for the key this
   * widening REPLACES, left standing because it is why the narrow key was
   * right until this story, and because the resubscribe-cost arithmetic it
   * derived (0.21–0.44 rebuilds a minute, under 3% of the gateway's load) is
   * exactly what the widening now retires: a subscription fixed at mount,
   * from the universe fetch, resubscribes only on a retry — not 12–171 times
   * a session, but close to **once**. The real cost this trades it for is a
   * larger steady-state `observations` map and a larger `bars` frame on every
   * batch, measured in Task 6.7.1's own record below rather than estimated
   * here.
   */
  const liveSymbols = useMemo(
    () =>
      universe.state === "loaded"
        ? universe.securities.map((security) => security.symbol)
        : EMPTY_LIVE_SYMBOLS,
    [universe],
  );

  // Declared here and withdrawn on unmount, which is `SecurityExplorer`'s rule:
  // a screen that stops being shown stops asking.
  useEffect(() => {
    onLiveSymbols?.(liveSymbols);
    return () => {
      onLiveSymbols?.([]);
    };
  }, [liveSymbols, onLiveSymbols]);

  return (
    <>
      {/*
       * **The route's accessible name, and nothing drawn — Task 4.1.3.**
       *
       * A summary paragraph stood here until 2026-09-25, describing the whole
       * screen: *index and ETF summaries, an unusual activity feed, market
       * breadth, sector performance and the topology.* It said what the seven
       * `filledBy` sentences below already say, in one more place — and one
       * fact with two homes is the defect this product has shipped twice, in a
       * chrome cell and in a provenance ledger, both inheriting a word that had
       * stopped being true.
       *
       * It was harmless while every region was a deferral and the paragraph
       * summarised deferrals. It stops being harmless the moment a region
       * carries a figure, which is Story 4.2.
       *
       * **What replaces it is nothing** (`Market overview.dc.html` §05): the
       * first thing on this screen is a fact about the market rather than a
       * sentence about the application. A page title was drawn and rejected —
       * the Security Explorer earns its heading by having a *subject* beside
       * it, and this screen's subject is the market, which the masthead already
       * frames. A shorter paragraph was rejected as the same defect at a
       * smaller size.
       *
       * The `h1` stays because a route needs one: the document outline, the
       * landmark list and a screen reader's heading navigation all read it, and
       * none of them is helped by the sentence that used to sit under it.
       */}
      <h1 className={styles.routeName}>Market Overview</h1>

      {/*
       * **The market summary, and it is a strip rather than a region in the
       * grid — `Market overview.dc.html` §01.**
       *
       * Task 1.5.4 left the index/ETF summary and sector performance unplaced
       * on purpose — *where they belong is a question about their shape, and
       * Epic 4 is the first thing that will know it* — and this is the answer
       * to the first half. Four named securities, read before a reader's eye
       * has moved, and the only thing on this screen that answers §1's *what is
       * happening* without an aggregate behind it.
       *
       * It sits outside `.regions` because it is not on the grid's proportions:
       * the grid is §9's 3:1 and 2:1 emphasis, and a headline strip that took a
       * row of it would push the primary area down by a third of the viewport
       * to hold four figures.
       */}
      <div className={styles.summary}>
        {/*
         * **`Market proxies`, renamed from `Market summary` on 2026-09-26.** It
         * is already the product's word for exactly these four — the
         * `/securities` group heading, and `Market proxy` on the security
         * page's classification line — and on a screen where three later
         * regions summarise all 518, `Market summary` promises the broadest
         * view and delivers the narrowest.
         *
         * **No `filledBy` and no `awaiting`.** The sentence was a caption for
         * something a reader can now see, and `Region` keys `reserved` on
         * `children === undefined` so the state cannot linger by accident — but
         * the tag is a string and a string has to be deleted.
         */}
        <Region name="Market proxies">
          <MarketProxyStrip
            overview={overview}
            observations={observations}
            fromSnapshot={fromSnapshot}
          />
        </Region>
      </div>

      <div className={styles.regions}>
        {/*
         * **SOURCE ORDER IS THE ≤860 ORDER — Task 4.4.7, and it is a decision
         * with a cost rather than a tidy-up.**
         *
         * The six regions below are written in the order the one-column layout
         * draws them: `breadth, sectors, movers, topology, unusual,
         * investigations`. Every one of them names its own grid area, so this
         * file's order decides nothing visual at any width — the stylesheet's
         * three `grid-template-areas` blocks do — and what it decides is the
         * **focus and reading order**, which is not a free variable: there are
         * six tab stops inside `.regions`, because `Region` passes `scrollable`
         * unconditionally and `Panel` renders `tabIndex={scrollable ? 0 :
         * undefined}`.
         *
         * **Story 4.4's own premise said there was not one tab stop here. There
         * are six, and the mismatch had been shipped since Task 4.1.3** —
         * Story 4.6's `STORY.md`, `Panel.tsx`'s docblock and `RankedList.tsx`
         * all already said so. What breadth changed is only that the stop the
         * eye meets second became the first one with a figure under it.
         *
         * **Why the ≤860 order and not the wide one.** Source order can express
         * exactly one layout, so it should express the one where order *is* the
         * meaning. At ≤860 the stylesheet's own comment is that *order is the
         * only hierarchy left* — one column, six regions, a reader meeting them
         * in sequence. At 1440 and 1024 the grid is two-dimensional and
         * column-major, so there is no single visual sequence for the DOM to
         * agree or disagree with.
         *
         * **The cost, stated rather than hidden.** At ≥861 a keyboard reader
         * now gets `breadth → sectors → movers → topology → unusual →
         * investigations` against a grid whose rows read `topology unusual /
         * sectors breadth / movers investigations`. So at those widths focus
         * order is not visual order. Accepted because in two columns the eye is
         * not performing a sequence: there is no reading order there to
         * disagree with, and the alternative — a source order matching the wide
         * grid — puts the ≤860 mismatch back on the layout where sequence is
         * the entire hierarchy, and on the narrower viewport.
         *
         * **Reversal trigger**: the first region on this screen whose content a
         * reader must traverse in order *at a wide width* — a numbered sequence,
         * a stepper, a form, or two regions where one's figure is read against
         * the other's. At that point the wide layout acquires a reading order
         * and this decision is owed a re-take; today it has none.
         *
         * `overview-region-order.spec.ts` asserts the DOM order against the
         * geometric top-to-bottom order at 768, which is the half of this that
         * a machine can check.
         */}
        {/*
         * **The breadth ledger — Story 4.4, and the first thing on this screen
         * that answers whether a 2% index move is everything or five names.**
         *
         * `awaiting` is gone because the work has landed. `filledBy` stays for
         * the one state where there is nothing to draw, and is narrower than it
         * was: *how much of the market* was the sentence this region's own
         * denominator exists to refuse — the count is over the **503 equities**
         * we track, which is the S&P 500 by curation and is a narrower thing
         * than the market.
         *
         * **`breadth === undefined` is two states, and they are told apart by
         * the frame rather than by the section** — `Sector performance`'s rule
         * one region across, for the same reason. `overview` present with no
         * readable breadth is a **rollback pinning a previous image**: that
         * gateway will never send a section, so the honest answer is the
         * region's own sentence. `overview` absent is the **first paint**, a few
         * hundred milliseconds on every load, where the same sentence would be
         * a promise the next frame breaks — and the panel it sits in is 103 px
         * at 768 and 139 at 390 against the filled height, so saying nothing
         * and holding the room is what keeps the lower page still.
         *
         * **The sentence for the state where nothing EVER arrives is Task
         * 4.4.6's**, together with the `useWaited` floor the sibling already
         * reuses.
         *
         * ## This sentence carries NO figure, and it carried one for a day
         *
         * **Corrected 2026-10-07 by Task 4.4.8, found by producing the state
         * rather than by reading the line.** It read *"among the 503 companies
         * we track"*, and the state it renders in is **precisely the state
         * where this screen has no readable denominator**: the frame arrived
         * and its breadth section was refused. The grid's
         * `17-measured-over-tracked` drew the consequence — a frame carrying
         * **`tracked: 400`**, its section refused, and the region saying
         * **503**. Reachable by rollback.
         *
         * Everywhere else in this story the set size is read off the frame,
         * because `BreadthClaim`'s own docblock says a literal `503` is *a lie
         * with no symptom the day a constituent is delisted* — and here there
         * is nothing to read it off, which is the whole reason the section was
         * refused. So the repair is not a different number: it is **no
         * number**, which is ADR 0029's defer rule applied to the clause rather
         * than to the region. The sentence says what the region is for; the
         * population is stated by `BreadthLedger` in the states that have one.
         */}
        <Region
          className={styles.areaBreadth}
          name="Market breadth"
          filledBy={
            breadth === undefined && overview !== undefined
              ? "Advancing, declining and unchanged among the companies we track, over the number of them the count could see."
              : undefined
          }
        >
          {breadth === undefined ? (
            overview === undefined ? (
              <BreadthLedgerReservation />
            ) : undefined
          ) : (
            <BreadthLedger view={breadth} />
          )}
        </Region>

        {/*
         * **Eleven sectors, ranked — Story 4.3, and the first thing on this
         * screen a reader could not have got from a security page.**
         *
         * `awaiting` is gone because the work has landed: `Region` renders the
         * tag only while `children === undefined`, but a forgotten
         * `awaiting="Story 4.3"` beside shipped sector data is exactly the
         * claim that component's comment says nothing in this repository can
         * read. `filledBy` stays for the one state where there is nothing to
         * draw and is narrower than it was — *each carrying what its figure is
         * computed over* described the **aggregate** option, and the owner chose
         * the ETF's own move, so this region has no denominator at all.
         *
         * **`sectors === undefined` is TWO states rather than one, and Task
         * 4.3.7 tells them apart.** The read side keeps `sectors` and
         * `sectorLadderStep` optional because a rollback pins a previous image,
         * so a new bundle can legitimately meet an old gateway that sends no such
         * section. That gateway will never send one, so the honest answer is the
         * region's own reserved panel and its sentence — *nothing here yet*, the
         * vocabulary this screen already has.
         *
         * **No frame at all is the other state, and it lasts a few hundred
         * milliseconds on every load.** The same sentence there would be a
         * promise the next frame breaks, and the panel it sits in is **103 px at
         * 768 and 121 at 390** against 461 and 437 filled — so the landing page
         * stepped ~316 px on a phone a moment after it painted. So that state
         * holds the region's real geometry, invisibly
         * (`SectorPerformanceReservation`), and says nothing at all. The
         * discriminator is the **frame** rather than the section: `overview`
         * present with no readable sectors is the rollback; `overview` absent is
         * the first paint.
         */}
        <Region
          className={styles.areaSectors}
          name="Sector performance"
          filledBy={
            sectors === undefined && overview !== undefined
              ? "Eleven sector benchmark ETFs, ranked by today’s move."
              : undefined
          }
          /*
           * **The hold is scoped to the region, never to a row.** A row-scoped
           * hold lets rows move out from under an *approaching* pointer, and the
           * region's own box is the only element here a keyboard reader can be
           * at: `Region` passes `scrollable`, which makes the section the
           * region's one tab stop.
           */
          onReaderWithin={sectorHold.onReaderWithin}
          meta={
            sectors === undefined ? undefined : (
              <SectorPerformanceMeta view={sectors} held={sectorHold.held} />
            )
          }
        >
          {sectors === undefined ? (
            overview === undefined ? (
              <SectorPerformanceReservation />
            ) : undefined
          ) : (
            <SectorPerformance view={sectors} pinned={sectorHold.pinned} />
          )}
        </Region>

        {/*
         * **The two ranked lists — Story 4.5, and the first thing on this
         * screen that answers *where should I look*.**
         *
         * `awaiting` is gone because the work has landed; `filledBy` stays for
         * the one state where there is nothing to draw.
         *
         * **The noun was repaired on 2026-10-08 by Task 4.5.6.** It read *the
         * securities we track*, which is **518** — the four index proxies and
         * the eleven sector SPDRs included — where the set this region ranks
         * over is the **503 companies**, by `eligibleMoves`' positive
         * membership test and the owner's Gate 1 decision. It is now
         * *companies*, which is the noun `measured-set.ts` uses in the one
         * clause both ranked regions state.
         *
         * **`the-population-is-never-a-literal` does not catch it and cannot
         * be widened to**: that clause fires on a **digit** beside `we track`,
         * and this sentence has none — the whole defect is a wrong noun with no
         * figure anywhere near it. See that check's own comment for the two
         * widenings considered and refused; the honest position is that the
         * guard here is this comment rather than a grep.
         *
         * **`movers === undefined` is TWO states, told apart by the FRAME
         * rather than by the section** — the rule both regions above follow, and
         * for the same reason. `overview` present with no readable movers
         * section is a **rollback pinning a previous image**: that gateway will
         * never send one, so the honest answer is the region's own sentence.
         * `overview` absent is the **first paint**, a few hundred milliseconds
         * on every load, where the same sentence is a promise the next frame
         * breaks — and at 768 and 390 the grid row is content-sized, so the
         * reservation is what keeps the lower page still.
         *
         * **An EMPTY section is neither**, and that is this region's one
         * departure from its siblings: two empty lists are *nothing was
         * rankable*, which is CI's permanent state, most of a weekend and the
         * first minute of every session. `Movers` draws it — ten held rows and
         * two headings, with its own sentence after `useWaited`'s floor — so
         * the region says what it has rather than reserving itself invisibly
         * for ever. `marketMovers` returns the empty lists rather than
         * `undefined` precisely so that this branch cannot collapse them.
         *
         * **`MoversMeta` takes the view since Task 4.5.6**, for the one
         * judgement that had to be taken with the sentence rather than beside
         * it: `Top 5 each way` **falls silent when nothing was selected**, on
         * `SectorPerformanceMeta`'s precedent, because a bound stated over two
         * empty lists is a claim about a selection that selected nothing. The
         * `ORDER HELD` badge and the hold that produces it are Task 4.5.7's,
         * and the slot's room is already reserved so nothing moves either way.
         */}
        <Region
          className={styles.areaMovers}
          name="Movers"
          filledBy={
            movers === undefined && overview !== undefined
              ? "The largest moves among the companies we track, up and down, ranked while the session runs."
              : undefined
          }
          /*
           * **The hold is scoped to the region, never to a list and never to a
           * row** (Task 4.5.7). `Region` passes `scrollable`, which makes the
           * section the region's one tab stop, so this is also the only element
           * at which a keyboard reader can be said to be *here* — and the four
           * states it answers are pointer in neither, in gainers, in losers,
           * and focus in one while the pointer is in the other.
           */
          onReaderWithin={moversHold.onReaderWithin}
          meta={
            movers === undefined ? undefined : (
              <MoversMeta view={movers} held={moversHold.held} />
            )
          }
        >
          {movers === undefined ? (
            overview === undefined ? (
              <MoversReservation />
            ) : undefined
          ) : (
            <Movers view={movers} pinned={moversHold.pinned} />
          )}
        </Region>

        {/*
         * **The landing page's primary area, drawing the market** (Task
         * 6.2.1) — the region this screen has been reserving a band for since
         * 2026-09-25.
         *
         * **No `filledBy` and no `awaiting`.** The sentence it had said *"the
         * securities graph, in WebGL — 516 nodes clustered by sector, sized by
         * liquidity, moving with the market"*, and this epic has falsified all
         * three of those claims: ADR 0048 ships a hand-rolled Canvas2D
         * renderer, a node's size encodes its **kind** rather than its
         * liquidity, and nothing moves with the market until Story 6.7. It
         * goes with the hatch rather than being rewritten, which is this
         * screen's own judgement every time a region has been filled: a
         * caption for a drawing immediately below it is a second home for
         * what the drawing says.
         *
         * **The universe is the `useSecurities()` call this route already
         * makes** — the movers' name map has read it since Task 4.5.5 — so
         * mounting a graph of 516 securities here adds **no request**. The
         * region's own absence states are the component's, which is Story
         * 6.1's acceptance criterion 7: DOM text sibling to the canvas, not a
         * sentence painted into it.
         */}
        <Region
          className={styles.areaTopology}
          name="Market topology"
          /*
           * **`Reset view` — the way back from a drag or a zoom with no
           * reload** (Task 6.2.3). A no-op while nothing is mounted
           * (`MarketTopologyHandle.resetView`'s own contract), so the button
           * is always present rather than appearing and disappearing with
           * the universe's state — the same reasoning `Region` itself
           * applies to being a tab stop unconditionally (ADR 0039):  a
           * control that comes and goes under a reader is worse than one
           * that is briefly inert.
           */
          meta={
            /*
             * **One wrapper, so this region's meta can WRAP** (Task 6.8.1) —
             * `Panel.meta` is a nowrap flex row shared by eight regions, and
             * the measurement that forced this is in
             * `MarketOverview.module.css` beside the rule: with three items
             * in it, the header no longer fits at 390 and the title is
             * squeezed to 10 px over two lines. A wrapper this region owns is
             * the local answer; widening `Panel` would change seven other
             * headers for one region's problem.
             */
            <div className={styles.topologyMeta}>
              {/*
               * **The sector filter** (Task 6.8.1) — twelve destinations, each
               * a `<Link>` resolved at render, in the region's own chrome
               * rather than on the canvas or in the plate (`STORY.md`'s Work
               * item, and Gate 1's own decision that a filter is never a third
               * kind of canvas press).
               *
               * **First in the slot, so the two controls read as a pair at the
               * right-hand end and the static legend sits between them and the
               * title.** Measured with `pnpm probe` at all four widths — see
               * `MARKET-OVERVIEW.md` §1.1 — because this slot already
               * overflows its own header at 390, which is why the legend is
               * hidden there.
               */}
              <SectorFilter filter={topologyFilter} />
              {/*
               * **The band filter** (Task 6.8.2) — five destinations, four of
               * them toggles, sharing `FilterDisclosure` with the control
               * above it rather than being a second copy of its four
               * dismissals.
               *
               * **Beside the sector rather than inside it**, which is a
               * decision rather than a layout: the two axes are different
               * kinds of criterion (a curated column against a live
               * measurement) and a reader stacks them, so two controls each
               * naming their own subject is what says *sector AND band*. One
               * combined trigger would have to name both values in one
               * string, which is the `nowrap` width this header has no room
               * for at 390.
               */}
              <BandFilter filter={topologyFilter} />
              {/*
               * **The band key** (Task 6.3.4) — a static, non-interactive
               * glossary of the four band words, gated on `pnpm probe`
               * confirming the room: measured 764 px of clear space between
               * the heading and this slot at 1440, against ~140 px this
               * string needs. No focusable children, no new tab stop; the
               * vocabulary is also stated in `topologyDrawnSentence`
               * (`MarketTopology.tsx`), so this is the sighted reader's
               * equivalent rather than a second source of it.
               */}
              <span className={styles.topologyLegend}>
                normal · elevated · high · extreme
              </span>
              {/*
               * **`Reset view` — the way back from a drag or a zoom with no
               * reload** (Task 6.2.3). A no-op while nothing is mounted
               * (`MarketTopologyHandle.resetView`'s own contract), so the
               * button is always present rather than appearing and
               * disappearing with the universe's state — the same
               * reasoning `Region` itself applies to being a tab stop
               * unconditionally (ADR 0039): a control that comes and goes
               * under a reader is worse than one that is briefly inert.
               */}
              <Button
                aria-label="Reset view — the market topology"
                variant="secondary"
                icon="refresh"
                onClick={() => topology.current?.resetView()}
              >
                Reset view
              </Button>
            </div>
          }
        >
          <MarketTopology
            ref={topology}
            universe={universe}
            /*
             * **Which securities move together — a SECOND request, and this
             * region's first dependency whose failure costs it no ink** (Task
             * 6.5.2). `useRelationships()` holds one state object and replaces
             * it only on a settled response, so this prop's identity changes
             * once per page load rather than at feed cadence: the module
             * docblock's declined `React.memo` boundary in
             * `MarketTopology.tsx` is unaffected, and its reversal trigger —
             * *the first prop this region takes that changes at feed cadence*
             * — is still unmet.
             */
            relationships={relationships}
            /*
             * **The criterion, as the address names it** (Task 6.8.1) — a prop
             * rather than a call on `MarketTopologyHandle`, and that component's
             * own `filter` docblock carries the division: `setBands` is a
             * command because the route owns a stateful policy, and this is
             * state the route holds (in the URL) and re-passes. Its identity
             * changes on a press and never on a batch.
             */
            filter={topologyFilter}
            /*
             * **`useSecurities().retry` — Decision 3 makes this region the
             * owner of *the tracked universe is not available*** (Task
             * 6.2.4). Already `useCallback`-stable, so this is the same
             * identity across every one of this route's renders that
             * `retryNotWiredYet`'s own module-scope placeholder was built to
             * provide, now reaching something real.
             */
            onRetry={retryUniverse}
            /*
             * **The reader's own way out of a highlight, reported upward**
             * (Task 7.4.3) — the one prop on this region that carries a fact
             * from the canvas to the host rather than the other way, and it
             * exists because the host is where the command lives. Without it
             * the region's own `Escape` would clear the ink and the next
             * unrelated re-render of this route would put it straight back,
             * out of a holder still holding what the reader dismissed.
             *
             * `App` passes a `useCallback`-stable function, so the module
             * docblock's declined `React.memo` boundary is untouched: this
             * prop's identity changes never, let alone at feed cadence.
             */
            {...(onHighlightCleared === undefined
              ? {}
              : { onHighlightCleared })}
          />
        </Region>

        {/*
         * **The landing page's last reserved region, filled** (Task 5.4.3).
         *
         * ## `unusual === undefined` is TWO states, told apart by the FRAME
         *
         * The rule its three siblings follow, for the same reason. `overview`
         * present with no readable section is a **rollback pinning a previous
         * image** — or a section `readUnusual` refused, which is the same
         * absence rather than a discarded frame carrying four true prices —
         * so that gateway will never send one and the honest answer is the
         * region's own sentence. `overview` absent is the **first paint**, a
         * few hundred milliseconds on every load, where the same sentence is
         * a promise the next frame breaks; at 768 and 390 the grid row is
         * content-sized, so the reservation is what keeps the lower page
         * still.
         *
         * **An EMPTY list is neither**, which is `Movers`' departure
         * inherited: no rows means *nothing was rankable*, which is CI's
         * permanent state (516 securities, zero bars, no baseline
         * generation), about 80% of the week while the market is shut, and
         * the first minutes of every session. `unusualActivity` returns the
         * empty rows with their own sentence rather than `undefined`
         * precisely so this branch cannot collapse them.
         *
         * **The `filledBy` sentence goes with the placeholder**, and with it
         * the `EPIC 5` tag — which makes the region's header **four pixels
         * shorter** than it was, because a reserved region's tag renders a
         * 26 px `meta` where a filled region's head slot is 22.
         */}
        <Region
          className={styles.areaUnusual}
          name="Unusual activity"
          filledBy={
            unusual === undefined && overview !== undefined
              ? "The companies whose recent five-minute move sits furthest out in their own 60-session history, ranked while the session runs."
              : undefined
          }
          /*
           * **The hold is scoped to the region, never to the list and never
           * to a row** — `Movers`' decision, unchanged. `Region` passes
           * `scrollable`, which makes the section the region's one tab stop,
           * so this is also the only element at which a keyboard reader can
           * be said to be *here*.
           */
          onReaderWithin={unusualHold.onReaderWithin}
          meta={
            unusual === undefined ? undefined : (
              <UnusualMeta view={unusual} held={unusualHold.held} />
            )
          }
        >
          {unusual === undefined ? (
            overview === undefined ? (
              <UnusualReservation />
            ) : undefined
          ) : (
            <Unusual view={unusual} pinned={unusualHold.pinned} />
          )}
        </Region>

        {/*
         * **The landing page's last reserved region, filled** (Task 7.6.1) —
         * and the sentence that stood here goes with the hatch rather than
         * being rewritten, which is this screen's own judgement every time a
         * region has been filled: a caption for a list immediately below it is
         * a second home for what the list says. What it said —
         * *"Investigations in flight — running, awaiting input and completed.
         * Epic 10 lets the agent start them."* — was also two-thirds false by
         * the time it came off: `awaiting input` has no producer anywhere in
         * this epic, and an agent starting one is still Epic 10's.
         *
         * ## `investigationRows === undefined` is ONE state here, not two
         *
         * Its four siblings tell *a frame arrived carrying no section* from *no
         * frame yet* by reading `overview`, because a rollback can pin a
         * gateway that will never send a section. This region has no frame and
         * no section: a request either settled or it has not. So there is one
         * absence — **nothing has settled yet**, which is the first few hundred
         * milliseconds of every load and nothing else. ~~and, for now, a
         * failed request too~~ — **false since Task 7.6.2**: a failure is its
         * own state on `InvestigationsListView`, and the region draws it
         * itself, with a sentence, a `Try again` where retrying is worth
         * offering, and a correlation id.
         *
         * **An EMPTY list is NOT that absence**, which is `Movers`' and
         * `Unusual`'s departure inherited rather than re-decided: no rows means
         * *this process holds none*, which is CI's permanent state, every fresh
         * deployment's, and every session before a reader's first press. The
         * region draws it — five held rows with its own sentence over them —
         * rather than reserving itself invisibly for ever.
         *
         * **No `filledBy` and no `awaiting`.** `Region` keys `reserved` on
         * `children === undefined`, so passing children is what flips it — but
         * the tag is a string and a string has to be deleted.
         */}
        <Region
          className={styles.areaInvestigations}
          name="Current investigations"
        >
          {investigationRows === undefined ? (
            <CurrentInvestigationsReservation />
          ) : (
            <CurrentInvestigations
              view={investigationRows}
              onRetry={investigations.retry}
            />
          )}
        </Region>
      </div>

      {/*
       * **One source note for the screen** (Task 4.2.7), after the last region
       * and before `AppFooter` — the position and the grain the Security
       * Explorer already uses, last in reading order because it qualifies
       * everything above it.
       *
       * **Not one per region and not one inside the strip.** `PROVENANCE.md`
       * §1.3's rule transfers verbatim, and it exists because five correct
       * additions made one at a time produce a footnote pile — which is
       * precisely what would happen here, with 4.3, 4.4 and 4.5 each landing a
       * region with figures in it. `one-provenance-note-on-the-landing-route`
       * refuses a second.
       *
       * It is handed the **same frame the strip is drawing**, so the note and
       * the picture cannot describe different answers.
       */}
      <OverviewSourceNote
        overview={overview}
        feed={marketFeed ?? CHECKING}
        /*
         * **Independent of `overview`, by design** (Task 6.2.4) — the graph
         * is a function of `universe`, the `useSecurities()` request this
         * route already makes for the movers' name map, never of this
         * aggregate.
         */
        topologyDrawn={universe.state === "loaded"}
      />
    </>
  );
}

/**
 * What the note is told when the route is rendered without a feed answer — a
 * story, or a test that renders the route bare.
 *
 * `checking` rather than `not-configured`, because *nobody has asked yet* and
 * *the deployment has no provider* are different facts and only the first is
 * true of a route with no prop. It is also the one state that suppresses the
 * feed clause without a positive match (`chromeAlreadyNames`), so an absent
 * answer makes the note say less rather than claim more.
 */
const CHECKING: MarketFeedView = { state: "checking" };

// Stable empties, so a route rendered without a feed does not hand the strip a
// new Map on every render.
const EMPTY_OBSERVATIONS: ReadonlyMap<string, Bar> = new Map<string, Bar>();
/** The same, for the universe that has not arrived — see `names`. */
const EMPTY_NAMES: ReadonlyMap<string, string> = new Map<string, string>();
const EMPTY_SNAPSHOT: ReadonlySet<string> = new Set();
/** The same, for `equitySymbols` — Task 6.3.3's anomaly-band fallback. */
const EMPTY_EQUITY_SYMBOLS: readonly Ticker[] = [];
/** The same, for `liveSymbols` before the universe fetch has settled — Task 6.7.1. */
const EMPTY_LIVE_SYMBOLS: readonly Ticker[] = [];
