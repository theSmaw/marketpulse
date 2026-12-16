import { useCallback, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router";

import { AppFooter } from "./components/AppFooter/AppFooter.js";
import { AppHeader } from "./components/AppHeader/AppHeader.js";
import { ErrorBoundary } from "./components/ErrorBoundary/ErrorBoundary.js";
import { InvestigationRun } from "./routes/InvestigationRun.js";
import { InvestigationWorkspace } from "./routes/InvestigationWorkspace.js";
import { MarketOverview } from "./routes/MarketOverview.js";
import { MarketReplay } from "./routes/MarketReplay.js";
import { NotFound } from "./routes/NotFound.js";
import { PATHS, ROUTE_PATTERNS } from "./routes/paths.js";
import { SecurityExplorer } from "./routes/SecurityExplorer.js";
import { useBackendHealth } from "./use-backend-health.js";
import { applyWorkspaceHighlight } from "./investigations/index.js";
import type {
  WorkspaceHighlightCommand,
  WorkspaceHighlightState,
} from "./investigations/index.js";
import { useLiveFeed } from "./market/index.js";
import { useMarketFeed } from "./use-market-feed.js";
import styles from "./App.module.css";

// `App` stopped being a page in Task 1.5.2 and became the router's host. Task
// 1.5.3 took the navigation out of it too: the chrome is `components/AppHeader`
// now, rendered once outside `<Routes>` so it survives navigation rather than
// being remounted by it. What is left here is the route table and the two
// elements that hold the page together.
//
// React Router in **declarative mode**: `<BrowserRouter>` plus `<Routes>` and
// `<Route>`, which is a library import and nothing else. Task 1.5.1 chose it
// over TanStack Router on measurements recorded in that task, and deliberately
// did not adopt `@react-router/dev` — there is no plugin, no code generation
// and no root tooling behind any of this.
//
// Route modules live in `src/routes/` rather than `src/components/`: the
// stories check walks the components directory, and a route placeholder with
// one state does not owe a permutation grid. `AppHeader` is on the other side
// of that line and says why in its own header comment.
//
// Only the landing route has layout regions, and the asymmetry is deliberate
// rather than unfinished. Task 1.5.4 built PRODUCT_SPEC.md §9's structure into
// `MarketOverview`, which is the one screen the spec actually sketches; the
// other three occupy this outlet as a single area. Inventing an Investigation
// Workspace layout here would be scaffolding ahead of Epic 7, and the layout it
// invented would be wrong — §8.2 lists eight kinds of content and says nothing
// about where any of them sits.
//
// No `React.lazy` and no dynamic `import()` anywhere here. Every route module
// is a static import, so `dist/` stays three files and the artefact's shape is
// unchanged by this task. Task 1.5.5 owns splitting, as a decision with a
// measurement behind it rather than one taken by reflex.

// `basename` is read from `import.meta.env.BASE_URL` and is not optional
// (Task 1.6.5). Vite's `base` and React Router's `basename` describe **one**
// fact — the path the application is deployed under — and until this task they
// were two build-time inputs that did not know about each other. `base` fixes
// the asset URLs; React Router goes on matching against the full pathname. Set
// one without the other and the failure looks like success: the assets resolve,
// React boots, and the **not-found route renders at the application's own
// address**, under chrome that looks perfectly healthy. Measured before it was
// fixed — `base: "/marketpulse/"` served from a plain static host gave
// `<h1>No such page</h1>` at `/marketpulse/`, and every link in the header
// pointed at `/investigations` rather than `/marketpulse/investigations`, off
// the deployment entirely.
//
// One input, two readers, is the shape this repository already uses for the
// browser baseline: `target` in tsconfig.json and `build.target` in
// vite.config.ts, which must be equal and say so in both places. The difference
// is that here the second reader can be *derived* rather than restated, so
// there is nothing to keep in step.
//
// `BASE_URL` is exempt from `envPrefix` and does not need a `VITE_` prefix,
// which is why this is not a hole in Task 1.6.4's boundary: it is one of Vite's
// own built-ins, set from `base`, rather than anything a `.env` file can reach.
// The value is substituted at build time like any other, and it was checked in
// the artefact rather than assumed — a `void 0` here would be a `basename` of
// `undefined`, which is exactly the bug this comment is about.
//
// The trailing slash is Vite's (`/marketpulse/`) and React Router accepts it —
// it strips one internally, so `basename="/marketpulse/"` and
// `basename="/marketpulse"` behave identically. Checked rather than assumed,
// because a basename that is off by a slash fails the same way as no basename
// at all. At the default `base` of `/` this is `basename="/"`, which is what
// React Router already assumes, so the default deployment is unchanged.
//
// Route paths are deliberately not part of this. They live once in
// `routes/paths.ts` so `tsc -b` catches a typo, and they are the same in every
// environment — the basename is a deployment fact, a path is not. Nothing here
// turns a path into a string read from the environment, and the next person
// reading "configuration" and "routes" in one file should not either.

export function App() {
  // The backend health poll, and since Task 1.12.5 its result has a consumer:
  // the chrome's backend indicator, four fields below.
  //
  // **The call site is inherited rather than chosen, and it is worth not
  // undoing.** Task 1.12.3 put it here and this task kept it. `AppHeader` sits
  // inside its own `ErrorBoundary`, so calling the hook there would mean a
  // header that throws takes the health check down with it — the state would
  // stop updating at the moment it became most interesting, and the fallback
  // that replaced the header would be reporting nothing about the backend
  // while claiming to be the chrome. Here, the poll outlives the thing that
  // displays it.
  //
  // A prop from here is the smallest thing that works and needs no context:
  // `AppHeader` is rendered once, directly below, outside `<Routes>`. A context
  // provider is the alternative and its cost is that `test-render.tsx` becomes
  // the place every test gets the value from — the third and last description
  // of the application's context, which Story 1.9 named deliberately. Take that
  // when a second consumer exists.
  //
  // **The per-poll re-render is accepted, and it was measured rather than
  // assumed.** Every poll produces a new state object — a successful one writes
  // a fresh `lastSuccessAt`, so React cannot bail out — and `App` is the
  // router's host, so every 30 seconds re-renders `AppHeader`, `<Routes>`, the
  // current route, all four `Region`s and the render check's 36-row table.
  // Task 1.12.3 measured 4 polls producing 5 renders. At this size that costs
  // nothing and it is not a performance target; what it is is the shape Epic 3
  // inherits at a much higher rate. The two fixes both cost more than they buy
  // today: a provider sited around the header alone confines the re-render and
  // brings the `test-render.tsx` dependency above, and memoising the subtree
  // trades one decision for a second one nothing checks. **The reversal trigger
  // is a second consumer, or a render rate that is no longer a poll** — which
  // is Epic 3, not this story.
  // Is data arriving right now (Task 3.3.5) — the fourth status word in this
  // chrome and the first one about the **present tense**.
  //
  // ## Called here rather than in `AppHeader`, which departs from the task's
  // own note and does so on this file's stated rule
  //
  // The rule above is *a hook that makes a network request is called in `App`;
  // a hook that does not is called where it renders*, and `AppHeader` spells
  // out what the test is: **acquiring a dependency on a network loop — state,
  // failure states, a thing a story would have to construct.** `useLiveFeed`
  // is all three, so it lands on this side of the line without argument.
  //
  // **The task said `AppHeader`, and that was written from the RENDER-RATE
  // argument** — the one that put `useMarketClock` there, after lifting it to
  // `App` re-rendered the landing route 40 times in 20 s against 0. That
  // argument no longer applies: Task 3.3.4's `sameLiveFeedView` sets state only
  // when the derived **word** changes, which is a handful of times a day rather
  // than once a second. The keepalive arriving every 120 s costs nothing.
  //
  // And the cell it feeds is in `AppFooter`, which is rendered here — siting
  // the hook in the header would mean lifting the value back up anyway, and
  // `AppHeader` sits inside its own `ErrorBoundary`, so a header that threw
  // would take the socket down with it.
  // **The browser asks for what the screen it is on actually shows** (Task
  // 3.5.6). Before this it asked for nothing and received everything — all 518
  // securities, **56.9 KiB a minute**, of which a security page uses one.
  //
  // **Amended 2026-10-10 by Task 4.8.10: 56.9 KiB is a MESSAGE, not a
  // minute.** It was read off one `bars` message carrying all 518
  // observations (Task 3.5.4; 58,187–59,475 B re-read per batch by Task
  // 4.8.2), and the `a minute` assumed one batch a minute — which Story 4.8's
  // Gate 1 falsified against the measured feed of 6.8–16.1 batches a minute.
  // The real per-minute rate is unmeasured and no figure here may be used to
  // size one.
  //
  // **The page declares its own need rather than this file inferring it.** The
  // hook is called here, so the subscription has to live here; the alternative
  // was deriving it from the address, which `App` cannot read — it *renders*
  // `<BrowserRouter>` rather than living inside one — and which would have
  // coupled the feed to a URL shape besides. A screen that wants securities no
  // address names is then a prop rather than a redesign.
  const [liveSymbols, setLiveSymbols] = useState<readonly string[]>([]);

  // **Which ONE of them the screen is about** (Task 5.2.3), and it is a second
  // piece of state rather than a convention over the list above.
  //
  // A security page asks for ~516 symbols — its own, plus every row of the
  // universe table below the panel — so the subscription cannot say which one
  // the page is *about*, and the 5-minute return is a figure about one
  // security. The route declares it, exactly as it already declares the list,
  // and for the same reason: `App` renders `<BrowserRouter>` rather than living
  // inside one, so it cannot read the address.
  //
  // **`undefined` on every route but the Security Explorer's two**, which is an
  // ordinary state: a screen about no single security receives no `return`
  // frame.
  const [liveFocus, setLiveFocus] = useState<string | undefined>(undefined);

  // **What a run has asked the workspace to draw** (Task 7.4.2) — the FOURTH
  // fact this file holds that two routes must agree about and neither owns,
  // and the first one that is not about the market.
  //
  // ## Why it is here and not in a store
  //
  // Story 7.4's Gate 1: `liveFeed`, `marketFeed` and `liveSymbols` are already
  // this shape, so lifting a command into the host is a **fourth instance of
  // an existing mechanism** rather than ADR 0023's state-library reversal
  // trigger (*the first piece of state two features must agree about that
  // neither owns*) firing. The producer is the Security Explorer's own
  // investigation; the executor is the market topology on `/`; `App` is the
  // one element that outlives the navigation between them, because it renders
  // `<Routes>` rather than living inside one.
  //
  // **The checklist itself is NOT lifted** — Story 7.1's own decision, and it
  // stays pinned to the security page. What travels is one typed command.
  //
  // ## The bound this accepts, stated rather than discovered
  //
  // A command that arrives **after** the reader has already navigated away is
  // lost: `use-investigation.ts` aborts its stream on unmount, and the run
  // keeps going server-side with nothing in this browser listening. Accepted
  // as a currently-vacuous bound at Story 7.2's measured p50 of 32.0 ms for
  // the whole six-step pipeline — the command lands before a reader's hand has
  // left the button. **Reversal trigger, as a condition**: the first step
  // whose measured p95 duration exceeds the time a reader takes to reach `/`
  // from a security page.
  //
  // ## `undefined` is *nothing has been commanded*, and three things clear it
  //
  // A refused command never reaches here at all (`WorkspaceHighlightCommand`
  // carries the permitted arm alone, which is Gate 1's degraded-state
  // decision: the refusal belongs to the surface that asked). What CLEARS a
  // highlight is Story 7.4's AC 8, and all of it lands on this one holder —
  // which is why it is a `useState` here rather than a value derived inside
  // either route (Task 7.4.3):
  //
  //   - **A later command supersedes an earlier one**, wholesale, in
  //     `applyWorkspaceHighlight` — never a union of two investigations' peer
  //     sets, because the note can only name one subject.
  //   - **The run that placed it can no longer be accounted for** — its
  //     stream threw or ended with no terminal event — which arrives as the
  //     `withdrawn` arm from the same callback and clears only what that run
  //     placed, keyed on its id.
  //   - **The reader clears it on the graph itself**, `Escape` or a click on
  //     empty canvas, which arrives up the other side of the tree through
  //     `MarketOverview`'s `onHighlightCleared`.
  //
  // **A reload clears it with nothing written for the purpose**: this is
  // ordinary React state in a module nothing persists, so a fresh document is
  // `undefined` by construction — Story 7.4's out-of-scope line (*persisting
  // a highlight past the investigation's own session*) holding structurally
  // rather than by a rule anybody has to keep.
  const [workspaceCommand, setWorkspaceCommand] = useState<
    WorkspaceHighlightCommand | undefined
  >(undefined);

  /**
   * **The producer's own report, reduced rather than assigned** (Task 7.4.3).
   *
   * It was `setWorkspaceCommand` itself until this task, which was correct
   * while the only thing a run could say was *here is a command*. A
   * withdrawal is the second thing, and it is not an assignment: it clears
   * **only if** the id it carries is the id of the command being held. The
   * decision is `applyWorkspaceHighlight`'s, in `investigations/`, so it can
   * be proved without a route.
   *
   * `useCallback` with an empty dependency list, and the updater form is what
   * makes that honest — it closes over `setWorkspaceCommand` alone, whose
   * identity `useState` guarantees. A fresh closure here would land in
   * `SecurityExplorer`'s own reporting effect's dependency list, which is the
   * defect that route's `onLiveFocus` docblock records (516 symbols
   * re-subscribed on every render, one callback over).
   */
  const reportWorkspaceCommand = useCallback(
    (state: WorkspaceHighlightState) => {
      setWorkspaceCommand((held) => applyWorkspaceHighlight(held, state));
    },
    [],
  );

  /**
   * **The reader cleared it on the graph** (Task 7.4.3) — `Escape`, or a
   * click on empty canvas, reported up from the region that draws it.
   *
   * It takes no id, deliberately: a reader clearing the picture in front of
   * them is clearing *whatever is in front of them*, and there is only ever
   * one highlight. Asking which investigation it belonged to would be this
   * holder second-guessing a gesture it can see the result of.
   *
   * **The holder has to learn about it, not just the canvas.** The region
   * clears its own ink immediately, so the gesture needs no round trip to
   * take effect — but `MarketOverview`'s effect re-applies this value
   * whenever it changes, and a holder still holding a withdrawn command would
   * put the highlight back on the next unrelated re-render of that route.
   * That is this product's own named trap (*a claim about a mechanism reads
   * identically whether the mechanism is there or not*) and it is why the
   * report travels all the way up here rather than stopping at the canvas.
   */
  const clearWorkspaceCommand = useCallback(() => {
    setWorkspaceCommand(undefined);
  }, []);
  const liveFeed = useLiveFeed({
    symbols: liveSymbols,
    // `exactOptionalPropertyTypes` is on, so *absent* and *present as
    // `undefined`* are different types.
    ...(liveFocus === undefined ? {} : { focus: liveFocus }),
  });

  // **`recheckOn` added 2026-09-19 by Task 3.3.6**, and it is why the live hook
  // is called above rather than below this one. A socket notices a dead backend
  // in the same tick and this poll takes up to thirty seconds, so the strip
  // read `feed · disconnected` beside `backend · healthy` — each cell honest,
  // the pair pointing at the wrong subject. The socket only makes the check
  // **run**; what it reports is still its own HTTP result.
  const backend = useBackendHealth({ recheckOn: liveFeed.backendReachable });

  // Which market feed this deployment reads (Task 2.6.7), replacing a value
  // that was hard-coded in this file from Story 1.5 to Story 2.6.
  //
  // **Called here rather than in `AppHeader`, and the rule is worth stating
  // once rather than re-deriving per hook: a hook that makes a network request
  // is called in `App`; a hook that does not is called where it renders.**
  // `useMarketClock` is in the header because the argument there is render
  // *rate* — 1 Hz through the whole tree — and it asks nothing of anybody. This
  // one asks the backend, and the argument that put `useBackendHealth` here
  // applies unchanged: `AppHeader` sits inside its own `ErrorBoundary`, so a
  // header that throws would take the request down with it.
  //
  // It costs the tree exactly **two** renders — the mount and the settle — and
  // then nothing, because it never polls. So Task 1.12.5's accepted per-poll
  // re-render is not made worse by it, and the reversal trigger recorded there
  // is not fired.
  const marketFeed = useMarketFeed();

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className={styles.page}>
        {/*
         * The chrome gets its own boundary, and that was a decision rather than
         * a default (Task 1.7.6). `AppHeader` is outside `<Routes>` and eager,
         * which is what lets a Story 1.12 status indicator survive the thing it
         * is reporting on — and it also means a failure *in* the header has
         * nothing above it. Without this, a header that throws unmounts the
         * whole tree and the user gets a blank document, which is the exact
         * outcome PRODUCT_SPEC.md §36 forbids, reached from the one place
         * nobody looks.
         *
         * `compact` because the strip is a line tall and a stacked block here
         * would push the page down. The cost, stated rather than discovered:
         * this fallback replaces the `<header>`, so a broken chrome takes the
         * banner landmark and the navigation with it. Everything below keeps
         * working and the address bar still works, which is the recovery that
         * is left.
         */}
        <ErrorBoundary
          title="The header could not be displayed"
          detail="Navigation is unavailable; the page below is unaffected."
          compact
        >
          {/*
           * Four props rather than `health={backend}`, deliberately — see
           * `AppHeaderProps`. The fifth field, `lastSuccess`, is not passed:
           * its only interesting member is `version`, which is `"0.0.0"` on
           * purpose.
           */}
          <AppHeader />
        </ErrorBoundary>

        <main className={styles.main}>
          {/*
           * The outer boundary, and it is deliberately not the only one.
           *
           * Task 1.5.5 measured what a boundary *only* here does: a
           * `<Suspense fallback={null}>` at the router blanked the entire
           * `<main>` — four named landmarks and the 70vh grid — under a header
           * that looked perfectly healthy. That is the degenerate case, and the
           * region boundaries inside `Region` are what stop it happening on the
           * landing route: React uses the nearest boundary, so a failure in a
           * region's contents never reaches this one.
           *
           * What this one is for is everything that is not inside a region.
           * On the four routes that are deliberately a single area —
           * investigations, securities, replay and the not-found route — the
           * outlet *is* the affected region, and this is the boundary around
           * it. On the landing route it catches a failure in the route's own
           * frame: the grid, the placeholder, or `Region` itself throwing
           * before its own boundary exists. Both cases leave the chrome.
           */}
          <ErrorBoundary
            title="This page could not be displayed"
            detail="The rest of the application is unaffected — try again, or use the navigation above."
          >
            <Routes>
              {/* The landing route reads the overview frame and declares the
                  four proxies it needs prices for — the same two props the
                  Security Explorer takes, for the same reason. `marketFeed`
                  joined them in Task 4.2.7 and is the same value for the same
                  reason as the Explorer's: the screen's one source note has to
                  know what the chrome is already claiming so it can avoid
                  claiming it twice (`PROVENANCE.md` §1.3). */}
              <Route
                path={PATHS.overview}
                element={
                  <MarketOverview
                    liveFeed={liveFeed}
                    onLiveSymbols={setLiveSymbols}
                    marketFeed={marketFeed}
                    /* The executor of invariant 2's one command (Task
                       7.4.2). `exactOptionalPropertyTypes` is on, so
                       *absent* and *present as `undefined`* are different
                       types — but here they are the same claim (*nothing has
                       been commanded*) and the prop is declared to accept
                       either, unlike `liveFocus` above, whose hook
                       distinguishes them. */
                    workspaceCommand={workspaceCommand}
                    /* And the way back out of one (Task 7.4.3): the reader's
                       own `Escape` or click on empty canvas, reported up from
                       the region that drew it so this holder stops holding
                       what the reader has just dismissed. */
                    onHighlightCleared={clearWorkspaceCommand}
                  />
                }
              />
              <Route
                path={PATHS.investigations}
                element={<InvestigationWorkspace />}
              />
              {/* One investigation, read in depth (Task 8.1.1). A sibling
                  rather than a nested `<Route>` with an `<Outlet>`, which is
                  the same judgement `ROUTE_PATTERNS.security` below records
                  and for the opposite reason: there, the two addresses render
                  the *same* component with a different parameter; here they
                  render two different components with no shared chrome
                  between them — `/investigations` is a stated absence naming
                  where a run starts, and this is the run. A layout route
                  would be an indirection around nothing in both cases.

                  ~~It takes no props at all. Every other route here is
                  threaded a feed, a clock or the workspace-command holder;
                  this one reads an investigation's own event log, which is a
                  fact about this service's store rather than about the
                  market.~~ — **false since Task 8.3.1**, and the correction is
                  the point rather than a detail: the workspace header now
                  states the subject security's own anomaly band, which is a
                  fact about the market and not about this store, so the route
                  takes the same three live-feed props `SecurityExplorer`
                  below does. The one socket is still `App`'s, and the two
                  setters are still the only writers of `liveSymbols` and
                  `liveFocus`. The route's own effects are guarded on its
                  subject being known, so a mount with nothing to say writes
                  neither. */}
              <Route
                path={ROUTE_PATTERNS.investigation}
                element={
                  <InvestigationRun
                    liveFeed={liveFeed}
                    onLiveSymbols={setLiveSymbols}
                    onLiveFocus={setLiveFocus}
                  />
                }
              />
              {/* `marketFeed` is threaded in rather than fetched again: the
                  rule above is that a hook which makes a network request is
                  called here, and the Security Explorer's source note needs to
                  know what the chrome is already claiming so it can avoid
                  claiming it twice (`PROVENANCE.md` §1.3). A second
                  `useMarketFeed()` inside the route would be a second request
                  for a value that cannot change without a deploy. */}
              <Route
                path={PATHS.securities}
                element={
                  <SecurityExplorer
                    marketFeed={marketFeed}
                    liveFeed={liveFeed}
                    onLiveSymbols={setLiveSymbols}
                    onLiveFocus={setLiveFocus}
                    onWorkspaceCommand={reportWorkspaceCommand}
                  />
                }
              />
              {/* The same screen for one named security (Task 2.10.7). A
                  sibling rather than a nested `<Route>` with an `<Outlet>`,
                  because the two addresses render the *same* component with a
                  different parameter rather than a shell with two different
                  insides — a layout route here would be one more indirection
                  for zero shared chrome. `ROUTE_PATTERNS` is a second table
                  because this is a pattern and everything in `PATHS` is a
                  destination; that file carries the argument. */}
              <Route
                path={ROUTE_PATTERNS.security}
                element={
                  <SecurityExplorer
                    marketFeed={marketFeed}
                    liveFeed={liveFeed}
                    onLiveSymbols={setLiveSymbols}
                    onLiveFocus={setLiveFocus}
                    onWorkspaceCommand={reportWorkspaceCommand}
                  />
                }
              />
              <Route path={PATHS.replay} element={<MarketReplay />} />
              {/* Everything else. `*` is not in PATHS because it is not an
                  address — nothing links to it and nothing should. */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ErrorBoundary>
        </main>

        {/*
          The status bar (2026-09-16), carrying the two facts that used to be
          in the header's strip: the market feed's provenance and the backend
          service's state.

          **Its own boundary, and that is the improvement rather than the
          ceremony.** These two were inside `AppHeader`'s boundary until now, so
          a component throwing anywhere in the chrome took the navigation, the
          clock *and* the indicator whose entire recorded purpose is to still be
          there when something has broken. Two boundaries is two failures that
          cannot take each other.

          The fallback is `compact` for the header's reason: this is a 32px band
          and a full error panel in place of it would be louder than the thing
          it is reporting on.

          Both polls stay in `App`, outside both boundaries, as they always
          were — a boundary that caught a render must not also stop the loop
          that would recover it.
        */}
        <ErrorBoundary
          title="The status bar could not be displayed"
          detail="The market feed and the backend service are unreported; the page above is unaffected."
          compact
        >
          <AppFooter
            marketFeed={marketFeed}
            liveFeed={liveFeed}
            backendStatus={backend.status}
            backendDegradedCause={backend.degradedCause}
            backendLastSuccessAt={backend.lastSuccessAt}
            backendHasChecked={backend.hasChecked}
          />
        </ErrorBoundary>
      </div>
    </BrowserRouter>
  );
}
