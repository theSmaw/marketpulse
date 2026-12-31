import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router";

import type { LiveFeedView } from "../market/index.js";

import { AbnormalMove } from "../components/AbnormalMove/AbnormalMove.js";
import {
  AnomalyHistory,
  AnomalyHistoryMeta,
} from "../components/AnomalyHistory/AnomalyHistory.js";
import { BarSeriesPanel } from "../components/BarSeriesPanel/BarSeriesPanel.js";
import { Button } from "../components/Button/Button.js";
import { InvestigationChecklist } from "../components/InvestigationChecklist/InvestigationChecklist.js";
import { ChartAxis } from "../components/PriceChart/ChartAxis.js";
import { PageHeader } from "../components/PageHeader/PageHeader.js";
import { Region } from "../components/Region/Region.js";
import { RelativePerformance } from "../components/RelativePerformance/RelativePerformance.js";
import { RegionPlaceholder } from "../components/RegionPlaceholder/RegionPlaceholder.js";
import { SecurityIdentity } from "../components/SecurityIdentity/SecurityIdentity.js";
import { storedHistoryFor } from "../components/PriceChart/chart-vacancy.js";
import { SourceNote } from "../components/SourceNote/SourceNote.js";
import { SecuritySearch } from "../components/SecuritySearch/SecuritySearch.js";
import { UniverseTable } from "../components/UniverseTable/UniverseTable.js";
import { TimeWindowControl } from "../components/TimeWindowControl/TimeWindowControl.js";
import { VolumeChart } from "../components/PriceChart/VolumeChart.js";
import {
  seriesWindowFor,
  timeframeForSessions,
  useBarSeries,
} from "../market/index.js";
import type { MarketFeedView } from "../use-market-feed.js";
import { useInvestigation } from "../investigations/index.js";
import type {
  InvestigationControl,
  WorkspaceHighlightState,
} from "../investigations/index.js";
import { useAnomalyHistory } from "../use-anomaly-history.js";
import { useSecurities } from "../use-securities.js";
import { securityPath } from "./paths.js";
import { useSecuritySymbol } from "./use-security-symbol.js";
import { useTimeWindow } from "./use-time-window.js";
import page from "./SecurityExplorer.module.css";

// PRODUCT_SPEC.md §8.3 — "What is happening with this security?".
//
// **The first screen in MarketPulse that renders something true** (Task 2.4.3),
// and since Task 2.4.4 the first one that has been designed rather than merely
// made correct. What is left in this file is the page's *frame*: the heading,
// the region, and the one call that fetches. The table and its four states are
// `components/UniverseTable`, which is where they moved the day somebody had to
// design them — see that file for why, and `Region` for the precedent.
//
// **The symbol form of this route arrived at Task 2.10.7**, and with it the
// first series this product has ever rendered. `ROUTE_PATTERNS.security` is the
// declaration and `use-security-symbol.ts` is the one place the segment is
// read; both files carry why. Story 2.11 still owns **search** — how a reader
// names a security without typing a URL — and click-through from the table
// below.
//
// The page serves both addresses and renders the same shell for each.
// `/securities` shows a default security and says so; `/securities/AMD` shows
// that one.
//
// **Task 2.11.7 turned it into the screen §8.3 describes**: an identity block,
// then a grid carrying §8.3's seven contents — two of them real or one story
// away, five of them honest placeholders naming the epic that fills them — and
// the tracked universe last and full width. The grid was decided once, now,
// while there are two real regions on it, because four separate epics add to
// this page and deciding it four times is how a screen stops being one.
//
// **This route re-renders rather than re-mounts** when a person moves between
// two securities (measured in Chromium, Task 2.11.5), so any state a region
// introduces survives a change of symbol by default. Nothing in this shell
// holds state — that is why — and a region that acquires some owes the reset
// `useBarSeries` already does.

/**
 * **The one control's label, per state** (Task 7.5.2) — a totality-checked map
 * rather than a chain of ternaries in the JSX, so a fourth
 * {@link InvestigationControl} is a compile error here rather than a button
 * that renders with no words in it.
 *
 * `Stopping…` carries a real ellipsis character, which is this product's own
 * typographic convention (`…` throughout the design language, never `...`).
 */
const INVESTIGATION_CONTROL_LABEL = {
  investigate: "Investigate",
  stop: "Stop",
  stopping: "Stopping…",
} satisfies Record<InvestigationControl, string>;

/** The `stopping` state's handler. A real no-op function rather than an absent
 * `onClick`, because the element must stay one focusable control with one role
 * in all three states — see the control's own comment below. */
const NOTHING_TO_PRESS = (): void => {
  // Deliberately empty: the request is already in flight and the run's own
  // terminal event is what ends this state.
};

export interface SecurityExplorerProps {
  /**
   * What the chrome claims about this deployment's feed, passed down rather
   * than fetched here.
   *
   * `App` owns every hook that makes a request — a component that fetches is a
   * component the workshop cannot render, and `useMarketFeed` is fetched once
   * per page load for a value that cannot change without a deploy. The source
   * note at the foot of this page needs it for one reason: to say nothing about
   * a feed the masthead is already naming correctly (`PROVENANCE.md` §1.3).
   */
  readonly marketFeed: MarketFeedView;

  /**
   * What the live feed is currently holding (Task 3.4.2).
   *
   * **A prop from `App` rather than a second `useLiveFeed()` call**, which
   * would open a second socket — and rather than a context, which
   * `FRONTEND-STATE.md` §1 reserves for *the first piece of state two features
   * must agree about that neither owns*. **That trigger has not fired**: this
   * route's element is constructed in `App`, exactly as `marketFeed` above
   * already is, so the value reaches it by the path that is already here.
   */
  readonly liveFeed: LiveFeedView;

  /**
   * Declare which securities this screen needs live observations for (Task
   * 3.5.6).
   *
   * **The page says what it wants rather than the feed guessing.** `App` owns
   * the socket and cannot read the address — it renders `<BrowserRouter>`
   * rather than living inside one — so the alternative was inferring the
   * subscription from a URL pattern, which couples the feed to a route shape
   * and breaks for the first screen wanting something an address does not name.
   */
  readonly onLiveSymbols?: (symbols: readonly string[]) => void;

  /**
   * Declare **which one of them this screen is about** (Task 5.2.3).
   *
   * A second callback rather than a widening of the one above, and the reason
   * is the identity of the function that reaches the effect: `App` passes two
   * `useState` setters, both stable for the life of the application, so the
   * effects below run when the *values* change. One callback taking two
   * arguments would have to be a `useCallback` in `App` or a fresh closure on
   * every render — and a fresh closure in that effect's dependency list is 516
   * symbols re-subscribed on every render of this route, which is the defect
   * `liveSymbols`' own `useMemo` comment records.
   *
   * It is the page's own declaration for `onLiveSymbols`' stated reason: `App`
   * renders `<BrowserRouter>` rather than living inside one, so it cannot read
   * the address, and inferring a focus from a URL pattern couples the feed to a
   * route shape.
   */
  readonly onLiveFocus?: (symbol: string | undefined) => void;

  /**
   * **Report a permitted `highlightNodes` command upward** (Task 7.4.2) —
   * invariant 2's typed instruction leaving the screen that produced it.
   *
   * A third callback beside the two above, and the shape is theirs for their
   * reason: `App` passes a `useState` setter, stable for the life of the
   * application, so the effect below runs when the *value* changes rather
   * than on every render.
   *
   * **Two things differ from both of them, and both are the point.** It is
   * **not withdrawn on unmount** — a command exists to change the OTHER
   * screen, and a reader reaching that screen is exactly the gesture that
   * unmounts this one, so a withdrawal here would make the feature
   * unreachable by construction. And it is never called with *nothing*: what
   * clears a highlight is a reader's own gesture, a later command, or the run
   * itself becoming unaccounted for (Story 7.4's AC 8), none of which is this
   * route going away.
   *
   * **It takes the STATE rather than the command since Task 7.4.3**, which is
   * how the third of those reaches the holder: a run whose stream ends with
   * no terminal event reports `{ kind: "withdrawn", investigationId }`
   * through this same callback, and `applyWorkspaceHighlight` clears only
   * what that run placed. A second callback for the withdrawal was the
   * alternative and is what this product's own record says gets forgotten.
   */
  readonly onWorkspaceCommand?: (state: WorkspaceHighlightState) => void;
}

export function SecurityExplorer({
  marketFeed,
  liveFeed,
  onLiveSymbols,
  onLiveFocus,
  onWorkspaceCommand,
}: SecurityExplorerProps) {
  // The hooks are called here rather than inside the regions, so a component
  // that throws hits `Region`'s own boundary and leaves the request that
  // produced it alone — the same argument `App` makes for calling
  // `useBackendHealth` outside the header's boundary.
  const navigate = useNavigate();
  const { view, retry } = useSecurities();
  // `fromAddress` is deliberately not read here any more. The one thing on
  // this screen that distinguished a defaulted symbol from a named one was the
  // panel's *"Showing a default security"* sentence, removed 2026-09-16, and
  // the hook keeps the distinction because it is a true fact about the address
  // rather than because this route wants it.
  const { symbol } = useSecuritySymbol();

  // Story 7.1's own engine, started by the `Investigate` control in
  // `Abnormal-move indicators`'s own header and rendered as that region's
  // sibling, directly above it — subject-pinned to `symbol`: a checklist
  // for a different security than the one on screen renders as nothing at
  // all, which is `useInvestigation`'s own contract.
  const investigation = useInvestigation(symbol);

  // **This security's own scored past, for `Anomaly history`** (Task 8.7.2) —
  // one request per security, not polled and not on the market socket.
  //
  // Called here rather than inside the region for this file's own stated rule:
  // a component that fetches is a component the workshop cannot render, and a
  // region that throws must hit `Region`'s boundary without taking the request
  // that produced it with it. It is this route's **fourth** hook that makes a
  // request, and the only one keyed on the symbol alone.
  const anomalyHistoryView = useAnomalyHistory(symbol);

  // The request is a fresh object literal on every render **and that is the
  // intended call shape**: `useBarSeries` keys on `barSeriesQuery(request)`
  // rather than on object identity, precisely so a route can build one inline
  // without a `useMemo` that would be load-bearing and look decorative.
  //
  // **Five is the default and it is a measured choice rather than a taste one**
  // (Task 2.10.6, recorded in TASK-07's amendment), and it now lives in
  // `time-window.ts` as `DEFAULT_WINDOW_SESSIONS` because three things need to
  // agree about it: this request, the address the control writes, and the cell
  // the control draws a bar under. A named window always reaches to the
  // *current* session's close, and the store is caught up nightly — so
  // `sessions=1` and `sessions=2` are both `empty` on the local and the deployed
  // store alike, which is a correct 200 that looks exactly like a broken data
  // layer. Five reaches back past the backfill's edge and has bars in it. `1D`
  // is offered by the control, is never the default and is never preselected
  // (`VOLUME-AND-WINDOW.md` §1.3).
  //
  // The window is **named and never resolved here.** A browser in Singapore at
  // 09:00 local is on the previous market date in New York, so a client that
  // computes "the last five sessions" itself is off by one for half the world
  // for several hours of every day — and it produces a chart that is plausible
  // and shifted rather than an error anybody sees. The server resolves it and
  // reports back what it meant in `coverage.requested`, which is what the panel
  // renders.
  // **The window comes from the address since Task 2.13.6**, which is what makes
  // it shareable, survive a reload and survive the back button —
  // `use-time-window.ts` is the one place it is decoded and `securityPath` the
  // one place it is written.
  const { sessions } = useTimeWindow();

  // **Which of the two empty answers an empty chart is** (Task 2.14.6), derived
  // here because this is the one place that holds both answers.
  //
  // `PROVENANCE.md` §6.2: the server distinguishes *we hold nothing for this
  // security* from *we hold nothing in this window* in a debug log and nowhere
  // else, and both are the same 200. The distinction is already on the wire —
  // on the **universe** response, where a security with no bars is absent from
  // `coverage` rather than present with a zero — and this page has fetched that
  // since the identity block. So no new request, no new field, and no seventh
  // member of `BarSeriesView`: one derivation, read by the two plots and by the
  // panel's announcement, so the drawn sentence and the spoken one cannot come
  // to disagree.
  //
  // It is a property of the **screen** rather than of either response, which is
  // the cost as well as the saving. §6.2's reversal trigger is the first
  // consumer of `GET /market-data/bars` that does not also hold the universe.
  const stored = storedHistoryFor(view, symbol);

  // **The observation for the security on screen, and absence is ordinary.**
  // §7.6 measured IEX covering 65.1% of minutes for a median symbol and 2.1%
  // for `ERIE`, and §7.2 measured a quiet minute producing no frame at all — so
  // a page open on a thin security legitimately has nothing here for hours, and
  // that is the feed working.
  const live = liveFeed.observations.get(symbol);

  // **The resolved row and its stored close, for `Relative performance`** (Task
  // 5.1.3). The sector half needs `security.sector` and `security.kind`, and
  // the subject's move needs the close `changeFromClose` measures from — both
  // off the universe answer this route already holds, so no second request.
  //
  // **It is a SECOND reader of these two lines**, which is recorded rather than
  // hidden: `SecurityIdentity` resolves the same row and the same close from the
  // same view, inside itself, and `storedHistoryFor` above is the shape the
  // third such reader should take. A resolver on `use-securities.ts` is the
  // repair and it is a tidy rather than this task's work; the condition for
  // taking it is the next surface that needs the resolved row.
  const found =
    view.state === "loaded"
      ? view.securities.find((security) => security.symbol === symbol)
      : undefined;
  const lastClose =
    view.state === "loaded" ? view.lastCloses.get(symbol) : undefined;

  // **A snapshot is not an arrival** (Task 3.5.4). The store keeps the wire's
  // own distinction — §11.1's `snapshot` and `bars` are two message types —
  // and this is where it reaches the block that marks an arrival.
  const liveFromSnapshot = liveFeed.fromSnapshot.has(symbol);

  /*
   * **The chart, wired to the same socket as the price above it** (Task 3.9.2).
   *
   * Until this argument the two halves of this screen were wired to different
   * things: the series came from a fetch and `live` came from the socket, and
   * the chart was given the first while the identity block was given the
   * second. So a page left open during a session showed **a price that moved
   * above a picture that did not** — which is the defect a reader would notice
   * before any of the ones this story is named for.
   *
   * **Nothing about the drawing changes here.** The newest bar is drawn like
   * every bar behind it: no mark, no seam, no distinction. That is Task
   * 3.9.3's to argue in front of this working, which is the order Story 3.4
   * used for a price that moved — and the treatment that won there was not the
   * one anybody would have predicted from a mock.
   */
  const series = useBarSeries(
    {
      symbol,
      // **Derived, never chosen** (`VOLUME-AND-WINDOW.md` §2): the mapping lives
      // in `time-window.ts` and is exhaustive over a *count*, so a hand-typed
      // `?sessions=7` and an agent's `setTimeWindow` map as surely as a press of
      // `1M` does. This is also what makes the server's 10,000-bar cap
      // structurally unreachable through the named form, so there is no size
      // check here.
      timeframe: timeframeForSessions(sessions),
      window: seriesWindowFor(sessions),
    },
    live,
    // **The gap, filled rather than jumped** (Task 3.10.7). While the socket
    // was down this page watched no minutes, so the series it holds has a hole
    // that arriving bars cannot close. The count is an edge to fire on; the
    // fetch behind it is quiet, and a failure leaves the chart alone.
    liveFeed.resumes,
    // **The tape the socket's bars came from** (Task 3.10.8). Without it the
    // live tail is counted under the STORED tape's name, which on this plan
    // means IEX bars listed as `All US exchanges` — invariant 6, in the
    // ledger rather than in the chrome.
    liveFeed.feed,
  );

  /*
   * **What this screen asks for: the security on show, and every row in the
   * table under it** (Task 3.6.1).
   *
   * Until Task 3.5.6 the gateway broadcast all 518 observations to every
   * attached browser and this screen used one of them. It now receives only
   * what it asks for, so asking is the screen's job — and this screen renders
   * the whole tracked universe below the panel on both of its routes, which is
   * why the list is not just `[symbol]`.
   *
   * **Derived from the view rather than from the universe module**, because
   * the table renders what the response returned: a security the response did
   * not carry has no row to update, and one it did carry does even if the
   * curated file has since changed. The backend subscribes upstream to
   * `active` securities only, so an `untracked` row here simply never receives
   * an observation — which is `UNIVERSE.md` §12.2 working rather than a gap.
   *
   * **Memoised, and that is a correctness requirement rather than a
   * micro-optimisation.** `useLiveFeed` keys its subscription effect on a
   * primitive derived from this list; a fresh array with the same contents is
   * harmless, but a list whose *contents* change every render is 518 symbols
   * re-subscribed on every render rather than a wasted one.
   */
  const liveSymbols = useMemo(() => {
    const wanted = new Set<string>([symbol]);
    if (view.state === "loaded") {
      for (const security of view.securities) wanted.add(security.symbol);
    }
    return [...wanted];
  }, [symbol, view]);

  // **Declared here, and withdrawn on unmount.** A screen that stops being
  // shown stops asking, so a reader who navigates away is not still being sent
  // prices nothing renders.
  useEffect(() => {
    onLiveSymbols?.(liveSymbols);
    return () => {
      onLiveSymbols?.([]);
    };
  }, [liveSymbols, onLiveSymbols]);

  // **And which of them the page is ABOUT** (Task 5.2.3), withdrawn on unmount
  // for the subscription's reason: a screen that stops being shown stops
  // asking, so a reader who navigates away is not still being sent a figure
  // nothing renders.
  //
  // A second effect rather than a line in the one above, because the two
  // declarations have different dependencies — this one is a string and that
  // one is a memoised array — and folding them would re-declare the whole
  // subscription whenever the symbol changed, which on this route is every
  // navigation between two securities.
  useEffect(() => {
    onLiveFocus?.(symbol);
    return () => {
      onLiveFocus?.(undefined);
    };
  }, [symbol, onLiveFocus]);

  // **And what the run has asked another screen to draw** (Task 7.4.2) — the
  // one declaration on this route with **no cleanup**, which is the whole
  // reason it is a third effect rather than a line in either of the two
  // above. See `onWorkspaceCommand`'s own docblock: a command exists to change
  // `/`, and reaching `/` is what unmounts this route, so withdrawing it here
  // would make the feature structurally unreachable.
  //
  // **Guarded on there being one**, so a fresh mount with no run of its own
  // does not report an absence over a command still in force from a previous
  // one — `undefined` here is *this hook has nothing to say*, never *clear
  // what you are holding*.
  //
  // **It reports the WITHDRAWAL as well, since Task 7.4.3**, and the guard
  // above is exactly what makes that safe: a withdrawal is a value with an
  // investigation id in it, so it travels through this same effect and
  // `App`'s reducer clears only the command that run placed. The absence of
  // a cleanup is unchanged and is still the point.
  useEffect(() => {
    if (investigation.highlight === undefined) return;
    onWorkspaceCommand?.(investigation.highlight);
  }, [investigation.highlight, onWorkspaceCommand]);

  return (
    <div className={page.page}>
      {/*
       * **The heading is the route's own name and matches the navigation link
       * that reaches it**, which is PRODUCT_SPEC.md §8.3's vocabulary. The first
       * draft of Task 2.4.3 called it "Securities" and the browser gate caught
       * it: `backend-failure-states.spec.ts` walks every route asserting its
       * `<h1>`, and `specs-deployed/host-routing.spec.ts` deep-links to this
       * path and asserts the same. Both went red, correctly — a page whose
       * heading disagrees with the link a user clicked to reach it is a real
       * defect.
       *
       * Task 2.4.4 was handed the question of whether the route should be
       * renamed now that its first content is the universe rather than one
       * security, and the answer is **no**. §8.3 names this experience the
       * Security Explorer and lists a price chart, filings and connected
       * securities among its contents; Stories 2.11 to 2.13 build those into
       * this same screen. Renaming it to "Universe" would name it after the one
       * thing it happens to hold today and then need renaming back — and it
       * would move three things at once, this heading, `AppHeader`'s link and
       * two browser specs, for a name with a shorter life than the route.
       *
       * There is no eyebrow above it. `PageHeader`'s says *what kind of thing
       * this screen is* — "Placeholder", "Not found" — and this is no longer
       * either.
       *
       * **It is a `PageHeader` since the 2026 refresh** (ADR 0022), which is
       * where the `<h1>` now lives for every route in the application. The
       * description under it is new and is the sentence this screen never had:
       * a stranger landing here from a link had the route's name and nothing
       * saying what it was for.
       */}
      {/*
       * **The header and the search are one row since 2026-09-16**, and the
       * description is gone.
       *
       * Both changes come from the same reading of the page. The title block
       * occupied about 550px of a 1900px measure and the field sat under it at
       * the same edge, so everything right of them — roughly 1250 × 340 — was
       * empty ground, and the two things a person does on arriving here were
       * stacked down the left-hand side of it. The sentence that used to sit
       * between them said what the route's own name and its contents already
       * say; a page's opening sentence earns its place by telling a stranger
       * something, and *"what is happening with one security"* under a heading
       * reading **Security Explorer** was telling them the heading again.
       *
       * The field goes in `PageHeader`'s `actions` slot, which is what that
       * slot is for and is why it needed no new arrangement: `.top` is already
       * a `space-between` row that wraps. The title is at the left edge, the
       * control that changes what the page is about is at the right, and the
       * void between them is gone because it is now the space between two
       * things rather than the space beside one.
       *
       * What is unchanged is `SEARCH-AND-SELECTION.md` §1's actual decision —
       * the field is in the page's heading block, above both regions and
       * inside neither:
       *
       * **Not inside the table's `Region`**, and that is a defect avoided
       * rather than a layout preference: `Region` declares `overflow: auto`,
       * and a control inside a scrollable container is how Task 1.13.4's
       * `scrollable-region-focusable` class of defect gets reintroduced. It is
       * also simply true that a control *over* two surfaces belongs to neither.
       *
       * **Rendered in every state of the universe fetch**, which is Task
       * 2.11.6's whole subject. Until then it was rendered only once the fetch
       * had succeeded — so while the universe was loading, unreachable or
       * answered badly, the field simply was not on the page. That is not a
       * designed state; it is the absence of one, and it is indistinguishable
       * to a reader from a product with no search in it.
       *
       * It takes the view whole for `UniverseTable`'s reason, and takes no
       * `onRetry`: one control on this screen re-asks for the universe and it
       * is the table's, because both surfaces read the same fetch and two
       * buttons doing one thing teach a reader that neither is the real one.
       *
       * Where the table ends up underneath is Task 2.11.7's; that the field
       * sits above whatever it becomes is settled here.
       */}
      <PageHeader
        title="Security Explorer"
        actions={
          <SecuritySearch
            view={view}
            onOpen={(symbol) => {
              // The one spelling of this destination. `securityPath` is the
              // only thing that builds one from `ROUTE_PATTERNS.security`, and
              // a push rather than a replace is what keeps Back working.
              void navigate(securityPath(symbol));
            }}
          />
        }
      />

      {/*
       * **Whose page this is** (Task 2.11.7). Above the grid and spanning it,
       * because it is not one of §8.3's seven contents — it is the subject all
       * seven are about.
       *
       * It fills from the same fetch the table below does and carries **no
       * live region of its own**: `SEARCH-AND-SELECTION.md` §4 spent this
       * page's third `role="status"` on search, on an argument this surface
       * cannot borrow (search speaks 400ms after a keystroke; this fills at
       * exactly the moment the other two do). The decision is recorded there
       * rather than left as a consequence of a layout.
       */}
      <SecurityIdentity
        symbol={symbol}
        view={view}
        liveFromSnapshot={liveFromSnapshot}
        {...(live === undefined ? {} : { live })}
      />

      {/*
       * **The grid PRODUCT_SPEC.md §8.3's seven contents sit on**, decided once
       * here while there are two real regions on it rather than four times as
       * Epics 5, 6 and 9 each add one. Adding a region later is placing it in
       * `SecurityExplorer.module.css`'s `grid-template`, not reflowing a page.
       *
       * The reading order is fixed and the columns are laid over it: price,
       * volume, abnormal move, relative performance, connected securities,
       * filings, anomaly history. A keyboard and a screen reader therefore meet
       * the same sequence a mouse does at every one of the three viewports.
       */}
      {/*
       * **One axis, two plots** (Task 2.13.4). The Price and Volume regions are
       * not adjacent in the DOM — §8.3's reading order puts the Abnormal-move
       * region between them, and at one column that separation is real — so the
       * thing they share is a provider around the grid rather than a common
       * parent element.
       *
       * It renders `children` through unchanged and holds the only state on
       * this page. That is deliberate and is `VOLUME-AND-WINDOW.md` §15.1's
       * constraint: this route re-renders the 518-row universe table below, and
       * chart state held *here* would re-render it on every resize — and, once
       * Task 2.13.5 puts the read position in the same wrapper, on every
       * pointer move across a chart.
       */}
      {/*
       * **The axis is built from what is DRAWN, not from what was asked**
       * (Task 2.13.7). `series.screen.shown` is the previous window's answer
       * wherever the current request carries no picture — in flight with
       * nothing cached, refused, or failed — so the two plots keep the frame
       * they had rather than collapsing to nothing and back.
       *
       * `series.view` is still what the panel *reports on*, which is why both
       * reach `BarSeriesPanel` and only one reaches the plots.
       */}
      <ChartAxis view={series.screen.shown}>
        <div className={page.grid}>
          {/*
           * The series region, first and two columns wide, because it is what
           * this route is named for.
           *
           * **It carries no `filledBy` sentence** (2026-09-13), and it is the
           * first region without one. That sentence earned its place while this
           * region held a fence — *a panel of numbers where a reader expects a
           * chart looks unfinished unless it says the chart is a story away* —
           * and Task 2.12.4 took the fence down by drawing the chart. What was
           * left was a caption for a picture immediately below it, above a
           * control that says the same thing in less space, costing the drawing
           * a paragraph of height at every width. `Region`'s prop is optional
           * for that reason rather than for this one region's convenience.
           */}
          <div className={page.wide}>
            <Region name="Price">
              <BarSeriesPanel
                screen={series.screen}
                stored={stored}
                symbol={symbol}
                onRetry={series.retry}
                control={
                  /*
                   * **The window control, on the row above the picture**
                   * (2026-09-13, moved off the region's heading row by §71).
                   *
                   * `VOLUME-AND-WINDOW.md` §8.6 put it on the heading row on the
                   * argument that this product has no page-level control bar and
                   * inventing one for a single control is chrome arriving before
                   * its second occupant. That argument still holds — this is not
                   * a control bar, it is one row inside one panel — and what it
                   * did not weigh is that the control made the Price region's
                   * heading taller than every other region's on the screen, and
                   * that the held-window rail had nowhere to go but into the
                   * flow above the chart.
                   *
                   * **Where the slot lands is `BarSeriesPanel`'s and has moved
                   * twice since.** It was the ticker's line; the ticker came off
                   * on 2026-09-14 and it is now the top of the headline row's
                   * right-hand column, above the rail. See `.aside` there — the
                   * arrangement is a measurement rather than a preference, and
                   * this route deliberately knows none of it.
                   *
                   * It knows nothing about `useBarSeries`. It reports a session
                   * count; this route turns that into an address, and the address
                   * is what the next request is built from. So the selected cell
                   * moves in the frame the press lands, and the control cannot end
                   * up contradicting the chart.
                   */
                  <TimeWindowControl
                    onChange={(next) => {
                      // A **push** rather than a replace, for `navigate`'s reason
                      // above: pressing a window is a deliberate act and Back
                      // should undo it. It is also why the control commits on a key
                      // press rather than on an arrow — four arrow presses would
                      // otherwise be four addresses.
                      void navigate(securityPath(symbol, next));
                    }}
                    sessions={sessions}
                  />
                }
              />
            </Region>
          </div>

          {/*
           * Epic 5's rail begins here, and the three regions that answer "how
           * unusual is this?" share a column for that reason rather than landing
           * in three unrelated corners of the page.
           */}
          {/*
           * **Filled by Task 5.2.3, and the sentence goes rather than being
           * amended.** It is §71.3's judgement for the fourth time on this
           * screen, after Price, Volume and `Relative performance`: what is
           * left is a caption for a figure immediately below it, in the band
           * where height is most expensive — a column of three regions, where
           * every pixel this one takes moves `Relative performance` and
           * `Anomaly history` down. The region's *name* and its landmark are
           * unchanged and still asserted.
           *
           * **It is also the sentence that would have had to be corrected.**
           * It promised a score out of 100 with the reason beside it, and this
           * story ships a 5-minute return and deliberately **no score and no
           * band** — Gate 1 decision 4: a band with no score is a verdict this
           * figure cannot license (ADR 0029). Leaving it standing would have
           * put a promise of 5.6's content over 5.2's figure, which is the
           * live claim `CLAUDE.md` says to amend rather than leave.
           *
           * **One region, filled progressively.** Stories 5.3, 5.5 and 5.6 add
           * their own bands here, each paying its own step; nothing is reserved
           * for a figure that is not built.
           */}
          <Region
            name="Abnormal-move indicators"
            /*
             * **Re-sited into `meta` by Task 7.1.4's own close, reversing its
             * first placement.** The body-row fallback this file's own
             * `InvestigationChecklist.tsx` comment once argued for costs this
             * region's whole panel 40px (the button's own row plus the gap
             * above the score band) against `meta`'s 6px (47 → 53, the
             * header-only growth Gate 1 had already measured and declined) —
             * and the 40px version pushes the panel to 637px at 390 width,
             * which exceeds the 605px available between the sticky masthead
             * and the sticky status bar at 390×780. A reader tabbing to this
             * region's own landmark then lands with its top edge behind the
             * header — found by `search-keyboard.spec.ts`'s own "no tab stop
             * lands under the chrome" walk, not by anything this task had
             * written. `meta`'s 601px total clears that budget; the body-row
             * alternative cannot.
             */
            /*
             * **One control, three states** (Task 7.5.2) — `Investigate` →
             * `Stop` → `Stopping…` → `Investigate`, on the SAME element
             * throughout rather than a second button appearing beside it or
             * one being mounted and unmounted under a reader's hands. Story
             * 7.5's AC 7 asks for exactly that (*reusing the single existing
             * tab stop*), and two separate mechanisms in this repository
             * already say why: a control that unmounts while focused drops a
             * keyboard reader to `<body>` (`Region`'s own known gap, Story
             * 6.4), and this region's tab-stop budget at 390 is tight enough
             * that the comment directly above records the button being moved
             * into `meta` to fit at all.
             *
             * **`Stopping…` is `aria-disabled`, never `disabled`.** A natively
             * disabled control is not focusable, so it drops focus mid-press
             * and anything `aria-describedby` hangs off it is unreachable —
             * the defect this product shipped once and rebuilt `TextField`
             * around. The handler is a real no-op function rather than
             * absent, so the element keeps one role and one tab stop in every
             * state.
             *
             * `data-investigation-control` is the one stable handle for it: a
             * browser spec that located this by its accessible name would be
             * locating a DIFFERENT element in each of the three states, and
             * the label is the thing under test.
             */
            meta={
              <Button
                size="small"
                variant="secondary"
                data-investigation-control={investigation.control}
                {...(investigation.control === "stopping"
                  ? { "aria-disabled": true }
                  : {})}
                onClick={
                  investigation.control === "stop"
                    ? investigation.stop
                    : investigation.control === "investigate"
                      ? investigation.start
                      : NOTHING_TO_PRESS
                }
              >
                {INVESTIGATION_CONTROL_LABEL[investigation.control]}
              </Button>
            }
          >
            <InvestigationChecklist
              checklist={investigation.checklist}
              announcement={investigation.announcement}
              pastCoverThreshold={investigation.pastCoverThreshold}
              /*
               * **Whether this product tracks the security being
               * investigated** (Task 7.4.4) — derived here because this is the
               * one place that holds both halves, which is `stored`'s own
               * reasoning four hundred lines up.
               *
               * **Two conditions, and the second one is the whole of it: the
               * row's own `status`.** `GET /securities` deliberately does NOT
               * filter on `status` (`securities.ts`' own
               * `listSecurities`/`findSecurity` note — filtering there would
               * turn *we stopped tracking this symbol* into *no such symbol*),
               * so the deployed store's two real untracked rows — `PSKY` and
               * `WBD`, Task 2.3.9 — are served and **found**. Presence alone is
               * therefore the wrong question, and asking it was this task's own
               * first draft: the backend's refusal is keyed on membership in
               * `buildTopologyGraph(UNIVERSE)`, the curated file those two were
               * **deleted** from, so investigating `PSKY` today sends no command
               * and a presence-keyed check would have said nothing about it —
               * precisely the state this sentence exists to prevent.
               *
               * `status !== "active"` is `UNIVERSE.md` §12.2's own predicate
               * applied where it belongs: this is a computation about *the
               * market we track now* rather than a read of something we stored.
               * `found?.status !== "active"` covers both refusals the backend
               * can make, in that one expression: a symbol with no row at all
               * (`/securities/ZZZZ`, where the optional chain answers
               * `undefined`) and a row we no longer track. It is written as a
               * chain rather than as two conjuncts because
               * `@typescript-eslint/prefer-optional-chain` refuses the longer
               * form; the two cases are both asserted, separately, in this
               * route's own tests.
               *
               * **Keyed on `view.state === "loaded"` rather than on `found`
               * alone**, deliberately: `found` is `undefined` for the 174–277 ms
               * the universe request takes, and claiming a security is
               * untracked while we are still asking is the same class of false
               * impression as drawing its figure before the name arrives
               * (Story 4.7's own mover-row defect).
               */
              subjectUntracked={
                view.state === "loaded" && found?.status !== "active"
              }
            />
            <AbnormalMove
              symbol={symbol}
              /*
               * **The figure is withheld until the universe answer has
               * resolved this page's security** (Task 5.2.4), and the collapse
               * is declared HERE, in the data, rather than as a second branch
               * inside the component.
               *
               * *The security is not resolved yet* and *no `return` frame has
               * arrived yet* are two facts with one drawing — held geometry
               * and, after the 2,000 ms floor, the region's own sentence —
               * which is `RelativePerformance`'s own reasoning one region
               * down rather than a third state. Writing it as one **input**
               * makes the two byte-identical by construction; two branches
               * drawing the same markup is a claim a test has to keep true,
               * and Story 4.7's content classes are the long version of why
               * the data is the place for it.
               *
               * It is also the honest order. The frame is about a ticker off
               * the address bar, and `/securities/ZZZZ` produces one: a figure
               * under a name this product cannot say it tracks is the same
               * class of claim as a figure under the wrong name, which is what
               * the symbol comparison inside the band already refuses. The
               * cost is the ~174–277 ms `GET /securities` takes, during which
               * the region holds its room and says nothing — well inside the
               * floor, so nothing is drawn and then replaced.
               */
              symbolReturn={
                found === undefined ? undefined : liveFeed.symbolReturn
              }
              /*
               * **The aggregate, for the breadth clause and nothing else**
               * (Task 5.6.5) — the same frame `Relative performance` below
               * takes whole, and read by this region for the one group-level
               * figure the score states as context rather than scoring.
               *
               * It is **not** collapsed through `found` the way the return
               * is: breadth is a fact about the market rather than about this
               * security, so it is true whether or not the universe answer has
               * resolved this page's ticker — and the band it sits in holds its
               * own room either way.
               */
              overview={liveFeed.overview}
            />
          </Region>

          {/*
           * Directly under the price and at the same width, which is the one
           * adjacency in §8.3 that is not a preference: the two share an x-axis,
           * and a volume chart at a different width from the price above it
           * cannot be read against it.
           *
           * **Filled by Task 2.13.4**, and the sentence was amended in the same
           * commit as the drawing — a region that says it holds a plan while
           * holding a chart is the live claim `CLAUDE.md` says to amend rather
           * than leave standing. The same thing happened here at Task 2.12.4 for
           * the Price region.
           *
           * **And on 2026-09-14 the sentence is deleted rather than amended a
           * second time**, which is §71.3's judgement made again for the same
           * reason one region up: what was left was a caption for a picture
           * immediately below it, costing the drawing a paragraph of height at
           * every width — and here that paragraph sat in the one place on this
           * screen where height is most expensive, directly between two plots
           * that hang on one axis and have to be read against each other. The
           * region's *name* and its landmark are unchanged and still asserted.
           *
           * The chart is **inside** this region and not in a panel beside it,
           * which is the concrete defect `e2e/specs/security-price-chart.spec.ts`
           * exists to catch: jsdom computes no layout, so every unit and component
           * test is green either way.
           */}
          <div className={page.wide}>
            <Region name="Volume">
              <VolumeChart
                pending={series.screen.pending}
                stored={stored}
                symbol={symbol}
                view={series.screen.shown}
              />
            </Region>
          </div>

          {/*
           * **Filled by Task 5.1.3, and the sentence goes rather than being
           * amended.** It is §71.3's judgement for the third time on this
           * screen: what was left was a caption for a drawing immediately
           * below it, in the band where height is most expensive — a column
           * of three regions, where every pixel this one takes moves
           * `Anomaly history` down. The region's *name* and its landmark are
           * unchanged and still asserted.
           *
           * **It needs no backend change.** The two references are the
           * backend's own join, already on the overview frame this route has
           * received since Story 4.2 and read by nothing here until now; the
           * subject's move is `changeFromClose` over the universe answer the
           * identity block above already holds. So there is **no new
           * per-security derivation in the socket callback** — the frame
           * carries fifteen funds whatever this page does with them.
           */}
          <Region name="Relative performance">
            <RelativePerformance
              security={found}
              live={live}
              lastClose={lastClose}
              overview={liveFeed.overview}
            />
          </Region>

          <Region
            name="Connected securities"
            filledBy="Which securities move with this one, and the evidence for saying so."
          >
            {/*
             * **This region names a CONDITION rather than an epic** (Story
             * 6.5's Open Decision 5, at that story's close) — `Anomaly
             * history`'s own precedent, one region over.
             *
             * It read `Epic 6 — Market Topology` until today, and Story 6.5
             * is the fifth of Epic 6's nine and does not fill it: Open
             * Decision 5 settled this explicitly — the data this region
             * needs (`return_correlations`, computed nightly) exists since
             * Task 6.5.1, but **nothing reads one security's own
             * relationships** without reading the whole night's retained
             * set. `0018` §7 states the real condition already, in the
             * database's own words: there is deliberately no index on
             * `security_high_id`, because nothing issues that read, and the
             * stated trigger for adding one is *the first reader that asks
             * for one node's edges without reading the whole generation* —
             * naming this region as the likely first caller. So the
             * placeholder below states that trigger rather than a story
             * number, which would go stale the moment any later Epic 6
             * story ships without happening to be the one that reads it.
             */}
            <RegionPlaceholder filledBy="the first story that reads one security’s own strongest relationships, rather than the whole night’s retained set" />
          </Region>

          <Region
            name="Relevant filings"
            filledBy="Primary-source evidence from SEC EDGAR — 8-K, 10-Q, 10-K — filed around the days this security moved."
          >
            <RegionPlaceholder filledBy="Epic 9 — Corporate Filing Evidence" />
          </Region>

          {/*
           * **Filled by Task 8.7.2, and the `filledBy` sentence is DELETED
           * rather than amended** — Gate 1 decision 5. It read *"Every earlier
           * occasion this security behaved unusually, so today can be read
           * against its own past"*, and both halves became false in the same
           * change: the region draws **every scored session** rather than only
           * the unusual ones (~45% are `normal`, so a filtered list would be
           * variable-length and frequently empty for an ordinary security), and
           * it makes **no arithmetic claim against today** at all (Gate 1
           * decision 6 — today's score rides the live socket at an intraday
           * instant and every stored row is keyed on a session's close).
           *
           * It is also the fourth time on this screen that §71.3's judgement
           * has gone the same way — after Price, Volume, `Relative
           * performance` and `Abnormal-move indicators`: what is left when the
           * content arrives is a caption for a drawing immediately below it, in
           * the band where height is most expensive. The region's *name* and
           * its landmark are unchanged and still asserted.
           *
           * **Two deferred regions remain on this route** —
           * `Connected securities` and `Relevant filings` — which is AC 5's own
           * count and the comparison Task 4.7.11's routed finding asks for.
           */}
          <Region
            name="Anomaly history"
            meta={
              <AnomalyHistoryMeta symbol={symbol} view={anomalyHistoryView} />
            }
          >
            {/*
             * **`security` is for the landmark sentence alone** (Task 8.7.3),
             * and it is the third reader of this one resolved row — the second
             * being `Relative performance` above, whose own comment records the
             * repair the next one should take. The fifteen funds have no
             * stored composite at all and never will (`0017` §7), so they get
             * their own sentence rather than reading as forty refusals, and
             * whether this is one of them is `excessMoveReference`'s answer
             * about `Security.kind` rather than a ticker list.
             */}
            <AnomalyHistory
              symbol={symbol}
              security={found}
              view={anomalyHistoryView}
            />
          </Region>

          {/*
           * **Where these numbers came from** (Task 2.14.3) — one note for the
           * screen, at the foot of the region group and above the tracked
           * universe, on the page ground rather than in a `Region`.
           *
           * It is **not** one of §8.3's seven contents: it is an account of the
           * other seven, which is why it declares no landmark and carries no
           * heading. `PROVENANCE.md` §1.3 settles the position and the rule
           * that keeps it to two lines — *the note states what the chrome
           * cannot, and never repeats what the chrome can* — and
           * `VISUAL-LANGUAGE.md`'s Provenance section is where the arrangement
           * lives, because Epic 3 extends this surface and Epic 8 has a
           * parallel kind of provenance to be consistent with.
           *
           * **Above the table rather than at the foot of the page**, which is
           * Task 2.14.2's fourth finding: the table is not one of the seven
           * contents either and it is not about this security, so a note about
           * this security's numbers placed under it would be a footnote to the
           * wrong thing.
           *
           * It reads `screen.shown` — what is drawn — for the reason every
           * other surface on this page does: while a newer request is in flight
           * the picture is the previous answer, and provenance for bars nobody
           * can see is worse than none.
           *
           * **It also reads the universe answer** (Task 2.14.4), which is the
           * same `useSecurities()` the identity block and the table already
           * read — no second request, and none needed: the curated file's claim
           * and its date have been on that body since Story 2.9. That clause is
           * why the note now appears on a page holding no bars at all, which is
           * every page CI renders.
           */}
          <div className={page.full}>
            <SourceNote
              shown={series.screen.shown}
              feed={marketFeed}
              securities={view}
              symbol={symbol}
              /*
               * **Has a bar for THIS security actually arrived here** (Task
               * 3.10.8) — not *is the feed live*, which is the chrome's
               * question. A page open on a thin name legitimately has nothing
               * for hours with a perfectly healthy socket, and a row claiming
               * to be growing while nothing grows is the cry-wolf this story
               * has steered around at every surface.
               */
              watchingLive={live !== undefined && liveFeed.status === "live"}
            />
          </div>

          {/*
           * **The universe table stays, on both addresses, last and full width**
           * — Task 2.11.7's one open decision, and it was taken against three
           * inputs rather than against tidiness.
           *
           * It was underneath this page because it was the only way to find out
           * what symbols exist, and search retires that reason. What search does
           * **not** retire is the other two things it became. Since Task 2.11.5
           * every symbol in it is a link, so it is **a way in** — on
           * `/securities/:symbol` the only way to reach a second security without
           * typing one. And it owns the single control that re-asks for the
           * universe, which `SecuritySearch`'s failed-state copy points at by
           * name: *"the control that asks again is with the universe itself"*.
           * Moving the table to `/securities` alone would leave that sentence
           * grammatical and false on this route, and would make a failed universe
           * a dead end here.
           *
           * The cost is a long page, and it is paid deliberately: the table is
           * **last**, under all seven regions, so nothing a reader came for is
           * below it. Task 2.11.8 owns making 518 rows navigable.
           *
           * `filledBy` is where "there are no prices yet" is said, which is Story
           * 1.5's convention that a region names what fills it and when.
           */}
          <div className={page.full}>
            <Region
              name="Tracked universe"
              filledBy="The securities MarketPulse follows. A row shows a live price where one has arrived, and its last stored close otherwise."
            >
              {/*
               * `retry` is passed down rather than the table asking for the
               * universe itself. The same reason the hook is called here: a
               * component that fetches is a component the workshop cannot render,
               * and every one of this table's states is reviewable with no backend
               * running precisely because the only thing it does with the network
               * is take a callback for it (Task 2.10.2).
               */}
              <UniverseTable
                view={view}
                onRetry={retry}
                observations={liveFeed.observations}
                fromSnapshot={liveFeed.fromSnapshot}
              />
            </Region>
          </div>
        </div>
      </ChartAxis>
    </div>
  );
}
