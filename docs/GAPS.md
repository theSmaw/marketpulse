# What `pnpm verify` does not cover

**This list is the residue.** A green tick means every **check** passed; it does
not mean every **claim** in this repository holds. What is written down here is
the set of claims that are true today, matter, and are guarded by nothing
mechanical — each with a `Re-measure:` line so a reader can take the figure
again rather than cite it.

It lived in `CLAUDE.md` until 2026-09-14 and moved here because it had become
41% of the file that loads at the start of every session, while being a
reference rather than a rule. `CLAUDE.md` keeps the rule and points here.

## The universe count every entry below assumes — corrected 2026-10-12

**CI's store holds 516 securities, not 518**, since Task 2.3.9 untracked `PSKY`
and `WBD` — two tickers `pnpm universe:check` found the vendor has never heard
of. The equity population a breadth or movers figure is computed over is **501,
not 503**.

Roughly a dozen entries below repeat _"CI's store has 518 securities and zero
bars"_ inside a **dated measurement paragraph**, and those paragraphs are left
exactly as they were: correcting a number inside a measurement destroys the
record, which is this file's own rule. Read every one of them with this
paragraph in front of it. `UNIVERSE.md` §17 carries the current distribution,
printed from the file rather than edited, and is the only place to take the
count from.

The deployed store is the other way round and also correct: it already held both
rows, so it serves **518 rows of which 516 are active**. An entry whose
`Re-measure:` counts rows must say which store it means.

## How to use it

- **Take a figure, never cite one.** Every entry carries the command that
  re-takes it. A figure that has moved looks exactly like a figure that was
  mis-recorded, and only re-running tells them apart.
- **A break that does not go red is not evidence the check works** — it is
  equally evidence the break did not land. Several entries name the break to
  perform; `pnpm break` performs the ones that have been mechanised, restores
  the tree, and refuses unless the break actually went red.
- **An entry that can be made mechanical should be.** Two have left this list
  that way: the backfill's timeframe coverage became `pnpm coverage:check` on
  2026-09-12, and **seven entries became `pnpm invariants` on 2026-09-14**. What
  stays is what genuinely cannot — the breaks a human has to perform, and the
  claims only a browser, a live store or a person can see.

## What became mechanical, and what it replaced

`pnpm invariants` (`scripts/check-invariants.mjs`) is a `verify` step holding
the claims that used to be prose here, each a single grep over checked-in files.
Every one is break-verified through `pnpm break`:

| Invariant                                          | Break that proves it               |
| -------------------------------------------------- | ---------------------------------- |
| No recorded market body reaches the shipped bundle | `fixture-in-the-bundle`            |
| The chart's density breakpoints are spelled once   | `second-density-breakpoint`        |
| The three dash rhythms are three and differ        | `coverage-edge-matches-the-seam`   |
| The readout reservation has one home               | `second-readout-reservation`       |
| No route seeds `initiallyCollapsed`                | `route-seeds-initiallycollapsed`   |
| Words and wash count the same axis                 | `words-count-elapsed-time`         |
| The five-minute ceiling stays derived              | `ceiling-spelled-twice`            |
| The empty-window sentence has one home             | `empty-explanation-twice`          |
| The volume plot's empty sentence has one home      | `volume-explanation-twice`         |
| Case one's price headline has one home             | `no-history-sentence-twice`        |
| Case one's volume headline has one home            | `no-volume-history-sentence-twice` |
| The coverage phrase has one home                   | `coverage-sentence-twice`          |
| The feed's words are written once                  | `feed-words-in-a-renderer`         |
| Every apostrophe a reader sees is the same one     | `straight-apostrophe-on-screen`    |
| Search and the universe share no clause            | `search-repeats-the-table`         |

**The table is the count.** It read _seven_ until 2026-09-15 and the list had
already grown to eight — `one-home-for-the-empty-explanation` shipped on
2026-09-14 and nothing brought the sentence above it along. That is this
document's own failure mode in miniature: a number in prose beside a list that
moves. Corrected here rather than re-counted, and the last two rows are Story
2.14's string pass (`PROVENANCE.md` §11) obeying the rule below — an entry that
can be made mechanical should be.

**Four of those rows are one invariant**, and that is the honest spelling rather
than four checks. `one-home-for-the-empty-explanation` guards **four** sentences
since 2026-09-15 — two empty answers × two plots (`PROVENANCE.md` §6.3) — and a
check guarding four literals owes four breaks, because a break proves one
substitution and not a loop. The rows are the breaks; the invariant is one.

**The last two rows are Task 2.14.7's**, and both hold claims nothing could see.
A straight apostrophe against a typographic one typechecks, lints, renders and
matches whichever glyph the assertion was written with; a search hint repeating
the tracked universe's own clause is one node to a browser locator when the copy
sits inside a longer sentence. Both were found by producing the state and
**looking at the screen**, which is the third time this document has recorded
that as the only instrument that worked.

**One of those seven had already rotted before it was mechanised**, which is the
argument for the migration in a sentence: the five-minute-ceiling entry told a
reader to run `grep -n "CLOSED_ANSWER" apps/backend/src/http-cache.ts`, and the
constants had moved to `series-cache.ts`. The grep returned nothing, and a
re-measure that no longer resolves is indistinguishable from one that passes —
because nobody runs either.

## The list

Known, deliberate, and worth re-checking rather than citing — the one-liners are `prettier --file-info <path>` and `eslint <path>`.

1. **Files no tool reads.** `apps/backend/scripts/dev.sh`, the `Dockerfile`, `.dockerignore`, and every `migrations/*.sql` — all report `"inferredParser": null` to Prettier and `File ignored` to ESLint. That last set grows by one per migration. `shellcheck`, `hadolint` and a SQL linter are each declined on a one-file argument.
2. **Shell inside JSON strings.** Three `clean` scripts carry `rm -rf` fragments.
3. **Stated invariants nothing checks.** The largest are: the local Postgres version pin against the deployed server's (a check would need Azure credentials, which `verify` deliberately lacks); the three Vitest globs' naming convention; the absence of a `test` script in `e2e/package.json`, which is the only thing keeping the browser suite out of `pnpm test`; the two `axe-core` pins that must match; and a retry wrapper's deadline precondition, whose failure is invisible because the caller receives the real cause rather than an error saying "I did not try". Three added at Story 2.9's close, all of the same class — a claim that is true today and checked by nothing:
   - **`database.ts` matches `pg-pool`'s connection-timeout MESSAGE STRING**, because that one failure carries no code at all. A driver upgrade that rewords it silently downgrades a timed-out pool from 503 to 500 — a well-formed answer naming the wrong thing. Re-measure: point a backend at a port nothing listens on and read the code in the body (`DATABASE_PORT=59999 node dist/index.js`, then `curl /securities`).
   - **Now `pnpm invariants`.** **The five-minute ceiling is spelled twice** — `CLOSED_ANSWER_SECONDS`' 300 in the `Cache-Control` header and the derived `CLOSED_ANSWER_TTL_MS` in the cache — and the two agreeing is what makes "five minutes is the ceiling on how long anything in this system serves an invalidated body" true. They hold by construction; what nothing checked was that a later edit keeps them derived. **This entry is the reason the list was mechanised**: its re-measure said `apps/backend/src/http-cache.ts`, the constants had moved to `series-cache.ts`, the grep returned nothing, and nobody noticed. Break: `pnpm break ceiling-spelled-twice`.
   - **Nothing in `verify` negotiates a content coding against a deployed host**, so "the Azure Container Apps ingress passes `Content-Encoding` through untouched and adds none of its own" is checked by one `curl` at one moment. Re-measure: request a large route with `Accept-Encoding: br` and confirm the answer comes back **uncompressed** — an ingress compressing on its own behalf would serve brotli.

   Two added at Task 2.11.7, both properties of a screen rather than of a module:
   - **The Security Explorer's grid has the number of columns it claims.** See the layout trap under _Frontend_ above for how it failed and why nothing in `verify` could see it. `e2e/specs/security-explorer-shell.spec.ts` is the only instrument that can, and its red was verified by restoring the break rather than assumed. Re-measure: delete the `.full` override inside `SecurityExplorer.module.css`'s two-column media query and confirm test 2 of that spec fails.
   - **The five placeholder regions name a plan the roadmap still holds.** An epic that ships without filling its region leaves a sentence that was true when written and is false afterwards, and nothing compares the route's `filledBy` strings against `planning/EPICS.md`. Re-measure: `grep -n 'filledBy="Epic' apps/frontend/src/routes/SecurityExplorer.tsx` and read the epic list beside it. **Six until 2026-09-13**, when Task 2.13.4 filled the Volume region — and the count is asserted in two places, `SecurityExplorer.test.tsx` and `e2e/specs/security-explorer-shell.spec.ts`, so a region that acquires content and keeps its placeholder goes red. What went red **nowhere** was the third copy: `RegionPlaceholder.stories.tsx` used that region's sentence as fixture text and named the story that filled it, so a workshop page would have gone on planning something the product had shipped. A fixture is a live claim; grep the sentence, not just the route.

   Four more at Story 2.10's close, and the first is the most dangerous thing on this list:

   - **The `market` module's `no-restricted-imports` pattern must live inside the browser boundary's own `patterns` array.** ESLint's flat config resolves a rule to the **last** configuration that matched, so a second config object setting `no-restricted-imports` for `apps/frontend/src/**` does not add to the first — it **replaces** it. Reproduced: with the market pattern in a block of its own, `import path from "node:path"` in a frontend source file lints completely clean. The frontend section above records that this rule is the _only_ thing standing where a compile error used to be, so the failure is the browser boundary disappearing with no symptom — and the moment it becomes likely is the obvious, well-meant change, since Epics 3 to 11 add seven more feature modules and the natural way to add the second one's rule is a new block. Re-measure: `import path from "node:path"` in a file that also deep-imports `market/` must produce **two** errors, not one.
   - **`Marker` renders nothing visible unless the row containing it sets `--marker-color`.** The primitive owns the geometry and the silhouette and never the colour. A consumer that forgets renders an **invisible** marker: no error, no warning, correct DOM, green `verify`. It has happened, and it was caught by looking at the page. Six components now set it. Re-measure: delete the custom property from one row and confirm the marker disappears silently.
   - **A live region belongs to a subject and its sentences name it** (`FRONTEND-STATE.md` §7), and nothing at the page level checks that a _new_ asynchronously-filled surface follows the rule. Two polite regions updated in the same moment are queued in an order neither component controls, so an unnamed sentence is a fact with no subject. Enforced by two tests inside `BarSeriesPanel` and by nothing else. Re-measure: add a `role="status"` to any route and confirm nothing goes red. **Sharpened 2026-09-12 by Task 2.12.6, which added the page's fourth region and found the re-measure above slightly wrong**: two things _did_ go red — `SecurityExplorer.test.tsx`'s count of three, and an e2e locator resolving to two nodes under strict mode. Neither checks the rule this entry is about. They catch a region **existing**; nothing anywhere catches a region whose sentence names no subject, which is still the failure that matters. The count assertion is also jsdom-only: the chart's region renders only where there are bars to read, and jsdom computes no layout, so a browser sees four where that test sees three.
   - **Now `pnpm invariants`.** **The recorded response bodies in `apps/frontend/src/fixtures/` must not reach the shipped bundle.** They live under `src/` and are imported by tests and stories only; a fixture pulled into a component by a well-meant import ships a recorded market body to **every visitor**. Seven bodies, each identified in `scripts/check-invariants.mjs` by a string distinctive to it — `holiday-week.json` at **357 kB** is the largest and is the one no store could answer, because the week has not happened; `securities/` is the whole recorded universe at 190,736 B; `dense.json` is 221,603 B and `uncovered.json` 146,807 B; `daily.json` (12 kB) and `daily-year.json` (48 kB) are the two `1d` windows, and the latter is the only string in the set reaching into **2025**. The per-task history of when each was added is in the story records. Break: `pnpm break fixture-in-the-bundle`, which imports one into a route, builds, and confirms the leak is caught.

   Three added at Task 2.11.9's keyboard walk, all of them properties a green axe run does not touch:

   - **That no tab stop lands behind the sticky chrome.** See the trap under _Frontend_. Held by `e2e/specs/search-keyboard.spec.ts` at **two** viewports and by nothing else, because the 1440 case stays green while 768 goes red. Re-measure: set `scroll-padding-top: 0` in `base.css` and confirm the 768 test fails on three stops. **Amended 2026-10-08 by Task 4.6.1: the claim is now about the FOCUS RING rather than the border box**, at both sticky edges, and the second holder is `e2e/specs/overview-focus-ring.spec.ts` — four widths, both directions, with the tolerance read from `:root`. The predicate this entry was written around compared the border box against the chrome edge, which is the same quantity the declaration reserved, and was therefore **green at -4.00 px of ring clearance**.
   - **That every control carrying an explanation is in the tab order.** Nothing compares a component's `aria-describedby` against whether the described element can be focused, and the failing combination — a correct sentence on an unreachable control — renders and lints perfectly. Re-measure: restore `disabled={disabled}` on `TextField`'s input and confirm exactly one browser test fails, at `the search field is not reachable by Tab`.
   - **That a control which changes the page announces that it did.** `aria-expanded` on the universe's bulk toggle is the whole of the feedback a listener gets when 518 rows leave the page, and a name that flips from `Collapse all` to `Expand all` is **not** a substitute — a name is read on arrival at a control. Re-measure: delete the attribute and confirm one component test and one browser test go red.

   Five added at Story 2.11's close, and the first is the one most likely to be undone by accident:

   - **That a navigation between two securities stays CLIENT-SIDE.** Nothing in `pnpm verify` can see it: jsdom has no history and no bundle to reload, so a component test cannot tell a client-side navigation from a document one **at all**, and swapping the table's `Link` for a plain `<a href>` leaves every unit, component and integration test green while the product silently goes back to reloading itself on every symbol. The repair is a one-character import away from happening by accident, and it is held by `e2e/specs/security-navigation.spec.ts` — which does gate a merge — and by nothing else. Re-measure: make that swap and confirm the browser suite goes red on the navigation count while `pnpm verify` stays green.
   - **That a jump lands where a person can see it.** The same class as the grid's column count and a **different mechanism** from the tab-stop entry above: that one is the browser's own scroll-into-view and is fixed by `scroll-padding-top`, this one is a `window.scrollTo`, which ignores `scroll-padding` entirely and must subtract the chrome itself. Held by `e2e/specs/universe-navigation.spec.ts`. Re-measure: delete the `stickyChromeClearance()` subtraction in `jumpToBand` and confirm test 2 of that spec fails. **Amended 2026-10-08 by Task 4.6.1, and the amendment is about this entry's RELATIONSHIP to the focus-ring entry below rather than about its claim.** The sentence _"`window.scrollTo` ignores `scroll-padding` entirely"_ sat **three entries away** from an entry recording that the scroll padding under-reserved by the ring's own 4 px, and **nobody connected them for twelve days**: the same deficit existed at both sites, by two mechanisms, and only one of the two was written down. The arithmetic is now `stickyChromeClearance()` in `apps/frontend/src/styles/sticky-clearance.ts` — the one place in the application that subtracts the chrome from a scroll offset — and `pnpm invariants`' `one-subtraction-for-the-sticky-chrome` refuses a second. The spec's assertion now reads the ring's reach out of the cascade. **The lesson is the transferable part: an entry that names a mechanism another entry depends on owes a pointer at it, because the whole failure mode of this file is a reader who does not know to look.**
   - **That two surfaces describing one failure do not use the same words.** Search and the tracked universe render from the same fetch and describe the same event, and nothing refuses a sentence that repeats the other's. It happened **three times in one afternoon**, every time caught by a locator resolving to two nodes rather than by anybody reading the page. Re-measure: give the search's hint the table's own `cause` sentence and watch which tests notice.
   - **That a control is present in every state at all.** The search field was absent from three of its states for two tasks and `pnpm verify` stayed green throughout — a component nobody renders raises nothing. Re-measure: wrap `<SecuritySearch>` in `view.state === "loaded" ?` again and confirm exactly three tests go red.
   - **That the rail's counts sum to every row in the table.** This is what makes "no band the control cannot reach" true, and is therefore the thing standing between a jump control and the `status` filter `UNIVERSE.md` §12.2 forbids. Re-measure: drop a group from `BandRail`'s `groups.map` and confirm _an untracked security is still reachable through the rail_ fails. **The second half of this entry is now `pnpm invariants`**: `initiallyCollapsed` is honest API that no route uses, and a route seeding it would reintroduce the collapse-by-default Task 2.11.8 declined, with nothing going red. Break: `pnpm break route-seeds-initiallycollapsed`.

   One added at Task 2.12.3, and it is a duplication rather than an absence:

   - **Now `pnpm invariants`.** ~~**The chart's density breakpoints are spelled twice**~~ — discharged 2026-09-12 by Task 2.12.4 and kept because it is the thing a later author reintroduces. They are spelled **once**, in `chart-density.ts`: the component sets a density class and the stylesheet keys on it, so the 600px boundary has one home. What it costs instead is that the component **measures** its plot rather than reading `--chart-height`, which is also the only shape that works since `getTokens()` throws where no stylesheet is applied. `CHARTING.md` §11.1 carries the argument. The natural way to make a chart responsive is a media query, and the second one added would be a second copy of a number nothing compares. Break: `pnpm break second-density-breakpoint`.

   Two added at Task 2.12.6, and the first is a property of a layout that no unit or component test computes:

   - **That the readout strip reserves its height, so nothing below it moves when a reading appears.** The strip's two states — the invitation and a reading — must be the same height, and they are not the same content. **Amended 2026-09-12 by Task 2.12.8, which found the entry as written was true and the instrument behind it was not.** A `min-height` token held it, the spec ran at 1440, and 1440 is the one width where it could not fail: a reading wraps at widths the invitation does not, so the figures below jumped **14 to 32 px at every other viewport** with `pnpm verify` and all 96 browser tests green (`CHARTING.md` §15.4). The reservation is now a hidden reading of the last bar in the same grid cell — a measurement of the real thing at the real width — and the spec runs at all three viewports. jsdom computes no layout, so both states measure zero there and a break is still invisible below a browser. Re-measure: set `display: none` on `.sizer` in `ChartReading.module.css` and confirm _the readout reserves its height at tablet_ fails; **desktop and phone stay green**, which is the point — the middle viewport is the instrument.
   - **That a pointer move does not recompute the chart's frame.** `chartFrame` walks the trading calendar day by day and rebuilds a 1,950-point path string; the repair is structural — the read position lives in a sibling component, so the frame's owner does not render — and structural repairs are the kind that get undone by a well-meant tidy-up that "lifts state up". `PriceChart.test.tsx` counts the calls across forty arrow presses and expects **zero**, and verifies its own counter is live in the same test, because a zero from an instrument wired to nothing is indistinguishable from a working repair. Re-measure: move the `useState` from `ChartReading` into `PriceChart` and confirm _recomputes the frame zero times across forty arrow presses_ fails.

   Three added at Task 2.12.4, the first of which nothing below a real browser could ever hold:

   - **That the chart is inside the Price region, at every viewport.** The concrete defect Story 2.12's own amendment names is a drawing dropped into a fresh panel beside the region that has been waiting for it since 2026-09-11, and jsdom computes no layout, so every unit and component test is green either way. Held by `e2e/specs/security-price-chart.spec.ts` and by nothing else. Re-measure: render `<PriceChart>` from `SecurityExplorer.tsx` instead of from inside `BarSeriesPanel` and confirm the Volume region's count assertion goes red while `pnpm verify` stays green.
   - **That the x-domain comes from `coverage.requested` rather than from the bars.** This is the defect with the worst shape in the story: a short answer whose axis came from its own bars rescales to fill the frame and **looks complete** — no error, nothing red, and a picture that silently disagrees with the coverage sentence printed directly beneath it. It is one argument to one call. Held by two tests in `components/PriceChart/chart-geometry.test.ts`; `loaded` is the one state where both derivations agree, so anything built against it alone proves nothing. Re-measure: pass the bars' own span as `requested` and confirm _stops the line short when the shortfall is made of trading minutes_ fails.
   - **That a chart's marks are counted rather than asserted visible.** Playwright's visibility check is a non-empty bounding box and a horizontal gridline is zero pixels tall, so `toBeVisible()` on any mark this chart draws except the series reports `hidden` against a chart that is correct and on screen. Both specs were written the obvious way first and both went red. `CHARTING.md` §11.2. Re-measure: change any `.locator("line").count()` here to `toBeVisible()` and watch it fail.

   One added at Task 2.12.7, and it is a measurement rather than a mark:

   - ~~**That the plot is measured to the area there is to draw in, and not to the axis rule as well.**~~ — **discharged 2026-09-12 by Task 2.12.8, which made it mechanical**, and kept here because the measurement it protects is the thing a later author deletes as redundant. The plot's bottom border **is** the axis rule and `getBoundingClientRect()` includes it, so the measured height was one pixel taller than the drawable box; every stroke tolerated that and a **fill** did not, painting the uncovered ground over the axis. It is now one assertion in `e2e/specs/security-price-chart.spec.ts` — the ground's painted box must end above the plot's own bottom edge, by more than nothing and less than two pixels — and the break was performed: deleting the `offsetHeight - clientHeight` subtraction in `usePlotSize` takes exactly that test red and leaves the other 95 green. jsdom implements neither property, so the correction is still zero there and no component test can see it. Story 2.13's volume bars are the next fills this axis will carry.

   One added at Task 2.12.8, and it is a derivation rather than an absence:

   - **Now `pnpm invariants`.** **The chart's text alternative and its uncovered wash must keep counting the same axis.** The sentence says _the line covers the first 780 of 990 trading minutes_; the wash paints the pixels that sentence is about. They agree because both call `timeAxis` and `positionOfInstant`, and pixels are zero everywhere below a browser, which is why the sentence derives its own rather than reading the frame's. A clause recomputed from elapsed time would report a gap of two and a half days across a weekend the axis draws no width for, and the words would disagree with the picture about a fact neither can check against the other. The invariant asserts both functions are **called** in both files, because both discuss them at length in prose and a check a comment can satisfy is not a check. Break: `pnpm break words-count-elapsed-time`.

   Three added at Task 2.12.9, and the first is a live breach of a published target rather than an unchecked claim:

   - **The security page spends 50–66 ms of main thread on every cold load, and it is the 518-row universe table rather than the chart.** `PRODUCT_SPEC.md` §28 publishes _no routine main-thread task over 50 ms_, and `/securities` and `/securities/:symbol` both miss it — measured in real Chromium on 2026-09-12, attributed from both ends (the task is there with **no chart at all**, and gone with a 20-row universe while a **9,750-bar** chart is still drawn), with ~40 of those milliseconds in the engine's own layout and paint over a 10,331-node document. Nothing can see it below `pnpm e2e` because jsdom computes no layout, and the browser suite cannot assert it either: CI's store has 518 securities and **zero bars**, so the figure there is a duration on a shared runner. It is raised rather than absorbed — `SEARCH-AND-SELECTION.md` §10 holds the measurement and three candidate repairs, Story 2.14's close owes the answer, and the trigger is **the first time a second surface renders per-row markup at universe scale**. Re-measure: load `/securities` in Chromium with `PerformanceObserver({ entryTypes: ["longtask"] })` installed before navigation, then repeat with the universe response trimmed to twenty rows. **Re-measured 2026-09-13 by Task 2.13.9 with a second plot and a window control on the same page, and it is unchanged**: ten cold loads each, 5–7 tasks of 50–107 ms at 518 rows and **none** at twenty rows while a 9,750-bar chart is still drawn. That run added a continuous instrument `longtask` cannot be — the largest gap between consecutive `requestAnimationFrame` callbacks — and it says something the original could not: every 20-row page sits at **32–34 ms**, which is two frames and is the floor, while every 518-row page sits at **67–84 ms**. So this is not a page marginally over a line. **Re-measured a third time 2026-09-15 by Task 2.14.8, and it now has an owner rather than a question mark.** Unchanged again — ten cold loads each, 2–5 tasks of 50–76 ms at 518 rows and **none** at twenty rows while both plots are still drawn, over a 10,385-node document against 848 — and this run added the zero-bar page, which is what CI and `pnpm store:bare` render and is where Story 2.14's new vacancy markup and its `text-wrap: balance` actually live: it reads the same 66.6 ms frame gap as every other 518-row row and nothing at all at twenty rows. That run's tail is **lower** than 2.13.9's published 107 and 149 ms, and the difference was separated from the product rather than argued: commit `997170d` — the tree 2.13.9 measured — was rebuilt in a worktree and served beside the shipped build on the same machine within the same ten minutes, and **the old tree and the new tree read the same**, so the tail is the laptop. **The disposition Story 2.14 owed is taken: the repair is handed to Epic 14 by name**, beside the `Expand all` exception that is the same component and probably the same repair, and `PRODUCT_SPEC.md` §28 carries a dated amendment naming both. §28 is **not** amended as a target. All three datings are in `SEARCH-AND-SELECTION.md` §10; the figures, the three repair options and the re-measure are in `planning/epic-14-performance-scale-validation/EPIC.md`; **the trigger is unchanged and outranks the epic — the first time a second surface on this page renders per-row markup at universe scale.** **Amended 2026-10-09 by Task 4.8.8, on the unit and on the trigger, not on the figure.** The breach is no longer describable as _one task_: on 40 interleaved cold loads it is **one frame over the line on 10 of 10 loads, 62.8–77.4 ms** — script 26–31 ms, style/layout/paint 34–38 ms — while the `longtask` channel this entry's own re-measure names reports **nothing at all**, where 2026-09-22 read 50–56 ms on 7 of 10. **A channel going quiet and a cost going away produce the same output**, so this entry's re-measure now needs **three** channels (`longtask`, `long-animation-frame`, an rAF-gap recorder) each proved by a plant on the page that produced the figure. And the trigger gains a **second condition, for `/`** — _the first surface on `/` that renders one element per tracked security_ — because the clause above is written against `/securities` and cannot fire on the landing page, which draws **447 nodes and zero `<tr>` at 518 securities** and is **not** in breach (0 tasks over 50 ms in 10 of 10, one 50.9 ms frame, worst rAF gap p50 24.7 / p95 34.7). Epic 14's `EPIC.md` holds the fifth evaluation and the clause.
   - **The chart's own cost is a dated observation of one laptop, and the one thing that would break it is now mechanical.** `CHARTING.md` §16 records that the chart produces no task over 50 ms at the 9,750-bar cap, cold or under interaction — but that is 2026-09-12 on an M-series machine against a fulfilled body, and nothing re-takes it. What **is** checked is the shape those timings follow from: `PriceChart.test.tsx`'s _draws no element per bar, at sixty-five times the bars_ asserts that the paths, rects and `<use>` counts are identical at 30 bars and at 1,950, that the lines differ by exactly the session seams, and that the series path string grew twentyfold so a pair of equal counts cannot come from a pair of equal bodies. No wall-clock assertion was added anywhere, deliberately: a timing gate in `pnpm test` measures the runner. Re-measure the guard: draw one `<rect>` per bar in `PriceChart.tsx` and confirm it goes red at `expected 1952 to be 32` — in a browser the same break puts 9,790 elements in the plot and five tasks of 137–254 ms on the main thread, and at the **default** window it produces none, which is why the unit test asserts a shape and not a duration.
   - **And one regression this list cannot help with, recorded because it is the counter-example.** Lifting the reading's state back into `PriceChart` — the repair Task 2.12.6 took structurally — costs **17× the CPU on the pointer path** at the cap and produces **no long task at all**, so §28's own criterion cannot see it. `PriceChart.test.tsx`'s _recomputes the frame zero times across forty arrow presses_ is the only thing that can. A break that is real, measurable and invisible to the instrument the target is written against.

   Three added at Story 2.12's close, all owed by earlier tasks in it and all of them colour or layout, which is to say invisible below a browser:

   - **That the chart's direction survives the hue being removed.** The geometry — the line finishing above or below `--chart-reference` — is what carries it, and the two washes differ by **1.009:1 under `grayscale(1)`**, so a change that deleted the rule and kept the tint would leave a chart whose direction is carried by nothing. **Nothing mechanical can see this**, and the reason is structural rather than an omission: no test in `pnpm verify` can see a colour at all, because no stylesheet is applied in the test environment and `getTokens()` throws there. What holds it is `chart-geometry.ts`'s `DirectionalArea`, which makes the pair one value, and `PriceChart.stories.tsx`'s two simulation stories, which a person reads. Re-measure: render `Greyscale` in the workshop and say which way each of the four windows went. **And note the instrument that was pointed at this property could not see it** — `CHARTING.md` §12.6: four greyscale simulations passed against a chart whose whole area was washed one colour by where the line _finished_, because removing the hue removes the disagreement. A person looking at the screen found it.
   - **That the directional wash is painted with a wash rather than with black.** SVG's initial `fill` is black, so "is it filled with some colour" was true of the broken chart and the first version of the spec was **green against the break**. It is now `e2e/specs/security-price-chart.spec.ts`'s _the directional wash is actually painted_. Re-measure: delete `WASH[...]` from the wash's `className` in `PriceChart.tsx` and confirm that spec goes red — it was verified that way on 2026-09-12.
   - **That the value scale is built against the PLOT and not against the region.** There is no subtraction to delete — the gutter is a sibling grid column and the scale is built from the measured plot element, so the property holds by construction — which is exactly why the hazard is worth writing down: the region is also measured and is right there, and a later author who computes the scale from it draws a line running under its own labels. A plausible chart, not a broken one, and invisible to jsdom. Re-measure: build `slotScale` against `regionWidth` and confirm `e2e/specs/security-price-chart.spec.ts`'s _the plot stops where the value gutter starts_ goes red.

   One added at Task 2.13.3, and it is a cost rather than a behaviour:

   - **That the trading-calendar walk stays memoised.** `marketSessionOn` remembers each market date's session in a module-level map (`packages/shared/src/market-session.ts`), which is what takes 1Y from **17.0 ms per render to 0.8** and the server's cap check from **20.6 ms per cache hit to 0.9** — and **nothing in `pnpm verify` can see it**, because a function that got slower is still correct and a timing gate in `pnpm test` measures the runner rather than the code. So removing the memo as a simplification, or moving `assertWithinMarketCalendar` below the lookup, or handing out the cached record's own `Date`s instead of rebuilding them, are three edits of which only the last two go red. The tests that exist cover the **key** (all 1,827 calendar dates answer for themselves), the range refusal on a warm cache, and the mutation hazard; the cost is covered by nothing. Re-measure: time `timeAxis` over a 252-session `1d` window, 200 iterations after 50 warm-up calls, and read it against `CHARTING.md` §16.5's dated amendment — 0.4 ms is the memo working and 8 ms is it gone.

   Three added at Task 2.13.4, and the first is a duplication the language itself would hide:

   - **Now `pnpm invariants`.** **The marks both plots draw have one home in CSS.** The session seam's `3 3`, the coverage edge's `6 3` and the reference rule's `2 4` are a **system that has to stay distinct** — `CHARTING.md` §14 is explicit that the edge is legible only because it differs from the seam it coincides with on most answers. Two of the three are shared and the third is not, which Task 2.13.8 established by running this entry's own re-measure and finding it over-stated: the seam and the coverage edge have **two** consumers each and live in `chart-marks.module.css`; the reference rule has **one**, because volume declines it deliberately (`VOLUME-AND-WINDOW.md` §12), and lives in `PriceChart.module.css` — correct rather than a leak, since a rhythm with one consumer needs no shared home. The invariant holds all three properties: exactly three declarations, two of them shared, and all three rhythms different. Break: `pnpm break coverage-edge-matches-the-seam`.
   - **`useChartAxis` throwing outside a provider is the only thing stopping a second plot building its own axis.** Two plots that each called `timeAxis` on the same window would agree at every width where both had been measured, and differ for one frame on every resize — a chart one pixel out, intermittently, with nothing red anywhere, because no level below `pnpm e2e` computes a coordinate. The throw makes the wrong shape unreachable rather than discouraged, and the alignment itself is held by `e2e/specs/security-price-chart.spec.ts`'s _the two plots hang on one axis and stop at the same pixel_ and by nothing else. Re-measure: give `useChartAxis` a fallback that builds its own `timeFrame` and confirm `pnpm verify` stays entirely green.
   - **The volume plot's end columns are clipped to the plot box, and without that clip they paint outside it.** `.canvas` declares `overflow: visible`, which the tick labels and the crosshair need; `scaleSlot` puts the first bar at x = 0 and the last at x = width; so an unclipped end column puts up to **14 px of near-grey in the panel's padding** at a thirty-bar window. One component test holds the clip's presence and a person looking at the workshop holds what it looks like — `VOLUME-AND-WINDOW.md` §19.2 records the judgement and hands 3M a second look. Re-measure: delete the `clipPath` on the columns' wrapping `<g>` in `VolumeChart.tsx`, then open `Market/VolumeChart → Wide` and look at the left edge.

   Three added at Task 2.13.5, and the first is a rule that is now spelled once and would be spelled three times by the obvious next change:

   - **Now `pnpm invariants`.** **Both readout strips reserve their height by laying out every state they can be in, and that rule has one home.** `chart-readout.module.css` holds the one-cell grid, the `.sizer` and the figure idiom, and both strips compose it. What was unchecked is that a third plot (Epic 8's comparison, Epic 5's overlays) keeps composing it rather than restating it. **The invariant holds the one-home half only.** The reservation _working_ — that the strip is the same height in both its states, at every width — is `e2e/specs/security-price-chart.spec.ts`'s job and cannot be anything else: it is a page that jumps under the hand of somebody reading a number, it is invisible at 1440, and no level below `pnpm e2e` computes a layout. Break: `pnpm break second-readout-reservation`.
   - **The volume readout is deliberately absent from the accessibility tree, and nothing checks that its figure is still reachable another way.** It is `aria-hidden` because `volumeAlternative` already states the peak and a second surface stating it would be the two-surfaces defect; what replaces it for a listener is a **clause** in the price chart's spoken sentence. So deleting that clause leaves a figure that is on screen and reachable by no other channel, with every test green and axe silent — axe cannot see that a hidden element's content is unavailable elsewhere. Held by one assertion in `ChartReading.test.tsx`. Re-measure: delete the `Volume ${spokenVolume(bar.volume)}` clause in `chart-reading.ts` and confirm exactly one test goes red.
   - **The read position must stay in its own context**, and this one **is** mechanical — recorded because the entry above it is the counter-example and this is what became of it. `PriceChart.test.tsx`'s zero-recomputation guard now counts `timeFrame`, `priceFrame` **and** `volumeFrame` with **both** plots rendered inside one `ChartAxis`. Putting the read position on `ChartAxisValue` — the obvious tidy-up, one value instead of two — rebuilds a 1,950-point path string and a 726-stem silhouette on every mouse event, looks perfect, and produces no long task. Re-measure: add `read` to `ChartAxis`'s frame memo and its dependency array, and confirm the guard reports **120** rather than zero.

   Three added at Task 2.13.6, and the first is the one a well-meant tidy-up undoes:

   - **That a window change stays CLIENT-SIDE and does not rewrite the address.** Two properties, one instrument. jsdom has no history and no bundle to reload, so a component test cannot tell a client-side navigation from a document one **at all** — the same blind spot Task 2.11.5 recorded for the symbol, now reachable a second way, and a `window.location` assignment where a `navigate` should be leaves every unit test green while the product reloads itself on every press of a window. The second half is `VOLUME-AND-WINDOW.md` §4(b)'s no-snapping rule as a fact about the **URL** rather than about the marks: an address naming a count outside the five must still be there afterwards. Held by `e2e/specs/security-window-control.spec.ts` and by nothing else. Re-measure: make the control's `checked` flag pick the **nearest** window rather than an exact match and confirm exactly one test in that spec goes red while `pnpm verify` stays green — verified that way on 2026-09-13.
   - **That the control's readout is never dropped and its labels never truncate.** It shares a panel heading row with the region's name, so at 390 px that row has to wrap — and the readout is the half that explains the other five (a row of five cells with no bar under any of them reads as broken; the same row beside `7 SESSIONS` reads as a product that understood the address). Nothing that computes no layout can see it. Held at three viewports by the same spec. Re-measure: set `flex-wrap: nowrap` on `.control` in `TimeWindowControl.module.css` and read the phone case.
   - **That a `1d` window is drawn at all, which is now mechanical and is recorded because it is the shape of the defect.** A daily bar is stamped at **midnight** market time, midnight is earlier than any session's open, so every bar in a `1d` window resolved to the axis's _between sessions_ case and was dropped: a correct axis, a correct headline, a correct coverage sentence and **no line**, with nothing red anywhere, because all fourteen recorded bodies were `1m`. It is now four tests in `chart-time-axis.test.ts` over a recorded `1d` body, and the break was performed — deleting the branch takes three of them red. The residue that stays here is the **class**: a timeframe, a window form or a state that no recorded body reaches is a branch that typechecks and has never run.

   One added 2026-09-13, and it is the workshop rather than the product:

   - **That a story actually renders.** `pnpm stories` fails if a component under `src/components/` has **no stories file**; it does not open one. Storybook's build compiles a story rather than rendering it, so a story that throws builds clean and `pnpm verify` is green. That is not hypothetical: `BarSeriesPanel.stories.tsx` had **twenty-one** dead stories from Task 2.13.4 — the task that put the chart inside the panel — because `useChartAxis` throws outside a `ChartAxis` and the stories file wrapped none of them. Every chart story wrapped correctly, so the one file that needed a decorator was the one file without one, and the whole panel's workshop page was an error screen for two stories' worth of review. It was found by a person opening it. Re-measure: delete the `onOneAxis` decorator and confirm `pnpm verify` stays entirely green while every story on `Market/BarSeriesPanel` throws.

   One added 2026-09-13, and it is a position rather than a picture:

   - **That a control's own height does not change with what it says.** The window control's readout was `5 SESSIONS` or `21 SESSIONS` or `252 SESSIONS`, it shared a wrapping row with the five cells, and its width is what decided whether that row was one line or two — so pressing `1M` made the control **24 px taller** at a 318 px region and pushed the chart below it down. It shipped with Task 2.13.6 and was invisible for two reasons: the control sat on a heading row with nothing under it a reader was watching, and no level below `pnpm e2e` computes a layout. **The repair was a width reservation and is now the readout itself** — 2026-09-14 narrowed it to the state it exists for, _no cell selected_, so a press moves one selected state to another and neither carries one. The general hazard is what stays: nothing anywhere compares a control's height between two of its own states, and one transition still changes this control's width — an address naming a count outside the five, then a press. Re-measure: render the readout unconditionally again and confirm _pressing a window does not move the chart at **tablet**_ goes red at 24 while desktop and phone stay green.
   - **That pressing a window does not move the chart.** `security-window-change.spec.ts` already compared every mark the plot draws either side of a change and required them byte-identical — which is a strong assertion about _what_ is drawn and says nothing about _where_. The rail sits above the picture and appears only while a request is unanswered, so an identical chart was being pushed **30 px** down the page and back on every press, with that spec and all of `pnpm verify` green. jsdom computes no layout, so nothing below `pnpm e2e` can see it. Held now by `pressing a window does not move the chart` at **three** viewports, and the three matters: replacing the measured reservation with a 30px height leaves **desktop green** and takes tablet and phone red, which is `CHARTING.md` §15.4's finding reproduced on a second surface. Re-measure: delete the hidden sizer from `BarSeriesPanel.tsx`'s `Rail` and confirm it reports 30 against a tolerance of 1.

   One added 2026-09-13, and it is the shape of a tolerance rather than a missing check:

   - **Two browser specs pass on CI and fail on a developer's store, and the suite cannot tell you which.** Found 2026-09-19 by Task 3.3.5, and **confirmed against `main` in a clean worktree** rather than assumed — `pressing a window does not move the chart` at tablet and at phone assert the plot does not move when a newer answer lands, and on a store holding bars the answer that arrives is taller than the one it replaces, so the plot moves **90 px**. CI's store has 518 securities and **zero bars**, so the answer there is a correct `empty` in both directions and the assertion holds. The recorded habit is the mirror of this one — _before asserting on a NUMBER, ask whether CI has the data_ — and this is the case it does not cover: an assertion CI can satisfy **because** it has no data, which no amount of running `pnpm e2e` locally will explain, because the suite reports it identically to a real regression. The cost, paid once already: a developer changing anything near that chart reads two red specs as their own. **Confirmed from the other direction on 2026-09-19 by Task 3.3.6**: the whole suite against `DATABASE_NAME=marketpulse_bare` is **127 passed, 0 failed**, including both of them — so the pair is store-dependent rather than flaky, which is a sharper claim than the worktree reproduction alone supported. Re-measure: run `pnpm e2e security-window-change.spec.ts -g "does not move the chart"` against `DATABASE_NAME=marketpulse_bare pnpm dev` and then against your own store, and compare. **Owner: the next story that touches the window control or the panel's reserved height.** **Amended 2026-09-24 by Story 3.8's close — the owner clause fired and the 90 px is gone.** Task 3.8.3 found the same pair red, ran the two commands, and then found the defect the store was only the trigger for: `Figures` returned `null` in every state with no readable series, so the block left the layout entirely. It now reserves its room hidden, and the spec passes on **both** store shapes (`VOLUME-AND-WINDOW.md` §83). What survives here is the claim this entry was really about — **two specs can pass on CI and fail on a developer's store, and the suite reports it identically to a regression** — for which the re-measure above is unchanged.
   - **`OBSERVATION_INTERVAL_MS` is a hard-coded minute, and nothing checks that the stream subscribes to minute bars.** Task 3.3.4 found that §11.2's staleness measured an observation's age from the instant that **opens** its interval, so `live` was unreachable in session; the repair measures from the interval's end and the duration is a constant, because §10.1 chose minute bars. **A second timeframe on this feed makes that constant silently wrong in exactly the way the original defect was silent** — the reversal trigger is written beside it and nothing fires it. Re-measure: compare the channel `apps/backend/src/market-stream.ts` subscribes to against `OBSERVATION_INTERVAL_MS` in `packages/shared/src/feed-liveness.ts`. **Owner: the first story that subscribes to a second timeframe.**
   - **No browser test has ever watched a real vendor frame reach a screen, and no CI job has a market-data credential.** `market-connection.spec.ts` covers `LIVE`, `STALE` and `DISCONNECTED` by **furnishing them from inside the browser** — the venue over a fulfilled `/market-data` and the connection over a mocked socket. That is a real and cheap answer to _the suite never sees the live states_, and it is not the same claim as _the product works against Alpaca_. **The general hazard it leaves standing is the one this epic keeps producing: an assertion about an ABSENCE passes for free on a deployment that cannot produce the thing.** `market-feed.spec.ts` held one for four days after the words it forbade became real, and it did not go red. Re-measure: for any spec asserting `toHaveCount(0)` on a live-feed word, furnish the state and confirm the assertion can fail. **Owner: Story 3.11**, the epic's close, which is the first place worth deciding whether CI should hold a credential at all.
   - **The market stream's eight diagnostic events are emitted and never logged, so the feed can be dead for nineteen hours in production without a line.** `alpaca-stream.ts` reports `authenticated`, `subscribed`, `credentials-refused`, `frame-rejected`, `connection-limit`, `unexpected-error-frame`, `liveness-watchdog-fired` and `closed` through an `onLog` seam — and **`market-stream.ts` never references it.** Found 2026-09-20 by the weekend hold, which discovered the deployed feed had been `disconnected` since 2026-09-19 05:48Z with **no log line about the stream at all**, and had to be diagnosed by probing Alpaca from outside. A `406` retried every 3 s for nineteen hours is invisible; so is a watchdog firing. **`check-deployed` is green throughout**, because it checks `/diagnostics/freshness` — the store — and not the socket. Re-measure: `grep -n onLog apps/backend/src/market-stream.ts` should name a logger. ~~**Owner: Story 3.11**, which is where the deployed backend is run in anger.~~

   **CLOSED 2026-09-25 by Task 3.11.3, and narrowed rather than erased.** `market-stream.ts` now takes an `onLog` and `index.ts` passes `streamLogTo(app.log)`, so all **eleven** events — the eight above plus `subscription-shortfall`, `subscription-refused-empty` and `closing-deliberately` — reach the correlation-id logger. `stream-log.ts` decides the level: **`warn` is _something is wrong with the feed_, `info` is _the feed did what it is supposed to do_**, and `connection-limit` warns despite happening on every deploy, because §8.2's overlap is seconds and the outage was the same frame retried every three seconds for forty hours — **what tells them apart is how many lines there are**, which is only countable if they are logged. The mapping is pure, total and exhaustive, so a twelfth event is a compile error rather than a silence; `pnpm break the-market-stream-goes-silent-again` proves the wiring.

   **And the outage was longer than this entry says.** Task 3.11.1 read the weekend watch's own output — unopened for four days — and it ran **2026-09-19T13:56Z → 2026-09-21T05:44Z, about forty hours**, recovering **unattended**. **Nobody can say what recovered it**, and that is the part this repair cannot retrieve: the evidence never existed.

   **What is still not guarded, and it is the honest residue.** A log is only read by somebody looking. `check-deployed.mjs` now refuses a `disconnected` feed **at any hour** rather than only in session — which would have caught this outage on the first merge after it began — but between merges nothing reads anything, and Task 3.11.1's decision 2 rejected a scheduled in-session check as a new mechanism with its own silence. **Re-measure:** `curl $BACKEND/diagnostics/feed` and read `status` and `observedAt`. **Owner: a condition** — the first outage that begins and ends between two merges, which is the case neither the log nor the check can see.
   - **A tolerance sized for a transient absorbs a permanent offset of the same size, for ever, and nothing tells the two apart.** `check-deployed.mjs`'s `MAX_SESSIONS_BEHIND` is **2**, argued from "in the steady state every timeframe is zero or one behind — one on a weekday before the run". The backfill's window rule made one behind a **fixed point** rather than a phase, so the store was permanently a session stale, `/diagnostics/freshness` reported `sessionsBehind: 1` correctly every day, and the check was green throughout. A user found it from a screenshot: a chart drawn through Friday beside an identity block stating Thursday's close, because `GET /market-data/bars` stitches a live tail and `GET /securities` does not. `BARS.md` §8.19 carries it. The rule is now held by `backfill.test.ts` against an injected clock and the ceiling is unchanged — what is **not** checked anywhere is whether a lag is transient or permanent, and that is the property the ceiling cannot see. **Amended 2026-10-12 (Task 2.8.13): it fired a SECOND time, from the other end, and its own re-measure could not see it.** Two securities stopped printing on 2026-10-05; the vendor was asked every session and answered empty, an empty answer extends the ledger by nothing on purpose, so `stalestSessionsBehind` grew by one a session **without bound** and every `deploy` run was red for four days on a store that was as complete as the vendor could make it. The re-measure below is blind to it by construction: `newestSession` was dead level with `lastCompletedSession` on every day of the outage, because 516 of 518 securities were current. So the shape is the entry's own sentence with the sign flipped — **a tolerance can also be sized against a figure that no amount of work can bring under it**, and a ceiling applied to the worst _security_ is a market property that no _schedule_ bounds. The gate now reads `unexplainedSessionsBehind`, which excludes a trailing session with a recorded empty answer, and `stalestSessionsBehind` is still reported with the securities **named**. What is still guarded by nothing is the original claim — whether a lag is transient or permanent — **and one new one: the gate's own verdict logic lives in `scripts/check-deployed.mjs`, which has no test level at all** (there is no runner for `scripts/`), so the two figures, the naming and the missing-field branch are exercised only by the post-merge run itself. Re-measure, for both: `curl $BACKEND/diagnostics/freshness` on two consecutive days and compare `newestSession` against `lastCompletedSession` — equal on neither day is a fixed point rather than a phase — and read `stalestSessionsBehind` beside `unexplainedSessionsBehind`: a large first figure beside a zero second one is the market's silence, and a story that wants to act on it wants `pnpm bars:check`'s `stopped printing` finding rather than a backfill.

   Three added at Task 2.13.7, and the first is not a missing check at all — it is a warning about the **instrument**:

   - **An automated browser that is not painting cannot judge anything that depends on layout delivery.** A tab driven over CDP reports `document.visibilityState === "hidden"`, which pauses `requestAnimationFrame` and, with it, **`ResizeObserver` delivery**. Measured 2026-09-13: a freshly constructed observer on a laid-out **939 × 221** element fired **zero times in 500 ms**. Every chart in that tab therefore measures zero — an `<svg>` at 0 × 0, the compact density class at a 985 px region — which is **indistinguishable on inspection from a real defect**, and it cost a session's worth of chasing one. Playwright's page is visible and does not have this property, which is why a screenshot taken there is evidence and one taken through a background tab is not. Re-measure: `document.visibilityState` and a 400 ms `requestAnimationFrame` counter, in whatever browser is being used to judge a layout.
   - **A chart whose first commit has no frame is never measured again for the life of that mount** — the defect the entry above was masking, and it is **discharged rather than standing**, kept here because it is the shape a later author reintroduces. Both plots return `null` before they have a window to draw, so on a mount that begins in `refused` or `failed` the refs were empty when `usePlotBox`'s effect ran, the observer was never created, and its dependencies — `[report, role]` — could never change to re-run it. Reachable since Task 2.13.6 put the window in the address, by one short route: a cold link to `/securities/NVDA?sessions=1000`, then any window with bars. The repair is that the two elements are **state rather than refs**, so the effect depends on the elements themselves. jsdom implements no `ResizeObserver` and computes no layout, so the measurement is zero there either way; `e2e/specs/security-window-change.spec.ts`'s _a chart that arrives after a refusal is measured, and draws_ is the only instrument, and the break was performed. Re-measure: restore `useRef` in `use-plot-box.ts` and confirm exactly that test goes red while `pnpm verify` stays green.
   - **That a held answer is drawn in exactly the same style as a fresh one.** `FRONTEND-STATE.md` §2's reversal trigger is _a chart that redraws a held series in a second style_, and Task 2.13.7 is the first thing in the product that could fire it by accident — it is now routine for a chart of the **previous** window to be the picture on screen. Nothing below `pnpm e2e` can see a second style, for the reason nothing below it can see a colour: no stylesheet is applied in the test environment. What holds it is the browser suite comparing the **series path data** either side of a window change and requiring it to be byte-identical, which is a stronger statement than "a chart is still there" and is the one that would catch a dim, a dash or a second stroke. Re-measure: give the held chart any second style and confirm _a window change keeps the previous window's charts on screen, labelled_ goes red.

   Four added at Task 2.13.8's walk, and the first is the one that caught a second instance of a defect this list already described:

   - **That a description is attached to something focus can actually reach.** `CLAUDE.md` already records this class — a natively `disabled` control is not focusable, so anything `aria-describedby` hangs off it is unreachable — and Task 2.13.8's walk found it again in a new shape: `TimeWindowControl` hung the readout on the **`div[role="radiogroup"]`**, which in a roving-tabindex group has no `tabindex` and is never focused. A description on a container is not part of a child's accessible description, so the only sentence on screen saying that `1M` means twenty-one trading sessions was computed correctly, attached correctly, visible and unreachable by any key press. **axe read zero violations throughout**, because the id resolved to real text, which is all it asks. It is now on every cell, and `e2e/specs/security-window-control.spec.ts`'s _the window on screen is described at the stop focus lands on_ is the only instrument — it walks to the stop and reads the description off the element focus landed on. Re-measure: move the attribute back to the group and confirm exactly that test goes red.
   - **That a shared sentence vocabulary is read through every one of its members.** `chart-alternative.ts`'s `Mark` lets one coverage clause serve both plots, which is what stops the two pictures describing two windows — and it shipped with the plural subject parameterised and a verb three clauses later left singular, so the volume sentence said _"The columns cover the first 780 of 990 trading minutes and **stops** at 16:00"_. Nothing saw it because **`volumeAlternative` had no unit test at all**: the price chart's suite reads the same clause through `LINE`, where every verb is singular and correct, and the browser suite asserts the volume sentence **exists** rather than what it says. It now has one. The residue is the rule rather than the bug: a vocabulary with two members has to be read in both, and nothing enforces that. Re-measure: make any verb in `Mark` singular for `COLUMNS` and confirm _agrees with its own subject, in every clause that has a verb_ goes red.
   - **That two axis labels are not drawn on top of each other.** Found by looking at the rendered holiday week, which read `12:00Nov 30`: a session closing at 13:00 puts its midday tick 60 slots of 1,770 — 3.4% of the axis, 32 px — from the next session's date, and two centred labels need about 47 px. Repaired with `MIN_TICK_SEPARATION` in `chart-time-axis.ts`, and the **general** hazard stays: nothing anywhere compares a tick's position against a neighbour's rendered width, at any density, in any chart. jsdom computes no layout and Playwright's visibility check is a non-empty bounding box, so an overlap is invisible to both. Re-measure: set `MIN_TICK_SEPARATION` to 0 and confirm _drops a midday that would be drawn on top of the next session's date_ goes red — then look at `Market/ChartAxis → HolidayWeek`, because the unit test knows the number and only a person knows it collided.
   - **That a listener is told the feed died at all.** Added 2026-09-24 by Task 3.10.2, which made it sharper rather than discovered it. The status strip is a plain `<footer>`: `AppFooter`, `FeedIndicator` and `FeedProvenance` carry **no `aria-live` and no `role`** between them, so the connection word changing from `live` to `disconnected` — and the sentence that appears beside it — are **announced to nobody**. `FeedProvenance`'s _Not a live region_ comment argues the case correctly for the **venue**, whose value _"cannot change at all without a deploy and a reload"_; the **connection** half changes while a page is open, which is the opposite case and has never been argued. And Task 3.10.2 closed the other escape route: criterion 3 is now held by `security-feed-degraded.spec.ts` asserting that `main`'s entire text is **byte-identical** either side of an outage — correct, deliberate, and it means a listener who is not in the footer has **nothing whatever** to notice. The numbers they are reading silently become stale. `Live in the chrome.dc.html`'s own _what this did not decide_ said this list should be _"one entry longer"_ on 2026-09-19 and it never arrived here, which is this file's standing lesson about recording a correction and propagating it being two obligations. **Owner: Story 3.10**, which owns what the cell says in every connection state — Task 3.10.6 by name. Re-measure: open a security page, kill the gateway, and read the accessibility tree for any node whose content changed outside `contentinfo`.
   - **That a spoken sentence can be spoken in the time the pacing allows for it.** `READING_ANNOUNCEMENT_MIN_GAP_MS` is **1,500**, argued in Task 2.12.6 as roughly how long a screen reader takes to read one of these sentences — and Task 2.13.5 then added a volume clause, taking the sentence to **25 words**, which is about **8 seconds** at a default rate. The floor was not revisited. Measured 2026-09-13 by driving the live region: two arrow presses announce at 477 ms and 1,981 ms, so the region changes about four times faster than it can be read. Whether that queues or replaces is **reader-dependent and unanswerable without a real screen reader**, and if it queues the volume clause is the first thing lost because it is last. `VOLUME-AND-WINDOW.md` §45.1 carries the repair (split the sentence; do not raise the floor). **Amended 2026-09-13 by Task 2.13.10: the answer is still owed, and the owner is now a person rather than a task.** That close performed every half of this that an instrument can — the clause is present, it is last, the region does change every 477 ms — and established that the deciding half is not measurable at all: queue-versus-replace is a property of a specific screen reader on a specific platform, readable from neither the DOM nor a timing nor by an agent. It is raised with a condition rather than re-deferred to a story (§65), because a story number is a deadline nobody is standing behind. Re-measure the arithmetic: count the words in `readingAnnouncement`'s output and divide by three words a second, then compare against the floor. **Amended 2026-09-24 by Task 3.9.6 — a FIFTH entry, and the first where the region changes with NO key pressed at all.** Since Task 3.9.2 the chart extends on its own, and a **revision of the bar under the crosshair** rewrites this region unprompted — measured in a browser: a _new_ bar changes nothing here (the reading holds its instant, so the sentence is the same sentence), and a revision of the bar being read changes the close and the direction word while the instant stays put. That is **0.1062%** of bars with **37.6%** of those moving the close — re-measured over a whole session on 2026-09-24, against the 0.064% / 35.3% this entry cited until then (`LIVE-DATA.md` §14.1 carries both) — so it is rare — and it is the one case where speaking is arguably **right**, because the number under the reader's cursor has just changed. What is unanswerable is the same thing as above, arriving by a new route: **an unprompted polite update landing while a sentence is in progress** either queues or replaces, reader by reader, and no DOM and no timing can say which. Every half an instrument can do is done, in `security-live-edge.spec.ts`. **Owner: the same person with the same screen reader**, and this entry is why the pass is worth booking rather than deferring again. Re-measure: with a reading on the chart, push a revision of the bar it names and listen. **Amended 2026-09-24 by Task 3.10.6 — a SIXTH entry, and the first that is not the chart's.** The market-feed cell now announces a **degradation** — `live → stale`, `live → disconnected`, `stale → disconnected` — through a visually hidden `role="status"` in `FeedIndicator`, and is silent on mount and on any recovery. Task 3.10.5 made this cell the **only** surface on a security page that says the feed stopped, so this region is a listener's whole notice. Three things only a person with a reader can answer, and all three were reasoned rather than heard. **Does a `role="status"` region that is EMPTY on mount and later filled get spoken at all**, or does a reader that took its initial snapshot treat the fill as a first render? **Does a sentence that is written once and then held get re-read** if the listener moves focus, or is it a one-shot? And the same queue-versus-replace question as every entry above, arriving here from a **footer** while the listener is reading something in `main` — which is the case this cell exists for, because Task 3.10.2's criterion 3 asserts `main` is byte-identical either side of an outage. Every half an instrument can do is done: the sentence's presence, its content and its silence on mount and recovery are asserted in `security-feed-degraded.spec.ts`, and the defect that made it live for exactly one render was caught there. **Owner: the same person with the same screen reader.** Re-measure: load a security page, kill the backend, and listen for `Market feed disconnected. …` without touching the keyboard. **Amended 2026-09-26 by Task 4.2.8 — a SEVENTH and an EIGHTH entry, the first two that are not on a security page.** The `Market proxies` strip on `/` is four figures with no drawn label and no column heading, and both entries are properties of the sentence a listener is handed rather than of the DOM. **The figure is spoken as a bare unlabelled number** — `SPY. 774.03. up +0.42%.` — because the symbol occupies the slot the security page gives to `LATEST PRICE`, so nothing in the cell says _what kind of figure this is_; the noun is in the shared line **beneath all four** (`2026-09-11 · closing prices`), which a reader's eye takes in at a glance and a listener reaches four cells later. And **the shared basis clause is heard after the four changes it qualifies** — `… · change from 2026-09-15's close` is correct visually as a footnote and is the reverse order aurally, so a listener is given four percentages and then told what they were measured against. Neither is answerable from a DOM and neither is a defect anything mechanical can see: the strings are present, correct, in the right document order, and `MarketProxyStrip` deliberately has **no live region** (its own docblock carries the reversal trigger). **Owner: the same person with the same screen reader.** Re-measure: open `/` with a reader and navigate the strip by element and by line, in the stored state and in the observed one — the two have different sentences.

   Three added at Task 2.13.9's measurement, and the first is the most useful thing that task found:

   - **The volume silhouette's justification is a cost curve `PRODUCT_SPEC.md` §28's own criterion cannot see.** The per-pixel rule was taken so that one element per bar could not happen; the break was performed on the shipped component — one `<line>` per bar, real geometry, real stroke width — and it puts **9,810 elements** in the two plots and costs **10.7× the JavaScript on the resize path at the cap (333.5 ms against 31.3 over thirty ticks), 2.3× the engine's own time and six times the garbage collection** — while `PerformanceObserver` on `longtask` reports **nothing at all**, cold, under a resize storm or under a pointer sweep. Forty resize ticks are forty separate tasks, so 11 ms of JS a tick never crosses 50. It is the same shape as Task 2.12.9's 17× pointer-path finding and it is worth knowing twice: **a regression that is real, measurable and invisible to the instrument the published target is written against.** The only thing standing there is `VolumeChart.test.tsx`'s _draws no element per bar, at sixty-five times the bars_. Re-measure: draw one `<line className={styles.columns}>` per bar in `VolumeChart.tsx` and confirm it goes red at `expected 1951 to be 31` — verified that way on 2026-09-13 — then build it and watch a browser report a clean run.
   - **A per-bar call into the timezone layer is only safe where the answer is per session.** On a `1d` axis a slot _is_ a session, so `positionOfInstant` resolves an instant through `marketDateAt`, and `placeBars` calls it once per bar: **1.8 ms per plot at 1Y**, bounded by the 248 sessions, which is fine and is the opposite shape from every other cost in this chart layer. The counterfactual is what matters: the same call per bar on a `1m` axis is **15.9 ms at the 1,950-bar default and 59.3 ms at 1M's 8,190** — over the whole budget, on its own, before a pixel is drawn. Nothing anywhere compares a placement rule against the timeframe it will run on, and the `1m` branch avoids it by arithmetic rather than by a check. `VOLUME-AND-WINDOW.md` §55.1. Re-measure: time `marketDateAt` over every bar of a recorded `1m` body, 200 iterations after 50 warm-ups. **Amended 2026-10-09 by Task 4.8.7: every figure in this entry is ~2.6× too large and the shape of the finding is unchanged.** `marketDateAt` read `Intl.formatToParts` three times per answer and used one; it now reads it once, measured at 3.366 → 1.288 ms over 518 instants. So the counterfactual this entry turns on is roughly 6.2 ms at the 1,950-bar default and 23 ms at 1M's 8,190 rather than 15.9 and 59.3 — still the largest single term in a 50 ms budget, no longer _over the whole budget on its own_. **The rule is untouched**: a per-bar call into the timezone layer is still only safe where the answer is per session, and the `1m` branch still avoids it by arithmetic. The three figures above are left standing as the dated measurements they were; re-take them rather than scaling them.
   - **A cold load's calendar walk is ~10 ms in Chromium and it is almost entirely one function.** `timeAxis` totals **9.7–10.9 ms** on a cold 1Y load — corroborating Task 2.13.3's 9.5 ms Node figure in a second runtime — of which **8.0 ms is `marketSessionOn` and 7.3 ms of that is `instantFromMarketTime`**, which probes the timezone twice per call and reads the result back. The memo cannot touch it, because it is the first walk. It is under budget and it is the one figure here with a named, untaken repair in a different module; the trigger stays Task 2.13.3's — **the first window whose first paint is measurably late because of it**. Re-measure: profile a cold `/securities/NVDA?sessions=252` at a 50 µs sampling interval and read `timeAxis`'s **total** time, not its self time — self time reads under a millisecond and is the reason this was nearly recorded as a non-finding.

   Four added at Story 2.13's close, and the first is a warning about an **instrument** rather than a missing check:

   - **The browser-automation tools this agent has to hand cannot judge anything that depends on layout, and the failure looks exactly like a product defect.** `CLAUDE.md` already records the mechanism — a tab driven over CDP reports `document.visibilityState === "hidden"`, which pauses `requestAnimationFrame` and with it `ResizeObserver` delivery. **It fired again, immediately, on the first thing Task 2.13.10 tried to do**: the deployed `/securities/NVDA` opened in a Claude-in-Chrome tab reports **both chart `<svg>` elements at 0 × 0**, which is the picture a broken chart makes. Playwright's page in the same moment reports `visible` and real boxes. The entry is repeated as a **close** finding rather than left at 2.13.7's because the first one was written from a developer's machine and this is the deployed site, and because the cost is a session of chasing a defect that does not exist. Re-measure: read `document.visibilityState` and run a 400 ms `requestAnimationFrame` counter in whatever browser is being used to judge a layout — in a hidden tab the counter never resolves at all, which is how this was found the second time.
   - **A gap-list entry that could not be made mechanical, with the reason measured — and it generalises past this one entry.** Task 2.13.9's `marketDateAt`-per-bar rule was to become a spy asserting **zero** calls over a recorded `1m` body. It cannot be: **`vi.mock` does not reach `@marketpulse/shared`, which the frontend consumes as built output.** Probed rather than assumed — the mock intercepts the _test file's_ own import (a replaced `marketDateAt` is visible there) and the module under test keeps the real function (`timeAxis` runs to completion against a mock that returns garbage). So both halves of the guard read zero, and the break-verified half would have been **green against the break** — which is `CLAUDE.md`'s own rule catching a test that was nearly shipped. The entry stays prose with its re-measure. **The residue is the class**: any guard in `apps/frontend` or `apps/backend` that needs to observe a call into `packages/shared` is unavailable by this route, and a test that appears to work is the likely outcome rather than an error.
   - **That a tick is not drawn on top of its neighbour, at any density, in any chart.** `MIN_TICK_SEPARATION` repairs the one collision 2.13.8 found by looking at a rendering of Thanksgiving week, and `CHARTING.md`'s answer 9 now carries the rule. What nothing anywhere does is compare a tick's position against a **neighbour's rendered width**: jsdom computes no layout, and Playwright's visibility check is a non-empty bounding box, so two labels drawn on top of each other are `visible` to both. Re-measure: set `MIN_TICK_SEPARATION` to 0 and confirm _drops a midday that would be drawn on top of the next session's date_ goes red — then open `Market/ChartAxis → HolidayWeek`, because the unit test knows the number and only a person knows it collided.
   - **That the deployed page is the page that was measured, and that the two stores photograph differently.** Task 2.13.10 took every figure in `VOLUME-AND-WINDOW.md` Part nine against the **deployed** store, which is zero sessions behind and answers both `1m` windows in full; every figure in Parts one to eight came from a developer's store, which is four sessions behind and answers the default window four-fifths short. **Both are correct**, and neither is re-taken by anything. The practical consequence is that the deployed environment is the one place this story's own coverage treatment is _not_ under observation, so a screenshot means little without saying which store it came from — and `pnpm e2e:deployed` does **not** close the gap: it is three specs about routing, the universe and the two halves, and nothing in it drives the window control, the rail, either plot or the crosshair. **Amended 2026-09-15 by Task 2.14.9, and the gap narrows rather than closes.** `specs-deployed/security-explorer-journey.spec.ts` now drives the journey deployed — both plots, the crosshair, the window control and the address — so the sentence above is no longer true of the suite. What it is still true of is **this entry's own subject**: that journey asserts structure and deliberately asserts **no figure and no coverage state**, because the coverage sentence renders only under a `partial` answer and a healthy deployed store answers a named window in full. So the deployed environment is still the one place the coverage treatment is not under observation, and for a sharper reason than before — it is not that nothing looks, it is that a healthy deployment **cannot produce the state**. Re-measure: `curl $BACKEND/diagnostics/freshness` and read `sessionsBehind` for both timeframes before believing any deployed screenshot of a coverage state.

   Two added 2026-09-14 by `VOLUME-AND-WINDOW.md` §79, and both are about a plot that holds nothing:

   - **That the in-frame empty sentence is legible on the ground it sits on.** It sits on `--chart-uncovered`, which is **1.107:1** against the plot ground — so ink measured against the panel's background has not been measured against this one, and `getTokens()` throws in the test environment by design, which makes a browser the only level that can see it. `pnpm invariants` proves the sentence has one home; nothing anywhere reads its contrast. Re-measure: `pnpm store:bare`, then `DATABASE_NAME=marketpulse_bare pnpm dev`, then `pnpm probe /securities/NVDA --within Price --widths 1440,390`, and read the ratio off the screenshot in `.probe/` — or open `Market/ChartVacancy → Empty` in the workshop, which is where the greyscale check lives.
   - **That the block is centred in the plot rather than pinned to a corner of it.** This is a repair to a defect rather than a hypothetical: `composes:` emits the composed class at **equal specificity**, so `chart-marks.module.css`'s `.overlay { display: block }` beat a `display: flex` written beside it, and the sentence rendered top-left inside a correct frame. **Nothing below `pnpm e2e` can see it** — jsdom applies no stylesheet, so the component test asserting the words are present passed against the broken layout — and no browser spec asserts a position either, because the words are `aria-hidden` and every existing assertion is about the _text_. `pnpm probe` found it in thirty seconds. Re-measure: the same bare-store probe, and read `content` and `headline`; centred at 1440 is `content 801×280 @57,670` with `headline 198×18 @358,761`, and the broken shape was `headline 801×18 @57,670`.

   Two more added 2026-09-14 by §80, and both are about the pending panel:

   - **That the two timing numbers still clear what a window change costs.** `SHOW_AFTER_MS` is 160 and it was set above a measurement — 2–9 ms warm and 7–68 ms cold off a local backend, plus `CLAUDE.md`'s recorded 50–66 ms of main thread on a cold security page. Nothing re-takes any of that, and the failure is silent in **both** directions: too low and every ordinary window change flickers a panel; too high and the panel never appears at all, which looks exactly like the feature not being wired up. `use-pending-panel.test.ts` asserts the boundaries against the constants, so it stays green whatever the constants say. Re-measure: `for s in 1 5 21 63 252; do curl -s -o /dev/null -w "%{time_total}\n" "http://localhost:3000/market-data/bars?symbol=NVDA&sessions=$s&timeframe=1m"; done`, three runs, cold and warm.
   - **That the pulse reads as a wait rather than as content, and that its floor is high enough.** It breathes between `--chart-uncovered` and `--chart-grid`, a 1.107:1 range chosen so the movement is texture rather than a value changing — and the version before it animated **opacity**, which faded the plot's own gridlines in and out underneath and read as the chart flickering. Nothing mechanical can tell those two apart: jsdom applies no stylesheet, and a browser spec sees a `visible` element either way. Re-measure: `Market/ChartPending → OverAHeldChart` in the workshop, and again with `prefers-reduced-motion: reduce` forced, where the animation must not run at all and the panel must still read as one thing present and waiting.

   One added 2026-09-15 by `VOLUME-AND-WINDOW.md` §81, and it is the check `MetricStrip` says an override owes:

   - **That each of the price strip's four labels sets on one line, at every width.** `.priceStrip` overrides the primitive's `auto-fit` with four fixed columns, which means the primitive's own 7rem floor is switched off and this consumer owns the measurement instead. **Nothing below `pnpm e2e` can see a wrapped label** — jsdom computes no layout — and no browser spec asserts a height either: a wrapped `1D CLOSE` is `visible`, correct and fully legible, it just makes every metric 58px instead of 42 and pushes the chart down. The failing width is **1024 and not 390**, because 1024 is the widest layout where the strip still shares its row with the window control, so a development machine at 1440 and a phone check at 390 both miss it. Re-measure: `pnpm probe /securities/NVDA --within Price` and read `metric` at all four viewports — 42px is one line, 58px is a wrap — or drop `min-width` on `.priceStrip` and watch 1024 alone go to 58.

   Two added 2026-09-14 by Task 2.14.3, and both are about a claim that is correct and unproducible:

   - **That the source note's two-feed ledger says something true.** The sentence it draws — each stretch, in contribution order, with its bar count — is the one invariant 6 exists for, and ~~**no server this product runs can produce the answer it renders**~~ (**amended 2026-09-23 by Task 3.7.5 — the server now produces it from a store holding two tapes**, one source per contiguous run through the merge, proved against a real database; what still holds is that no deployed store has two tapes until Story 3.8, and the frontend's fixtures are unchanged; **amended again 2026-09-24 by Story 3.8's close — the deployed backend has written IEX bars since 2026-09-23, but the two-feed state is a MID-SESSION one on that store and nothing has yet photographed it**: the read prefers `sip` where a minute holds both tapes (Task 3.8.4) and the nightly backfill covers every regular-session minute, so a window read after the backfill names one source — measured against production on 2026-09-23, `NVDA` `1m` one session, 390 bars, one `alpaca`/`sip` entry): all sixteen recorded bar-series bodies carry `feed: "sip"`, `stitched.json` included, because both halves of that stitch came from Alpaca's historical API. So the state is reached from a story and a test through `twoFeedStitchView()`, which is the recorded stitch with **one field changed** through the real transition. What nothing checks is that the change still corresponds to what Epic 3's socket will actually send. Re-measure: when the IEX stream lands, record a real two-feed body, delete `twoFeedStitchView` and point its three readers at the fixture — the function is named and commented so that deletion is the obvious move rather than an archaeology exercise.
   - **That the note and the masthead never print one fact twice.** §1.3's rule is the acceptance test for this surface, and it is now held _structurally_ — the note's condition for naming a feed is the negation of the chrome's for claiming one, so the two cannot both say `All US exchanges` — rather than by a check. What nothing can see is a **fifth** clause added later that restates something the chrome, the rail or the reading strip already owns; the grain table in `VISUAL-LANGUAGE.md` is the rule and a reader applying it is the whole mechanism. Re-measure: `pnpm probe /securities/NVDA` and read the masthead and the foot of the page in one screenshot, which is what found the two wording defects this task shipped without.

   Three added 2026-09-15 by Task 2.14.5, and the first is the residue of a
   reservation that is otherwise measured:

   - ~~**That the rail's reservation still clears the coverage sentence at every width.**~~ **Closed 2026-09-16 with the sentence**, which came off the rail (`PROVENANCE.md` §3.2's amendment). The slot is back to one hidden copy and the held-window sentence's **48px**, which is what it reserved before Task 2.14.5 added a second — so this entry's whole subject, the two-cell reservation and the bar count's unreserved digits, no longer exists. What is worth carrying forward is the **shape**: a rail with two incommensurable sentences in it cannot reserve by comparing character counts, and the next third occupant will meet that again. Re-measure if one arrives: `pnpm probe "/securities/NVDA?sessions=5" --within Price` and read `rail`.
   - ~~**That a coverage sentence and a coverage edge never disagree about where the data stops.**~~ **Closed 2026-09-16, and by removal rather than by repair** — there is no drawn sentence to disagree with the edge. What the reader has instead is the picture and the axis: the line stops at `coverage.covered.end` through `positionOfInstant`, and the seams carry dates, so _when_ is answered to the session rather than to the second. **The listener's clause survives and is now unpaired**, which quietly makes this a different gap and a smaller one: nothing compares the spoken instant against the drawn edge either, but there is no second visible claim that can drift from it. Re-measure: open a partial answer, read the instant out of the chart's spoken description, and check it against `series.coverage.covered.end` — `curl "$BACKEND/market-data/bars?symbol=NVDA&sessions=5&timeframe=1m" | jq .series.coverage`.
   - **That `e2e/specs/` and `e2e/specs-deployed/` agree about where a thing on screen is.** Added 2026-09-16, after it cost a red deploy. The two directories hold their own copies of the same locators, and **a green `pnpm e2e` is not evidence about the second one** — it does not run those specs at all. The chrome moved the market feed out of the masthead into `AppFooter`; `support/app.ts` and two specs under `specs/` were rescoped from `banner` to `contentinfo` in the same change, `specs-deployed/two-halves.spec.ts` was missed, the local suite was green three runs over, and `check-deployed` went red after the merge. It behaved correctly — a deployed check gates nothing and produces a rollback decision, and the decision was _no rollback_, because the page was right and the spec was stale. Nothing mechanical connects the two directories and nothing here proposes that it should: a check that a locator appears in both would be wrong the moment one of them legitimately differs. Re-measure: `grep -rn '<the locator>' e2e/` rather than `e2e/specs/`, whenever a locator changes. `e2e/README.md` carries the habit beside the spec table.

   - **That a reader is told a short answer is short at all, now that only the picture says so.** This is the gap the removal opens and it is recorded rather than waved past. A sighted reader gets it from `CHARTING.md` §14.1's uncovered ground and coverage edge, and gets _when_ from the axis's dated seams — both geometric, neither asserted by anything mechanical, and the axis's labels thin out at narrow widths (§14's density table drops to first-and-last dates at 400–599px). **The reversal trigger is written in `Settled`'s own comment: an axis a reader cannot read a date off.** Re-measure: open a partial answer at 390 and ask whether the picture says _when_ it stops, not just _that_ it does.
     Three added 2026-09-15 by Task 2.14.6, and all three are about the empty page:

   - **That `SecuritiesResponse.coverage`'s `1m`-only shape does not mislabel a daily-timeframe empty.** The distinction between the two empty answers is derived from that array (`chart-vacancy.ts`, `PROVENANCE.md` §6.2), and the array carries the **minute** half of the ledger by Task 2.8.9's stated choice. So a security holding minute bars and no daily bars reads as _we hold nothing in this window_ at `3M` and `1Y` when the honest answer there is _we hold nothing at all_. The backfill fills both timeframes, so the shape is unlikely rather than impossible, and it fails in the safe direction — the error it can make is the **cautious** sentence where the confident one was available, never the reverse. Seen from the other side while the task was being looked at: removing one security's `1m` ledger row on a developer store draws _No history stored for ZTS yet_ under an identity block still showing a last close, because that close comes from a **daily** bar the array never described. The sentence stays true because it says _at this timeframe_, which is the clause that earns its place. Re-measure: delete one security's `1m` row from `bar_coverage`, open `/securities/<symbol>?sessions=1`, then `?sessions=63`, and read the two answers against each other. `pnpm coverage:check` is what would make this mechanical, and it does not compare the two timeframes' ledgers for a _single_ security.
   - **That the drawn empty sentence and its two spoken twins say the same thing.** Four literals are drawn (`ChartVacancy`), and each has a spoken counterpart in `chart-alternative.ts` or `series-announcement.ts` that is deliberately **worded differently**, because visible text is written to be scanned and an announcement to be heard once. `pnpm invariants` holds that each drawn sentence has one home; **nothing holds that a drawn sentence and its spoken twin agree about which empty answer they are describing**, because they share a derivation and not a string. What stops them drifting is one value threaded from one place — `storedHistoryFor` in the route — and a unit test on each side. Re-measure: `pnpm --filter @marketpulse/frontend test SecurityExplorer`, which renders the route with both requests stubbed and reads both spoken copies out of the DOM; a drawn/spoken disagreement is only visible there.

   - **That a market instant is ever rendered in market time by the browser suite CI runs.** Every assertion of the form _this timestamp carries `EDT`/`EST`_ is now scoped to an answer that has an instant in it, and **a bare store has none**: the readout checks `test.skip` with no bars, the coverage sentence needs a `partial`, and as of 2026-09-15 the store vacancy names no window. So on CI — 518 securities, zero bars — nothing in a browser checks that a timestamp is not being rendered in the runner's own timezone, which is the defect the check exists for and the one a machine in another zone is most likely to introduce. This is not a regression in the product; it is a coverage claim that was **quietly resting on an incidental string** — the window vacancy's requested range — and stopped when that sentence correctly stopped carrying one. Re-measure: `pnpm store:bare`, drive the pair at it, and read `security-series.spec.ts`'s store-vacancy branch; the assertion that survives there is that the page claims _no_ window, not that it formats one. The mechanical repair, if it is wanted, is a spec that asserts market time against a surface with no data dependency — the market clock in the status strip is the only candidate, and it prints `ET` rather than `EDT`.

   - ~~**That `No shares changed hands anywhere in the window.` stays true when a series names two feeds.**~~ — **CLOSED 2026-09-24 by Task 3.9.8, and the trigger fired as written.** The sentence now has one home, `describeSilence` in `market-provenance.ts`, and reads its scope off the series' own tapes: `anywhere` only where the consolidated tape is what we read, the venue **named** where it is not, and `on either feed` across a stitch. Asserted per tape state in `market-provenance.test.ts` and in the drawn strip in `VolumeReading.test.tsx`; `pnpm invariants` carries `the-market-claiming-sentence-has-one-home` and `pnpm break the-market-claiming-sentence-gets-a-second-home` proves it goes red. The re-measure below named `twoFeedStitchView()`, which **Task 3.9.7 deleted** — an entry that rotted between the trigger being written and its firing, which is this list's own second rule catching itself. The original, for the record: It is the one user-facing sentence in the product making a claim about **the market** rather than about our store, and it is correct today for the reason the pass records: every stored bar is the consolidated tape, so _anywhere_ means every US venue. The moment Epic 3 stitches an IEX tail onto stored bars, the sentence is a single venue's silence reported as the whole market's — the exact failure `PRODUCT_SPEC.md` §7.1 forbids, in the one place a reader would never look for it. `PROVENANCE.md` §11 records it as read-and-left with this trigger. Re-measure: when a series can carry two feeds, render `Market/VolumeReading` against `twoFeedStitchView()` and read the sentence.

   Three added 2026-09-15 by Task 2.14.7's pass over the epic's failure states,
   and all three are claims about **a screen** rather than about a module —
   which is why the pass that found them was a person opening the page with
   every request refused, and why the two that could be mechanised were.

   - **That every named region on a screen says something when its subject is
     missing.** The Volume region rendered nothing at all for a refused or
     failed series until this pass — a landmark with a visible heading and an
     empty box — and it was correct in its own component, reviewed in its own
     story, and asserted by a unit test that checks no `<svg>` is drawn. There
     is no general check for this: a region whose content is legitimately
     conditional looks identical to one whose content silently disappeared.
     `e2e/specs/backend-failure-states.spec.ts` now asserts all eight regions
     are present **and** that the Volume region carries its deferral, which
     covers this screen and no other. Re-measure: refuse every request with
     `route.abort` and read each region's contents, not just its heading.
     **Discharged for `Movers` on 2026-10-08 by Task 4.5.6, and by a sentence
     that is honest at zero rather than by a widening.** That region's empty
     state is not an accident a reader has to diagnose — it is CI's permanent
     state (518 securities, zero bars), most of a weekend and the first minute
     of every session — and until this task it drew two headings, ten held
     rows and **nothing else at all**, 466 px of labelled, empty box. It now
     carries its own footer in that state: _Of the 503 companies we track,
     none were heard from in the last 5 minutes. There is nothing to rank._,
     with every figure read off the frame and the head slot's bound suppressed
     beside it. The **one-sided** state — one list full, the other empty —
     gets the sibling sentence, `None of the names we measured declined.`,
     which claims the set we measured and never the market.
     `e2e/specs/overview-movers-denominator.spec.ts` asserts all three
     branches, keyed on what the frame actually said so that neither CI nor a
     backfilled store skips. **The general claim is unchanged and unowned**:
     nothing compares a region's states against each other, and the next
     region to ship inherits the same question.
   - ~~**That the defaulted note's invitation is still available.**~~ **Closed
     2026-09-16 by deleting the sentence**, which is worth recording because it
     is not how the trigger expected to fire. The entry read: `/securities` with
     the universe down says _Showing a default security. Search for another one
     above_ four inches under search's own _Nothing to search yet_; half the
     sentence is true — the address half — and coupling the note to search's
     state is a dependency `PROVENANCE.md` §12.5 declines to introduce. The
     trigger was **the second sentence in the product that points at another
     surface's control**, and what actually happened is that the first one
     stopped existing: the search field moved onto the page's heading row, so a
     paragraph above the panel's figures pointing upward at it was pointing at
     something already in the reader's eye. **A sentence that names another
     surface's control is a coupling whether or not that control can answer**,
     and the cheapest version of this gap was always the sentence's own
     absence. The trigger stands for the next one.
   - **That the primary navigation is legible at 390.** It reads `Market O` —
     clipped, with no affordance saying so — in every screenshot this pass
     took. Outside the failure set, because it is the chrome rather than a
     state, and outside every browser assertion, because the links are present
     and reachable. Re-measure: `pnpm probe /securities/NVDA --widths 390` and
     look at the masthead. Owner: the first story that touches `AppHeader`.

4. **Prose figures.** Documentation publishes numbers nothing regenerates. `pnpm links` closed the _link_ half of this gap; the figures half cannot be closed, because a figure in a sentence has no referent.
5. **Schemas.** `verify.yml`, `deploy.yml`, `dependabot.yml`, `staticwebapp.config.json` and `compose.yaml` are all _formatted_ by Prettier and validated by nothing.
6. **Configuration that exists only on the platform.** The deploy uses `update` and never `create`, so the container app's probes, replica floor, ingress port, `CORS_ORIGIN`, `MARKET_DATA_PROVIDER` and the Alpaca credential exist in **no file in this repository** — as do the database's firewall rules, its Entra administrator, both Postgres roles and their grants, its alerts and its delete lock. `HOSTING.md` is their only durable copy. A diffing script **cannot** be a `verify` step, because `verify` has no credentials; making it one would fork the definition of "verified".

   One added 2026-09-14, and it is a property of the machine rather than of the tree:

   - **That a browser run was taken on a quiet machine.** Under load the suite fails a **different random set of tests on each run**, each failure carrying a real assertion message, a screenshot and a trace — which is the worst shape a failure can have, because nothing about it looks like a flake. Measured 2026-09-14 across four runs of **unchanged code**: 6 failures, then 16, then 10, then 1; two of those runs had `pnpm verify` and `pnpm format` going beside them, and the one failure that survived to the quiet run was a spec that times out at 30 s under load and passes in **7.6 s** alone. Triaging it cost more than the runs did. This matters more here than in most repositories because `e2e/playwright.config.ts` sets `retries: 0` and argues it — _"a retry is how a suite stops being able to tell a flake from a defect, and this repository has never once responded to a failure by re-running it"_ — and that argument only holds while a red run means a defect. The heavy-job lock (`scripts/heavy-job.mjs`) now refuses a second job **started from this repository**; what nothing can see is the rest of the machine, which is why `scripts/check-quiet.mjs` reports the load average as a warning rather than a refusal. Re-measure: read `uptime` before believing a red run, and re-run one failing spec **alone** before believing it is a defect.

   - **That a gate you piped actually RAN.** Added 2026-12-27, after a commit landed with `pnpm links` never having executed. A pipe reports its **last** stage's exit code, so `false | tail -1` exits **0** while `false` exits 1 — which means `pnpm links 2>&1 | tail -1 && git commit …` **continues past a failed gate**, and a gate that could not start is indistinguishable from one that passed. What produced it: the shell's `node` had become **v23.2.0** (Homebrew's default link; `node@24` is keg-only), pnpm cannot bootstrap at all under Node 23 — `ERR_UNKNOWN_BUILTIN_MODULE` while loading its own bundle — so the gate died on its first line, `tail` printed one line of the stack trace and exited 0, and `git commit`, which needs no pnpm, succeeded. **Nothing in this repository could have caught it**, and that is the entry rather than an aside: `.nvmrc` pins `24.20.0`, `engines` requires `>=24.20.0 <25` and `engineStrict` is on, and **none of it runs**, because pnpm dies upstream of every config the repo controls. A Node-version guard script would be a guard that cannot execute. **Cannot be made mechanical** — it is a property of how a command is invoked in a shell this repository does not own, which is why it is here rather than in `pnpm invariants`. It is the same shape as two gaps already recorded: a `long-animation-frame` entry only exists above 50 ms, so zero-observed and observer-broken are one output; and a break that does not go red is equally evidence the break did not land. Re-measure: `false | tail -1; echo $?` — two seconds, and it is 0. Cure: capture to a file and read the file, or put `echo "exit=$?"` on the command itself, or `set -o pipefail`; never pipe a gate whose result you are about to act on.

7. **The socket fixture corpus is one remove further from the vendor than the HTTP one, and one frame in it is two.** Added 2026-09-18 by Task 3.2.3.

   `apps/backend/src/fixtures/alpaca/` holds **raw** HTTP bodies — bytes the vendor sent, stored unaltered. `apps/backend/src/fixtures/alpaca-stream/` holds **none**. Story 3.1's 31 socket captures were deleted with the harness that took them, which was always the plan (`ALPACA.md` §11), so every frame there is **transcribed** out of a `LIVE-DATA.md` section that quoted it verbatim. The bytes are still the vendor's; the chain of custody is a document rather than a capture file. `MANIFEST.json` tiers each file and a unit test asserts nothing in it claims to be raw.

   **Two frames are weaker still, and they are the `updatedBars` revisions.** **No verbatim `u` frame exists anywhere in this repository** — §7.8 recorded what the fourteen revisions _changed_ (symbol, bar timestamp, lag, fields) and never quoted one. So both `u` fixtures take their **envelope** from the verbatim `b` frame in §7.3 and their **field values** from §7.8's measured table. Nobody has seen those exact bytes on a wire.

   **The risk is bounded and worth stating precisely:** the _semantics_ are measured and not in doubt — a revision supersedes a `(symbol, minute)` rather than adding to it, arriving 29.1–30.1 s later, changing the close 35.3% of the time and changing nothing 0% of the time (§14.1, n=68). What is inferred is only whether a `u` frame carries the same field set as a `b`. If it does not, Task 3.2.4's mapper is wrong about `u` and right about everything else.

   **Why it could not simply be recorded:** a `u` frame only occurs during a live session, and the corpus was built at 02:28 ET with the market shut — so the harness being gone was not the binding constraint that day. **Owner: Story 3.3** — **re-pointed twice, and the second time is the informative one.** It first named Task 3.2.5, which built the client; nothing constructed one, so it never opened a socket and completed without discharging this. It then named Task 3.2.9, which starts the stream — and 3.2.9 ran at 06:10 ET with the market `before_open`, so it could not capture a `u` frame either. **An owner that is a finished task never fires**, so it moves rather than sitting there.

   **What changed with 3.2.9 is that the capture is now POSSIBLE for the first time**: before it, nothing in this repository opened a socket against the live market at all. Story 3.3 is the first story that will be developed against a running feed during sessions, which makes the trigger something somebody will meet rather than something they must remember to go and do. **Trigger: the first `u` frame it observes in a live session** — record it verbatim, replace both fixtures, re-tier them to `transcribed`. Re-measure: `node -e` over a live subscription, or read `MANIFEST.json`'s `knownWeakness` block, which says the same thing beside the files.

8. **That a process dying without closing its market socket locks its successor out for hours.** Added 2026-09-18 by Task 3.2.5.

   `LIVE-DATA.md` §12.2 justifies the deliberate `SIGTERM` close with it, and it is an **inference rather than a measurement**. §6.4 measured _our client's_ view — `readyState` `OPEN` for **4 h 21 min** with nothing behind it — and is explicit that what killed it was not determined. **Nobody has measured whether Alpaca refuses a new connection while a half-open one sits unacknowledged**, which is the actual claim.

   **Two things follow, and neither changes the decision** — closing deliberately is free, correct and the fastest path to releasing the slot. What they change is what it is _credited_ with. A process that crashes still sends `FIN`, so on a healthy network path the slot frees at process exit either way, and the genuinely unbounded row is the one where the **network path** is broken rather than where the close was skipped. And in exactly §6.4's scenario the deliberate close bounds nothing at all: a close frame on a dead socket reaches nobody (§6.4 watched one time out after 30,016 ms), so what limits exposure there is the **165 s watchdog**, not the shutdown path.

   ~~**Owner: Story 3.11**, already the story that runs a real socket in the deployed backend. **Trigger: the first deploy that rolls a replica while the feed is connected.** Re-measure: observe whether the arriving replica is refused `406`, and for how long — one observation settles it.~~

   **ANSWERED 2026-09-25 by Task 3.11.6, on two consecutive deploys, the first day production's logs existed.** The arriving replica is refused `406` and authenticates after **45.8 s** and **46.5 s** — fifteen and sixteen retries at 3 s, each preceded by a `closed` at **3.6–5.9 ms**, which is §8.5's _refused duplicate_ shape confirmed from the other end. **`LIVE-DATA.md` §12.2's claim that the deliberate close bounds the every-deploy outage at the 5 s shutdown ceiling is wrong by 9×.**

   **And the mechanism it names is working.** On revision `0000350` the outgoing replica logged `market stream closing deliberately` at 04:40:32.620 and the arriving one authenticated **2.9 s later**. The close releases the slot promptly; what nobody checked is that **the outgoing replica is not asked to shut down until ~46 s into the new one's life**, because that is when Container Apps terminates it. **The bound is the platform's revision-overlap policy, not our shutdown path** — so the decision stands and the figure does not. **Every deploy costs about 46 seconds of live feed**, which during a session is 46 seconds of prices this product does not receive.

   **What is still unmeasured is §6.4's pathological case**: a genuinely half-open socket behind a dead process, from **Alpaca's** side. The ordinary deploy is not an instance of it — the incumbent is alive and holding the slot legitimately. **Owner: a condition — the first deploy that fails to terminate its predecessor cleanly**, which is the only way to produce one without staging it deliberately.

9. **That production is serving the real market rather than a replay.** Added 2026-09-18 by Task 3.2.8.

   **Nothing in `pnpm verify` can check this, and that is structural rather than an omission**: `verify` has no credentials and no network by design, and pointing it at a live origin would fork the definition of "verified". So the claim lives in two runtime checks and neither is preventive.

   `GET /diagnostics/feed` reports the **configured** provider, the feed identity, the connection state and the newest observation's own instant. `check-deployed.mjs` fails on it after a merge — **unconditionally if the provider or feed is `replay`**, and, **while the market is open by the server's own calendar**, if the feed is not a connected `iex`. `.github/workflows/probe-deployed.yml` runs the same script daily at 13:00 UTC, because `deploy.yml` has no `schedule:` and **nothing in this repository looks at production between merges** — a hand-edited environment variable on a quiet Tuesday is otherwise invisible for days.

   **What that leaves uncovered, stated plainly.** Both are **detective**: by the time either goes red, the wrong state has already served traffic. What they bound is its **duration** — to a merge and to a day respectively. ~~The only preventive mechanism is `deploy.yml`'s provider read (ADR 0030 §7b), and it fires only when a deploy runs.~~ — **corrected 2026-09-25 by Task 3.11.7: that sentence was describing a step that did not exist.** ADR 0030 §7b has said since 2026-09-16 that the deploy reads `MARKET_DATA_PROVIDER` off the container app and refuses to roll on anything but `alpaca`; nothing in `deploy.yml` did. This entry then quoted it as _the only preventive mechanism_, and both documents read exactly as they would have if the step were there. **It is there now** — `Read the configured provider, and refuse to roll on the wrong one`, asserting both of §7e's keys before the image rolls — and `pnpm invariants` carries `the-deploy-reads-the-provider` so the next reader of this sentence is checking a mechanism rather than a claim. **Re-measure:** `E2E_DEPLOYED_BACKEND_ORIGIN=… E2E_DEPLOYED_BASE_URL=… node scripts/check-deployed.mjs`, and read the `feed` line; for the preventive half, `pnpm break the-deploy-stops-reading-the-provider`.

   **And condition 3's grace was re-derived the same day.** `check-deployed.mjs` fails on `disconnected` at any hour with a grace for the deploy handover. That grace was **20 s**, doubled from the 9,498 ms the _outgoing_ socket took to close — the right figure for a different question. Task 3.11.6 measured what it actually races: the arriving replica is refused for **45.8 s / 46.5 s**. It is now **60 s**. On the two deploys that have run the condition it never went red, and the reason is not the grace: the probe arrived **45–52 s after the feed was already back** (backend `up 98.9s` and `up 92.3s`), because the frontend build sits between the rollout and the check. **A margin supplied by how long an unrelated step takes is not a margin.**

   **Not made mechanical because it cannot be**, which is this list's residue by design: a runtime claim about a deployment is exactly what a credential-free `verify` cannot make.

10. **That what we built is reachable at all.** Added 2026-09-18 by Task 3.2.9, which existed because it was not.

Story 3.2 shipped **three implementations of `MarketDataStream` and constructed none of them**. Every implementation had tests, every guard had a passing `pnpm break`, and `pnpm verify` was green throughout — **the absence of a construction site is not a shape any test has.** Alongside it, Task 3.2.5's deliberate `SIGTERM` close had no caller, so the mechanism that bounds the every-deploy outage at `SHUTDOWN_TIMEOUT_MS` instead of `LIVE-DATA.md` §6.4's **4 h 21 min** was hanging up a connection that was never opened — and its process test passed, because it asserts the shutdown path _reaches_ the close, which it did.

**It cannot be made mechanical, and that is argued rather than assumed.** A factory built one story ahead of its caller is a state this repository uses deliberately — `MarketDataStream` was legitimately unimplemented for a whole task by design (Task 3.2.2), which is the point of writing an interface first. A rule firing on _exported and never called_ would fire on correct work more often than on a defect.

**Re-measure:** for each exported factory, route or registration a story adds, `grep -rn 'theName(' --include='*.ts' apps packages | grep -v '\.test\.'` and expect a call site or a **written** disposition naming the story that will call it. Then **start the built server and read what it says** — the grep proves a call exists; only running it proves the call works.

**THE SECOND FORM, FOUND 2026-09-20 BY TASK 3.4.3, AND THIS HALF WAS MADE MECHANICAL.** _Constructed_ is not _working_. For two stories after Task 3.2.9 built the construction site, **none of the three streams delivered an observation into a running process** — and `pnpm verify` stayed green, because every test drove them by hand with `tick()` or an injected event. **Nothing had ever asserted that a stream left alone in a process produces anything**, which is the last sentence of the re-measure above turned into a test: _only running it proves the call works._ `apps/backend/src/self-driving-streams.test.ts` now starts each self-driving stream **through `createMarketStream`**, advances an injected timer and asserts an observation arrived, with **no call to `tick()` anywhere in it**. Two breaks hold it — `fixture-stream-drives-itself` and `replay-start-is-a-real-session` — and both restore the tree exactly as it shipped. **What is still not mechanical is the same residue as above**: a factory whose caller is a story away, and the Alpaca client, which is driven by frames rather than by time and must not own a timer.

**One entry left this list on 2026-09-12 by being made mechanical, and the route is worth knowing.** _"The scheduled backfill fills every timeframe the application reads"_ was never written here — it was a defect first: the nightly job filled `1m` only for eight days, every run green, while `routes/securities.ts` read its last close at `1d` (`BARS.md` §8.18). It is now `pnpm coverage:check`, a `verify` step. **That is the migration this list wants** — a prose entry with a re-measure command is a check nobody runs, and a `verify` step is one that cannot be skipped. An entry that can be made mechanical should be; what stays here is the residue that genuinely cannot, which is the breaks a human has to perform and the claims only a browser or a live store can see.

Its runtime half is deliberately **neither** here nor in `verify`: `GET /diagnostics/freshness` answers _how many trading sessions behind is the store_, computed on request so it has no schedule to miss, and `check-deployed.mjs` fails on it after a merge. `verify` has no credentials and no database by design, and pointing it at a live store would fork the definition of "verified".

11. **That a motion treatment still means what it says once the motion is removed.** Added 2026-09-21 by Task 3.4.5, which shipped the defect and then found it by looking.

`prefers-reduced-motion` is answered once at the token layer — the durations resolve to `0ms` — and the reasoning written there is that _a transition of zero still ends in its final state and an animation of zero does not run_. **The second half has a trap in it.** An animation of zero duration applies **no keyframe styles at all**, so an element whose visible state lives only in its keyframes falls back to the CSS initial value rather than to anything anybody chose.

The arrival mark shipped that way for a few hours: `.arrival` declared no base `opacity`, so with the token at `0ms` it rendered at `1` and **stayed on screen for ever**. A reader who asked for less motion got a permanent dot beside the price — **the opposite of the vocabulary that same task shipped**, because a mark that persists reads as _a state_ rather than as _a fact that arrived_. Repaired by giving it `opacity: 0` as its base, with `animation-fill-mode` left at `none` so the element returns there.

**Nothing in `pnpm verify` can see it, and that is structural rather than an omission.** No stylesheet is applied in the component tests — `getTokens()` throws there by design — so computed opacity is not a question that level can ask. A browser is the only level that can, and it has to be told to emulate the preference before it will disagree with the default.

**The claim that is now unguarded:** every animated element in this product has a base state that is correct when its animation does not run. It is true of the four that exist today; nothing stops the fifth.

**Re-measure:** for each `@keyframes` in `apps/frontend/src/**`, check that the property it animates is also declared on the rule that runs it. Then, in a browser with reduced motion emulated, trigger the treatment and read the computed value.

**PARTLY MECHANICAL SINCE 2026-09-21, by Task 3.4.7** — and the split is the point, because it is exactly the residue this list is for. `e2e/specs/security-price-motion.spec.ts` emulates the preference and asserts the arrival mark's computed `opacity` is `0` and its `animation-duration` is `0s`, with a control asserting it runs at `0.9s` when nobody asked for less; `pnpm break the-mark-does-not-outlive-its-motion` restores the tree as Task 3.4.5 shipped it and proves the check goes red. **That covers the one element that has the defect and nothing else.** What stays here is the general claim — _every animated element in this product has a base state that is correct when its animation does not run_ — which is true of the four that exist today and is guarded for one of them. The grep above is still the re-measure for the other three and for the fifth.

12. ~~**That `PRODUCT_SPEC.md` §28's 250 ms p95 has ever been measured — it has not, and today it CANNOT be.**~~ **CLOSED 2026-09-22 by Task 3.6.4, and the closure is at the bottom of the entry.** Added 2026-09-21 by Task 3.4.8, which measured half of it and then checked whether the other half was obtainable.

§28's clock is explicit about its two ends: **server-received → application state**. Task 3.4.8 took **frame delivered to the page → price on screen** on a production build, under §7.4's real burst shape — 20 bursts of 332 bars, 6,640 observations — and got **p95 52 ms and 51.7 ms** across two runs. That is a real figure and it is **a different figure from the one §28 publishes**: the gateway, the socket and the network are not in it.

**The missing half cannot be taken with the protocol as it stands.** No message in `packages/shared/src/market-stream-protocol.ts` carries a server-side instant — `WireObservation` has the bar's own `startsAt` (§7.3, the interval's **start**, which is a fact about the market and not about when we sent anything) and `WireFeedState` has `status`, `feed` and `marketOpen`. There is nothing to subtract from. **A browser cannot time a journey whose start was never stamped.**

So the honest state is: **one half measured with 200 ms of headroom, the other half unmeasured and currently unmeasurable**, and a reader who sees "52 ms against 250 ms" without this paragraph will believe the target is met with room to spare.

**It is not made mechanical because the instrument does not exist yet.** Closing it is a **protocol change** — a stamp the gateway writes and the browser subtracts — which is a decision about the wire rather than a test somebody forgot to write, and it has a cost of its own: a field on every frame, 332 times a minute.

**Re-measure:** once a frame carries a server instant, subtract it in the browser at the same two ends and publish the whole figure. Until then, quote the browser half **with its ends named**.

**OWNER RE-ASSIGNED 2026-09-21 by Story 3.5's close, from Story 3.11 to Story 3.6.** The original owner was chosen as _the first story whose subject is this question rather than a story that trips over it_ — and the sweep after Story 3.5 found that **three** stories were by then tripping over it: 3.4's criterion 5 (which stopped that story closing), 3.6's criterion 5, and 3.11's criterion 4, all the same sentence. Task 3.5.8 re-confirmed the mechanism had not changed: it enumerated every field on the wire again, including the `subscribe` message Task 3.5.6 had just added, and found no server-side instant anywhere.

**A criterion three stories cannot meet and none owns is a criterion that never gets met** — the shape `CLAUDE.md` records against _does it feel alive_, deferred seven times. So it moved to the story that is **already opening the wire format** and is the first to need the figure at universe scale. Two constraints travel with it: the stamp is a **new field** rather than a second meaning for `startsAt`, which is load-bearing in the qualifier, the revision rule and every stored row; and it is a **third** clock reading used for measurement only — it must not reach `feed-liveness.ts`, whose 165 s monotonic and 60 s wall-clock split is a measured defect's repair.

**The reading it produces is honest only as a distribution**: a server clock and a browser clock disagree, so a negative sample is skew rather than negative latency.

**CLOSED 2026-09-22 by Task 3.6.4 — the instrument exists and the figure was taken.** Every frame the gateway sends now carries `sentAt`, the server's wall clock at the send ([ADR 0033](adr/0033-a-send-instant-on-the-wire-for-measurement-only.md)); the constraints above were honoured and two of them became mechanical: `pnpm invariants` holds the field out of `feed-liveness.ts` and both adapters over it (`the-send-instant-is-not-a-clock`, break-verified), and the process suite asserts the stamp is the gateway's own clock at each send (`pnpm break the-gateway-stamps-nothing`). The whole journey was taken on the universe table at 518 subscribed securities on a production build — the distribution, its n, its ends and its skew caveat are in [Task 3.6.4's record](../planning/epic-03-live-market-data/story-06-live-prices-across-the-universe/TASK-04-the-instant-the-wire-does-not-carry.md) and `STREAM-SEAM.md` §8.9. **What is NOT closed, and is owned rather than open:** the take was against the fixture stream on loopback, so the network leg is a loopback socket and the clocks are one machine's; Story 3.11's criterion 4 re-takes it against the deployed gateway during a session, and its `STORY.md` carries the recipe and the skew reading it should expect. **Re-measure:** the four-line instrument in the task file, against any pair — and quote both ends every time the number is quoted.

13. **That a row of a published state grid is a row the product can actually reach.** Added 2026-09-21 by Task 3.4.9, which found one that had been on a screen-in-a-document and unreachable in the running product for four days.

**This is the third instance of one family in one epic**, and the family is what makes it worth an entry rather than a fix:

| Found by          | The shape                                                           |
| ----------------- | ------------------------------------------------------------------- |
| Story 3.2's close | three implementations of an interface with **no construction site** |
| Task 3.4.3        | three implementations **constructed, and none self-driving**        |
| Task 3.4.9        | a published decision **specified and drawn, and unreachable**       |

Each is _something that exists in one layer and cannot be reached from the next_, and **every one of them had `pnpm verify` green throughout**.

**A grid is the hardest of the three to see, because it looks complete.** `LIVE-DATA.md` §11.3's `replay` row was written on 2026-09-17 and `Live in the chrome.dc.html` §03 drew it on 2026-09-19; the shipped chrome said `NOT CONFIGURED` beside its own `REPLAYING` instead. **No renderer test could fail on it**: every test, component and browser assertion renders a combination somebody named, so a row nothing can produce is not a shape any of them has.

**The construction-site audit does not catch it either**, which is the sharp part. That audit greps an export for a caller outside a test — and here the export _had_ a caller. What had no implementation was the **decision**.

**One grid is now checked.** `apps/backend/src/routes/market-feed-grid.test.ts` walks `MarketDataProviderSelection` rather than the renderings and asserts the rule §11.3 embodies — _a deployment whose chrome can say a connection word must also be able to say a feed word_ — with `pnpm break a-stream-without-a-feed-word` behind it. **The others are not**: `PROVENANCE.md`'s failure and partial states, `CHARTING.md`'s chart states, and whatever the next story publishes.

**Re-measure:** for each published state grid, take the **producers** rather than the renderers — the selections, configurations or store shapes a deployment can be in — and confirm every row is reachable from one of them, and that every reachable pair has a row. **Owner: the next story that publishes a state grid**, which is a condition rather than a story number.

**Verdict 2026-09-24 by Task 3.10.9, which published one: discharged for that grid and RE-OWNED rather than closed.** Story 3.10's nine-state grid is discharged **by construction** — every row in it was reached by driving the shipped path (a real socket close, a real `feed` frame, a real `{"feed": null}`), so a row nothing can produce could not have appeared in it. The instrument builds rows by producing them, which is this entry's re-measure performed rather than promised. **What is still unchecked is unchanged**: `CHARTING.md`'s chart states and `PROVENANCE.md`'s failure-and-partial-state tables are renderer-side grids, and the condition stands for the next story that publishes one.

**Verdict 2026-09-26 by Task 4.2.8, which published one: discharged for that grid, and the re-measure's SECOND half failed on a grid published four days earlier.** Story 4.2's sixteen-state grid for `Market proxies` is discharged **by construction** — every row was produced by driving the shipped socket path (a real `overview` frame, a real `snapshot`, a real `bars` frame, answered through `page.routeWebSocket` in the sequence the gateway uses), so a row nothing can produce could not have appeared in it.

**What the pass found is the half nobody has run before: _every reachable pair has a row_.** This entry's re-measure has two directions and only the first — _is every published row reachable_ — has ever been performed. Taking the producers here and comparing them against the **seven-row table Task 4.2.6 published four days earlier** turned up **two reachable states with no row in it**: an observed figure carrying **no measurable change** (`changePercent` omitted, which is `changeFromClose`'s documented answer when there is no previous close — the strip reads `SPY 774.03` with no percentage and the source note collapses to `COMPUTED …` alone), and **two proxies measured from different sessions**, where `sharedBasis` correctly drops the basis clause and the shared line reads `Sep 16 · 14:01 EDT` with nothing after it. Both are renderings the product produces and nothing had ever named. **A grid is incomplete far more quietly than it is wrong**, and the direction that finds it is enumerating the producers rather than reading the table.

**Re-owned rather than closed, condition unchanged**: `CHARTING.md`'s chart states and `PROVENANCE.md`'s failure-and-partial-state tables are still renderer-side grids, and the next story that publishes one inherits it — **in both directions**.

**Verdict 2026-10-10 by Task 4.8.12, which published one: discharged for that grid by construction, and the grid IS the test rather than a table beside it.** The landing screen's source note has five states — a session running, the same screen hours later with nothing heard from since, a store with bars and no provider, CI's store with 518 securities and zero bars, and a rollback that pins a gateway sending no observation instant. Every row is **produced** by `e2e/specs/overview-source-note.spec.ts` through the shipped socket path (the shipped encoder, the gateway's own connect sequence, the shipped decoder, the shipped renderer) and is read back as the string a reader is given; the grid is `console.log`'d by the run, so a row nothing can produce cannot appear in it and a row whose spelling drifts cannot stay in it. The rows were enumerated from the **producers** — what a deployment can be in — which is this entry's re-measure in both directions, and the second direction is what put the rollback row in: a new bundle meeting a gateway from a pinned previous image is a reachable pair that nothing had named.

Two residues, and the second is this entry's own shape arriving one layer down. The spec compares `innerText`, so **the grid records the uppercase the micro-label layer applies** rather than the string the module produces — deliberate, because comparing by string is only worth doing against the thing on the screen. And **the five rows collapse to four distinct strings on purpose**: two of them must be identical, because _the age does not advance when a second tab opens_ is the whole repair, so the usual _no two rows read identically_ assertion is written as `rows.length - 1`. A grid with a deliberate collision needs that said out loud, or the next person tightens it and goes red for the right reason with the wrong conclusion.

**Verdict 2026-10-12 by Task 4.7.9, which published one over a whole SCREEN: discharged for that grid by construction, both directions performed, and the re-measure's second direction found a state nothing had named and a declared collision that was false.**

`e2e/specs/overview-degraded-grid.spec.ts` is the landing screen's degraded set — **fourteen states at four widths, seven surfaces each, 56 rows**, every row produced through the shipped socket path (the shipped encoder, the gateway's own connect sequence, the shipped decoder, the 2,000 ms gate, the shipped renderer, the close code, the page's own retry) and read back as the string a reader is handed. It is the third grid of the shape Task 4.8.12 established — **the grid IS the test** — and the first over more than one region. No row is reached by setting a component's prop or a view object's field.

**The first direction — every published row is reachable.** By construction: the rows are drives rather than descriptions. One row is labelled `rollback` and is furnished in the strong sense (an aggregate with no `breadth` section, which `WireMarketOverviewInputs` makes unbuildable by any producer and the read side admits because a new bundle meeting a pinned previous image is a reachable pair). One row is produced where the previous grid would have furnished it: a `movers` section the **shipped encoder serialises and the shipped decoder refuses**, because the list is type-legally out of rank order — so _this gateway sends no movers_ is reached through `readOverview`'s own documented leniency rather than by omitting a field.

**The second direction — every reachable pair has a row — is where the findings are, and there are three.**

1. **A reachable state nothing had named, found on the first run that could see it.** CI's permanent store (518 securities, zero bars) and **a replica restarted mid-session** are byte-identical over all five content surfaces: four `unknown` figures, eleven `unknown` sectors, `measured: 0`, two empty lists, no observation instant. The assertion went red as an _accidental collapse_ and the right answer was a class rather than a repair — `one-aggregate-the-empty-join`. It is also the sharp edge of the half Task 4.7.3 could not fix: **the screen has no memory, so the state a reader arrives in and the state a reader is dropped into after a deploy are one picture**, and the only difference is the transition.

2. **A declared collision that was false, which is the direction `rows.length - 1` can never see.** This entry's own 2026-10-10 verdict records a deliberate collision — _the age does not advance when a second tab opens_ — and Task 4.7.9's brief proposed carrying it onto the whole screen as a class. Produced, it is **refuted**: one aggregate joined twice, the second after the bell, differs on `Market proxies`, which adds `last prices of the session`. `market-proxies.ts`' `sessionTiming` reads `computedAt` **deliberately** and argues it (_there is no clock in the browser to read_, and `a-second-clock-on-the-landing-page` refuses one on this route by name). So the collision is true of the source note and false of the screen, and it is now encoded at the grain it holds at: a **partial** collision naming the five surfaces that must agree and the one that must differ, with both halves asserted. `WireMarketOverview.computedAt`'s own amendment — _no drawn sentence reads it any more_ — was corrected on the same day.

3. **A reachable pair this grid still does not have, stated rather than quietly dropped.** CI's shape with the market **shut** and no close anywhere: `market-breadth.ts`' behaviour with a `null` session is unchecked, and building it by hand risks the harness's standing hazard — a state the server cannot reach, drawn as though it could. Enumerated by Task 4.7.2, enumerated again here, and still owed to **whoever produces it from the producer**. Two more are enumerated in the spec's own `ENUMERATED_AND_NOT_PRODUCED` with their reasons: a region whose content **threw** (no frame can reach it, so it is owned one layer down by `Region.test.tsx`' exhaustive walk over the content slot's three states plus the retry) and the masthead's other three market-shut spellings (the masthead reads the **wall clock**, so which one a row carries is a property of when the suite ran).

**And the collapse is declared as a CLASS rather than a count, which is this entry's own 2026-10-10 residue repaired.** That verdict ended by saying a deliberate collision expressed as `rows.length - 1` _needs that said out loud, or the next person tightens it and goes red for the right reason with the wrong conclusion_. The repair is that each row carries the class it may collide within and the assertion is that **the partition by drawn string equals the partition by declared class** — so an accidental collapse goes red, a documented exception that has stopped holding goes red, and the justification for each exception is a sentence the run prints beside the grid. Both directions fired during the task that wrote it. `pnpm break the-footer-age-reads-the-join-instead-of-the-market` is the registry's own proof.

**Re-owned again, condition unchanged**: `CHARTING.md`'s chart states and `PROVENANCE.md`'s failure-and-partial-state tables are still renderer-side grids.

14. **That a tick on the universe table stays under §28's 50 ms — the duration, as opposed to the mechanism.** Added 2026-09-22 by Task 3.6.5, which found the steady state breached (46–49 ms of script per frame plus 40 ms every 30 s from the health poll re-rendering the route) and repaired it with two memo boundaries. **The mechanism is mechanical**: `UniverseTable.render-cost.test.tsx` counts the router's `Link` renders and asserts a price arriving re-renders none and a re-render with nothing changed re-renders no row — `pnpm break a-price-re-renders-every-symbol-link` proves it goes red. **The duration cannot be**: jsdom has no layout, CI's store has zero bars and no socket, and a timing on a shared runner is noise. What nothing guards is the figure itself — a change to what a live cell renders, or a third state update at `App` level, could put a tick back over the line with the render-count test green. **Re-measure (amended 2026-10-09 by Task 4.8.1 — the command below was unsafe as written).** The recipe this entry quoted puts `MARKET_DATA_PROVIDER=fixture` against whatever `DATABASE_NAME` resolves to, which since Story 3.8 (**2026-09-23**, one day after this entry was written) means Story 3.8's live bar writer **stores invented minute bars into the developer's own store**, 518 a minute, for as long as the measurement runs — the entry two screens below, _a locally-run `fixture` or `replay` backend writes synthetic bars into whatever database it is pointed at_, is the same finding reached from the other direction. Use `scripts/overview-instrument.mjs`'s `startProductionPair()`, which defaults the provider to `none` and refuses a stream against `marketpulse`; `pnpm store:bare` builds the store it names instead. The original recipe, for the record and **only with a scratch store named**: `pnpm build`, the backend on `MARKET_DATA_PROVIDER=fixture NON_LIVE_MARKET_DATA=permitted CORS_ORIGIN=http://localhost:4173 DATABASE_NAME=marketpulse_bare`, `vite preview`; open `/securities` at 1440 with a `PerformanceObserver` on `long-animation-frame` installed from an `addInitScript`; wait for two `bars` frames and read `scripts[].duration` against 50 — the invoker is `MessagePort.onmessage`, the React scheduler. The 2026-09-22 reading was 37–40 ms with all 518 rows changing; anything over 50 is a regression, and anything with more than one long animation frame per minute is a second state update to find with a counter on `__REACT_DEVTOOLS_GLOBAL_HOOK__.onCommitFiberRoot`.

15. **That a browser test asserting an ABSENCE is asserting anything at all.** Added 2026-09-25 by Task 3.11.11, from Task 3.11.1's decision 3.

    **CI has no market-data credential, deliberately**, and the reason is the thing that dates: the binding constraint is the **single connection**, not the quota. A CI credential would be a third claimant for a slot the deployment and any developer already contend for, and a runner taking it would take **production's** socket down rather than merely failing a test. **That argument stops applying the day this product leaves the free plan** — the condition to record, rather than a story number.

    **Two measured consequences, and neither is repaired by the decision:**

    - **A spec asserting an absence passes for free on a runner with no credential.** `market-feed.spec.ts` held a list of words that must never render again for **four days** after Task 3.3.5 deliberately made them real, and did not go red — because those words happen not to appear on an unconfigured deployment. **An absence assertion is only evidence where the thing could have been present.**
    - **No browser test in this epic has ever watched a real vendor frame reach a screen.** `market-connection.spec.ts` furnishes the states from inside the browser, which is the right answer for a page-level assertion and **is not the same claim**.

    **Re-measure:** grep the browser suites for `not.toBeVisible`, `toHaveCount(0)` and `not.toContain`, and for each ask whether CI's environment could produce the thing being denied. Where it could not, the assertion is documentation.

16. **That a document describing a guard is describing something that exists.** Added 2026-09-25 by Task 3.11.11, after the epic produced it twice in five days.

    `CLAUDE.md` carries the rule — _a claim about a mechanism reads identically whether the mechanism is there or not_ — and this entry is the residue it cannot mechanise. **Both instances were found by somebody going to USE the mechanism**, never by reading: `LIVE-REHEARSAL.md` claimed a completion marking in `EPIC.md` that does not exist (2026-09-21), and ADR 0030 §7b described a `deploy.yml` step that had never been written while entry 9 above quoted it as _the only preventive mechanism_ (2026-09-25, nine days standing).

    **What is guarded now**: the two that were found. `the-deploy-reads-the-provider` in `pnpm invariants` fails if the deploy stops reading the provider, and `the-epic-close-cannot-outrun-the-rehearsal-ledger` fails if the epic closes over an empty row — both break-verified.

    **What is not**: every other sentence in this repository that says something is checked. **Re-measure:** grep the ADRs and this file for present-tense mechanism claims — `fails if`, `refuses`, `asserts`, `is enforced` — and check each against the tree. Nobody has ever done this on purpose; the two known instances were accidents.

Two of these have caught real defects, so treat the list as live: a stated invariant quietly stopped being true for two stories, and a broken link shipped.

**RE-POINTED A THIRD TIME ON 2026-09-19 BY TASK 3.3.7, AND THE REASON IS NOT THE ONE ANYBODY EXPECTED.** The trigger has been _wait for a trading session_ twice and both owners were finished tasks, which is why it never fired. It is now a **command** — `node scripts/capture-u-frame.mjs`, which refuses out of hours, refuses if a local process holds the connection, and stops at the first `u`. Its handshake path was proven against the real vendor the night it was written. **But the standing blocker is not the market's hours: it is our own deployment.** The free plan allows **one** connection, the deployed backend runs `provider: alpaca`, and §9.3 chose to hold the socket **always** — so it holds it out of hours too. A clean machine with no local process connected was refused `406 connection limit exceeded` at 23:30 ET, verified with `lsof` against the resolved address. **A developer machine cannot take an Alpaca capture at all while the deployment is running, at any hour.** So the disposition is a choice somebody has to make rather than a date: stand the deployment down for the capture, take the capture **from** production by logging the frame there, or stop sharing one connection between two consumers. **Owner: Story 3.10**, which owns reconnection and is the first story that has to reason about the single connection as a contended resource rather than as a given. Re-measure: `node scripts/capture-u-frame.mjs --handshake` — a `406` means the deployment still has it.

**Re-verdicted 2026-09-25 by Task 3.11.6, and the contention is now quantified rather than asserted.** The deployment holds the slot continuously, including out of hours — `status: "live"` with `marketOpen: false` at 2026-09-25T03:13Z, which is §9.3 working. **The only window in which the slot is free is ~46 s per deploy**, and it is not free then either: the arriving replica is spending it retrying. So _a developer machine cannot take an Alpaca capture while the deployment is running, at any hour_ is **confirmed with a mechanism** rather than inferred from one `406`. The three dispositions are unchanged and the choice is still somebody's: stand the deployment down, log the frame **from** production, or stop sharing one connection between two consumers — and **the second is now cheap**, because Task 3.11.3 wired the logging that would carry it.

## `e2e/specs/` and `e2e/specs-deployed/` are two directories, and a grep over one finds neither the other's copy of a locator nor the fact that there is one

**This has now cost the same file twice, and the second time it reported a repair as a regression.**

`two-halves.spec.ts` already carried a comment about the first occasion: on 2026-09-16 the market feed and the backend service moved out of the masthead into `AppFooter`, `e2e/specs/market-feed.spec.ts` was rescoped from `banner` to `contentinfo` in the same change, and the deployed copy was missed. The deployed check caught it — after the merge, which is where it runs and what it is for.

**The second occasion, 2026-09-21.** Story 3.3 shipped `LIVE` / `STALE` / `DISCONNECTED` into that same cell on 2026-09-19. The deployed spec had a loop asserting `disconnected`, `live` and `stale` were **absent**, calling them _"the invented value"_ — written before those words existed. It did not fail, because:

- the strings in the DOM are **lower case**; the capitals a reader sees are `.microLabel`'s `text-transform`, which `feed-words.ts` states deliberately — so a reviewer comparing the shipped `LIVE` against the asserted `live` sees two different tokens; and
- **the deployed feed had never reached any of those states.** The backend's socket was crash-looping on a `406` retry, so the cell had no connection word at all.

So the assertion held only while the product was broken, and fired the moment the feed was repaired — `Expected: 0, Received: 1`, on a page that was finally correct. **An assertion that only passes while the product is broken is worse than no assertion.**

**What makes this class invisible:** the two directories share `e2e/support/` but not their specs, and nothing relates a shipped constant to a spec that names its value as a string literal. A grep for `contentinfo`, or for `live`, over the directory a person is editing returns a complete-looking answer.

**Re-measure, and it is two greps rather than one:**

```sh
# 1. A literal in the deployed suite that is also a shipped word.
grep -rnoE '"(live|stale|disconnected|healthy|degraded|unreachable)"' e2e/specs-deployed/

# 2. A role or locator that exists in both suites and agrees in neither.
grep -rhoE 'getByRole\("[a-z]+"\)' e2e/specs e2e/specs-deployed | sort | uniq -c
```

Then read each hit against `packages/shared/src/feed-status.ts` and `feed-words.ts`.

**THIRD OCCASION, 2026-09-21, and it is a new variant: the local twin could not have caught it either.**

Task 3.6.1 made the universe table's column heading read `Last` once any row holds a live price, and `Last close` otherwise — the heading is a claim about every cell under it, and during a session two cells in three are not closes. **Both** suites assert that heading, and only the deployed one went red.

**The local suite is structurally incapable of catching it.** `pnpm e2e` runs against `marketpulse_bare` — 518 securities, zero bars — and CI has **no credential and no upstream socket**, so nothing is ever live there and the heading is _always_ `Last close`. A green local run is not weak evidence here; it is **no evidence**, and it cannot become evidence until a spec drives a fixture stream.

**What made it worse than a missed grep:** the assertion was a literal for a value that depends on **whether the market is open**. It passed every CI run and failed the first time a real deployment was doing its job — which is the mirror of the second occasion, where an assertion passed only while the product was broken. **Both spellings are now matched as a shape**, in both suites, and the comment says why.

**The general rule this earns:** a deployed spec must not assert a state that depends on the market being open, the feed having delivered, or the store having been backfilled. Those are properties of _when the suite ran_, and a gate keyed on them reports the clock as a defect.

**This entry is a candidate to become mechanical and has not been made so yet.** The check that would do it — _no string literal in `e2e/specs-deployed/` asserted absent may equal a member of an exported shipped-word set_ — is a real `pnpm invariants` grep, and it owes a `pnpm break` entry. It is left as prose deliberately: the rule needs the **asserted-absent** half to be legible to a grep, and today the absence is spelled `toHaveCount(0)` several lines away from the literal. **Owner: the next story that adds a word to a status cell** — a condition, not a story number.

**Re-measure the narrower claim too:** that the deployed suite's assertions still describe a working deployment rather than a broken one. `pnpm e2e:deployed` with the feed genuinely live is the only thing that can tell, and before 2026-09-21 that had never once been true.

**FOURTH OCCASION, 2026-09-26, and it is an ABSENCE rather than a rot.** Story 4.2 put the product's first live figures on `/`, renaming that route's first region from `Market summary` to `Market proxies`. The sweep found **nothing stale** — `e2e/specs-deployed/` names no region on the landing route at all, so there was no second copy of the list to miss — and that is the finding rather than the relief. The deployed suite visits `/` three times (`two-halves.spec.ts` for the dialled origin, for the feed cell and for the axe **report**) and asserts nothing about what `main` contains, while `security-explorer-journey.spec.ts` asserts for the **other** route that every region `PRODUCT_SPEC.md` §8.3 names is present **and says something** — `expect(region).not.toBeEmpty()`, structure and no figure, which is exactly ADR 0029's rule for a deployed assertion. The landing route now has a region with a subject and no such check, which matters because the deployed store is the only one where the strip's live states occur at all: on CI every proxy is `unknown` for ever. **Re-measure:** `grep -rn "getByRole(\"region\"" e2e/specs-deployed/` and read the answer against the routes this product serves. **Owner: the next task that touches `e2e/specs-deployed/`**, which is a condition and, at the time of writing, Story 4.2's own close.

**FIFTH OCCASION, 2026-10-29, and it is the first one where the person who missed it had just repaired the same defect TWICE.** Story 5.6 made the composite score's explanation ledger a real `<table>` on `/securities/:symbol`, so that route holds **two** tables and every bare `getByRole("table")` on it became ambiguous. The repair ran as an **instance** three times over: one spec fixed, then CI found **eleven more sites across three files**, then a proper grep found two further shapes (`querySelector("table")` silently taking the first table, and `getByRole("row")` counting the rows of both). **Every one of those sweeps was scoped to `e2e/specs/`**, so `specs-deployed/security-explorer-journey.spec.ts:232` was never looked at. `verify` and `e2e` were green, the story merged, and `check-deployed` went red **after** the merge — which **skipped that story's deploy** and is the first time this entry has cost a deployment rather than only a red check.

**The lesson is not the one this entry already carried, and that is why it is worth a fifth dating.** Everything above says _grep `e2e/`, not `e2e/specs/`_, and that sentence was already written here and in `e2e/README.md` and was read by the person who then scoped three greps to `e2e/specs/`. What actually failed is **class versus instance**: the first question when a shipped component changes a locator's meaning is _how many sites use this locator, across both directories_ — asked **before** any single site is edited — and a CI failure naming one file invites exactly the wrong reflex, because fixing the named file makes the error go away.

**It is still not mechanical, and a bare-locator check would be a false precision.** The obvious guard — _no `page.getByRole("table")` or `page.getByRole("row")` with no `name`_ — has **five live, correct sites** today, all on `/securities`, which holds one table; the check cannot know the route, so it would fail green code. **Re-measure:** when any shipped component gains or loses a landmark, a table, a list or a region, `grep -rn '<the locator>' e2e/` **and count the sites before editing one**. **Owner: a condition — the next change that makes a second element on one route answer to a role that was previously unique there.**

## An empty default that is also a true answer hides a design event until the day it stops being empty

`snapshot: () => new Map()` stood in `index.ts` for four days. It was **correct** — `LIVE-DATA.md` §11.1 makes an empty snapshot the true answer after a restart rather than a degraded one — and it was simultaneously the cause of the largest undesigned visual change in the product, on **every page load**: the identity block painted `NO LIVE PRICE`, then the stored figure, then the live one, three lines changing in sequence with an arrival disc firing on a security that had merely been listed.

**Nothing was wrong with the code, so nothing could have flagged it.** A placeholder indistinguishable from a legitimate runtime value **cannot be found by reading the code**, because there is nothing to find: no `TODO`, no throw, no unimplemented branch, and the construction-site audit — which greps an export for a caller outside a test — sees a seam that is wired. It surfaces only when the value stops being empty, and by then whatever was built on top of it has a behaviour nobody chose.

**Re-measure:** for each `() => new Map()`, `?? []`, `?? {}` or equivalent standing in a seam, ask **is this also a legitimate runtime value?** If yes, the surface above it has a state nobody has designed.

```sh
grep -rn "() => new Map()\|?? \[\]\|?? {}" apps/*/src --include=*.ts --include=*.tsx
```

Read each hit against the surface that consumes it rather than against the seam. **Owner: a condition** — the first story that fills a seam which has been answering with an empty default.

## The identity block being correct on first paint is guarded by nothing

The three-line flash above is gone, and **it was verified by a person watching a page load, which is still the only thing that can see it.** `pnpm verify` is green either way.

The browser suite does not assert it and cannot easily: **CI's store has 518 securities and zero bars**, and no live provider, so the identity block there is a correct `empty` with no figure to be right or wrong about.

The **mechanism** is guarded — `pnpm break the-snapshot-marks-every-security-as-arriving` proves the arrival rule, and `market-gateway.process.test.ts` proves a subscribe is answered with a `snapshot` over a real socket. What is unguarded is the **rendering consequence**: that the first frame a reader sees carries the live figure and no disc.

**Re-measure:** run the pair against a stream that has observed —

```sh
MARKET_DATA_PROVIDER=fixture NON_LIVE_MARKET_DATA=permitted pnpm dev
```

— load `/securities/NVDA` and read the **first** frame. It must say `LATEST PRICE`, carry the live figure, and show no arrival disc. **Owner: the first story whose browser suite runs against a server with live observations** — a condition rather than a story number.

## A developer's own store can make a browser spec fail as a product defect, with a screenshot

`CLAUDE.md` already says _before asserting on a number in a browser spec, ask whether CI has the data_, and ships `pnpm store:bare`. What it does not say is **the shape of the failure when you forget**, and Story 3.5 produced it.

A store ten days stale answers `5D` **empty** and `1M` **populated**. The readout strip is absent in one state and present in the other, so pressing a window button moves the chart **90 px** — and `security-window-change.spec.ts` asserts that it does not. The run fails with a screenshot showing a chart in the wrong place: it reads as a **layout defect in the product**, which is the one diagnosis that is certainly wrong.

**It was mis-diagnosed three times in one session**: first as machine load, then as a regression bisected to a specific task — on the strength of a `main` run that happened to pass — and only correctly on the third pass. **A suite that fails a different set each time looks like contention and is not**; what varies is which securities your store happens to cover.

**Re-measure:** before believing any browser failure that looks like layout or a missing figure —

```sh
pnpm store:bare
DATABASE_NAME=marketpulse_bare pnpm dev     # then run the spec against it
```

If it passes there and fails against your own store, **the store is the subject**. **Owner: a condition** — the first browser spec that asserts on a figure whose presence depends on a window having data.

**Amended 2026-09-24 by Task 3.10.7 — it happened again, the other way round, and the condition above had already fired.** `security-chart-edge.spec.ts` (Task 3.10.5) asserted a washed edge and a bar count against the deployment's own store, which is exactly _a figure whose presence depends on a window having data_. It passed here and failed on **CI**, whose store has zero bars, with the honest sentence _"No history is stored for NVDA at this timeframe"_ on screen — so this time the failure did **not** read as a layout defect, it read as a product that had stopped drawing. **And PR 461 was merged with that check red**, which is how it reached `main`. The repair is the one the entry above implies and never states: **a spec that asserts a figure serves its own answer** — `serveFeed`'s `bars` option, added by Task 3.10.7 — rather than asking a store whose contents nobody controls. Runtime fell from **12.6 s to 1.2 s**, which is the same fact seen from the other end. **Re-measure:** grep the browser suite for a spec that asserts a count, a price or a washed width without routing `BARS_ROUTE_PATTERN`.

## The bill has been read ONCE, and the one figure that moved it has n=2

Read 2026-09-25 by Task 3.11.5, the first billing reading this product has ever taken — Epic 1's attempts were refused twice. **Run rate $13.32/month against a $9.26 estimate**, of which Container Registry is a flat **$5.07** (38%, and more than the compute) and Container Apps **$8.25**.

**Two claims rest on thin evidence and both matter.**

**The socket does not appear in the bill.** Across the 2026-09-19 → 09-21 outage — forty hours disconnected — Container Apps billed `$0.2149` and `$0.2291` a day, indistinguishable from the connected days either side. That falsifies ADR 0011's premise in both its versions, and it rests on **one outage**.

**The live bar writer appears to.** Container Apps steps from `$0.2056`/day (09-11 → 09-22) to `$0.2832` and `$0.2589` on 09-23 and 09-24 — **up 32%**, on exactly the day Task 3.8.3's writer shipped. **n=2.** A step rather than a drift, which is why it is worth stating, and two days is not a measurement.

**Re-measure:** the REST call in `HOSTING.md`'s reading, `granularity: Daily`, after another week. **Take every reading in one pass** — the API answers and then returns `429`. If the 32% holds, the cost of the live session is a **database write a minute** rather than a held socket, and ADR 0011's arithmetic needs redoing from a different premise rather than amending. **Owner: Story 3.11's close**, which is the next thing that runs.

**And the largest line is not ours to reduce by tidying.** ACR Basic is a flat $5.07/month whatever it stores, so pruning images saves nothing. The named alternative is GitHub Container Registry — free for public images, already OIDC-authenticated in CI — and moving would take the run rate under the $12 trigger on its own. **Deliberately not pursued** (2026-09-25, owner's decision): it touches `deploy.yml`, the federated credential and the rollback path, none of which is an epic close's subject. **Owner: a condition — the first month the bill actually exceeds $12**, which the budget's new first alert now reports.

## ~~The browser opens a NEW market-stream socket every few seconds on an ordinary page~~ — WITHDRAWN 2026-09-25, and the instrument was the fault

**The entry that stood here was wrong**, and it is left as a heading rather than deleted because what replaced it is the more useful claim.

Task 3.10.7 measured an ordinary security page opening **three market-stream sockets in twelve seconds** and found the same on the commit before it, so it read as a defect that predated the work. It became this entry, a **floor on the gap refill**, a paragraph in `CLAUDE.md` and a task of its own.

**Two of the three were Vite's.** The counter took `page.on("websocket")` and counted every socket on the page; on a dev server the HMR connection is two of them. Re-measured 2026-09-25 with the **URLs printed beside the count**:

```text
dev        +96ms   OPEN    ws://localhost:5173/?token=…        <- Vite HMR
           +153ms  OPEN    ws://localhost:5173/?token=…        <- Vite HMR
           +308ms  closed  ws://localhost:3000/market-stream     (+333ms)
           +337ms  OPEN    ws://localhost:3000/market-stream

deployed   +1212ms OPEN    wss://…/market-stream               <- one, held
```

The open/close pair at +308 ms is **`StrictMode`'s double-invoke** — development-only, and the effect's teardown being _proved_ rather than failing. With `StrictMode` removed the dev page opens **one**. **The deployed site opens one and holds it.**

**What is now asserted mechanically**: `e2e/specs/market-stream-socket-count.spec.ts` counts sockets whose URL contains `/market-stream` and asserts the last one was never closed, with `pnpm break the-socket-count-stops-filtering` behind it.

**The claim that survives is about measurement, not about sockets.** _Count by URL, never by event_ — a browser page holds sockets that are not this product's, and a number with no URL beside it cannot tell them apart. The cost of not doing so was a suppression, two documents and a task, and **the wrong number survived four days of being quoted in commit messages and a PR body** because it was quoted rather than re-run.

**Re-measure:** `page.on("websocket")`, print `ws.url()` with every count, and compare a dev server against `pnpm e2e:deployed`. **Owner: discharged** — the spec above is the mechanical form, which is this list's own standing instruction.

## A browser that reconnects fills its gap; a BACKEND that reconnects does not, and nothing on screen tells them apart

Since Task 3.10.7 a page whose **own** socket drops asks for its series again when the feed returns, and the minutes it missed come back — because since Task 3.8.3 the store has them.

**When the BACKEND's upstream socket drops, the store has the hole too.** The refill then returns the answer it already had and the chart keeps its hole until that night's backfill. What a reader sees is identical in both cases: a chart that states its own coverage — _covers the first 780 of 990 trading minutes_ — with no account of why.

**That is deliberate and it is Task 3.10.5's decision**: a mark derived from the **connection** is neither of the two kinds `CHARTING.md` allows, the store genuinely cannot tell a dropout from a security that did not trade, and one fact has one home. What is unguarded is the claim that the **first** case is the common one: it rests on a single overnight observation (2026-09-23, the watcher's own socket closed **38 times in 4h 36m**, every one with the backend answering HTTP) and on the fact that the deployed backend's socket has its own reconnect with backoff.

**Re-measure:** during a session, read `GET /diagnostics/freshness` and the backend's log for the live writer's per-security refusal counts; a backend-side dropout shows as minutes with no rows for **every** security at once, which is the one signature that distinguishes it. **Owner: Story 3.11**, which measures the cost of holding a socket through a bad week and is the only place that will have the week.

**Fired again 2026-09-23 — and the second half of that diagnosis was wrong, which is the part worth keeping.**
Task 3.8.3's full `pnpm e2e` came back `1 failed, 141 passed` on the same spec,
the same two narrow viewports and the same 90 px. The two commands above were
run before anything was believed, and they worked: green on `marketpulse_bare`,
red on a store seven sessions stale whose `1D` answers 0 bars and `1M` answers
5,460. The change under test had touched no frontend, shared or route file and
nothing on the read path, which pointed the same way.

**All of that was true and the conclusion drawn from it was still wrong.** The
store was the _trigger_; it was not the _defect_. `Figures` returned `null` in
every state with no readable series, so the block left the layout and the
chart, the window control and everything under them moved 90 px whenever an
answer with bars replaced one without — a real defect, on any store, reachable
by any reader who presses a window a security has no bars in. It had been read
as data twice because the store is what varies between the machines that see
it. **Repaired in that task** (a hidden reservation, plus an `8ch` column on
the close so the wrap stops depending on the price's glyph count), and the spec
now passes on both store shapes.

So the entry keeps its procedure and loses its example. The rule it was written
for stands: **run the two commands before believing a browser failure.** What
this adds is the step after them — _green on bare and red on yours_ narrows the
subject to something the data reaches; **it does not establish that the product
is correct.** A layout whose height depends on the data is a defect that only
one of the two stores can show you, and it looks exactly like a store problem
from the outside.

## A migration on `market_bars` waits for as long as the longest open transaction, and every reader of that table waits behind it

**Added 2026-09-23 by Task 3.7.6, from a rehearsal rather than an argument.**
`0010` is two catalogue writes and reads no row (ADR 0034), so the figure that
matters is not its duration — it is what it waits for. `ALTER TABLE` takes an
`ACCESS EXCLUSIVE` lock, which conflicts with every other lock mode, and
Postgres queues later requests **behind** a waiting exclusive request rather
than letting them past.

Rehearsed against the local populated store (48,797,343 rows, PostgreSQL 18.6),
three sessions: A held an open transaction that had inserted into `market_bars`;
B ran the migration's statement shape; C was an ordinary reader arriving two
seconds after B.

| Session                        | Lock wanted           | Granted | Elapsed     |
| ------------------------------ | --------------------- | ------- | ----------- |
| A — a backfill batch in flight | `RowExclusiveLock`    | yes     | held 20 s   |
| B — the migration              | `AccessExclusiveLock` | **no**  | **18.16 s** |
| C — an ordinary chart read     | `AccessShareLock`     | **no**  | **16.16 s** |

C's lock does **not** conflict with A's. It waited only because B was ahead of
it in the queue, and the same read costs **0.09 s** with nothing else running —
so a migration that waits turns every `GET /market-data/bars` on the deployed
site into a stall of the same length. `pg_stat_activity` showed B and C as
`wait_event_type: Lock`, `wait_event: relation`.

**Nothing bounds that wait.** `lock_timeout` and `statement_timeout` are both
`0` on this server, and `migrate.ts` sets neither; with `lock_timeout = '3s'`
the same rehearsal failed in **3.13 s** with `canceling statement due to lock
timeout` and exit 1, and C was released as soon as B gave up. The repair was
**not shipped**, for three reasons worth reading before shipping it: the
realistic wait on this product is one `recordSeries` transaction — one session,
390 rows, **81–137 ms** measured on the populated store — so the exposure is
small; `createDatabasePool` is shared with the **serving** pool, so bounding
only the migration's lock is a new parameter on a shared factory rather than a
line; and a `SET` on a pooled connection is not reliably the connection the
migrator's DDL runs on, because `POOL_MAX` is 10. The deploy already fails
**safely** when it waits too long: `timeout 120` gives exit 124, nothing is
applied, and the code does not roll.

**Re-measure** (the rehearsal restores itself; nothing persists):

```sh
docker exec -i marketpulse-postgres-1 psql -U marketpulse -d marketpulse -At -c \
  "select current_setting('lock_timeout'), current_setting('statement_timeout');"
```

Then hold a transaction that writes to `market_bars` in one session and run
`alter table market_bars add column rehearsal text not null default 'x';` in
another inside `begin; … rollback;`, timing both, with a third session reading.

**Owner: a condition** — **the first migration on `market_bars` that is not two
catalogue writes**, or the first deploy that reports exit 124 with
`wait_event: relation`. Either makes the bound worth buying.

## `bar_coverage.feed` is written, described and read by nothing, and dropping it has no trigger

**Added 2026-09-23 by Task 3.7.6.** Task 3.7.4 withdrew the ledger's tape from
every decision and Task 3.7.5 took it off `BarCoverage`, so the column now
holds the tape a window was **opened** with and nothing reads it —
`pnpm invariants` (`stored-sources-only-through-the-merge`) fails on a select of
it, and on any module but `market-bars.ts` building a query against the table at
all. It is still **written** on every first insert, on purpose: `schema.ts`
types it required so the database default stays unreachable from shipped code.

What nothing guards is the **second half of expand-then-contract**. Dropping a
column from a live ledger is a migration nobody has decided to run, and the
usual trap applies — a column that is written but read by nothing looks
identical to a column that is load-bearing, to everyone except the person who
read this. `migrations/README.md` has the rule; this is the instance of it.

**Re-measure:**

```sh
pnpm invariants                     # the two halves above
grep -rn "bar_coverage" apps/backend/src --include=*.ts | grep -v "\.test\."
```

**Owner: a condition** — **the first migration that touches `bar_coverage` for
any other reason.** Contract it in the same change or record why not; a drop of
its own is not worth a deploy.

## Everything Story 3.7 asserts about the schema holds only on the `database` job, and a later `VALIDATE` would reach the deploy's ceiling before anything went red

**Added 2026-09-23 by Task 3.7.6, replacing the shape Task 3.7.2 predicted.**
`pnpm test:database` is **not** in `pnpm verify` and not in `pnpm test`. It is a
required check on `main` as its own CI job, so a pull request cannot merge
without it — but locally it has to be run on purpose, and nothing at the desk
notices when it is not.

What rides on it is the whole of this story's evidence: that
`market_bars_feed_check` stays **`NOT VALID`** (`pg_constraint.convalidated`
is `false`, with `pnpm break the-tape-check-gets-validated`), that every writer
stamps the tape from the series' provenance, that a second tape extends a window
and an overlapping one is refused, and that a two-tape window reads back as two
sources in order. None of it is visible to a unit test.

**The specific hazard is a later migration.** A `validate constraint
market_bars_feed_check` added to `0011` or beyond passes `tsc`, `lint`, every
unit test and `pnpm verify` untouched; the database job would catch it, and if
it ever did not, the first thing to notice would be a deploy burning its 120 s
on a full scan of the heap — ~508 s on the B1ms tier at 10 MiB/s (ADR 0034).

**Re-measure:**

```sh
pnpm test:database                                  # all of it, on purpose
pnpm break the-tape-check-gets-validated            # the one that matters most
grep -rn "validate constraint" apps/backend/migrations
```

**Owner: a condition** — **the first migration added to `market_bars` after
`0010`.** Read it for `validate`, `cluster`, a non-concurrent index or a
rewrite, and measure it against 10 MiB/s before it is written.

## Nothing counts the frames the gateway sends, so "never one per security" is a rule about a field while the frame carrying it is one per security

**Measured 2026-09-25, from the deployed gateway, by Task 4.1.6's coverage
instrument and a second one-symbol socket.** A `feed` frame goes out **per
inbound vendor item, to every attached client, unscoped by the subscription**:
median **332 a minute** during the session against **2** out of hours, three
distinct payloads in 3h48m, 30,865 consecutive frames identical. A socket
subscribed to `NVDA` alone took **310 frames in 75 seconds** at **119 bytes**
each — ~30 KB/min, ~1.8 MB/hour, ~11.6 MB a session, per browser.

**The cause is one unconditional notify.** `alpaca-stream.ts:255` calls
`apply()` inside the per-item loop; `apply` notifies `onConnectionChange`
whether or not the published view changed; `index.ts:791` answers with a
broadcast. The connection genuinely changed — `lastFrameAt` moved — so the
frame is not a lie, it is the watchdog's private bookkeeping published as the
browser's feed state.

**What made it invisible is the part worth keeping.** `sameLiveFeedView`
already collapses a feed view that has not changed, so the no-op frames cost a
browser almost no script and show no symptom. The mitigation for the symptom
was built before anybody counted the cause, and it hid the cause for a whole
epic.

**What nothing mechanical sees:** `pnpm invariants` holds `sentAt` out of
`feed-liveness.ts` and both adapters, which is ADR 0033's constraint as a
grep — but a grep cannot count frames. The ADR's fourth constraint reads _one
per frame, 36 bytes measured, never one per security_; the **field** obeys it
and the **frame** does not, and no check in this repository can tell.

**Re-measure** — during a session, against the deployed gateway, subscribing to
ONE symbol, counting `"type":"feed"` frames over 75 s. Anything above the
keepalive's rate (`KEEPALIVE_INTERVAL_MS = 120_000`, so **0.5 a minute**) is
this defect. Out of hours the measurement cannot see it: with no vendor items
arriving there is nothing to over-publish, which is why three stories of
quiet-socket rehearsals never met it.

**Owner: Story 4.7**, which has the figures, the repair (notify only when the
published view differs) and the client cost in its own file — and which must
not derive a browser-side liveness threshold from the 332, because that rate is
this defect's and disappears with it.

### Amended 2026-10-11 by Task 4.7.7 — the defect is repaired in the tree, and what stays here is the COUNT

`publishFeedState()` now compares the **published** view — `WireFeedState`'s
three primitives, through `sameWireFeedState` in `packages/shared` — against
what was last broadcast, and sends nothing when they match. The keepalive, the
farewell and `index.ts`'s handshake log line stay **ungated**, each for its own
reason (see `market-gateway.ts`).

**Two things keep this entry open rather than closing it.**

1. **The deployed in-session re-count is owed.** Nothing a developer can run
   reproduces the rate: `fixture-stream.ts` applies once per tick and
   `replay-stream.ts` once per slice, so neither has the per-item loop. What is
   now covered mechanically is the **rule** — `market-gateway.process.test.ts`
   counts frames over a real socket and asserts 332 publishes of one state send
   **one** frame, with the keepalive, the farewell and a late joiner each
   asserted separately, and `alpaca-stream.test.ts` asserts the vendor side
   still notifies once per item. `pnpm break the-feed-frame-is-a-heartbeat-again`
   is the break.
2. **The ADR's fourth constraint is still a rule about a field.** `sentAt` is
   36 bytes and one per frame; the frame carrying it is published on a cadence
   no check can count. ADR 0033 carries the dated amendment as of 2026-10-11.

**Re-measure, unchanged in method and with a new expectation** — during a
session, against the deployed gateway, subscribing to ONE symbol, counting
`"type":"feed"` frames over 75 s. The expectation is now **~1.4 in 75 s** (the
keepalive at `DISCONNECTED_AFTER_MS / 3` = 55 s) plus one per genuine change of
the published view. Anything near 300 is this defect returned.

## The word `LIVE` survives a dead connection for 165 seconds, and no test in this repository waits for a clock

**Five documents have promised this entry since 2026-09-24 and it has never
existed** — Epics 4, 5, 10 and 13 each carry _"one unrepaired consequence,
recorded in `docs/GAPS.md`"_, and ADR 0029 points here too. Written 2026-09-25
by Task 4.1.8, with the claim corrected on the way in.

**The claim those documents make is wrong.** They say that at 390 the
distinction between _the feed stopped_ and _the market is shut_ is **below the
fold**. Measured twice — Task 3.11.8 and Task 4.1.7 — the status bar is
**sticky**, on screen at 390 at any scroll position, about four wrapped lines,
and when the feed drops it **grows to six** with `BACKEND SERVICE` reading
`UNREACHABLE` beside it. A size change that moves the page is a **stronger**
peripheral signal than a word swap.

**What is actually true is worse.** Measured on the deployed site at 390 by
removing the browser's network and sampling the status bar every five seconds:

```text
t=0s   connected: LIVE
t=20s  LIVE
…
t=160s LIVE
t=165s DISCONNECTED
```

**Exactly 165 seconds, reproducibly.** `DISCONNECTED_AFTER_MS` is the monotonic
watchdog — _no inbound frame of any kind_ — and it governs the browser's view as
well as the backend's. The socket closing does not flip the word: the client
detects that immediately and uses it only to start reconnecting.

**So nobody fails to notice the fold, because for two minutes forty-five seconds
there is nothing to notice.**

### What nothing mechanical can see, which is why this is an entry

**Every liveness test in this repository injects the state rather than waiting
for the clock**, which is correct — a test that waits 165 s is a test nobody
runs — and it means the _duration_ is asserted nowhere. The nine degraded states
of Task 3.10.9 were all produced, and each was produced by making the state
true, not by letting it become true.

**And the second half is a person**: whether a reader notices a four-line strip
growing to six, at the bottom of a phone, while reading a figure at the top.
That is unanswerable from a DOM.

### The number was derived for a different socket

165 s comes from **Alpaca's upstream heartbeat** — 53.96–54.85 s across 82
intervals — and protects against flapping during a deploy, measured at ~46 s of
feed outage. Both facts are about the **backend's** connection to its vendor.
The browser's own socket has a different floor: the gateway's keepalive, which
was `KEEPALIVE_INTERVAL_MS = 120_000` when this entry was written. **A browser
could know its gateway socket is dead well before 165 s and still not cry wolf
on a 46-second deploy.**

> **Amended 2026-10-11 by Task 4.7.7, and the sentence below was right about
> the coupling.** The owner's Gate 1 decision was to **keep 165 s** and
> re-derive the keepalive instead: with the feed-frame defect repaired, the
> browser's inbound stream no longer carries Alpaca's 54 s heartbeat, so the
> browser's idle floor **is** the keepalive. At 120 s, 165 s was 1.375
> keepalives — one delayed message would put a healthy browser on
> `DISCONNECTED` — so `KEEPALIVE_INTERVAL_MS` is now
> `DISCONNECTED_AFTER_MS / 3` (**55 s**), which makes 165 s three missed
> heartbeats of **our own** heartbeat rather than the vendor's: ADR 0036's rule
> honoured rather than a number tuned. The story's own ~90 s browser-side
> candidate is **falsified by the repair the same story made** — it is below
> the floor the repair creates. The 240 s ingress ceiling is restated rather
> than assumed: 55 s clears it by 4.36×, against 2× before. What remains open
> here is the **word's** duration, which has not moved.

> **Do not tune it from here.** ADR 0036's rule is that the two-clock shape is
> the durable half and the numbers are **dated observations that get
> re-derived**. A browser-side threshold is a third number and needs its own
> derivation — and it must be re-derived **together with** the feed-frame defect
> recorded above, because repairing that changes a browser's routine inbound
> rate from ~332 frames a minute to one every two minutes. **Amended 2026-10-12
> (Task 4.7.11's sweep): the repair shipped and the floor is the keepalive at
> 55 s, so the post-repair routine rate is ~1.1 frames a minute rather than
> one every two.**

> **And one scope correction, measured 2026-10-10 by Task 4.7.2: this entry is
> about a feed that delivered observations AND STOPPED.** It is not about a
> feed that has never delivered one. With the socket answered and no
> observation ever arriving, the cell reads **`STALE`** — `Connected, and no
live prices have arrived yet.` — from the **first paint**, because
> `feedStatusFrom` returns `stale` on an **absent** last observation rather
> than after 60 s of wall clock. Produced at four widths, and
> `.capture/proxy-states/readings.json`'s own rows 01 and 02 agree, so it is
> longstanding rather than new. **Any threshold argument that reasons from _a
> phone reads `LIVE` while nothing has arrived_ is reasoning about a state this
> product does not have**; the honest form is _a phone reads `LIVE` for 165 s
> after the last bar it did receive_, which is what the monotonic watchdog
> measures.

**Re-measure** — open the deployed site at 390, take the network away, and time
the word. Five seconds of sampling; 165 s of waiting.

**Owner: Story 4.7**, which owns the overview's degraded set and has the four
alternatives priced in its own file — today's 165 s, a shorter browser-side
threshold, retries-failing-for-N, or the socket closing. The **person's** half
is owed under an owner and a condition: the owner, the next session they are
awake for with a phone to hand.

## The overview's closes lookup takes a session and ignores it, so the aggregate reads the LATEST closes whatever instant it is asked about

**Added 2026-09-26 (Task 4.2.4), the moment the production lookup was written
and not before.** Task 4.2.3 built `buildMarketOverview` with a
`closesAsOf: (session: MarketDate) => …` parameter and supplied no
implementation; while there was no implementation there was no claim to guard.
There is one now, in `apps/backend/src/last-closes-cache.ts`, and it is a claim
about a **mechanism** — so it owes something mechanical, which is what this
entry is instead of.

**What the shape says and what the code does.** `market-overview.ts` converts
its `asOf` to a market date with `marketDateAt` and passes it to the lookup —
_the replay seam, in one line_, in its own words. The cache takes that argument,
compares it against the session it last loaded **for**, and returns the closes
it holds. Those closes are `readLastCloses("1d")`'s answer: **the latest daily
bar per security in the store**, with no `observed_at` bound at all.

**Correct live, and future information under a replay.** During a session the
latest stored close _is_ the close as of today, so the two answers coincide and
nothing on any screen is wrong. Replaying 2026-03-04 would measure every proxy's
change against **September's** close — a well-formed, correctly-coloured,
completely fictional number, which is the failure class this repository keeps
naming: not a crash, not a blank, a plausible figure.

**Why the parameter exists anyway.** ADR 0015's gap 4 — _the temporal seam holds
only while no unplugged handle is exported_ — and invariant 4's requirement that
temporal isolation be structural. The question is asked in the shape Epic 13
needs so that its plugin changes **one implementation** rather than hunting a
call site with no way to ask. `market-overview.ts`'s own note says so and names
the plugin's author directly.

**What is mechanical, and what it cannot see.** `pnpm invariants` holds
`one-producer-of-the-overview-aggregate` — the aggregate has **at most one**
call site in shipped backend code — so there is exactly one place a replay clock
has to reach, and a second one fails the build. That is the half that can be
checked. What nothing can check is that the lookup **honours** the session it is
given: an implementation that ignores its argument and one that respects it are
indistinguishable to every test in this repository, because there is no replay
to run them under.

**Re-measure** —
`grep -n "session" apps/backend/src/last-closes-cache.ts`. The lookup honours
its argument the day `readLastCloses` grows an `asOf` bound and that bound is
passed; until then the function's body uses `session` only to decide **when to
refresh**, never **what to return**, and this entry stands.

**Owner: Epic 13's temporal plugin**, by condition rather than by story number:
**the first caller of `closesAsOf` whose `asOf` is not the wall clock.**

### And the same absent bound has a second consequence, today rather than under a replay

**Added 2026-09-26 after review, in the same entry because it is the same
missing `observed_at`.** The cache records `loadedFor` — the session it was
**asked about** — against whatever the unbounded read returned. So a refresh
running **after midnight ET and before the nightly backfill** reads yesterday's
closes, stamps today's date on them, and can never fire again that day, because
`session !== loadedFor` is false for the rest of it. Every proxy's change is
then measured across **two** sessions: a well-formed, correctly-coloured, wrong
number.

**Not repaired, and the reason is that the correct condition needs a fact
nothing here asserts.** It is _the newest close we hold is older than the newest
close that should exist_, and the right-hand side is the backfill's timing — the
store holds the **previous** session during a live session and today's after the
nightly run. Every cheaper condition becomes a poll: retrying whenever a read
did not advance is one 518-row query a minute for the whole of every weekend,
because a Sunday has no new close to find.

**What was done instead is to make the window observable.** A refresh whose
newest session did not move is logged by name —
`last closes refreshed and the newest session did not move` — so the state is
visible in production rather than inferred from a wrong percentage.

**Corrected 2026-09-26 at Story 4.2's close — the trigger below could not fire
in the case it was written for, and the instrument has two holes.** Found by the
coherence review, not by running anything.

**The trigger was wrong.** It read _the first deployment where
`GET /diagnostics/freshness` reports the store a session behind **after 09:30
ET**, which is … the only circumstance in which this window is reachable._ It is
not. `backfill.yml` runs at **21:00 UTC (17:00 ET, before midnight ET)** and
again at **08:00 UTC (04:00 ET)**. The window opens when the **evening** run
fails and a refresh happens before the catch-up repairs the store — and the
04:00 ET run then succeeds, so freshness is **clean** at 09:30 while the cache
holds a two-session-old denominator for the rest of the day. As written the
trigger fires only when **both** runs fail, which is strictly narrower than the
defect.

**The instrument has two holes, and the second is the one that makes the
re-measure misleading.**

- **A restart inside the window is silent for a whole session.** The warning is
  suppressed on the first load (`loadedFor !== undefined`), so a deploy at
  01:00 ET after a failed evening backfill loads D−2 closes, stamps D, never
  warns, never refreshes again that day, and leaves freshness clean after 04:00.
- **It fires harmlessly twice a week.** `newest === newestHeld` is true every
  weekend and every holiday — the first connect on a Sunday asks for Sunday and
  the read returns Friday's closes unchanged. So _has it ever fired_ is not the
  question the log can answer. **That is the same Sunday asymmetry the code cites
  as its reason for refusing a polling condition**, and the warning has the
  identical property.

**And one divergence this entry did not name.** `readLastCloses` now has **two
readers with different freshness**: `GET /securities` reads it **per request**,
while the aggregate reads a 60 s-backoff cache refreshed on a date comparison. In
the window above the universe table's SPY change is right and the strip's is
wrong, from one fact through two paths. Not on one screen today — **it will be
when Story 4.4's breadth counts 518 securities off the cache.**

**Re-measure** —
`grep -n "the newest session did not move" apps/backend/src/last-closes-cache.ts`
for the instrument. **Do not read the deployed log for whether it has fired**:
it fires every weekend. Read it for a firing on a **weekday between 00:00 and
09:30 ET**, which is the only signal that means anything, and remember a restart
inside the window produces none.

**Reversal trigger, as a condition — restated:** the first deployment where the
**evening** backfill run fails, or `GET /diagnostics/freshness` reports the store
a session behind **at any hour between 00:00 and 09:30 ET**. Both are evidence
the window is open; neither requires the catch-up run to have failed as well.

## ~~The focus ring is clipped by exactly `--focus-width + --focus-offset` at both sticky edges, on every route~~ — DISCHARGED 2026-10-08

**Added 2026-09-26 (Task 4.2.5's verification, transcribed here by Task 4.2.8).
Not this story's to repair — it is a `base.css` fact affecting every screen.**

> **Discharged 2026-10-08 by Task 4.6.1, and kept rather than deleted because
> three of its four findings are what the repair was built from.** The entry was
> **right about the mechanism and short by one pixel about the quantity.** What
> was found on measuring it:
>
> 1. **There were TWO sites and this entry named one.** `base.css`'s two
>    declarations, and `UniverseTable`'s `jumpToBand`, which subtracted the
>    chrome exactly and then focused — the same deficit by the mechanism
>    `scroll-padding` cannot reach, and the flow that carries `Collapse all`,
>    _the real skip link_. The entry that records `scrollTo`'s immunity to
>    `scroll-padding` is **three entries up this file** and nobody connected
>    them. The subtraction now has one home, `stickyChromeClearance()`.
> 1. **The deficit is 5 px and only 4 of them are the ring's.** Measured at
>    three reservations (chrome + 0, + 1, + 2 px) × four viewports × both
>    directions: Chromium lands a focus target **one whole pixel inside its own
>    `scroll-padding` edge**, exactly and linearly, with every box edge and both
>    chrome edges reading integers. So the cure named here —
>    `calc(chrome + --focus-width + --focus-offset)` — leaves one pixel of a
>    two-pixel outline behind the chrome, which is half the ring's thickness
>    along the edge it is clipped on. The shipped reservation has a third term,
>    `--scroll-overshoot`, with that measurement beside it in `tokens.css`. The
>    `top=56` against `57` recorded below is that pixel.
> 1. **The re-measure's own warning was correct and load-bearing**: a forward
>    walk alone is green against a broken `scroll-padding-bottom`, because
>    sequential focus navigation brings a target to the nearest edge. Both
>    directions at 1440, **1024** (added — the footer's wrap state there was not
>    in the record), 768 and 390 are now
>    `e2e/specs/overview-focus-ring.spec.ts`, which reads the tolerance from
>    `:root` and collects every offender rather than failing on the first.
> 1. **And this entry was invisible to the spec that walked for it, which is
>    the part worth carrying forward.** `search-keyboard.spec.ts` compared the
>    **border box** against the chrome's edge — the same quantity the
>    declaration reserved — so the check and the defect agreed with each other.
>    Reproduced before repairing: that predicate is **green at -4.00 px of ring
>    clearance** at all four widths, transcript `8 passed (6.8s)`. A check
>    written against the thing being reserved cannot see a reservation that is
>    short.
>
> Mechanised as `one-subtraction-for-the-sticky-chrome` in `pnpm invariants`,
> with `pnpm break the-top-reservation-forgets-the-ring` and
> `pnpm break the-bottom-reservation-is-a-typed-length`. **What remains
> un-mechanised is the figure**: the clearances are a browser's, so
> `overview-focus-ring.spec.ts` is the only thing that can read them, and its
> `0.00` worst case at every width is a Chromium-at-`dpr: 1` measurement rather
> than a law. **Re-measure:** run that spec; a clearance of `+1` everywhere
> means an engine that does not overshoot and `--scroll-overshoot` should go.

`scroll-padding-top` and `scroll-padding-bottom` read the published chrome
heights **exactly** — 57/33 at 1440, 57/53 at 768, **94/73 at 390** — with no
slack, while `--focus-width: 2px` and `--focus-offset: 2px` put the ring **4 px
outside the border box**. So any region the browser scrolls flush against a
sticky edge has its ring clipped by the chrome or by the status bar.

Measured on `/` during the 4.2.5 walk: `Sector performance` at 768 landed at
`top=56` against a masthead bottom of 57 — **5 px of ring behind the chrome**;
`Movers` at 390 the same; `Market topology` at 390 landed at `bottom=708`
against a footer top of 707. `Market proxies` is unaffected at every width,
being the first region in `main`.

**The 2026-09-11 repair works and is under-provisioned by exactly the ring's own
geometry.** Those stops were whole-element occlusions before it and are a ring
edge now. The cure is one line —
`calc(var(--sticky-chrome-height, 0px) + var(--focus-width) + var(--focus-offset))`
— and it belongs beside `CLAUDE.md`'s sticky-edge record with its own
`pnpm break`.

**Nothing below `pnpm e2e` can see it**: jsdom computes no layout, axe reads
zero violations throughout, and `search-keyboard.spec.ts` asserts that no _stop_
lands behind the chrome, which is true.

**Re-measure:** a Tab **and a Shift+Tab** walk of `/` at 1440, 768 and 390,
reading each focused element's box against `--sticky-chrome-height` and
`--sticky-footer-height`. **The reverse walk is the one that finds it**; a
forward walk alone does not.

**Owner: its own task, on the story that next touches `base.css`'s scroll
padding** — a condition rather than a story number.

## ~~`AppHeader`'s descriptor renders at 11px/16px against a declared 9px/1, and the 201 px measurement that decided what wraps at 390 was taken against it~~ — DISCHARGED 2026-10-11, and it became a `pnpm invariants` check

**Discharged by Task 4.7.8**, which is the shape `CLAUDE.md` asks for: an entry
that can be made mechanical should be. Three things happened.

1. **The rule spells its properties.** `.descriptor` no longer composes
   anything; it states `font-size`, `line-height`, `letter-spacing` and
   `text-transform` itself, and renders at **9px/9px** with the micro tracking
   (measured in Chromium at all four widths).
2. **The 201 px was re-measured and the argument re-stated.** The descriptor is
   **164.13 px** at 1440 and the identity block **198.13 px**, against 201 and
   235 — the old reading was 36.5 px wide. The wrap decision **survives**, and
   it was re-measured rather than re-argued: with the breakpoint disabled, the
   un-wrapped 390 row over-subscribes its 342 px content box by 24 px before
   `.nav` gets a pixel, and `.nav` measures **0 px** with **0 px of the first
   tab visible**. The figures and the counterfactual are in
   `AppHeader.module.css`'s own breakpoint comment.
3. **`pnpm invariants` now refuses the shape** —
   `a-compose-never-carries-an-override`, with the break
   `a-compose-carries-an-override`. It walks every `.module.css` under
   `apps/frontend/src`, resolves each `composes:` target transitively, and
   fails when a composing rule re-declares a property its target declares. It
   allows exactly one overlap: a class composed from **earlier in the same
   file**, where the order is readable (`MarketProxyStrip.sentence`). **It
   found two more live instances on the way in** — `BreadthLedger.tick` and
   `RankedList.ladderTick` each asked for `--letter-spacing-micro` (0.88 px)
   and rendered at `--letter-spacing-tight` (−0.11 px measured), because
   `type.module.css` lands later. Both are repaired by **deleting the
   declaration rather than honouring it**: photographed at 1440, the micro
   tracking makes the sector ladder read `- 2%`, and `dataCell`'s backed-off
   tracking is right for a figure — so those two regions are pixel-identical
   after the repair. What the check does **not** see is a longhand under a
   composed shorthand.

**What it does not prove is what every grep here does not prove**: it compares
property names, so a composed value re-expressed under a different property is
invisible, and nothing anywhere still asserts a rendered font size.

The entry as it stood is kept below, because it is the evidence.

**Added 2026-09-26 (Task 4.2.6, transcribed here by Task 4.2.8). Shipping
today, on every route.** Found by sweeping all 37 CSS modules for the
`composes`-cascade shape the proxy strip hit, and **proven from the built bundle
rather than argued**:

```text
apps/frontend/src/components/AppHeader/AppHeader.module.css:91
  .descriptor { composes: microLabel from "../../styles/type.module.css";
                line-height: 1; font-size: 9px; }

dist/assets/index-*.css
  offset  4759  ._descriptor_…{color:…;margin:0;font-size:9px;line-height:1}
  offset 42523  ._microLabel_…{font-size:var(--font-size-micro);line-height:var(--line-height-micro);…}
```

Equal specificity, `microLabel` later in the sheet, so **`microLabel` wins** —
`composes` concatenates class names and does **not** cascade, so a declaration
written under it loses to the composed stylesheet's own.

**Why it matters beyond a font size.** This is the element
`AppHeader.module.css`'s own comment calls _"the longest string in the chrome —
201px at 1440"_, in the argument that decided **what wraps at 390**. That
measurement was taken against an element rendering larger than its stylesheet
says, so the wrap decision rests on a figure whose provenance is now in doubt.

**Nothing asserts a font size anywhere in this product**, and no test, axe run
or screenshot comparison of the existing states can see it — the strip's version
of this defect was invisible for a day for the same reason, and only became
visible when a rule that had only ever held digits was given a **word**.

**Re-measure:** `pnpm build`, then read `dist/assets/index-*.css` for
`_descriptor_` and `_microLabel_` and compare their offsets — the later one
wins. Or measure `.descriptor`'s computed `font-size` in a browser against the
9px the source declares.

**Owner: its own task** — it is a chrome change on every route, and the 201 px
re-measure travels with it. **That task was 4.7.8, 2026-10-11; see the
discharge above.**

## `security-gap-fill.spec.ts`'s `the chart is never blanked or covered while the gap is filled` fails on `main` about one time in eight, and nothing records it

**Added 2026-09-26 (measured by Task 4.2.6, transcribed here by Task 4.2.8).**
`e2e/specs/security-gap-fill.spec.ts:165` — the test is named here as well as
numbered, because a line number rots and this entry has to survive an edit above
it.

**14 failures in 120 executions of that test on `main` (≈12%)**, established
while proving that Task 4.2.6 had **not** regressed it: three consecutive runs
on one unchanged checkout gave `48 passed`, then 5, 5 and 3 failures, and the
branch commit that contains **no code at all** — one line of Markdown — failed
2 of 12.

The assertion is
`expect(panels.filter((count) => count > 0)).toHaveLength(0)` — **no pending
panel appears while the refill runs** — which is Story 3.9's promise that _a
refill is quiet_, against ADR 0028's measured **160 ms** cover threshold.
**Neither number is a tuning knob and neither may be relaxed to make this
green.**

**The mechanism is a hypothesis, not a measurement**, and is recorded as such:
the failing page's snapshot contains the **full 518-row universe table**,
because `/securities/:symbol` renders the Explorer shell — and this document
already records that every cold load of that route spends one main-thread task
of **50–76 ms**, that it is the table rather than the chart, and that it is
**Epic 14's by name**. A 160 ms threshold sitting on top of a documented
50–76 ms task that lands at a variable moment is a plausible source of a ~12%
flake. **Nobody has measured where the 160 ms actually goes.**

> **Amended 2026-10-09 by Task 4.8.8 — the hypothesis now rests on a TASK
> nobody can observe, which makes it weaker rather than wrong.** The unit moved:
> on 40 interleaved cold loads of `/securities` the cost is **one frame over the
> line on 10 of 10 loads, 62.8–77.4 ms** (script 26–31, style/layout/paint
> 34–38), and the `longtask` channel reports **nothing** where 2026-09-22 read
> 50–56 ms on 7 of 10. So _a documented 50–76 ms **task** that lands at a
> variable moment_ describes something no instrument currently sees, and a
> 34–38 ms render half spread across a frame is a different arrival profile
> against a 160 ms threshold than a single task is. **The breach is unchanged;
> the mechanism this entry proposes for the flake is now one step further from
> being measured.** Whoever takes the re-measure above must use **all three**
> channels and prove each with a plant, or the arm that reports zero will look
> proved. **Owner unchanged, and the figure is handed to Task 4.8.9**, which
> characterises this story's flakes on a settled machine.

> **Amended 2026-10-10 by Task 4.8.9 — MEASURED, and the mechanism this entry
> proposes is not the mechanism. The assertion named above cannot see the thing
> it is believed to watch for.** Characterised at n = 96 on one checkout, with a
> wait loop holding the load ratio under 0.75 before every arm: **1 / 24 at
> `--workers=1` (4.2%)** against **12 / 48 at `--workers=4` (25.0%, Wilson 95%
> CI 13.6–39.6%)** — four workers being Playwright's own default on 8 cores and
> therefore the condition the suite runs in. **The flake is real and
> load-dependent at a 6× rate.**
>
> **Three structural findings, and together they retire the 160 ms hypothesis
> rather than weakening it further.** (1) **`Fetching` exists nowhere in the
> product** — `grep -rn "Fetching" apps/frontend/src apps/backend/src
packages/shared/src`, excluding tests and stories, exits 1. (2) **ADR 0028's
> cover has no text**: `ChartPending` is, in full,
> `<div aria-hidden="true" className={styles.pending} />`, so `getByText()`
> cannot see it, and `BarSeriesPanel`'s other pending state says
> **`Reading the series…`**, matching neither alternative. (3) **What the
> predicate does match is the Explorer shell's own first load, and there are
> exactly two of them**, which is why all 13 failures read `Received array: [2]`
> and never `[1]` or `[3]` — measured verbatim against the running pair at
> t = 150–200 ms: `p "Loading securities. Anything typed is kept and will match
as soon as they arrive."` (`SecuritySearch`) and `p "Loading the tracked
universe…"` (`UniverseTable`).
>
> **So the test fails when `GET /securities` has not finished arriving by the
> time the sampling loop opens.** This entry named the right culprit — _it is
> the table rather than the chart_ — through the wrong route: not a main-thread
> task delaying the refill past a threshold, but the table's **own** pending
> sentence being counted by an assertion written about the chart's. Nothing
> about ADR 0028's 160 ms, Story 3.9's _a refill is quiet_, or the cold-load
> frame is implicated, and **the owner clause below is discharged by that
> rather than satisfied by it**: there is no 160 ms to account for here.
>
> **And 13 of 13 failures are line 219, 0 of 13 line 220** — where the spec's
> own comment states the 14/120 were _"every one of them the final assertion —
> the line never grew within the window"_, the basis on which `f2463d3` (Task
> 4.3.8) doubled the sampling loop to 30 s. Either the mode moved when the
> window doubled, which is the generous reading and means the raise worked, or
> the comment was wrong when written. **What is certain is that the rate did
> not fall**: 12% published, 25% measured after the raise under the suite's own
> worker count.
>
> **The repair is a separate decision and was deliberately not taken.** It is
> small and it is somebody's to own: the predicate is wrong about its subject.

**Re-measure:**
`pnpm e2e security-gap-fill.spec.ts -g "never blanked" --repeat-each=24
--workers=4`, with the load ratio under 0.75 before the arm, counting failures
**per execution** and **reading the line number of each failure**. n = 24 at
4 workers separates 25% from 4% and **cannot** separate 4% from 17%; a
`--repeat-each=6` is worthless at any rate in this range.

**Owner: a condition rather than a story number — the first task that touches
this spec's predicate.** The old clause, _the first task that measures where
the security page's refill spends its 160 ms_, is retired: Task 4.8.9 measured
that this flake does not go through the refill at all. **Epic 14 still owes the
cold-load frame**, which is its own entry.

> **REPAIRED 2026-10-10 by Task 4.8.13 — and the assertion then found a real
> cover, which is the part worth reading.** The owner clause above fired and is
> discharged.
>
> **What it now counts.** `covers()` in the spec counts two things by identity
> and nothing by text: `ChartPending` by the CSS-module class it owns
> (`[class*="_pending_"]`, which is **one** class in the whole built
> stylesheet, `_pending_xij4y_17`, and is rendered by both plots), and
> `BarSeriesPanel`'s `Reading the series…` — the second because `seen` cannot
> see a panel **replaced** rather than covered: `priceLine` returns the longest
> path on the page, so with the plot gone it returns a chrome icon's `d`,
> non-empty and changed, which breaks the loop and **passes**. The window was
> deliberately **not** widened.
>
> **The old predicate would have passed on the defect it exists to catch.**
> Proved rather than argued, with a throwaway spec that delayed every
> `GET /market-data/bars` by 3 s and pressed `1M`, i.e. produced ADR 0028's
> cover on purpose, verbatim:
>
> ```text
> PLANT — repaired predicate counted 2; the old text predicate counted 0
> ```
>
> `2`, because both plots draw the cover. So the broken predicate was not only
> failing wrongly 25% of the time; against a page that genuinely **was**
> covered it read zero.
>
> **The rate, at four workers, pooled over three takes differing only in what
> the failure PRINTS: 8 / 144 = 5.6% (Wilson 95% CI 2.8–10.6%)**, against
> 12 / 48 = 25.0% (CI 13.6–39.6%) before. **The two intervals do not overlap.**
> At `--workers=1`: **0 / 24 (CI 0–13.8%)**. Load either side of every arm,
> ratio under 0.75 before each; the machine ran 5.0–5.9 before and 11.2–13.2
> after, which is the browser suite being its own plant.
>
> **And the 5.6% residual is a DIFFERENT finding from the 25%: it is a real
> cover, and it is a PRODUCT defect rather than an instrument one.** Every
> failure, identically:
>
> ```text
> Error: a cover was drawn over a plot during a refill nobody asked for
>     + Array [
>     +   "sample 0: ChartPending over Price",
>     +   "sample 0: ChartPending over Volume",
>     + ]
> ```
>
> **`sample 0`, both plots, never a later sample, and 0 of 24 at one worker.**
> The page has already drawn the short series — `before` is non-empty and the
> spoken sentence carries the short count — so the only request that can be in
> flight when the loop opens is the **refill**, and ADR 0028's 160 ms cover is
> being drawn over it. That is precisely what this test exists to forbid:
> _nobody asked for the refill, so it must not look like a wait_ — a socket
> that blinked 38 times in 4h 36m on 2026-09-22 must not pulse a panel over the
> chart 38 times. **It is reachable in production**: any refill whose answer
> takes over 160 ms draws it, and the suite's four workers are only one way of
> making an answer slow.
>
> **Routed to the developer, not repaired here** — Task 4.8.13's brief permits
> no product code. What is unknown is whether the refill path is marked
> `loading` in the state machine at all, or whether a second request
> (`withLiveEdge`'s, the resume's) is what `usePendingPanel` is seeing;
> `held-series.ts` and `use-pending-panel.ts` are where that is decided.
> **Neither ADR 0028's 160 ms nor the sampling window may be relaxed to make
> this green.**
>
> **Re-measure:** `pnpm e2e security-gap-fill.spec.ts --repeat-each=48
--workers=4`, load ratio under 0.75 before the arm, counting failures per
> **execution** and reading the **sample index** in each failure. A failure at
> `sample 0` is this defect; a failure at a later sample is a new one; a
> failure naming `Reading the series…` is the panel being replaced rather than
> covered. **n = 48 at four workers separates 25% from 5.6% and cannot separate
> 5.6% from 0%.**
>
> **Owner: the first task that may change `apps/frontend/src/market/` or
> `use-pending-panel.ts`.**

## `security-feed-degraded.spec.ts`'s `killing the feed leaves the page exactly as it was` compares a live page against a baseline taken before the kill

**Added 2026-09-26 (diagnosed by Task 4.2.7, transcribed here by Task 4.2.8).
The same class as the entry above and it is worth naming as a class: a
byte-identical-text assertion over a page that is still settling.**

`e2e/specs/security-feed-degraded.spec.ts:141` captures `main`'s whole text —
`const before = await main.innerText()` — and after `feed.drop()` asserts
`expect(after).toBe(before)`. That is criterion 3 and it is the right assertion:
§36's hardest promise is that a degradation changes **nothing** outside the
chrome. What makes it flaky is that the baseline is a **snapshot of a page that
has more than one thing in flight**: any sentence still resolving at that
instant — a pending panel, a live region being filled, a figure arriving from a
request the spec did not serve — is baked into `before` and cannot survive into
`after`, and the test then fails on the page having _finished loading_ rather
than on the outage having changed anything.

**The spec already carries one repair of exactly this shape and it is not
general.** A comment above the capture records that waiting only for the
chrome's `live` word let a `before` miss a figure the `after` had, so the spec
now waits for the snapshot's price to be on the page first. That fixed the one
surface somebody thought of. The class is _everything else that is still
arriving_, and the landing route is about to make the class bigger: `/` now has
an aggregate, a strip, a source note and six deferrals settling together.

~~**Not repaired here**, because the repair is a decision rather than a patch —
either the assertion narrows to the surfaces the outage could plausibly reach
(and stops being criterion 3's whole-page claim), or the page is driven to a
quiescent state that nothing currently defines.~~

> **REPAIR ATTEMPTED 2026-10-07 by Task 4.3.8 — and it is REASONED RATHER THAN
> PROVEN, which is stated first because the opposite claim would be the more
> comfortable one.** The second option was taken: the page is now driven to a
> quiescent state, and the state is DEFINED. The definition
> is deliberately not a list of things to wait for — it is **_the text stopped
> changing_**: `settledText()` reads `main`, reads it again, and accepts the
> value only when two consecutive reads agree. A page with anything still
> arriving fails that and is polled again; a quiet page passes on the second
> read.
>
> **Criterion 3 is not narrowed.** The assertion is still `after === before` over
> the whole of `main`, which is §36's hardest promise and the reason the first
> option was refused — narrowing it would have traded a flaky true claim for a
> reliable weaker one.
>
> **What forced the repair was the fourth sighting, and it broke `main` rather
> than a branch**: `verify` failed on the merge of PR #506 and **`deploy` was
> skipped**, so the flake stopped being noise and started gating releases. The
> sentence that did it was the chart's `A newer answer is on its way.` — **a bar
> series request the spec never served and had no reason to name**, which is
> precisely why the previous repair (wait for the snapshot's price) was
> insufficient: it fixed the one surface somebody thought of, and this entry
> said so at the time.
>
> **The lesson worth keeping is about the shape of the first repair.** Waiting
> for a _specific_ thing to appear is a fix for one instance of the class;
> waiting for _change to stop_ is a fix for the class. The first reads as more
> precise and is strictly weaker.
>
> **What was actually established, and what was not.** The repaired spec ran
> **24/24 green** on the target test and **six full-file runs of 54 executions
> each**, with one failure whose test was not captured. Then the helper was
> **deliberately broken** — made to return the first read instead of requiring
> two to agree — and it **also passed 24/24**. So the break did not go red, and
> **this machine cannot tell the repair from a quiet afternoon**: every one of
> the four sightings was under load, which is CI's ordinary state and a
> developer's rarest. `CLAUDE.md`'s rule applies to this entry's own repair — _a
> break that does not go red is not evidence the check works_ — and here the
> break demonstrably landed, so what it proves is that **the condition does not
> occur on an idle machine**, not that the repair is sound.
>
> **Why it was shipped anyway, argued rather than assumed:** waiting for _change
> to stop_ strictly dominates waiting for _one string to appear_ — it cannot
> admit a baseline the old code would have rejected, and it rejects baselines the
> old code accepted. It cannot make the flake more likely. **The proving ground
> is CI under load, and the next full run on `main` is the measurement.** If it
> fails there again, this entry is wrong and the first option — narrowing
> criterion 3 — is what remains.
>
> **Still true, and the reason this entry is amended rather than deleted**: a
> green run of this spec certifies that the page did not change across an
> outage, **not** that it had finished arriving before the baseline — those are
> now the same thing only because `settledText` makes them so, and that helper is
> the single point where it could regress.

**Seen a THIRD time on 2026-09-27**, on CI, against a branch whose entire diff
was comment lines and planning Markdown — filtering the one source file's diff to
non-comment lines returned nothing, so the runtime tree was behaviourally
identical to `main`. It passed on a re-run of the same commit with no change.
**The baseline that failed contained `A newer answer is on its way`**, which is a
pending state: direct confirmation of the mechanism above rather than a
restatement of it. Cost: one round trip and a re-run the operator had to
authorise. **Three sightings, all three under load, none reproduced on an idle
machine** — which is the pattern the re-measure below is written to catch, and it
now has a fourth data point saying the load correlation is not a coincidence.

**Re-measure:** `pnpm e2e e2e/specs/security-feed-degraded.spec.ts
--repeat-each=6`, four times on one settled checkout, counting failures **per
execution**. Run it on a **loaded** machine as well as an idle one: all four
occasions this was seen were under load, which is CI's ordinary state and a
developer's rarest. **To prove the repair rather than the weather, break
`settledText` first** — return the first read instead of requiring two to agree —
and confirm the flake comes back under load. A repair to a 12% flake that is only
ever observed passing has not been distinguished from a quiet afternoon.

**Owner: the same condition as the entry above** — the first task that measures
where a degraded page's remaining work goes, taken once for both.

## Every open tab on every route now re-renders up to sixteen times a minute, and only `/` has an owner

**Added 2026-09-26 at Story 4.2's close, by the coherence review.** Not a defect
in itself — the decision is recorded and its error direction is the safe one —
but the consequence is unmeasured on four of the five routes and unowned on all
four.

> **COUNTED 2026-10-09 by Task 4.8.2, on all five routes, against the real
> gateway. The heading's figure is right for three routes and half of it for
> the other two.** Renders per **applied batch**: **2** on `/`, `/securities`
> and `/securities/:symbol`; **1** on `/investigations`, `/replay` and the
> not-found route, which the gateway sends no `bars` frame at all because
> `scopedTo` returns `undefined` for an empty subscription. At the real
> cadence — 6.8–16.1 applied batches a minute, `LIVE-DATA.md` §9.5/§10.2 —
> that is **13.6–32.2** whole-tree renders a minute on the three subscribing
> routes and **6.8–16.1** on the three placeholders. The sentence below is
> wrong twice and is corrected in place. **What is NOT discharged is the
> timing**: this was a count, and the `Re-measure:` line below asks for a
> script cost. Tasks 4.8.3 and 4.8.5 own that.

`useLiveFeed` is called in `App`, so **every** route holds the live feed. The
overview frame's `overview` field is compared in `sameLiveFeedView` **by
identity**, and the decoder builds a new object per frame — and `computedAt`
moves on every rebuild, so two consecutive aggregates are never byte-identical
and the gate **cannot** collapse them by construction. That was accepted
deliberately: a deep comparison would have to be told to ignore part of the
answer, and over-eager renders are the safe direction against the silent miss
`sameLiveFeedView`'s own comment records.

~~**The consequence: a security page subscribed to one symbol went from about
one whole-tree render a minute to up to sixteen.**~~ — **WRONG TWICE, measured
2026-10-09 by Task 4.8.2.** A security page subscribes to **all 518**, not one:
`SecurityExplorer`'s `liveSymbols` adds every security in the loaded universe
because `UniverseTable` renders on both of its routes, and the `subscribe`
message was read with the shipped decoder at the gateway's end — **1 then 518**
on both `/securities` and `/securities/:symbol`, against **25** on `/` and
**0** on the three placeholders. So that page already received a `bars` frame
per applied batch **before** Story 4.2, and the aggregate added **one more
render per batch rather than fifteen**: 1 → **2**, measured over four real
batches from the real gateway. And _one a minute_ was the **fixture's** cadence
(`createFixtureStream`'s `tickEveryMs = 60_000`), not the feed's. The honest
sentence is **6.8–16.1 → 13.6–32.2 whole-tree renders a minute**. That is still
the same category as the 40 ms-every-30-s health-poll re-render Task 3.6.5
found and repaired with two memo boundaries — `PRODUCT_SPEC.md` §28's
**routine** word, not the once-per-visit cold load Epic 14 owns.

**And the two frames of a batch are TWO tasks, so the second render is not
avoided by browser batching.** A 60 ms block planted in a listener on every
market-stream frame produced **two `longtask` entries of 60 ms** and one
`long-animation-frame` of 122–130.7 ms: `longtask` is per task, LoAF spans
every task in one rendering frame, so a verdict read off LoAF alone says _one
120 ms task_ and is wrong. Whether React coalesces the two `setView` calls into
one commit is decided by the **inter-frame gap** — 0.5 ms commits once, ≥4.4 ms
commits twice — and the real gateway's gap is **4.4–8.4 ms on `/`** (a 1.8 KiB
`bars` frame) and **23.7–33.1 ms on `/securities/:symbol`** (58–59 KiB).

~~**Story 4.8 owns the per-tick cost of `/`. Nothing owns `/securities`,
`/securities/:symbol`, `/investigations` or `/replay`**, and the last two are
placeholders today, which is exactly why this will be discovered late.~~ —
**false since 2026-09-27**, when Story 4.8's scope was widened to all five
routes, and discharged for the **count** on 2026-10-09. The placeholder routes
were measured and deliberately **not repaired** (the owner's Gate 1 decision):
the repair is a second notification channel reachable from below `App`, within
a hair of ADR 0023's recorded reversal trigger, and on those three routes the
whole-tree render changed `<main>`'s text **by not one byte** in 10 windows
each — so the waste is real and its size is a timing nobody has taken yet.

~~The byte cost is not the issue and is recorded for completeness: 431 bytes
measured × ~16 a minute ≈ **6.9 KiB/min per attached browser**, about 12% on top
of a 518-subscribed client and roughly **3× the inbound bytes of a one-symbol
security page**.~~ — **every figure in that sentence is wrong, re-taken
2026-10-09 by Tasks 4.8.3 and 4.8.4.** The `431 bytes` is the **four-proxy**
frame of 2026-09-26 (ADR 0038's verbatim record, which now carries a dated
amendment saying so); the frame has since gained eleven sectors, breadth and ten
mover rows. Measured off the wire: **928 B** in CI's shape (**corrected 2026-10-10 by
Task 4.7.2: FOUR `unknown` proxy figures and eleven `unknown` sectors, not
518 — the 518 and the 503 are the POPULATION breadth and movers count over,
carried as `tracked`, and `overview-frame-sections.spec.ts` asserts `figures`
holds exactly four. 518 unknown figures would be roughly 21 KB; the CI-shaped
aggregate built from the shipped types is 841 B against the 928 recorded off
the real gateway**),
**2,042 B** with 518 closes held and nothing observed, **3,142 B** with all 518
observed on the session basis, and **4,078 B** on the **observed** basis, which
is the ceiling — corroborated at **3,990–4,002 B** by a frame built in a browser
with the shipped encoder and the shipped **unrounded** percentage. So:

- **27.1 KiB/min** at the measured midday floor of 6.8 batches a minute and
  **64.1 KiB/min** at the close's 16.1, per attached browser — four to nine
  times the withdrawn figure.
- **6.9% on top of a 518-subscribed client**, not 12%. That client's `bars`
  frame is **58,187–59,475 B per batch** (Task 4.8.2), and the 12% was computed
  against `56.9 KiB` **a minute** — the fixture's one-batch-a-minute cadence,
  which is premise 2 of this story's Gate 1 appearing inside an arithmetic.
- **The one-symbol comparison has no subject.** `/securities/:symbol`
  subscribes to all 518 (Task 4.8.2, read off the `subscribe` message), so no
  page in this product receives one symbol's bars. The comparison that does
  exist is on `/`: at ~25 subscribed the `bars` frame is **~3,000 B**, so the
  aggregate is **1.4× the `bars` frame beside it** and **the larger half of
  what the route receives** — 7.1 KiB a batch, 48–114 KiB a minute.

**Re-measure** — `pnpm instrument:prove` for the harness, then a page on `/`
with the frame's bytes read off the page's own socket wrapper by URL. The
figure moves with the **number of securities heard from in the window**, not
with anything in the code: it is 928 B on CI's store for ever.

**Re-measure** — a production build, `/securities/:symbol` open with the feed
running, and the frame's script cost per tick against §28's 50 ms **routine**
line. Task 3.6.5's instrument is the shape; its figures (46–49 ms a tick before
two memo boundaries, 37–40 ms after) are the comparison.

~~**Owner: a condition rather than a story number — the first story that
measures a per-tick cost on any route other than `/`.** Story 4.8 is the first
candidate and its scope is `/` only, so if it takes this it is widening
deliberately.~~ — **the condition FIRED on 2026-09-27**, twelve days before
anybody read this clause: Story 4.8's scope was widened to all five routes that
day, and the clause went on describing a scope the story had already left.
**Amended 2026-10-09 by Task 4.8.2**, which took the count on all five.

**Owner now: Task 4.8.5** for the per-tick **script** cost on
`/securities/:symbol`, which is the half of this entry a count cannot answer,
and **Task 4.8.3** for the backend leg. The instrument exists and is proved:
`scripts/overview-instrument.mjs`, driven as `pnpm instrument:prove`. The
re-measure above is sound in substance but **its recipe is not** — see entry
14's 2026-10-09 amendment: `MARKET_DATA_PROVIDER=fixture` against
`DATABASE_NAME=marketpulse` writes invented bars into the developer's own store
at 518 a minute. Name a scratch store; `pnpm store:bare` builds one.

## The closes cache's two-session window can now RE-ORDER a ranking, not only skew a percentage

**Added 2026-10-07 by Task 4.3.8 — an amendment in consequence to the closes-lookup
entry above rather than a sibling of it.** The mechanism is unchanged and is
documented there: the overview's `closesAsOf` takes a session and reads the latest
closes whatever instant it is asked about.

**What changed on 2026-09-27 is who reads the result.** When that entry was written,
a stale close skewed **a percentage on one of four proxy cells** — a wrong figure,
visible as a wrong figure, in a strip where each cell stands alone. Story 4.3 feeds
the same lookup to **eleven sectors that are then RANKED against each other**, and a
ranking is a comparison: a close that is one session stale for **one** sector does
not merely make that row's figure wrong, **it moves that row past rows whose figures
are right**. The defect stops being local to a cell and becomes a property of the
list.

**Three consequences worth stating, because none is obvious from the entry above:**

1. **The error is not bounded by the stale row.** A sector displaced by one position
   displaces another in the opposite direction, so one stale close produces **two
   wrong rank positions** and neither row says anything is wrong.
2. **It survives every guard this story shipped.** The permutation assertion
   (`a-figure-lands-on-the-wrong-row`) catches a figure landing on the wrong **row**;
   this is the right figure on the right row, computed from the wrong **basis**.
   `one-home-for-the-live-change` is satisfied — the division happened in the one
   permitted place, with a stale input.
3. **The displayed basis would not disagree.** A `stored` figure carries its session
   and an `observed` one carries the shared basis line, so a reader comparing the
   footer against the row finds them consistent. **The two agree and are both
   derived from the same stale read.**

**Why it is not repaired here**: the repair is the one named in the entry above —
make the lookup honour the session it is handed — and it is the same repair for both
readers. This entry exists so that whoever takes it knows the blast radius is now a
**ranking** rather than a figure, which changes how it should be tested.

**Re-measure:** with the pair running, serve an overview frame whose sectors span a
day boundary — `pnpm store:bare` then a seeded store, or a replay across a session
edge — and compare the rendered order against `rankSectorFigures` run over the same
figures with the correct per-session closes. **The order, not the figures.**

> **Amended 2026-10-08 by Task 4.5.8 — the blast radius is larger at a top-N,
> and NEITHER of this story's two independent instruments can see it.**
>
> At eleven sectors a stale close skews one row's figure and can swap it with
> a neighbour. **At a top-N over 503 one stale close produces TWO wrong
> positions** — a name drawn that should not be there, and a name displaced
> that should be — and the displaced one is simply **absent**, which is the
> failure mode a reader cannot detect by looking, because an absence has no
> row to be wrong in.
>
> **And it is structurally invisible to the checking Story 4.5 built**, which
> is the part worth recording rather than the arithmetic. On the **session**
> basis `overview-movers-ranking.spec.ts` filters `GET /securities` to **the
> session the frame names** — a guard it inherited from the breadth spec for a
> good reason — so **both sides then read the same stale close and agree**. On
> the **observed** basis the producer's closes cache and the route's table are
> two reads of one store, so a divergence is a race rather than a defect an
> instrument can separate.
>
> So this entry is not closed by Story 4.5's independent sources; it is
> **widened** by them. The re-measure above still applies, with the movers
> lists in place of the sector roster.

## Two sectors displaying an identical figure are ordered by a value nobody can see

**Added 2026-10-07 by Task 4.3.8.** The comparator's no-swap rule is keyed on the
**displayed** figure — two moves equal at `PERCENT_DISPLAY_DECIMALS` return `0`, so
the input order survives a stable sort. That is deliberate and it is what stops the
drawn order contradicting the drawn figures.

**The consequence is that the tie is broken by something invisible.** Two sectors
both reading `+0.40%` are ordered by whichever arrived first in `SECTORS`' declared
order, and **a reader comparing the two rows has no information that would explain
why one is above the other.** They are not equal — one is `0.3999999999999999` and
the other `0.40000000000000013` — but the screen says they are.

**This is correct behaviour and the alternative is worse**: ordering by the
undisplayed precision would make the list re-order on a difference no reader can
see, which is the frame-max defect in a different costume. It is recorded because it
is a **claim the screen makes that it cannot support** — adjacency implies an
ordering, and here the ordering is real but unreadable.

**Nothing mechanical can guard it**, because the honest version is the shipped one.
What would change the disposition is a reader asking why two equal figures are
ordered — at which point the answer is either a tie-break the screen _can_ show
(volume, name) or an explicit statement that ties hold their declared order.

**Re-measure:** render two sectors whose moves differ below the second decimal and
confirm they do not swap on a tick — `packages/shared/src/sector-ranking.test.ts`
holds that pair as a fixture with a comment saying it is the rule's own proof.

## Nothing checks that the sector ladder's ratchet has exactly ONE holder, and two holders would draw two scales with every figure still correct

**Added 2026-09-27 by Task 4.3.4.** The bar's stepped ladder — `±1 / ±2 / ±5 / ±10%`,
smallest rung containing all eleven, stepping **outward only within a session** and
reset at the bell — is **state with a session lifetime**, held by exactly one
`createSectorLadderRatchet()` in `apps/backend/src/index.ts`. The arithmetic is pure
in `packages/shared/src/sector-ladder.ts` and holds no `let`; the one mutable
binding is the backend module's.

**A second holder anywhere would produce two rungs**, and because the ratchet only
ever steps **outward** the divergence is **permanent for the session** rather than
self-correcting. Every figure on screen would still be right, every test would
pass, and the only symptom is two bars of different lengths for the same
percentage — which is invisible unless both are on screen at once, and they never
are.

**This is `one-producer-of-the-overview-aggregate`'s shape for a new symbol**, and
it was not made mechanical here because that is a second check and a second break
beyond the task's brief. Today there is one holder beside the one producer, and the
producer's own invariant is what keeps them together: a second aggregate call site
is refused, and a ratchet is only useful beside one.

**Owner: the first change that adds a second stateful holder to the overview
producer** — a breadth ratchet, a movers scale, or anything else with a session
lifetime. At that point the check is worth generalising over _holders_ rather than
writing twice.

**Re-measure:** `grep -rn "createSectorLadderRatchet" apps/backend/src --include=*.ts`
and confirm exactly one call outside the module's own tests.

## No gated machine has ever seen a sector figure, and CI cannot ever see one

**Added 2026-09-27 by Task 4.3.4.** The same shape as Story 4.2's proxy entry and
worth stating separately because the set is eleven rather than four and the
consequences are wider.

**CI's store is 518 securities and zero bars**, so on every gated run all eleven
sector figures are `unknown`, for ever. Which means:

- **`sessionChangePercent` never occurs there.** A stored figure's close-to-close
  move needs a store with closes, so Gate 1's decision 2 — the thing that makes the
  region honest outside a session — is exercised by **unit tests only**.
- **The ladder is `±1` for ever on CI**, because `fitSectorLadder` over eleven
  absent keys has nothing to fit. The ratchet's stepping-outward behaviour and its
  reset at the bell are proved in unit tests and by nothing a browser has run.
- **The comparator's keyed branches are unreached.** The all-eleven-`unknown` case
  is the one combination CI _does_ prove, and it is the one that needs proving
  least: it asserts the declared `SECTORS` order, which is the input order.

**What this does NOT undermine**: the absent-key rule is the branch CI exercises, so
the defect that would place an unheard-from sector among the genuinely flat ones is
the one thing a gated run does cover.

**Owner: Task 4.3.5**, which puts the region on screen and is the first thing that
can produce a keyed figure in a browser — and `LIVE-REHEARSAL.md` for the rest,
because a ranking that is _correct_ and a ranking that _reads_ correctly are
different claims and only a person can take the second.

**Re-measure:** `pnpm store:bare`, then `DATABASE_NAME=marketpulse_bare pnpm dev`,
and read `/`'s overview frame — every sector figure should be `unknown` and
`sectorLadderStep` should be 1.

## The sequenced pair is bounded by measurement and read by nobody

**Added 2026-09-27 by Task 4.3.6.** The sector list's two events — a figure
arriving and a position changing — are separated in **time**: one
`--motion-duration-settle` of stillness, then one of travel. `pnpm invariants`
holds the **mechanism** (`the-settle-is-one-token-twice` — the same token in both
positions, no timer, no `transitionend`, no Web Animations API), and
`overview-sector-order.spec.ts` holds the **outcome** in both motion preferences,
paired.

**What neither can say is whether it reads as two events.** Every measurement
behind the decision bounds the **stimulus** — `LIVE-DATA.md` §7.4's 243 ms p50
intra-minute spread over n=445, the 900 ms decay, the 480 ms gesture inside 60 s
of stillness — and **none of them reads the reading**. A DOM cannot answer it, a
timing cannot, a screenshot cannot, and an agent cannot: it is the epic's fourth
design test, in front of a real session.

**Two further things a green run does not certify here**, both of them
structural rather than neglected:

- **No gated machine has ever seen this list re-order against a real feed.** CI's
  store is 518 securities and zero bars, so every sector figure there is
  `unknown` for ever and no rank exists to change. The browser spec **serves its
  own frames** for exactly that reason, which makes it a proof about the
  treatment and not about the data.
- **A replay cannot stand in for the session.** `replay-bar-source.ts` emits one
  slice per minute across every symbol, so a replay returns _one frame, 0 ms
  spread_ 100% of the time at any speed, and every observation in it shares one
  `startsAt` — the split minute the treatment is designed against is **absent
  from the data structure**. A replay certifies the wiring and never the loop.

**Owner: a person, in front of a live session** — the reversal trigger is a
condition and is phrased as what would be **reported** rather than what would be
measured: _the first sitting in which a person reports the sector region as
flashing or refreshing rather than as facts arriving._ If it fires, **the lever
is the disc, not the motion**, and the anti-lever is named: never slow the
movement down.

**Re-measure:** `pnpm e2e overview-sector-order.spec.ts` for the mechanism, and
`LIVE-REHEARSAL.md`'s next sitting for the reading — with the adjacent-rank gap
distribution per minute, which is Task 4.3.8's and is the number the _whole list
does not re-arrange_ half of the argument actually rests on.

## ~~Nothing forbids a SECOND comparator over a figure's move~~ — discharged 2026-10-08

**Replaced by `pnpm invariants`' `one-comparator-for-the-order-of-a-move`** (Task
4.5.2, three clauses, two `pnpm break` entries) — which is keyed on two moves
either side of one operator rather than on `.sort(`, so none of this entry's
three recorded false starts applies. The argument, the measured populations and
the transcript of `docs/GAPS.md`'s own candidate clause reporting
`45 invariants hold.` against the file the next story would write are in the
check's own comment.

## A second browser-suite flake source, and this one is a test sitting at two-thirds of its own timeout

**Added 2026-09-28 by Task 4.3.7.** `security-gap-fill.spec.ts` has been the known
flake at **~12% per execution** since 2026-09-26. There is a second, and it has a
different mechanism worth naming separately, because the cure is different too.

**`e2e/specs/securities-route.spec.ts:855` — _a query that matches nothing …_ —
failed a full-suite run with `Test timeout of 30000ms exceeded`.** Scoped and
re-run `--repeat-each=6`: **6 passed**, at **19.8 / 19.9 / 19.9 / 20.0 / 11.3 /
11.6 seconds** against a **30 s** ceiling.

**So it is not flaky in the usual sense — it is a test that takes two-thirds of its
timeout when the machine is quiet, and has nothing left when the machine is not.**
Under full-suite load the same work crosses 30 s. That is a headroom problem rather
than a race, and it will get worse every time the suite grows: **the failure arrives
in whichever spec happens to be running when the runner is busiest**, which is why
it reads as random.

**Note the bimodality in the six samples** — four at ~20 s and two at ~11.5 s — which
says the run itself has two paths, and nobody has established which. That is where
a repair would start.

**Why it is not repaired here.** Task 4.3.7 renders no part of that route, and a
timeout ceiling is a suite-wide decision rather than a spec's: raising it hides the
headroom problem, and lowering the work needs somebody who owns that spec's
subject. Attributing it to a change with no mechanism is the failure this file
already warns about twice.

**Owner: the first task that touches `securities-route.spec.ts` or the browser
suite's timeouts** — and, ahead of that, anyone diagnosing a full-suite failure
should check this entry **before** attributing one to their branch. Two known
sources now compound: at ~12% and at a load-dependent ceiling, **a clean full run is
not the common case**, and `CLAUDE.md`'s rule stands — count failures per
**execution**, and run the branch commit that contains no code before calling
anything a regression.

> **Amended 2026-10-10 by Task 4.8.9 — re-measured at n = 48, and the margin is
> twice what this entry publishes. Still a margin, still load-dependent, no
> longer two-thirds of the ceiling.** With the load ratio held under 0.75 before
> each arm: **24 / 24 passed at `--workers=1` in 7.2–10.9 s** (median 8.0) and
> **24 / 24 passed at `--workers=4` in 11.2–14.5 s** (median 13.5), where this
> entry records 19.8–20.0 s for the same test. **Like for like** — both figures
> are Playwright list-reporter durations — so the comparison stands and the
> margin has roughly halved.
>
> **But the _two-thirds of its own timeout_ framing does not stand, and neither
> would a figure of mine phrased that way.** On the three settled full-suite
> runs below, Playwright reported **35.2 s, 36.2 s and 37.8 s for tests it
> marked PASSED**, against a default per-test timeout of 30 s that
> `playwright.config.ts` does not raise and three failures that say
> `Test timeout of 30000ms exceeded` in as many words. **So the reported
> duration is not the quantity the 30 s governs** — fixture setup and teardown
> outside the timed body is the obvious candidate and is unverified — and **no
> percentage-of-ceiling may be quoted from a reported duration until somebody
> establishes the relationship between the two.** What a reported duration is
> good for is comparing itself across arms, which is what the figures above do.
>
> **The load sensitivity is confirmed and is the mechanism**: 1 → 4 workers
> costs a **1.7×** stretch, so _a test that has nothing left when the machine is
> not quiet_ is the right account of the shape. Crossing 30 s from 13.5 s needs
> a further **2.2×**, which is roughly this machine against the one Task 4.8.12
> ran on at load 34.28.
>
> **The bimodality this entry names does not reproduce.** 24 consecutive
> samples span 7.2–10.9 s with no second cluster, where the six behind _"four
> at ~20 s and two at ~11.5 s"_ suggested two paths. So _nobody has established
> which_ is now _there is no sign of a second one at n = 24_.
>
> **The halving is not attributed.** The spec has changed since 2026-09-28 —
> `aa6f88b` (Task 4.6.6) is the most recent commit to touch it — and this task
> did not rebuild the old commit, which `CLAUDE.md` says is the only thing that
> tells a figure that moved from a figure that was mis-recorded.

**Re-measure:** `pnpm e2e securities-route.spec.ts -g "matches nothing"
--repeat-each=24 --workers=1`, then again at `--workers=4`, with the load ratio
under 0.75 before each arm. Read the **durations** rather than the verdict: the
number that matters is the margin against 30,000 ms and the **ratio between the
two arms**, which is what says whether the headroom is shrinking.

## A THIRD flake, and this one is inside `pnpm verify` rather than the browser suite

**Added 2026-10-07 by Task 4.3.8.** The two characterised flakes are both in
`pnpm e2e`. This one is in **`pnpm test:process`**, which is a `verify` step — so
unlike the other two it can fail the **required** gate without a browser being
involved at all.

**`apps/backend/src/market-gateway.process.test.ts` — _a slow browser is dropped
rather than tolerated › leaves a HEALTHY client on the same process untouched_**,
failing `expected +0 to be 1` at line 567.

**Characterised rather than attributed**: **6/6 green** running
`pnpm --filter @marketpulse/backend test:process` alone, green on the repeat
`pnpm verify`, and **1 failure in 2 loaded full runs**. So the signature is the
same family as the other two — **it fails under load and not in isolation** — but
the mechanism is unexamined, and a test about **dropping a slow client** is
exactly the kind that would be sensitive to a machine that is already slow.

**Nothing was attributed to it and nothing was repaired.** The change in flight
touched `e2e/specs/` and `scripts/breaks.mjs`; this test is in the backend. Saying
so is the point — `CLAUDE.md`'s rule is to run the branch commit that contains no
code before calling anything a regression, and the cheaper version of that rule is
to notice when your diff cannot reach the file that failed.

**Why it matters more than its rate suggests.** Three known flakes now compound
across a merge: ~12% on `security-gap-fill`, a load-dependent 30 s ceiling on
`securities-route`, and this one. **A clean full run is not the common case**, and
the failure mode is a real green change being read as broken — which has now cost
one re-run, one diagnosis and one blocked deploy.

> **Amended 2026-10-10 by Task 4.8.9 — MEASURED at n = 96 across four arms, and
> the rate runs 0% → 79% monotonically in load. The mechanism is no longer
> unexamined.** With the load ratio held under 0.75 before each quiet arm, and a
> stated plant of 16 `node` processes spinning on `Math.sqrt` (two per core,
> load average 4.5 → 78.5 within 45 s, `pgrep -f` confirming `0` left
> afterwards):
>
> | arm                               | n   | failures | rate      |
> | --------------------------------- | --- | -------- | --------- |
> | scoped `-t`, quiet                | 24  | **0**    | 0%        |
> | whole `test:process` step, quiet  | 24  | **0**    | 0%        |
> | scoped `-t`, **LOADED**           | 24  | **5**    | **20.8%** |
> | whole `test:process` step, LOADED | 24  | **19**   | **79.2%** |
>
> **All 24 failures are identical** — `expected +0 to be 1` at line 567, so
> **both** clients dropped every time, which is the mode the test's own comment
> says it exists to catch.
>
> **Task 4.8.11's hypothesis is confirmed and promoted to a measurement.** It
> predicted load dependence from loopback backpressure in a shared process: the
> healthy client is served over the same loopback as the slow one, and on a
> machine that cannot drain it its own `bufferedAmount` crosses
> `MAX_BUFFERED_BYTES` (1 MiB, ~18 universe payloads) before the publish loop
> notices the slow one has gone. **It predicted a load dependence and the load
> dependence is there, 0 → 79%.** The test body is self-contained — `attach()`
> per `it` — so the quiet arms are not passing for a scoping reason.
>
> **What the quiet whole-step arm buys is the answer to the question this entry
> actually raises**: 24 executions of the real `verify` step, 12.5 s each,
> **44 passed every time**. `test:process` is trustworthy on a settled machine
> and is not on a saturated one, and the red it produces there is on a required
> check with nothing wrong. **Not repaired here**, and the repair is a decision
> rather than a tuning: either the publish loop drains the healthy client
> between batches, or the threshold stops being a count of unread payloads.

**Re-measure:** `pnpm --filter @marketpulse/backend test:process` ×24 with the
load ratio under 0.75, then ×24 again under a stated CPU plant, counting
failures **per execution**. The quiet arm is the one that says whether `verify`
is trustworthy; the planted arm is the one that says this is the machine rather
than the code. ×6 separates neither.

## A settled machine does not produce a clean browser suite, and the 30 s ceiling is a SUITE-WIDE margin rather than one spec's

**Added 2026-10-10 by Task 4.8.9, and it falsifies the reading Story 4.9 was
handed.** That hand-off recorded three whole-suite runs failing 3 / 5 / 7 at a
load average of 23–33 and concluded _"on this evidence it is the second"_ — the
machine rather than the suite. **Three runs on a settled machine say it is
both.**

| run | load before (1 min, 8 cores) | result                 | failed                                                                                                                 |
| --- | ---------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | **5.31** (ratio 0.66)        | `1 failed, 231 passed` | `securities-route:232` axe 1280x480 — **timeout**                                                                      |
| 2   | **5.74** (ratio 0.72)        | `1 failed, 231 passed` | `security-holiday-week:217` listener — **timeout**                                                                     |
| 3   | **4.35** (ratio 0.54)        | `3 failed, 229 passed` | `securities-route:281` and `:310` axe — **timeouts**; `security-gap-fill:165` — **assertion**, the entry above's flake |

**The sets are disjoint again, and 0 of 3 runs was clean.** Five failures in
three settled runs against eight in three saturated ones (Task 4.8.12, load
34.28) — fewer, and the same order of magnitude. **A clean full run is still
not the common case, and a settled machine is not the cure.**

**Why, and this is the part that generalises: the browser suite is its own
plant.** A run begun at load **5.31** left the machine at **31.04**; run 2
began at 5.74 and ended at 31.86. Four concurrent Chromium processes on 8 cores
_is_ the load, so settling the machine beforehand buys the first minute of a
five-minute run and nothing after it. **Two corollaries.** Any `uptime` read
_during_ a suite run is measuring the suite — which is most of Task 4.8.12's
34.28, and means that reading cannot be attributed to the VM beside it. And
Task 4.8.1's ceiling is right to read the load **at the top** and would be
meaningless read anywhere else.

**And the margin is a family, not a spec.** `docs/GAPS.md` names
`securities-route:883` as _a test sitting at two-thirds of its own timeout_;
that test ran at **8.5 / 13.4 / <12 s** across these three runs and is nowhere
near the front. Ranked by worst reported duration over the three runs, the
tests at the front are:

| test                                                 | run 1      | run 2      | run 3      |
| ---------------------------------------------------- | ---------- | ---------- | ---------- |
| `securities-route:281` open result surface, axe      | 23.2 s     | 26.7 s     | **48.7 s** |
| `security-holiday-week:217` what a listener is told  | 16.1 s     | **47.4 s** | 29.8 s     |
| `securities-route:232` loaded universe axe, 1280x480 | **45.7 s** | 30.4 s     | 25.0 s     |
| `securities-route:310` nothing has a close, axe      | 22.2 s     | 36.2 s     | **1.0 m**  |
| `security-explorer-shell:175` shell axe, 640px       | 15.1 s     | **37.8 s** | < 12 s     |
| `securities-route:232` loaded universe axe, 1280x560 | 17.4 s     | **35.2 s** | 23.6 s     |
| `security-price-chart:909` volume plot, alt text     | 24.5 s     | **31.1 s** | 14.1 s     |
| `securities-route:106` universe from the real pair   | 16.7 s     | 16.9 s     | **24.9 s** |

**Six of the eight are axe runs over a surface holding the 518-row universe**,
and that is the whole shape of it: every disjoint set anybody has recorded is a
draw from this family, and **which member crosses depends on which worker was
busiest**, which is exactly why it reads as random and why the failing set is
never the same twice.

**This changes what a repair would be.** Not a spec's own work and not a per-spec
timeout: either axe stops being run over 518 rows at four viewports, or the
suite's ceiling is a decision taken once for the family. **Both are owner
decisions and neither was taken here.**

> **The first of the two was taken 2026-10-10 by Task 4.8.13, at the owner's
> decision: axe stops being run over 518 rows, except once.** Nine axe passes —
> the three `securities-route` viewports, the open result surface, the
> no-closes surface, the no-matches sentence, and the Explorer shell's three
> widths — are served a **trimmed** universe through
> `e2e/support/universe.ts`. One pass keeps all 518 rows: `securities-route`'s
> _the tracked universe renders from the real pair_, which is also the one test
> that installs **no route at all** and therefore could not have been trimmed
> anyway.
>
> **The argument is about what axe measures.** Its findings are per **rule**
> and per **element kind**, not per element, so 518 rows of one shape exercise
> the same rules as 27 of the same shapes. What 518 rows uniquely test is
> **duration** — `pnpm probe`'s job and Epic 14's, not axe's. The trim is a
> **sample, not a slice**: a head slice of twenty symbols would have dropped
> the market-proxies group, ten of eleven sector bands and both ETF kinds, so
> it keeps every ETF, one equity per sector, and `NVDA`/`AAPL` by name —
> **27 rows**. `expectTrimmed()` fences it: an interception that silently
> misses would otherwise be an untrimmed slow pass under a trimmed label, which
> is `SECURITIES_ROUTE_PATTERN`'s own recorded failure mode, and it caught that
> on its first run (three Explorer-shell passes red at ~700 ms with
> `served.length` of 0, because `Price` is visible long before
> `GET /securities` is answered — the fence now polls).
>
> **The prize, measured rather than asserted.** `pnpm e2e
securities-route.spec.ts security-explorer-shell.spec.ts --workers=4`, same
> command, same machine, load 4.3–4.9 before and 5.2–7.2 after:
>
> | pass                                     | before    | after      |
> | ---------------------------------------- | --------- | ---------- |
> | loaded universe axe, 1280x720            | 8.2 s     | **1.6 s**  |
> | loaded universe axe, 1280x560            | 7.4 s     | **1.2 s**  |
> | loaded universe axe, 1280x480            | 7.2 s     | **1.3 s**  |
> | open result surface, axe                 | 7.3 s     | **1.4 s**  |
> | result surface, nothing has a close, axe | 7.3 s     | **1.3 s**  |
> | a query that matches nothing, axe        | 7.2 s     | **1.3 s**  |
> | Explorer shell axe, 1440px               | 7.7 s     | **1.6 s**  |
> | Explorer shell axe, 1024px               | 8.4 s     | **1.9 s**  |
> | Explorer shell axe, 640px                | 7.3 s     | **1.9 s**  |
> | **the kept FULL 518-row pass**           | **8.7 s** | **9.9 s**  |
> | the two files, 29 tests, wall clock      | **1.2 m** | **35.3 s** |
>
> Nine passes, **68.0 s → 13.5 s**, an 80% cut; the kept full pass is
> unchanged, as it must be. **These are scoped figures and are not comparable
> with the 15–49 s above**, which were taken inside a full suite run where four
> Chromium workers are the load — scoped, a test has the machine to itself,
> which is this entry's own finding. What the trim does to the **in-suite**
> figures is read off a `pnpm e2e` run rather than this table.
>
> **What is still not taken is the second half: the suite's ceiling.** The
> family is smaller, not gone, and the instrument caveat below still bounds
> every figure here.
>
> **And the IN-SUITE reading, which is the one this entry is actually about —
> three settled `pnpm e2e` runs, load read BEFORE each.** Against this entry's
> own three runs of the same morning, which were **0 of 3 clean** at
> 4.8 / 5.4 / 6.2 m with 1 / 1 / 3 failures:
>
> | run | load before       | load after | result                        | failed                                     |
> | --- | ----------------- | ---------- | ----------------------------- | ------------------------------------------ |
> | 1   | **5.32** (r 0.66) | 28.71      | `232 passed (3.1m)`           | —                                          |
> | 2   | **5.98** (r 0.75) | 27.39      | `1 failed, 231 passed (3.0m)` | `overview-nothing-to-open:545` — assertion |
> | 3   | **5.99** (r 0.75) | 25.21      | `232 passed (3.2m)`           | —                                          |
>
> **2 of 3 clean, and the wall clock is 3.0–3.2 m against 4.8–6.2 m.** No
> failure in any of the three was a **timeout**, where the earlier three
> produced five between them and four of those five were axe over 518 rows.
> **Nothing from the ceiling family appeared at all.** The one failure is a
> different shape — an assertion reading an empty ranked list — and is its own
> entry below; it passed **12 / 12** when re-run scoped, and `n = 3` separates
> nothing, which is said rather than glossed. **The suite is still its own
> plant**: every run began at ~5.3–6.0 and ended at 25–29.

## `overview-nothing-to-open.spec.ts`'s `the UN-PINNABLE hold state is reached by keyboard` read an EMPTY ranked list once in three settled full runs

**Added 2026-10-10 by Task 4.8.13, which saw it in its own gate. A sighting,
not a rate** — `CLAUDE.md`'s rule applies: n = 3 separates nothing.

```text
Error: expect(received).toEqual(expected) // deep equality
- Array [ "XLK", "XLC", "XLY", "XLI", "XLF", "XLV", "XLB", "XLP", "XLE" ]
+ Array []
 ❯ e2e/specs/overview-nothing-to-open.spec.ts:581:35
```

**Eleven expected tickers, zero received, at 1.2 s** — so the ranked `<ol>` was
not on the page when the assertion ran, rather than ranked wrongly. **12 / 12
on an immediate scoped re-run** at `--repeat-each=12 --workers=4`.

**Why it is worth an entry rather than a shrug.** This spec is one of the two
this file names as **immune** to the empty-ranked-list trap, because it
**furnishes its own frame** — see _a sector-list keyboard assertion written
against the real gateway is vacuous on the gate_, two entries up. The immunity
is from CI's store, not from a race: a furnished frame still has to arrive,
render and be read, and under four workers it evidently sometimes has not. So
the mechanism that makes the assertion meaningful on a gated machine does not
make it synchronous, and **`Array []` is the shape a vacuous assertion would
also have** — here it failed loudly only because this one compares against a
literal list. A sibling phrased as `toHaveCount(0)` would have passed.

**It is not reachable from Task 4.8.13's changes**: the only importers of
`e2e/support/universe.ts` are `securities-route.spec.ts` and
`security-explorer-shell.spec.ts`, and this spec routes its own socket.

**Re-measure:** `pnpm e2e overview-nothing-to-open.spec.ts -g "UN-PINNABLE hold
state is reached by keyboard" --repeat-each=24 --workers=4`, load ratio under
0.75 before the arm, counting failures per **execution**. If it is 0 / 24, the
arm that reaches it is `pnpm e2e` whole — which is the suite being its own
plant, and is expensive.

### Measured 2026-10-28 by Task 5.6.7, and the WORKER COUNT is the variable — in the OPPOSITE direction to every other flake in this file

The entry's own re-measure, run verbatim at a load average of **3.67** read
before the arm:

```
pnpm e2e overview-nothing-to-open.spec.ts -g "UN-PINNABLE hold state is reached by keyboard" --repeat-each=24 --workers=4
  24 passed (18.1s)
```

**0 / 24 at four workers.** But the same test at **one** worker, immediately
before:

```
pnpm e2e … -g "UN-PINNABLE hold state" --workers=1 --repeat-each=12
  9 passed, 3 failed
```

**3 / 12 — 25% — at ONE worker, and 0 / 24 at FOUR.**

**And a THIRD arm, taken the same day and corroborating it.** Two settled full
suites at `--workers=2` on the same tree each failed it **once**, and the
four-worker arm was then re-run and gave **0 / 24 a second time** (29.5 s). So
the three arms line up monotonically — **worse with fewer workers, every time:**

| workers | result                          |
| ------- | ------------------------------- |
| 1       | 3 / 12 failed (25%)             |
| 2       | 1 failure per full suite, twice |
| 4       | **0 / 24, reproduced twice**    |

**This inverts the assumption every other entry in this file rests on.**
`security-gap-fill` is **0% at one worker and 5.6% at four**;
`market-gateway.process.test.ts` runs **0% quiet and 79% loaded**. Those get
worse with contention. **This one gets worse with LESS of it**, and the
mechanism in the entry above explains why: the failure is a **furnished frame
that has not arrived, rendered and been read** when the assertion runs. At one
worker the repeats run back to back in one browser with no scheduling slack
between them; at four they are spread, and each gets more wall-clock between
navigation and assertion than it does when it is the only thing running.

**So the standing advice — _re-run a suspected flake alone to tell it from a
regression_ — is exactly backwards for this one.** Running it alone is the arm
most likely to fail it, and a developer who saw it red in a suite, re-ran it
alone, saw it red again and concluded "regression" would be wrong twice.

**Re-measure unchanged**, but take **both** arms: `--workers=4` and
`--workers=1`, 24 executions each, counting failures per execution, with the
load read before. **The figure to report is the pair**, not either alone.

**Owner: Story 4.9, beside its `pnpm e2e` ×3 arm**, which is the only place in
the epic already paying for whole-suite executions.

> **An n, and a named repair — measured 2026-10-11 by Task 4.7.6.** At
> `--repeat-each=6` it failed **1 of 48**, reading the ranked list as `[]` one
> line after `send()`. The cause is now specific rather than suspected:
> `expect(await tickersIn(ranked)).toEqual([…])` is a **plain `expect` over an
> `evaluateAll`**, so it does **not retry** and races the frame being applied.
> The repair is `expect.poll` or an `await expect(…)` on the first row's
> `data-ticker` — **not taken by Story 4.7**, deliberately: it is Story 4.6's
> spec, and a one-line timing change to somebody else's assertion belongs to
> whoever next reads it. Note also that Task 4.7.6's own four full-suite runs
> on one tree produced **four different failing sets**, with two causes found
> rather than inferred — the dev backend had **died** between runs, and the
> suite drives its own load (four Chromium workers take an 8-core machine from
> 3 to 28).

**One instrument caveat that bounds everything above.** Playwright reported
**35.2 s, 36.2 s and 37.8 s for tests it marked PASSED**, against a default
30 s per-test timeout that `playwright.config.ts` does not raise, while the
failures read `Test timeout of 30000ms exceeded`. **So a reported duration is
not the quantity the ceiling governs** — fixture setup and teardown outside the
timed body is the obvious candidate and nobody has verified it. The durations
above are comparable with each other and with this file's other reported
durations; **they must not be turned into a percentage of 30 s** until that
relationship is established.

**Re-measure:** `pnpm e2e` ×3 with the load ratio under 0.75 **before each
run**, recording the load either side, the failed set, and every reported
duration over 12 s. Read the sets for **disjointness** rather than the counts
for a total: three disjoint singletons and one triple is the signature of a
ceiling family, and three identical sets would be a regression.

**Fired on a required CI check, 2026-11-26, on Story 7.4's own Task 7.4.4 PR
(#716) — recorded as a new occurrence rather than fixed in passing, per this
file's own route-rather-than-repair-in-passing rule.** Verbatim:

```
Error: expect(received).toEqual(expected) // deep equality
- Array [ "XLK", "XLC", "XLY", "XLI", "XLF", "XLV", "XLB", "XLP", "XLE" ]
+ Array []
  > 581 |   expect(await tickersIn(ranked)).toEqual([
  at e2e/specs/overview-nothing-to-open.spec.ts:581:35
```

Identical shape to this entry's own founding sighting — eleven expected
tickers, `Array []` received, same assertion, same line. `verify` and
`database` were both green on this head; only `e2e` failed, with `1 failed,
20 skipped, 332 passed (11.9m)`. Confirmed structurally unrelated before
re-running: the PR's diff touches only
`apps/frontend/src/{topology,components/MarketTopology,routes/SecurityExplorer*}`
and a new, unrelated e2e spec
(`overview-investigation-highlight.spec.ts`) — nothing under
`e2e/support/universe.ts`'s importers, and this spec "furnishes its own frame
and routes its own socket" exactly as the entry above already states. Owner
and repair are unchanged from Task 4.7.6's own diagnosis above
(`expect.poll`/`await expect` on the first row rather than a non-retrying
`expect` over `evaluateAll`) — still not taken, for the same reason: it is
this spec's own assertion, not this task's or this story's to fix in passing.

## Two consecutive `pnpm e2e` runs on the same documentation-only PR failed the SAME two 390px sticky-chrome specs — corrected below from an initial "contention" read that does not survive the second run

**Added 2026-11-27, on PR #719 (Story 7.4's Phase 3 documentation sweep), and
corrected the same day after a second run.** `verify` and `database` were
green on both runs; `e2e` failed twice.

**Run 1** (17.5 min, 329 passed, 4 failed): `overview-market-topology-live-
mark.spec.ts:70` (the **already documented** flake two paragraphs above —
branch 3/12 vs `main` 2/12, overlapping Wilson intervals); `overview-focus-
ring.spec.ts:130` at 390px, **both directions** (`a focus ring landed behind a
sticky edge`); `search-keyboard.spec.ts:358` (`focus landed behind the sticky
chrome`).

**Run 2**, after re-pushing with no code change (docs only — the GAPS.md entry
recording run 1), 15.7 min, 330 passed, 3 failed: `overview-focus-
ring.spec.ts:130` **both directions again**, `search-keyboard.spec.ts:358`
**again**. The live-mark flake did **not** recur.

**This is not the shape the first entry called it.** A single run failing
four unrelated specs together is consistent with whole-machine contention; the
**same two** specs failing **both times**, while a third (the one flake this
file already had a measured rate for) failed only once, is consistent instead
with something specific to those two checks — and this file's own record
already names why they are fragile rather than merely slow: both assert a
**zero-margin** quantity (_"its `0.00` worst case at every width is a
Chromium-at-`dpr: 1` measurement rather than a law"_, line ~1136), so any
sub-pixel rendering difference between runs — a font metric, a scrollbar, a
GPU-vs-software rasterizer path on the runner — reads as a real occlusion to
a check with no tolerance to spend.

**Confirmed structurally unrelated on both runs.** PR #719's own diff touches
`CLAUDE.md`, `docs/`, `planning/`, and three comment-only/test-name edits
inside `MarketTopology.{tsx,module.css}` and `filter.test.ts` — nothing under
`base.css`, `AppHeader`, `AppFooter`, `search-keyboard.spec.ts`'s own support
files, or anything `overview-focus-ring.spec.ts` reads. `git diff --name-only`
against the PR confirms it on both occasions.

**Re-measure:** `--repeat-each=12` at `--workers=1` and `--workers=4` on a
settled machine for each of the two specs, per this file's own established
protocol — not yet taken, because a third re-run on CI alone would not
distinguish a real new flake from a runner-image change from pure chance at
this n.

**Owner: not assigned — recorded as two occurrences with the conclusion
corrected rather than repeated**, because the second run falsified the first
run's "contention" verdict, and this file's own rule (_falsification is swept
the same day, not at a close_) applies to an entry nine lines old as much as
to one nine months old. Escalated to the Product Owner rather than re-run a
third time unattended, per this session's own standing instruction.

**Added 2026-10-10 by Task 4.8.13, which found it by accident while measuring
something else, and it is a product defect rather than a suite one.**

`securities-route.spec.ts`'s two result-surface axe passes type **`he`** and
judge whatever the universe answers with. Change that one letter to **`a`** and
the same gate goes red, verbatim, from `axe-core` on the **full, untrimmed
518-row universe**:

```text
color-contrast
  target: #_r_0_-option-0 > ._change_s4mm0_178 > ._positive_wso9y_23._change_wso9y_6._dataCell_1yxhk_82
  Element has insufficient color contrast of 4.32 (foreground color: #0f7b50,
  background color: #e7e8ef, font size: 9.8pt (13px), font weight: normal).
  Expected contrast ratio of 4.5:1
```

**Four arms, one variable at a time** — the trimmed and the full universe
behave identically, which is what makes this a product finding and not a
cost of Task 4.8.13's trim:

| population    | query | options | violations             |
| ------------- | ----- | ------- | ---------------------- |
| trimmed, 27   | `a`   | 10      | **1 `color-contrast`** |
| trimmed, 27   | `he`  | 1       | none                   |
| **full, 518** | `a`   | 10      | **1 `color-contrast`** |
| **full, 518** | `he`  | 10      | none                   |

**The node is the FIRST option — the active descendant — and the ink is
`--price-up` on the active option's ground.** So any query whose top result has
a **positive** change fails, and on a live market that is roughly half of them.
`he` passes because the first of its ten results happens not to be up, which is
a fact about one laptop's store on one afternoon.

**This is the shape `securities-route.spec.ts:310`'s own comment already warns
about in as many words** — _"An accident is not a check. If CI ever gains bars,
the run above stops covering this and nothing says so."_ — written about a
different state on the same surface. It was right, and the same surface has a
second instance of it.

**Two things are owed and neither is this task's to take.** The **ink** is a
measured accessibility floor failing at 4.32:1 against 1.4.3's 4.5 for 13 px
text, which is `VISUAL-LANGUAGE.md`'s standing-exception procedure (adopt the
canvas's intent, not its value, and record the measurement beside the token) —
**routed to the developer and to UX/Design**. The **check** is that a surface
whose judged content is chosen by a hard-coded query is a gate whose coverage
is decided by data; what would guard it is an axe pass over a result surface
**constructed** to hold one of each direction rather than one found by typing.

**Nothing in `pnpm verify` can see either half**: no stylesheet is applied below
`pnpm e2e`, so contrast is structurally unrunnable there, and the browser suite
only ever asks this one question with this one letter.

**Re-measure:** with the pair up, open `/securities`, type `a`, wait for the
options, and run `axe-core` over the document; read the `color-contrast` node's
foreground, background and ratio. Repeat with `he` and confirm the two differ —
**if they ever agree, read it as the data having changed rather than the defect
having gone.**

**Owner: the first task that may change `market.css`, the price palette, or
`SecuritySearch`'s result rows.**

## A FOURTH flake, also inside `pnpm verify`, and it is an ordering assertion over log-line indices

**Added 2026-10-10 by Task 4.8.9. Recorded here because nothing in this
repository had recorded it** — Task 4.8.3 saw it and this file named neither
marker.

**`apps/backend/src/index.process.test.ts > the database pool > says goodbye to
a browser BEFORE closing its socket`**, seen once in four whole-gate executions
on 2026-10-09:

```text
AssertionError: expected 13 to be greater than 18
 ❯ src/index.process.test.ts:1004:21
    1004|     expect(drained).toBeGreaterThan(gateway);
```

`http drained` at log line 13 and `market gateway closed` at 18 — the shutdown's
two markers in the wrong order. **It is in `test:process`, so it is inside
`pnpm verify` and inside a required CI check.**

**Characterised and NOT reproduced: 0 failures in 96 executions**, 48 of them
under a CPU plant that took the load average to 130. Four arms of 24 — scoped
`-t` quiet, scoped `-t` planted, whole `test:process` quiet, whole
`test:process` planted. **Wilson 95% CI on 0 / 96 is 0–3.8%.**

**Reported as unreproduced rather than as absent, and the plant is the reason.**
The assertion is over two **log-line indices** in a spawned child's records, and
what reorders them is a scheduling difference inside that child's shutdown — not
CPU starvation of the runner, which starves runner and child alike and may
simply scale both. The sighting came from a **whole-gate** execution, where the
contention is other spawned servers, other sockets and other ports. **The arm
that would reach it is `pnpm verify` repeated, not `test:process` repeated**,
and at ~3 minutes an execution that is 72 minutes for n = 24, which Task 4.8.9
did not spend and says so rather than publishing 0/96 as a rate.

**What makes it the worst-shaped of the five.** `CLAUDE.md` warns by name that
_a marker travels with its step_, so **a genuine ordering change and a
scheduling flake fail identically** — and the markers here are `indexOf` into a
log array, which moves if anything above them logs one more line. A future
change that adds a log line to startup does not move the order and does not fail
this; one that moves the gateway close does. That is the right design and it is
also why a red here must never be waved through as "the known flake" without
reading the diff for a shutdown change.

**Re-measure:** `pnpm verify` ×24 on one checkout with the load ratio under
0.75, counting failures per execution. Nothing cheaper has reached it: n = 96
of the scoped and whole-step arms, half of them planted, produced zero.

## The sector region's absence sentence is clipped at 390, and the repair for it cannot reach that width

**Added 2026-10-07 by Task 4.3.8, and accepted by the owner rather than repaired.**

`2026-09-25 close` renders as **`2026-09-25 cl…` at 390 and in full at 1440, 1024
and 768** — the inverse of what Task 4.3.7's record claims, which is corrected in
the same change.

**The mechanism is exact and is the repair's own shape.** 4.3.7 widened the quiet
row's figure cell with `grid-column: 4 / -1`, which spans it into the **bar
column**. Above 37rem the track list has five columns, so the cell takes the figure
column _and_ the bar column. **At 390 there is no bar column** — the track list is
`2ch 144px 44px minmax(68px, 1fr)` — so `4 / -1` resolves to **column 4 alone**.
The repair buys nothing precisely where the column is narrowest.

**Why it was accepted**: the **date survives**, and the date is the information;
`close` is the word lost. Every alternative costs something the story deliberately
bought — a second line breaks the same-height-in-every-state guarantee the region
paid 25 px for, a narrower label column re-opens the 144 px decision taken at Gate
1 (where `Communication Services` already overflows by 0.70 px in the loaded face),
and a shorter string at 390 only would give one sentence two homes.

**It is invisible to every text assertion**, because the DOM holds the full string
and the clip is CSS. It was found by **photographing the state**, which is the only
instrument that can see it.

**Re-measure:** `pnpm probe / --widths 390` with a stored figure that has no prior
close, and read the rendered text rather than the DOM — or compare
`.capture/sector-states/08-the-mixed-state-390.png` against `-768.png`.

## The reserved panel's room and its override shared one element, so the held rows un-hid with it — and a SEVENTH screen-reader entry

**Added 2026-10-07 by Task 4.4.6, which produced it while building the sibling
region.** Two findings from one mechanism.

### The defect, and it was live for ten days

Task 4.3.8 gave `SectorPerformanceReservation` a silence floor by putting
`visibility: hidden` and its `visible` override **on the same element**, with
`aria-hidden` removed in the same branch. **`visibility` is inherited by children
that never set it**, so past the floor the whole box un-hid — **including the
eleven reserved rows it was only ever holding room for.**

Produced at 1440, `innerText` verbatim:

```
"Sector performance\nNOT RANKED\n—\nTechnology\ntechnology\n—\nHealth Care\nhealth_care\n—\nFinancials\nfinancials\n…"
```

The second column is `RESERVED_SECTORS`' **internal sector slugs**, in the symbol
column — which that module's own comment says _"is the React key and is never
read"_. So it is **the fully-formed-placeholder failure the component's own
docblock forbids, plus a slug leak**, and it was in the accessibility tree too.

**Repaired in the same change** with two nested boxes: the held geometry keeps its
own `hidden` and its own `aria-hidden` **unconditionally**, and the sentence is a
**sibling** in the room it holds. Nothing can un-hide the rows, because nothing
overrides them any more. `BreadthLedgerReservation` was built that way from the
start, which is how the defect was found — **by writing the correct version next
door.**

**What nothing mechanical holds**: that a reserved box's override cannot reach its
held content. The repair is structural rather than asserted, and a future author
collapsing the two boxes back into one would reintroduce it with every test green —
the unit test that covers it asserts `aria-hidden` on a box, and a one-box version
still has one.

**Re-measure:** render either reservation past `SAY_NOTHING_ARRIVED_AFTER_MS` and
read `innerText`. It must contain the sentence and **nothing else** — no label, no
slug, no em dash.

### And a seventh entry for the standing screen-reader item

`CLAUDE.md`'s _A listening pass with a real screen reader_ gains one, and it is the
entry where getting it wrong **loses the story's subject**.

The breadth region hands a listener `Of the 503 we track` as a **group heading**
and, two nodes later, `Of the 503 companies we track, 451 were heard from in the
last 5 minutes.` as the region's one sentence. **Both read `tracked` from one
field**, so it is a restatement rather than a second home — **accepted by the owner
on 2026-10-07**, because every arrangement has exactly one redundancy for a
listener (the full sentence necessarily contains both the set and the window, and
the region draws both), and restating the **set** keeps the quiet group's heading
meaningful when read alone.

**Two things only a listener can answer.** Whether that reads as _a heading followed
by its qualifier_ or as _the set size said twice_. And whether **a 13-word clause at
the foot of a 475 px region is reached at all** by somebody navigating by heading or
by landmark — because **this sentence is the only delivery of the denominator to
that audience**: the figure is otherwise printed once, as the ladder's right
endpoint, and the ladder is `aria-hidden`.

**Owner: the same person with the same screen reader.** Re-measure: open `/` with a
reader, navigate the `Market breadth` region by heading and by element, and confirm
the sentence is reached and the set is not heard as a stutter.

## At ≥861 the landing route's focus order is deliberately NOT its visual order, and nothing can check a decision

**Added 2026-10-07 by Task 4.4.7**, which moved the landing route's six regions
into the **≤860 order** — `breadth, sectors, movers, topology, unusual,
investigations` — and changed no CSS.

**Why there is a gap at all.** Each region names its own `grid-area`, so **source
order and drawn order are two independent facts** and source order can express
exactly one of the three layouts. It expresses the one where order _is_ the
hierarchy: at ≤860 the stylesheet's own comment is that _order is the only
hierarchy left_, and `overview-region-order.spec.ts` now asserts DOM order against
geometric top-to-bottom order at **768 and at 390**, with the break
`the-narrow-grid-is-re-laid-without-the-dom`. Both widths, not one: 768 covers the
**rule** — one media query, one areas list — and 390 covers the **width**, which
this product has already paid for once, in the subgrid defect of Task 4.3.5 that
was visible at 390 and at no other width with `pnpm verify` green.

**What that leaves standing.** At 1440 and 1024 the grid reads `topology unusual /
sectors breadth / movers investigations`, so a keyboard reader's six tab stops —
`Region` passes `scrollable` unconditionally and `Panel` renders
`tabIndex={scrollable ? 0 : undefined}` — run `breadth → sectors → movers →
topology → unusual → investigations` **across** a column-major screen. The
argument for accepting it is that in two columns the eye is not performing a
sequence, so there is no reading order there to disagree with; the argument
against is WCAG 1.3.2 and 2.4.3, which do not distinguish by viewport. **Nothing
mechanical can adjudicate that, and no assertion should try**: a spec asserting
agreement at 1440 would assert the opposite of the shipped decision, and one
asserting disagreement would pin a cost rather than a claim. The decision, its
argument and its reversal trigger are in `MarketOverview.tsx` beside the regions.

**Amended 2026-10-09 by Task 4.6.6 — the SIX TAB STOPS half of this entry is
discharged, and the entry's own subject is not.** This was the only place in
`docs/GAPS.md` that recorded the unconditional `scrollable`, and the question
_should it be conditional_ had then been declined twice. It is decided in
[ADR 0039](adr/0039-a-region-is-a-tab-stop-unconditionally.md) — **`Region` is a
tab stop unconditionally**, because the question was never _does this region
scroll_ but _can a tab stop appear and disappear under a reader_, and both
candidate conditions fail: overflow is a function of **height** (re-measured,
and one region on `/` does scroll below about 700 px of viewport height, where
the four-pair premise said none ever did), and focusability of the content is a
function of the **frame**, so the stop would vanish when the first aggregate
lands and drop a reader's focus to `<body>`. The six stops this paragraph
describes are now **asserted** rather than described, by
`expectEveryRegionIsATabStop` in `overview-region-order.spec.ts` and
`securities-route.spec.ts`, with the break `a-region-stops-being-a-tab-stop` —
which matters because `scrollable-region-focusable` **cannot report this any
more**: the rule does not fire while the scrolling box contains something
focusable and Story 4.6 put links inside three of these regions. **What stays
open is this entry's actual subject**, unchanged: whether a column-major focus
order at ≥861 is experienced as a defect, which no assertion should try to
adjudicate.

**Three things this leaves to a person.**

- Whether the ≥861 order is experienced as a defect by somebody who tabs the
  screen at 1440. The product's own answer is _no, because there is no sequence
  there_, and that is an argument rather than an observation.
- Whether the ≤860 sequence is **meaningful** rather than merely matching. The
  spec can see agreement; only a listener can hear whether six region names in
  that order explain the screen. This is the standing screen-reader item's
  territory and it is **not** a seventh entry there — it is about an order, not
  about an announcement.
- Whether `Market proxies`, which sits outside the grid and is first in every
  order, still reads as the screen's opening at ≤860 now that `Market breadth`
  follows it rather than `Market topology`.

**Reversal trigger for the decision** (not for this entry): the first region on
this screen whose content a reader must traverse in order **at a wide width** — a
numbered sequence, a stepper, a form, or two regions where one's figure is read
against the other's. At that point the wide layout acquires a reading order and
the choice is owed a re-take.

**Re-measure:** `pnpm probe / --widths 1440,1024,768,390` and read each region's
`@x,y` against the source order in `MarketOverview.tsx`. At 768 and 390 the two
orders must agree — which `overview-region-order.spec.ts` holds at both widths —
and at 1440 and 1024 they must disagree, which is the
accepted cost rather than a finding.

## Every breadth figure is checked against this repository and nothing else, and the 503 it counts are on no frame a browser can see

**Added 2026-10-07 by Task 4.4.8.**

**What is guarded.** The arithmetic, exhaustively: Task 4.4.8 enumerated every
`(advancing, declining, unchanged)` triple summing to N for N from 0 to 503 and
asserted the displayed identity on each. The wire's own cross-field check refuses
`measured > tracked`. `marketBreadth` is a single pass with three accumulators
whose sum **is** `measured`, so the numerator and the denominator cannot be
measured over different sets. A pass-through browser spec asserts
`advancing + declining + unchanged === measured` off the server's own frame.

**What that leaves standing — and it is the largest gap this epic has opened.**
Every one of those checks is **internal**. Breadth is a _reduction_: the backend
counts 503 securities and the browser receives five integers. **There is no
recoverable input on the frame at all** — a reader, a spec, a screen-reader pass
and a person at a live session all see the same five numbers, and none of them
can recompute one. So the claim _451 of the 503 we track were heard from in the
last 5 minutes_ is checked against:

- **the join's own entries**, which the same process produced; and
- **one one-sided cross-check**, which is worth having and is weak: the four
  proxies and eleven sectors ride the **same frame** and are inside the 518, so
  the number of those fifteen that are `observed` with a positive move is a
  **lower bound** on `advancing`. It goes red on an inverted sign, a transposed
  bucket, or breadth computed over the wrong symbol set — and it is silent on
  every error that is off by less than the fifteen.

Nothing compares a breadth count with **any figure produced outside this
repository**. There is no second implementation, no vendor breadth number, and
no stored history of the counts to compare a session against. A systematic error
— the window off by a minute, the equity set off by a handful, `unchanged`
absorbing a bucket it should not — would render as five well-formed integers
drawing a plausible picture.

**Re-measure:** during a regular session, read `GET /diagnostics/feed` for the
observed count, take the overview frame's `breadth` from the deployed socket, and
compare `measured` against the count of entries with a bar inside the window from
a direct query of `market_bars`. That is still this repository checking itself,
one layer down; the only external check available is a published breadth figure
for the same minute from a source this product does not use, read by a person.

## No gated machine has ever seen a breadth figure at all — not a wrong one, an absent one

**Added 2026-10-07 by Task 4.4.8.** The sibling of the sector entry above, with a
sharper edge.

CI's store is **518 securities and zero bars**, and nothing on a runner connects
to a market socket. So in every gated run `measured` is **0**: the region renders
its honest-nothing state — `Of the 503 companies we track, none were heard from
in the last 5 minutes.` — and the three counts, the ladder, the band track and
the net headline are **all suppressed or zero**. The sector entry could at least
say CI draws eleven rows of `unknown`; here the states a gated run reaches are
`reserved` and `N = 0`, and **nothing else**.

**The consequence, stated plainly: every browser assertion about a breadth
_number_ is an assertion about data CI does not have.** That is why the
pass-through spec asserts an **identity** (`0 + 0 + 0 === 0` holds, and
`0 !== 503` is a real distinction), a **bound** (`measured <= 503`), a **count of
figures** (exactly four proxies — the one assertion that catches the
negative-filter regression of Task 4.4.1), and **convergence on the latest
recorded frame**, rather than any figure.

What follows is that the states a reader actually meets — a ladder with a real
scale, a net headline with a sign, the two grammars, a remainder that is not the
whole population — exist on a developer's store, in Storybook, in the produced
state grid, and **in production**. They are covered by component tests over the
view builder and by photographs. They are not covered by anything that runs
before a merge against real counts.

**Re-measure:** `pnpm store:bare`, then `DATABASE_NAME=marketpulse_bare pnpm dev`
and `pnpm probe / --within "Market breadth"` — that is what CI sees. Then the
same probe against a developer's store during a session for what it does not.

## The remainder row cannot distinguish _we did not hear_ from _it did not trade_, and the honest word for it was chosen rather than derived

**Added 2026-10-07 by Task 4.4.8.**

`tracked - measured` is drawn as a quiet row below the rule, and Task 4.4.6 gave
it two grammars keyed on the **basis the wire sent**: `Not heard from` under the
observed basis, and a close-to-close wording under the session one, because
_nothing is heard from out of hours_ and the out-of-hours figure is really _how
much of the store is behind_.

**What neither grammar can say is why an individual security is in that
remainder**, and there are at least four reasons with one number:

- it did not trade in the window — common and correct, and most of the 503 on a
  quiet five minutes;
- it traded on a venue our tape does not carry — the live stream is **IEX only**,
  which is invariant 6's whole subject, and a security trading briskly elsewhere
  is silent to us;
- its bar arrived and was refused — `directionOf` answers `undefined` for a
  non-finite percentage, so such a figure is in **no bucket and outside
  `measured`**, which is correct and indistinguishable;
- it has no stored close to measure against, so `changeFromClose` cannot produce
  a percentage at all.

The first is a fact about the market. The second and fourth are facts about
**our reach**. They are summed into one integer and drawn under one label, and
**the label names the only one of the four a reader could act on**. `Not heard
from` is the honest word for the sum — it claims a limit of ours rather than a
property of the market, which is the right direction to err in — but it is a
chosen word and not a derived one.

**Re-measure:** a per-security breakdown would answer it, and is deliberately
not built: it is 503 rows of a fact nobody asked for. Until something asks,
check the direction of the claim rather than its composition — grep the region's
copy for any word that attributes the remainder to the **market** rather than to
us.

## The denominator sentence's clipping at 390 is mechanically invisible, and the longest string is the one the N = 0 state draws

**Added 2026-10-07 by Task 4.4.8**, and it is the same class as the sector
region's clipped absence sentence above — with one difference that matters: there
it is the _absence_ sentence, and here the sentence is **shipped copy in the
state a gated machine always renders**.

**Which string is at risk, which is easy to get wrong.** The long sentence is
normally the **spoken** twin. At `measured > 0` the drawn claim is a short method
clause — `Heard from means at least one observation in the last 5 minutes.` (64
characters) — and the full `Of the 503 companies we track, …` sentence is read by
a screen reader only. **At `measured === 0` the two collapse into one string and
the long sentence is drawn**: `Of the 503 companies we track, none were heard
from in the last 5 minutes.` — 74 characters, the longest string the region
holds, in the state CI renders every run and a reader meets out of hours.

**Why nothing can see it.** The DOM holds the full string whatever the box does.
`textContent` is identical whether the sentence wraps to three lines, is clipped
by `overflow: hidden`, or overflows its panel. jsdom computes no layout; the
browser suite is told not to assert a pixel; and a greyscale or deuteranopia
pass reads colour, not geometry. **A screenshot is the only instrument, and a
person looking at it is the only reader.**

**Re-measure:** `pnpm probe / --widths 390 --within "Market breadth"` and **open
the screenshot in `.probe/`** — the box figures alone will not show a clipped
glyph. Take it in both states: against a store with bars for the method clause,
and against `marketpulse_bare` for the long sentence. The two grammars double it
again: the session-basis string is `Of the 503 companies we track, none had a
close-to-close move on 2026-10-07.`, which is **76** characters and is therefore
the real worst case.

## No machine and no person has ever seen a movers list on the `observed` basis, and CI never will

**Added 2026-10-08 by Task 4.5.4.** The movers section is a two-member union
like breadth's, and only one of the two members has ever been produced outside a
unit test.

**What has been seen.** One real frame off this product's own gateway, on the
**session** basis: `eligible: 503`, `tracked: 503`, five gainers from `HPE`
+12.44% down to `HPQ` +8.40% and five losers from `ALB` −3.76% to `EW` −2.77%,
over a store whose newest session is eighteen trading days old. That exercises
`sessionMoves`, the selection, both field maps, the encode and `readMovers`.

**What has not.** The `observed` branch — the five-minute window on each bar's
own `startsAt`, the `live` figures, and therefore `windowMinutes` on the wire —
has been produced by **no** process. It needs a session **and** a store
backfilled to the previous session, and the two have not coincided on any
machine since the section existed. **CI cannot ever produce it**: 518 securities
and zero bars means every figure is `unknown`, so `eligible` is `0` and both
lists are empty on every run, for ever — the state the pass-through spec asserts
is the only state it can assert a figure in.

**And the thing no reader can see, stated so nobody over-trusts the wire's
checks.** `readMovers` verifies that each list is in `compareByMove`'s own
order, that the lists are disjoint, that every row has a ranking key, and that
the selection is no bigger than the set it claims to be from. It **cannot** see
a list that is correctly ordered over the **wrong population** — a top five of
518 including `SPY` and the sector SPDRs is internally consistent in every one of
those respects. That claim is held in-process instead, by
`breadth-is-counted-over-the-equities-alone` (exactly one eligibility pass, over
a binding that names `isEquitySymbol`) and on the frame by
`overview-frame-sections.spec.ts`, which compares the movers' `tracked` against
breadth's — the one assertion in that file that is sharp on a store with no bars.

**Re-measure:** during a regular session, against a store backfilled to the
previous session, capture one frame from `/market-stream` and check `basis`,
`windowMinutes`, and that `eligible` is below `tracked` rather than equal to it —
on the observed basis the gap between them is Task 4.1.8's ~50 securities and is
the whole reason the denominator is drawn.

## The cut is checkable only where the input is recoverable, and in the basis the region exists for it is not

**Added 2026-10-08 by Task 4.5.8.**

A top-N is a **selection**, not a reduction, so unlike breadth most of it is
checkable: ordering, uniqueness, count and the two lists' interleave are all
answerable **from the frame**, because every row carries its own key; the
population falls to `GET /securities`. **What is irreducible is the cut** —
that nothing outside the list outranks the weakest name inside it — because
ADR 0038's grain rule forbids shipping the ranking's input.

**In the `session` basis it is settled completely.** `overview-movers-ranking.spec.ts`
recomputes the whole ranking from `GET /securities`' `close` and
`previousClose`, over all 503, and compares membership, order, the cut and the
figures. **In the `observed` basis it has never been checked on any machine.**

**And the reason is structural rather than a gap in the effort.** The basis is
**session-driven, not data-driven** — `eligibleMoves` chooses `observed` only
when `isMarketOpen(asOf)` — so **no machine can produce an observed-basis
movers section outside 09:30–16:00 ET**, however many observations it holds.
Task 4.5.8 produced that rather than reasoning about it: an isolated backend
with 518 observations in hand still reported
`"the aggregate is on the session basis, whose input is the closes cache and
NOT the snapshot. This instrument could not judge…"`

**Why it matters more than the arithmetic suggests.** `pnpm break the-cut-keeps-the-first-five-it-meets`
replaces the bound with _the first five it meets in population order_, and
**every frame-checkable claim stays green** — the bound, the keys, both
orders, the disjointness, the interleave, the directions, the population, and
the screen's agreement with the frame. **271 of the 503 eligible securities
outranked the weakest row the region drew.** Only the independent recompute
sees it.

**Re-measure:** `node scripts/movers-snapshot-check.mjs <backend>` against a
process with a live feed, **between 09:30 and 16:00 ET**. The instrument's
header states its own limit: same process, same data, so it proves nothing
about the data and everything about this story's code — the population split,
the comparator, the key selection, the cut and the N.

## No gated machine has ever seen a mover, and CI never can

**Added 2026-10-08 by Task 4.5.8.** The third in this family, after the sector
and breadth entries.

CI's store is **518 securities and zero bars**, so the frame carries a movers
section reading `eligible: 0, tracked: 503` with **two empty lists, for ever**.
The region draws its heading pair, the bound falls silent, and the footer says
_"…none were heard from in the last 5 minutes. There is nothing to rank."_

Checked rather than assumed: a backend on `marketpulse_bare` answers
`{"basis":"session","gainers":[],"losers":[],"eligible":0,"tracked":503,"session":"2026-10-08"}`
with `lastCloses: 0`.

**So every browser assertion about a position or a figure is an assertion
about data the runner does not have** — which is why the pass-through spec's
first test asserts a **bound**, a **population** and a **structure**, and its
second test **skips with its reason printed by name**. The one non-vacuous
claim on CI is `tracked === 503`, which is live and does catch the population
defect.

**Re-measure:** `pnpm store:bare`, then `DATABASE_NAME=marketpulse_bare pnpm dev`,
then `pnpm probe / --within Movers`.

## The day's biggest mover may be a name we never heard from, and the ranking cannot say whether it was

**Added 2026-10-08 by Task 4.5.8.** The sharpest form of `EPIC.md`'s _an
aggregate is the one kind of number that can be wrong while looking right_.

Measured on the deployed gateway: of 518 tracked securities, the number heard
from inside the last **5 minutes** has a median of **466**, a worst hour of
**446**, and **298 at 13:00**. So on any tick the region has no recent price
for roughly fifty of them — and **a top five computed over the ~466 may show
five securities that are not the five biggest movers**, with nothing on screen
distinguishing that from a complete answer.

**The region confesses the limit and does not bound the error.** The footer
states the population — _"Of the 503 companies we track, 466 were heard from
in the last 5 minutes. Both lists are ranked over those."_ — which is the
honest thing available, and is **not** the same as knowing how wrong the list
could be.

**Re-measure:** `movers.eligible` against `movers.tracked` on the deployed
frame through a session. Nothing bounds the error without a second source for
the fifty, which this product does not have.

## The ranking is over a one-venue tape, and the headings do not say so

**Added 2026-10-08 by Task 4.5.8.** Invariant 6's territory, in the form where
a **heading** over-claims rather than a sentence.

The live stream is **IEX only**. So `GAINERS` is strictly _the biggest rises
among the names one venue told us about in the last five minutes_ — and a
security trading briskly elsewhere is silent to us and cannot appear, however
far it moves.

This is the same root as the breadth remainder's four indistinguishable
causes, arriving at a **selection** rather than a count: for breadth it
understates a figure, and here it can **omit a name entirely**.

**Re-measure:** grep the region's copy for any word attributing the ranking to
**the market** rather than to us — the direction of the claim, on the
remainder row's precedent. Today: `GAINERS`, `LOSERS`, and _"Both lists are
ranked over those"_, all of which name the measured set rather than the
market.

## A display-flat row would draw the region's own absence glyph beside a figure

**Added 2026-10-08 by Task 4.5.8.** Low severity, recorded because it is a
contingency nobody would reconstruct.

`readMovers` deliberately **does not refuse on sign** — whether a gainer may
carry a negative move is a product rule, not a wire fact. So a row whose move
reads `0.00%` is accepted by the reader and renders
`5 FLAT FLAT 100.00 — unchanged 0.00%`, where the em dash is **this region's
own absence glyph for a refused rank**.

The shipped producer cannot send it: `directionOf` puts a display-flat figure
in **neither** list. **So `Movers.test.tsx`' assertion that no em dash appears
anywhere in the region is contingent on AC 5's producer-side filter rather
than on the renderer** — and a rolled-back or foreign producer reaches it.

**Re-measure:** the state is in the produced grid; push a `0.00%` row through
`encodeMarketStreamMessage` and look.

## `breadth-is-counted-over-the-equities-alone`'s chain stops at a binding's NAME, and the break proves it

**Added 2026-10-08 by Task 4.5.8**, and it is a check reporting green on the
defect it exists to forbid — found by producing that defect rather than by
reading the check.

The check walks a three-link chain in `index.ts`: the `breadth:` section names
`const eligible =`, which names `const equities =`, which names the
**identifier** `isEquitySymbol`. **What the binding is built _from_ is
unchecked.**

So `pnpm break the-movers-population-is-the-join-whole` — which replaces
`new Set(equityTickers())` with `new Set(trackedTickers())`, i.e. the whole
518 including `SPY` and the eleven SPDRs — leaves **every clause of
`pnpm invariants` holding**. Only the browser spec catches it, on
`tracked === 503` against `GET /securities`:

```
Error: expect(received).toBe(expected)   Expected: 503   Received: 518
```

**This can be made mechanical and should be**: a fourth link asserting
`const isEquitySymbol =` names `equityTickers`. One grep, and the
`every-break-can-still-land` entry already exists to keep it honest.

**Re-measure:** `pnpm break the-movers-population-is-the-join-whole` and read
whether `pnpm invariants` goes red. Today it does not; the spec does.

## A locally-run `fixture` or `replay` backend writes synthetic bars into whatever database it is pointed at

**Added 2026-10-08 by Task 4.5.8**, found by an instrument doing it
accidentally and then cleaning up after itself.

`liveBarWriter.store()` is called from the socket callback **with no
market-open gate and no provider gate**. The writer was built for the
deployed backend's real IEX stream (Story 3.8) and it does not ask where the
observations came from — so a developer running `MARKET_DATA_PROVIDER=fixture`
or `replay` against any store **writes invented bars into `market_bars`**.

Task 4.5.8's snapshot instrument did exactly that to a scratch store; both the
seed and the writes were deleted and the table confirmed back to 0 rows, and
the real store was never pointed at. **But nothing prevented it, and nothing
would have reported it.**

This is adjacent to a standing product rule — _never ship replayed or
synthetic data to the deployed site_ — on the **developer's** side of it,
where the deployed guarantee is held by the deployment's configuration rather
than by the writer.

**Re-measure:** `apps/backend/src/index.ts` around the `liveBarWriter.store()`
call site. The cheap guard is a provider check at the writer's edge; the
cheaper one is a refusal to write when the configured provider is not the
real client.

## AC 6's browser half is one machine on one afternoon, and it is blind below about a millisecond

**Added 2026-10-08 by Task 4.5.8.**

Measured on a production build, `PerformanceObserver` installed before
navigation, 45 bursts per arm, two arms differing in exactly one thing — the
movers section's ten rows change identity and figure, or are byte-identical:

|               | worst animation frame     | script per tick         | `longtask`    |
| ------------- | ------------------------- | ----------------------- | ------------- |
| movers change | p50 **18.6 ms**, p95 21.0 | p50 **0.3 ms**, p95 0.5 | **0 entries** |
| control       | p50 18.7, p95 18.9        | p50 0.3, p95 0.6        | **0 entries** |

**Net: 0.0 ms at p50 — below the instrument's noise floor.** Three
qualifications, each worth more than the figure:

- **The brief's "make the population change" has no browser meaning.** The
  503-figure input never crosses the wire — that is the grain rule — so the
  population-sized work is the **0.28–0.41 ms the backend half measured**
  (Task 4.5.4). What crosses is ten rows and a sentence, and they cost less
  than one animation frame.
- **This instrument cannot see a regression smaller than a millisecond**, so
  §28's own blindness is **narrowed, not fixed**: the precedent it was written
  against is a change that cost **17× the CPU on the pointer path and produced
  no long task at all**, and 17× of 0.3 ms would still be invisible here.
- **The empty `longtask` case reads identically to an instrument that was
  never wired**, which is why the rAF loop, the script clock and a DOM check
  that the drawn symbols actually change (`distinctDrawn: 4` cycling against
  `1` held) are all in the transcript. The first draft's hook **was silently
  overwritten by Playwright's own `WebSocket` and reported n = 0** — the
  2026-09-25 count-by-URL lesson arriving by a new route.

**Re-measure:** the instrument is deleted; its shape is in Task 4.5.8's record.
Load averages 5.26 before and 5.01 after, on a machine whose other runs that
day sat at 23–33.

## An eighth entry for the standing screen-reader item — two lists, re-ordering, and a hold a listener may never trigger

**Added 2026-10-08 by Task 4.5.8.**

The standing item's unanswerable is whether an unprompted polite update
**queues behind a sentence in progress or replaces it**. `Movers` doubles it:
**two `<ol>`s, each with its own accessible name, re-ordering independently**
and up to ~8.8 times a minute (measured: ten names land in ~6 of the 8.8
upstream messages a minute, and there is no coalescing anywhere in the
gateway).

**And the mitigation that exists for a sighted reader may not reach a listener
at all.** `ORDER HELD` is scoped to the region via `:hover`/`:focus-within` —
so a reader whose pointer or focus is in the region freezes the order. **A
screen-reader user navigating by headings or by landmarks may never put focus
inside the region**, and would then hear a list that re-orders under them with
no hold and no announcement.

Two further things only a listener can judge: the **double ordinal** (the
printed rank is spoken _and_ the platform announces `item 1 of 5`, now ten
times on one screen), and whether `GAINERS` and `LOSERS` as two list names in
one region read as a structure or as a repetition.

**Owner: a person with a screen reader**, before Epic 11 hands this surface to
an agent.

## No gated machine has ever clicked a mover, and CI never can

**Added 2026-10-09 by Task 4.6.7.**

Story 4.6's whole point is that `Movers` is a place a reader leaves from.
**CI's store is 518 securities and zero bars**, so the overview frame a gated
runner's own gateway builds carries `eligible: 0` and two empty lists for ever
— ten held pads, each handed **no link at all** since Task 4.6.4. So the
gate's permanent state is a region with **nothing in it to click**, and the
twenty-odd mover and sector destinations this story shipped are exercised there
only against a frame a spec wrote.

`e2e/specs/overview-journey.spec.ts` drives the journey over a **furnished**
frame, which is what makes it non-vacuous on a runner with no data: measured
against `pnpm store:bare` (518 securities, 0 bars, the pair pointed at
`marketpulse_bare`) it passes in **1.8–2.4 s**, activating the third gainer by
pointer and the third loser by keyboard. What it therefore says is everything
about what the browser does with a ranked row and **nothing about whether a
ranked row ever arrives** — `e2e/README.md`'s own _not that a feed a spec
furnishes would ever have arrived_, on a fourth surface.

The chain is covered piecewise elsewhere (`movers.ts`' unit tests over the
selection, `overview-movers-ranking.spec.ts` against the real server when the
store can answer) and **nowhere end to end on a gate**.

**Re-measure:** `pnpm store:bare`, then drive the pair at it and run
`pnpm e2e overview-journey.spec.ts` — the journey is green and
`overview-movers-ranking.spec.ts`' cut test skips. The permanent figure is the
frame's: `eligible: 0`, two lists of five pads, zero links in the region.

## AC 5's last clause is unreachable on every gate this repository has

**Added 2026-10-09 by Task 4.6.7.**

Story 4.6's AC 5 is _land on `/`, reach a mover, open it, and **read a figure**
on the security page_. The last clause cannot be asserted anywhere that gates a
merge, and the two ends fail for different reasons:

- **`pnpm e2e`**: zero bars, so `/securities/<anything>` renders the vacancy
  sentence and the figures block is absent. Measured on a store 19 sessions
  behind, which is the same shape: `/securities/NVDA` draws
  `No bars stored for this window.` and **0** `Open` labels, while
  `/securities/NVDA?sessions=21` draws **1** and `1M OPEN 220.53` — so the
  locator is sound and the store is the reason.
- **`pnpm e2e:deployed`**: the store has bars, but a figure there is a property
  of the session the deployment is in, and that suite's own rule forbids
  asserting one.

So the clause is carried by `overview-journey.spec.ts`' second test, which
**skips with its reason naming the security**:
`this store holds no bars for NVDA, so the security page has no figure to read
— AC 5's last clause is unreachable on any gate, and on CI (518 securities,
zero bars) it is unreachable for ever`. A skip says _this instrument could not
judge_; nothing in this repository has ever judged it.

**Re-measure:** `pnpm e2e overview-journey.spec.ts --reporter=json` and read
the `skip` annotation. On a store with bars in the default window the same test
runs and asserts the figure; that store is a `pnpm backfill` away and is not
any gate's.

## The sector region draws no `<ol>` at all when nothing is ranked, so every list-keyboard assertion in it is vacuous on the gate

**Added 2026-10-09 by Task 4.6.7, from a finding Task 4.6.5 made in passing.**

`RankedList` renders **no `<ol>`** when no row has a rank — recorded in
`RankedList.tsx` and in Task 4.6.5, where it read as the focus recovery not
firing, because `closest("section")` on a detached node reaches nothing.

On a gated machine every sector figure is `unknown` for ever, so **all eleven
sector rows are drawn in the trailing `Not ranked` `<ul>` and the ranked `<ol>`
does not exist**. Measured in the producer walk (2026-10-09, 1440×900): the
`unknown everywhere` state draws `Sector performance / Not ranked` × 11 and no
ranked list at all. Any assertion phrased as _the ranked list's first row_,
_`Home` goes to rank 1_ or _the arrows clamp at rank 11_ therefore resolves to
nothing on CI — and a locator that resolves to nothing is a `toHaveCount(0)`
that passes, not a failure.

`overview-ranked-keyboard.spec.ts` and `overview-nothing-to-open.spec.ts` both
avoid this by **furnishing their own frame**, which is why they are not
affected. **The residue is the next spec**: a sector-list keyboard assertion
written against the real gateway is vacuous on the gate and looks identical to
one that holds.

**Re-measure:** with the pair at `marketpulse_bare`, open `/` and count —
`document.querySelectorAll('section ol').length` is **2** (the two mover
lists), and the sector region's lists are one `<ul>`.

## The pointer's MOMENT OF ENTRY is unguarded, and the rates that size it are measured

**Added 2026-10-09 by Task 4.6.7.**

`ORDER HELD` is scoped to the **region** through `:hover` / `:focus-within`, so
a reader whose pointer is inside the region has already frozen the order — and
Story 4.5's hand-off names the hole precisely: **a pointer crossing the region
boundary toward a row has not yet triggered the hold on the row it is aiming
at.** Nothing anywhere asserts anything about that window, and nothing can: it
is a race between a pointer's travel time and a frame.

The rates that size it, measured in Story 4.5.7 across three sessions and
n=9,360 adjacent-rank gaps: **0.21–0.44 membership changes a minute** and
**0.80 / 0.45 / 0.42 total order changes a minute**. So the window is small —
and the consequence of landing on the wrong row is a **navigation**, which is
the one thing a reader cannot undo with their eyes.

**Two things make it narrower than it sounds, and neither closes it.** The
destination is resolved at **render** from the row's own identity
(`<Link to={securityPath(symbol)}>`), so the row that is pressed is the row
that opens — the activation race Story 4.3's hand-off warned about is
unrepresentable. And `Region` fires `focusin`/`focusout` on its own box with
**both events bubbling**, so a keyboard reader re-takes the pin on every arrow
press. What is left is strictly the pointer, strictly in flight, and strictly
within one frame of arrival.

**Re-measure:** there is no instrument. The rates are re-taken by
`scripts/movers-snapshot-check.mjs` over a live session; the window itself would
need a synthetic pointer moving at a known speed while a frame is injected at a
chosen offset, which is a spec nobody has written and which would assert a
timing this suite forbids.

## A reverse Tab walk puts two region rings 0.09–0.14 px behind the masthead at heights the ring spec does not run, and `tokens.css`'s own measurement says that cannot happen

**Added 2026-10-09 by Task 4.6.7. This one falsifies a dated measurement.**

`tokens.css`'s `--scroll-overshoot` block records (Task 4.6.1, 2026-10-08) that
the overshoot is _"exactly linear, exactly integral, and identical at 1440,
1024, 768 and 390 — **every box edge and both chrome edges read whole pixels,
so there is no sub-pixel here for a tolerance to absorb**"_. That is true of
its sample and **is not true in general.**

Measured 2026-10-09 on `/`, Chromium at `devicePixelRatio: 1`, blurring and
then walking **Shift+Tab** 26 times, with the clearance printed to four
decimals:

```
1024×800  Tab        stops=14 breaches=0  minTop=88.0000 minBottom=0.1406
1024×800  Shift+Tab  stops=14 breaches=4  minTop=-0.1406 minBottom=75.0000
      !! section:Sector performance     h486.00 top=60.8594 topClr=-0.1406 scrollY=477 pad=62px
      !! section:Market breadth         h486.00 top=60.8594 topClr=-0.1406 scrollY=477 pad=62px
1440×680  Shift+Tab  stops=14 breaches=4  minTop=-0.0938 minBottom=47.0938
      !! section:Sector performance     h486.00 top=60.9063 topClr=-0.0938 scrollY=454 pad=62px
1024×900  Shift+Tab  stops=14 breaches=0  minTop=0.0000  minBottom=75.0000
1440×900  Shift+Tab  stops=14 breaches=0  minTop=0.0000  minBottom=55.0000
 768×800  Shift+Tab  stops=14 breaches=0  minTop=0.0000  minBottom=87.0000
 390×780  Shift+Tab  stops=14 breaches=0  minTop=0.0000  minBottom=36.0000
```

**The mechanism**: `scroll-padding-top` resolves to a whole `62px` and the
chrome's bottom is a whole `57`, but at these two viewport **heights** the
region's own document offset is fractional — `min-height: 82vh` over
`minmax(min-content, 1fr)` rows gives tops at `*.8594` and `*.9063` — while
Chromium quantises `scrollY` to whole pixels (`477`, `454`). So the browser
cannot land the box at `61.0000` and lands it at `60.8594`, which is
`-0.1406` of ring behind the masthead. The four pairs
`overview-focus-ring.spec.ts` runs — 1440×900, 1024×**900**, 768×800, 390×780 —
all give whole-pixel offsets and read exactly `0.0000`, which is why 4.6.1
concluded there was no sub-pixel to absorb.

**It is a fraction of a device pixel and the product's own criterion is zero
tolerance**, which is the whole of the disposition question: `AC 4`'s repair
holds at every pair anybody has asserted, and the assertion is red at pairs
nobody asserts. Widening the spec's `WIDTHS` to a short viewport makes the gate
red; adding a sub-pixel tolerance to the spec weakens the one check that found
the original 5 px defect. **Owner: whoever next touches `--scroll-overshoot` or
`overview-focus-ring.spec.ts`' `WIDTHS`.** Not repaired here, deliberately —
the spec is Task 4.6.1's and a gate going red is the owner's call.

**Re-measure:** blur, then press `Shift+Tab` 26 times at 1024×800 and
1440×680, reading
`activeElement.getBoundingClientRect().top - (focusWidth + focusOffset) - header.getBoundingClientRect().bottom`
to four decimals, skipping anything inside `header`/`footer`. The forward walk
is clean at every pair; **the reverse walk is the one that finds it**, which is
what `STORY.md` already says about this defect class.

**Amended 2026-11-27: `--scroll-overshoot` was touched, and the trigger that
fired was the one above's own owner line — a pair this spec actually asserts,
not these two.** Raised `1px` → `2px` after the SAME 1/64-px LayoutUnit
mechanism reached `Market breadth`/`Movers`/`Current investigations` at
390×780, one of the four pairs `overview-focus-ring.spec.ts` runs, measured
at exactly `-0.390625` (`-25/64`) of bottom clearance on both CI and a local
machine. This entry's own two pairs (1024×800, 1440×680) remain unasserted and
therefore remain exactly as measured above — raising the term did not need
re-deriving the 1024/1440 figures, since more reserved padding only ever
helps, never hurts, a clearance reading. See `tokens.css`'s own token
docblock for the full re-measurement and the GAPS entry on the 390×780
occurrence for the fix it travelled with.

## The landing page's tab-stop count is 11 reserved and 19 filled, and AC 1's reworded second half asks for one figure

**Added 2026-10-09 by Task 4.6.7.**

Gate 1 reworded AC 1's second half to _"the tab-stop count is the same in the
reserved and filled states, stated as a figure"_. Walked with real `Tab`
presses on 2026-10-09, identical at 1440×900, 1024×800, 768×800, 390×780 and
1440×680:

| State                 | Stops  | Composition                                                                 |
| --------------------- | ------ | --------------------------------------------------------------------------- |
| first paint, no frame | **11** | 4 masthead links + 7 region sections                                        |
| furnished             | **19** | 4 masthead links + 7 region sections + 4 proxy links + 4 roving-group stops |

**The figure that is the same is 7** — the region sections, which is what
ADR 0039 decided and what `expectEveryRegionIsATabStop` holds on both routes.
The **page** count is not the same, because content stops exist only when there
is content: the proxy strip's four and one roving stop per list (ranked
sectors, `Not ranked`, gainers, losers).

Whether that satisfies AC 1 as reworded is a **reading of the criterion** and
is the owner's rather than this task's. The hazard the criterion was written
against — _a tab stop appearing and disappearing under a reader_ — is answered
by the 7 being invariant; a content stop arriving with its content is not that
hazard. **Owner: Gate 2.**

**Re-measure:** blur, then press `Tab` up to 26 times reading
`document.activeElement`, on `/` with no overview frame and then with one. The
order, verbatim, at every width in the furnished state:
`Market Overview › Investigation Workspace › Security Explorer › Market Replay ›
section:Market proxies › SPY › QQQ › DIA › IWM › section:Market breadth ›
section:Sector performance › XLK › XLU › section:Movers › SMCI › MRNA ›
section:Market topology › section:Unusual activity › section:Current investigations`.

## A NINTH entry for the standing screen-reader item — a client-side route change with an unchanged `document.title`

**Added 2026-10-09 by Task 4.6.7, and it is the INVERSE of the other eight.**

The other eight are **unprompted** updates, where the open question is whether
speaking is right at all. This one is a change the reader **asked for** — they
pressed `Enter` on a ticker — which is the one case where announcing is
unambiguously right. And it is the case where this product announces nothing.

Verified in the code rather than taken on report (Gate 1, and re-checked here):
`index.html` holds **one static `<title>MarketPulse</title>`**; `App.tsx` uses
React Router in **declarative mode** with no route announcer; the destination's
`<h1>` is **`Security Explorer` on both routes**, and the security's own symbol
is an `<h2>`. So activating a mover produces **no load event, no title change,
no focus move and no announcement** — the browser keeps focus on an anchor that
no longer exists in the new route's tree, and `AppFooter`'s and the masthead's
chrome are byte-identical either side.

**What is unanswerable from a DOM**: whether a screen reader notices a
client-side route change at all, and what it says if it does. Some pair the
URL change with the new document's heading structure; some say nothing until the
reader explores. `overview-journey.spec.ts` asserts the destination's `<h2>`
names the symbol, which is what a reader will **find** when they go and look —
not what they are **told**.

**The repair is designed and unshipped and the owner's Gate 1 decision was
raise it, do not build it**: a per-route `document.title` is ~10 lines and is
the mechanism screen readers do announce on, but it is product-wide, belongs
beside a route-announcer decision, and `/securities`' 518 links have had the
same hole for two epics.

**Owner: a person with a screen reader**, before Epic 11 hands this surface to
an agent. **Re-measure:** open `/`, press `Enter` on a ticker with a screen
reader running, and write down what was said. There is no mechanical form of
this question.

## A TENTH entry for the standing screen-reader item — a figure that changes about once a minute, in a region that deliberately says nothing when it does

**Added 2026-10-14 by Task 5.2.4**, and it is the eighth-and-ninth pair's
question arriving at the first figure Epic 5 draws.

`Abnormal-move indicators` draws a 5-minute return and **has no live region**.
The decision and its reversal trigger are in `AbnormalMove.tsx`'s docblock; what
is here is the half nobody can answer from a DOM.

The figure is replaced on each applied batch for the focused security — **6.8 to
16.1 times a minute** at the feed's measured cadence, every one of them
unprompted — and the band's four lines change **together**: the percentage, the
direction word, both instants and the observed count. So the thing a listener
would be handed if this region ever spoke is not a number but a **sentence of
about twenty words**, against the 1,500 ms pacing floor the chart's reading
already overruns. That is the same arithmetic as entry one and a different
surface.

Three things only a person with a reader can answer. **Is the silence right?**
The region is not a status surface — it says nothing about the feed by decision
(AC 6) — but it is the only place on this page where a _figure about
unusualness_ lives, and a listener who cannot see it change has no way to know
it did. **Does a reader exploring the band mid-change read a consistent band?**
The four lines are four `<p>` elements re-rendered in one commit, so visually
they move together; a listener arrowing line by line is reading across commits,
and nothing in the DOM says whether the instant they just heard belongs to the
percentage they heard before it. And **what is a refusal's clause heard as?**
`No bar five minutes back · Oct 14 · 14:06 EDT · observed 1 of 5 minutes` is a
refusal, an instant and a count read as three blocks with no connecting word —
the `·` is spoken differently by different readers, or not at all, which is
entry four's problem met at a sentence whose whole job is to be distinguishable
from the sentence above it.

Every half an instrument can do is done: the strings, their order, the absence
of any placeholder value in the accessibility tree and the one-height geometry
are asserted in `AbnormalMove.test.tsx` and in
`e2e/specs/security-abnormal-move.spec.ts`.

**Owner: the same person with the same screen reader.** **Re-measure:** open a
security page with a reader during a session, listen without touching the
keyboard for two minutes, then explore the region line by line and write down
whether the four lines agreed.

## An ELEVENTH entry for the standing screen-reader item — the first region in this product that announces ON PURPOSE, and a cadence set by how long a key is held

**Added 2026-11-06 by Task 6.4.4**, and it is the first entry in this list
written about a region that **does** speak rather than about one that
deliberately does not. Every entry before it asks _is the silence right_ or
_what does a listener get from an update nobody asked for_. This one inverts
both halves: the update is one the reader unambiguously **did** ask for — they
pressed a key — and the question is what they are handed for it.

`MarketTopology` now carries a second, persistent, visually-hidden
`<p role="status">`, written only on a real selection change (never on hover,
never on the renderer's `"band"` re-report after a live batch). It speaks one
sentence of the four facts the readout plate draws —
`Selected NVDA, NVIDIA Corporation, Technology, extreme.` — and
`Selection cleared.` on the way out. The decision, the second element rather
than a write into the paragraph `applyAnomalyBands` already owns, and the
`"band"` guard are in `MarketTopology.tsx`'s own docblocks.

**Four things only a person with a reader can answer, and the first is new to
this list.**

**The cadence is set by how long a key is held, not by a feed.** Every prior
entry's worst case is the market's own rate — the chart's 477 ms, this page's
6.8–16.1 batches a minute. Here a reader walking a cluster with `ArrowRight`
held down generates **one announcement per repeat of the key**, at the
platform's own auto-repeat rate (tens of milliseconds, not hundreds), across a
cluster that can hold **83 members**. So the honest form of entry one's
question arrives at its extreme: whether an unprompted — here, a _rapidly
prompted_ — polite update **queues behind the sentence in progress or replaces
it** decides whether holding an arrow key produces one sentence, eighty-three
sentences read to the end, or eighty-three truncations. The three outcomes are
indistinguishable from a DOM, from a timing, and by an agent, and only the
third is acceptable.

**Is the band word heard as a band?** The last clause is the bare word —
`extreme`, `high`, `elevated`, `normal` — verbatim and lower case, which is
this product's one-vocabulary rule (`AnomalyBadge` spends the same words, and
the region's own visible legend reads `normal · elevated · high · extreme`).
Read aloud after a sector name, `…, Technology, extreme.` may land as a band or
as an adjective about the company. The two stated absences in the same slot are
whole clauses (`Not scored yet`, `Benchmarks are not scored`) and almost
certainly do not have the problem, which makes the comparison worth listening
for rather than reasoning about.

**Is the comma list a sentence?** Four facts separated by `, ` is one `<p>` and
one string, so unlike entry four's `·` problem there is no punctuation a reader
has to decide how to speak — but a listener still has to hold _ticker, name,
sector, band_ in order with no connecting words, and whether that reads as an
identification or as a list is a judgement about listening.

**And the key hints are read on arrival, once, at forty words.** The canvas
takes `aria-describedby` pointing at `TOPOLOGY_KEY_HINT` — three sentences
naming the arrow keys, `Home`/`End`, `Enter` and `Escape` — so a reader
arriving at this region by `Tab` is handed the graph's structural sentence
(`aria-labelledby`) **and** that description before they have pressed anything.
Whether the pair is orienting or is a wall is unanswerable from the tree, and
it is the one thing here a listener meets before any of the above.

Every half an instrument can do is done. The element's existence, its `role`,
its silence on mount, which call writes it, that a `"band"` re-report does
**not**, that hover does not, and that it never touches the structural
sentence's own node are asserted in `MarketTopology.test.tsx`; the single live
region, its 1×1 box against the real cascade, and the sentence grounded against
`GET /securities` are asserted in
`e2e/specs/overview-market-topology-hover.spec.ts`, which also runs
`expectNoAxeViolations` over four states — **a floor, never coverage**, and
none of the four questions above is in axe's reach.

**Owner: the same person with the same screen reader, before Epic 11 hands this
surface to an agent.** **Re-measure:** open `/` with a reader, `Tab` to the
market topology, walk one cluster key by key and then **hold** an arrow key for
two seconds, and write down how many sentences you heard and whether any of
them finished.

## The topology's focus-recovery effect can pull focus back after a reader has deliberately moved on

**Added 2026-11-06 by Task 6.4.4, found on review rather than before this task
shipped, and left as a routed finding rather than repaired in the same
change** — the condition it bears on is Task 6.4.3's own code, and a late,
unreviewed change to a focus-management effect is a worse risk than a
documented gap.

Task 6.4.4's own repair (the entry above this one) restores DOM focus to the
canvas when a keyboard-held selection's anchor is removed out from under a
reader and nobody else has claimed focus since. The guard that decides
whether to act is `openable !== null && keyboardSelection.current` — and
`keyboardSelection` is a ref set to `true` the moment ANY keyboard selection
is made (`MarketTopology.tsx`), with no code path that clears it back to
`false` except a fresh selection by pointer. So the effect does not ask
_is focus still somewhere that cares about this region_ before acting — only
_was the last selection made by a key_.

**Reproduced in jsdom with a throwaway probe (deleted after confirming it):**
keyboard-select a node inside the topology region, then `Tab` forward to an
unrelated control **outside** the region (a sibling button), then move a real
pointer across a different topology node and back off it. Two pointer moves
with no key pressed: `openable` goes `null` then non-`null` again as the
plate's "offered" symbol changes, the effect's guard is satisfied purely from
the stale `keyboardSelection.current === true`, and focus is pulled from the
unrelated button back onto the topology's own anchor — a control the reader
had deliberately left is abandoned with no key pressed at all.

**This is the asymmetric half of a backstop whose safe half IS tested.**
`MarketTopology.test.tsx`'s own `leaves focus alone where the reader had
already moved it elsewhere` covers a reader moving focus to another control
and the effect correctly not acting _while nothing about `openable` changes in
the meantime_ — it does not cover the case where `openable` churns (an
ordinary consequence of an ordinary mouse resting near the graph) after the
reader has moved on. The two cases look identical by name and are not: one is
asserted, the other is not even a scenario the test file names.

**Not mechanised and not obviously worth a `pnpm invariants` entry** — the
defect is a sequencing question over two independent DOM/ref states rather
than a static property grep can see, and a browser spec driving it would be
this story's fourth canvas-interaction race to guard against, for a path that
has not yet been shown to reach a real reader (it needs an ordinary mouse
resting near the graph after a keyboard reader has tabbed away, which is a
plausible but not yet observed sequence).

**Owner: the next task or story that touches
`MarketTopology.tsx`'s focus-recovery effect or `keyboardSelection`'s own
lifecycle** — Story 6.7 (live updates) and 6.8 (filtering) are both candidates,
since either could change how often `openable` churns while a reader's
attention is elsewhere. **Re-measure:** keyboard-select a node, `Tab` to a
control outside the region, move a real pointer across the graph and off it,
and read `document.activeElement` — it must still be the control the reader
tabbed to.

## No feed this repository can run offline produces the cadence that IS the cost, so every local per-tick figure on `/` is a fraction of the real render count

**Added 2026-10-10 by Task 4.8.10, at Story 4.8's close, and it is the premise
that story was nearly measured against.**

The live feed delivers **6.8–16.1 applied batches a minute** — `LIVE-DATA.md`
§9.5/§10.2: 332 bars in **8.8** frames at the open, 284 in **6.8** at midday,
450 in **16.1** at the close, with **no coalescing anywhere** in our code.
Against that, both offline feeds this repository owns deliver **one batch a
minute**: `createFixtureStream` ticks at `tickEveryMs = 60_000`, and a replay
emits one slice per minute across every symbol and _"cannot express a split
minute at all"_ by `replay-bar-source.ts`' own comment.

**So a reader following Task 3.6.5's recipe measures one sixteenth of the
render count and gets a comfortable green** — and that is the exact inverse of
Task 3.6.4's _the fixture is the harsher feed_, which was true of payload and
is false of cadence. Story 4.8 had to **furnish** the socket
(`page.routeWebSocket`) to set cadence and composition freely, which is the
only mechanism available offline, and **furnished frames must never reach a
deployed page.**

**What this makes unguarded.** Every per-tick figure in Epic 4 — 3.7–5.1 ms a
batch on `/`, 2 renders a batch on three routes and 1 on three others, 25–82 ms
a minute, 1.3/3.6 ms of chart rebuild on `/securities/:symbol` — was taken at a
**driven** cadence, not an observed one. Nothing mechanical will notice if the
vendor's batching changes, and nothing in `pnpm verify`, `pnpm e2e` or CI
produces more than one batch a minute, so a regression that only appears at 16
batches a minute is invisible to every gate.

**Two consequences worth stating separately.** A figure derived by dividing a
per-**batch** quantity by a per-**minute** one is wrong by 6.8–16.1×, and that
has happened: the withdrawn `12% on top` for the aggregate's bytes divided a
per-batch frame by `56.9 KiB`, which is the size of **one** universe `bars`
message rather than a minute's traffic. **`56.9 KiB` is a message, not a
rate** — corrected at three live sites on 2026-10-10 (`App.tsx`,
`market-gateway.ts`, `scripts/breaks.mjs`) with ten occurrences in seven
`planning/` files left standing as dated records. The real per-minute rate a
518-subscribed browser receives has **never been measured**.

**Re-measure** — drive the furnished socket at both ends of the measured range
and report both, which is what Task 4.8.4 did; and record the cadence beside
every per-tick figure, because the number alone does not say which it was taken
at. The only honest reading of the real cadence is a **live session**, and that
is Story 4.9's.

## Frame COMPOSITION has never been recorded by anything in this repository, and no replay or fixture can structurally produce it

**Added 2026-10-10 by Task 4.8.10. Owner: Story 4.9's live rehearsal, with an
expiring condition.**

`LIVE-DATA.md` records frame **counts** and nothing has ever recorded which
**symbols** arrive together. Three stories were told to size per-frame work
against it and all three had to assume: Story 4.3 could not say whether its
eleven sector ETFs land in 1 frame or 11, Story 4.4's breadth count and Story
4.5's ranking both run per applied batch over whatever a batch contains, and
`/`'s own ~25-symbol subscription is scoped against a composition nobody has
seen.

**It cannot be answered offline.** Both offline feeds answer _all of them, once
a minute_, so the question is unrepresentable in a fixture or a replay. It
needs a page's own socket wrapper logging each `bars` frame's symbol list
against the deployed gateway during a session.

**It expires with every session that passes** — there is no address, fixture or
pinned clock that can produce it later.

**Re-measure** — during the live sitting: log each frame's symbol list, by
**URL** rather than by event (a browser page holds sockets that are not this
product's), and drain the page-side buffer with `splice` in place rather than
by rebinding the global, because the page's wrapper holds the array it closed
over and every drain after the first then returns nothing.

## Every performance figure Story 4.8 took is local, on one laptop, and carries one of TWO caveats depending on which side of the wire it is from

**Added 2026-10-10 by Task 4.8.10.** Thirteen tasks produced perhaps forty
figures and **not one was taken on a deployed machine, against a real feed, or
by a person.** Stating it once here is cheaper than repeating it beside each.

**The backend legs are tight-loop figures and are upper bounds on a shape.** At
a 250 ms gap the same join reads **12.97–15.43 ms** against **1.521 ms** tight,
and a fixed-cost control with no ICU and no allocation inflates beside it — so
the inflation is a Node process waking from idle. **But it does not divide
out**: re-taken with the calibrator re-referenced at the gap and the arms
rotated, the calibrator inflated **2.29×** while the subject inflated **4.38×**
on the same bursts, two ratios a factor of ~1.9 apart. A gapped figure
corrected by the calibrator's own inflation would have **under-reported by
nearly half**, so _the ratio travels_ is **withdrawn** as a rule and a gapped
absolute is an upper bound and nothing more. That arm also discarded **19 / 60**
windows at load ratio 0.744.

**The browser legs carry no such multiplier at all** — the identical calibrator
reads **×1.00** in a visible renderer at gaps of 3.7 s and 8.8 s, five arms out
of five, corroborated at ×0.91–×1.09 of a 2.2 ms reference by two further
tasks. **Two caveats, not one**: a browser figure wearing the Node caveat is as
misleading as a Node figure without it.

**And nothing gated can see any of it.** CI's store is 518 securities and
**zero bars**, so on a gated run the join reads 0.013 ms with nothing observed,
the aggregate frame is **928 bytes** for ever, every region on `/` renders its
honest-nothing state, and `pnpm e2e` cannot assert a figure here even if it
wanted to — a duration on a shared runner is not a measurement. jsdom computes
no layout, so nothing below `pnpm e2e` can see the cold load either.

**Re-measure** — `pnpm instrument:prove` for the harness, then the per-arm
recipes in `planning/epic-04-market-overview/story-08-the-overview-at-universe-scale/`.
Every arm must plant a deliberate block **per channel** on the page that
produced the figure, because a channel going quiet and a cost going away
produce the same output.

## `/` renders 447 nodes and zero `<tr>` at 518 securities — the SHAPE is now mechanical and the FIGURE is not

**Added 2026-10-10 by Task 4.8.10, and half of this entry exists to say which
half left the list.**

**What became mechanical.** Epic 14's second reversal condition — _the first
surface on `/` that renders one element per tracked security_ — was a sentence
in a planning file, and a condition keyed on a property of the DOM reads
identically whether anything holds it or not.
**`e2e/specs/overview-no-element-per-security.spec.ts`** holds it: the landing
route is loaded twice, once against the store's whole universe and once against
a 27-row sample of the **same** backend body, and the two documents' element
counts must be **equal** with zero `<tr>` in both. A surface that draws a row
per security changes one arm and it goes red. Break:
**`a-row-per-security-on-the-landing-page`**, which plants the shape Epic 5 is
most likely to write — an `<li>` per entry in the `reserved` `Unusual activity`
region — and takes the document from **491 to 1,009** elements.

**An EQUALITY rather than a ceiling, deliberately.** A node count would be a
figure somebody has to re-measure every time one of the three remaining
`reserved` regions is filled, and Epics 5 and 6 fill two of them. The equality
forbids exactly _the document scaling with the universe_ and nothing else.

**What did NOT become mechanical, and cannot.** The figures: **447 nodes**
against `/securities`' **10,318**, the ≈ **6 ms / 48 ms** split between the
payload and the markup, the **24.7 ms p50 / 34.7 p95** worst animation frame
and the **0 of 10** tasks over 50 ms. Those are durations and a store-dependent
node count; the gated suite cannot assert either, and the 447 itself is a
figure about a store with bars.

**Two cautions for the next reader of that spec.** Its `<tr>` half is **green**
on the break above — the planted list is `<li>` — so a check that only forbade a
table on `/` would pass wrongly, and the failure's printed
`rowsAtFullUniverse: 0` is that transcript. And its **first draft** settled on
three regions being visible, which happens long before `GET /securities` is
answered: the untrimmed arm read 491 with the plant drawing nothing yet, the
arms differed by the **trimmed** arm's 27 rows, and the shipped tree was green
for a reason that had nothing to do with the claim. Both arms now prove the
body arrived and read the count only once it has stopped moving.

**Re-measure** — `pnpm e2e overview-no-element-per-security.spec.ts` for the
shape; `scripts/overview-instrument.mjs` with three proved channels for the
figures.

## A replica restarted mid-session still serves its first browser a thin aggregate, and nothing on screen says so

Added 2026-10-10 by Task 4.7.3, which repaired the half of this a gateway can
repair and could not reach the other half.

**What was repaired.** `sendSnapshot()` recomputed the aggregate on connect and
on every subscribe, and a join taken during an outage draws four live prices and
eleven ranked sectors above `Of the 503 companies we track, none were heard from
in the last 5 minutes` — breadth and movers come from one eligibility pass over a
**5-minute** window on each bar's own `startsAt`, while a proxy or sector entry
has **no expiry at all**. The gateway now serves `lastBroadcastOverview`, so a
reload or a reconnect reads what every open tab reads. Held by
`market-gateway.process.test.ts`' _"serves a NEW browser what was last
broadcast, not a fresh join"_ and `pnpm break
the-fresh-join-recomputes-the-aggregate`.

**What is not, and why it is not a memo's problem.** A replica restarted
mid-session has no last broadcast **and** no market state. Entry 8 measured its
own upstream feed refused for **45.8–46.5 s**, and the platform does not
terminate the outgoing replica until ~46 s into the new one's life — so the
browsers that migrate arrive at a process whose feed is seconds old, with a live
map holding one batch or none. **Nothing a 46-second-old process can compute is
better than what the reader's own tab already holds**, so no amount of gateway
memory fixes it: the figures fall back to the last stored closes for about a
minute while the map refills, with nothing on screen saying anything is wrong.

**The one thing that would preserve them is withholding the aggregate frame
when there is no last broadcast** — a browser that holds figures keeps them —
and it was **refused with a reason**: an absent memo is also every cold load of
a process that has heard nothing, so withholding deletes Story 4.2's
`all-stored-one-session` and `no-provider-configured` states from the landing
page on a cold load, on every out-of-hours visit and on every deployment with
`MARKET_DATA_PROVIDER=none`. Discriminating the two needs a judgement about
whether an aggregate is _poorer_, which Story 4.7's Gate 1 rejected in the
browser for the same reason it is unattractive here: a second place that has to
know what poorer means. The three candidates, none costed: the browser refusing
a poorer aggregate for a bounded window after a `1001`; a readiness gate that
keeps a replica out of rotation until its own feed has delivered (which no
no-provider deployment could ever satisfy); and saying so on screen, which is a
connection word on `/` and is out of Story 4.7's scope by decision.

**What nothing mechanical can see.** The window is a property of a platform
rollout against a vendor handshake, so it cannot be produced by a test: the
process suite can make a gateway with no memo serve a computed aggregate (it
asserts exactly that, as the cold-start arm) but not that the aggregate is
_thin_, because thinness is the live map's and the live map is the thing a
restart empties. **Owner: a condition — the first deploy mid-session that
somebody watches `/` across**, which is also the only way to size the window in
figures rather than inferring it from entry 8's two readings.

**And what the CHROME does in that window was mis-stated everywhere this was
described, corrected 2026-10-10 by Task 4.7.3 from source.** Story 4.7's
`STORY.md`, its Gate 1 record and two task briefs all say the deploy window
runs _with the status bar reading `LIVE`_. **Mid-session it does not.** During
the arriving replica's refusal loop `StreamConnection` alternates
`socket-opened` → `error-frame` (`phase: "refused"`) → `closed`, and
`feedStatusFrom` returns **`disconnected`** across the ~3 s gaps between
retries and the whole window before the first frame, then **`stale`** once
inbound is current with no observation. `live` is reachable there **only out of
hours**, where `if (!marketOpen) return "live"` fires before the observation
test — and the one deployed reading behind the claim
(`12:37:40 DISCONNECTED → 12:37:45 LIVE`) was taken at **08:37 ET,
pre-market**. So the gap is the **figures'** silence rather than the chrome's:
mid-session the chrome does flip for most of the window while the figures
quietly fall back. Read from source and **unmeasured against a real rollout**,
which is what the sitting below would settle.

**Re-measure:** watch `/` across a rollout during a session with the frame log
running, and read the proxy strip's `state` and the breadth footer's `measured`
either side of the reconnect; `GET /diagnostics/feed`'s `observedAt` on the
arriving replica is the same question from the server's end. Record the status
bar's word at ten-second intervals too, because the claim above is read from
source.

## `ORDER HELD` stays on while a re-taken pin moves every row, and the repair is the hold's rather than the recovery's

**Produced 2026-10-11 by Task 4.7.6**, in Chromium, and the half of it that
needs no key press was not part of the decision that left the first half
standing.

`Region` reports _a reader is within this region_ by combining non-bubbling
`pointerenter` / `pointerleave` with **bubbling** `focusin` / `focusout`. So a
focus move **inside** the region fires `focusout` and then `focusin`, and
`useOrderHold` answers the pair by releasing the pin and taking a fresh one
against `latest.current` — _the last frame drawn_, not the order on screen.
Story 4.6 handed this over as a known consequence of two correct decisions
(Task 4.6.5's closing note) and it was left unrepaired because changing shipped
hold behaviour needs the measurements Task 4.5.7 took.

**What Task 4.7.6 adds is the measurement and a second trigger.** With the five
gainers' membership held still so the pin is the only thing that can move a row:

| Drive                                             | Order drawn                     | Badge        |
| ------------------------------------------------- | ------------------------------- | ------------ |
| focus rank 3, then a frame that re-ranks all five | `SMCI FSLR NVDA AMD TSLA` (pin) | `ORDER HELD` |
| one `ArrowDown`                                   | `TSLA AMD NVDA FSLR SMCI`       | `ORDER HELD` |
| no key press at all, membership 5 → 1 → 5         | `TSLA AMD NVDA FSLR SMCI`       | `ORDER HELD` |

Three things in that are worth more than the fact itself.

**A press of `ArrowDown` moved the reader one row UP the screen.** The key
handler reads the DOM order at the moment the key goes down, so it lands on the
row that _was_ below — and the re-pin then draws that row above the one they
came from. Measured: rank 3 → `AMD`, which the new order puts at rank 2.

**The second trigger is Task 4.6.5's own focus recovery**, which calls `focus()`
on another element inside the same region and therefore fires the same pair. So
a degradation that empties a list re-pins against the **emptied** frame, and
every row moves when the feed returns — under a reader who pressed nothing and
never left the region. The hold, which exists precisely to stop a list moving
under a reader, cannot protect against the one transition that moves it most.

**And two shipped claims were falsified and amended, not rewritten.**
`use-order-hold.ts` said _"there is no state in which the badge is on and the
order is moving"_ and `Movers.tsx` said _"there is no state in which the head
says `ORDER HELD` over a region that is re-ordering"_. Both are about one value
being unable to disagree with itself, which is true; neither covers the value
being **re-taken**. Both carry a dated amendment pointing here.

**The recommendation, not taken here because it changes shipped behaviour.**
Release the pin on `focusout` only when focus has actually **left the region** —
the information is in the event (`relatedTarget`, or the box's own
`contains()`), and `pointerleave` already has that semantics for free, which is
why only the focus half of the pair is wrong. That is one condition in
`Region`'s `blurred` handler and makes _the first of the two sources to fire
owns the pin_ true of a move within the region as well as of a hover-then-tab
arrival, which is what `useOrderHold`'s own docblock already claims. It is
**not** a change to `useOrderHold`, which is why it is cheap; what it costs is
that a reader who never leaves the region never sees a newer order, which is the
judgement Task 4.5.7 owns. **Owner: the human, under Story 4.7's Gate 2.**

**Re-measure:** `pnpm e2e overview-degraded-stops.spec.ts -g "ONE arrow press"`
asserts today's behaviour, including the badge, so it goes red the day the
recommendation is taken — which is the signal rather than a nuisance. The
companion arm is `-g "FOCUS RECOVERY is itself such a move"`.

## The landing page now states two instants about one aggregate, a minute apart, and both are correct

Task 4.7.4 put an age beside the denominator in `Market breadth` and `Movers`:
`Nothing newer than Sep 16 · 14:02 EDT has reached us.`, built once in
`measured-set.ts` and read by both regions. The instant is the observation
interval's **end** — `observedAt` plus `OBSERVATION_INTERVAL_MS` — because
`observedAt` is a bar's own `startsAt` and `LIVE-DATA.md` §7.3 measured, with a
control, that `t` marks the **start** of the minute a bar describes. A raw read
under-states the reach by a minute in the direction that makes a healthy feed
look behind, which is Task 3.3.4's defect; `the-footer-age-is-the-intervals-end`
refuses it and `pnpm break the-footer-age-drops-its-interval` proves that.

**The gap is the screen rather than either sentence.** Three shipped surfaces
print the same `observedAt` **raw** as a _through_ claim — `OverviewSourceNote`'s
`Observed through`, `FeedIndicator`'s `Showing data through` and the proxy
strip's per-cell `from hh:mm` — so on one page, from one frame, a reader can
meet `Observed through Sep 16 · 14:01 EDT` at the foot and `Nothing newer than
Sep 16 · 14:02 EDT has reached us.` in the middle. **Both are true about
different subjects**: the first names the newest **bar**, the second the instant
after which nothing has reached us. Nothing checks that the pair stays
explicable, and nothing can: each surface is individually correct and
individually tested, which is `docs/GAPS.md` entry 13's two-true-halves shape
with the halves a minute apart rather than a word apart.

**It was not repaired here by decision, not by omission.** Changing
`Observed through` is a second visible change to a sentence Task 4.8.12 settled
ten days ago, and `Showing data through` is Story 3.10's one-home staleness
sentence, which `one-home-for-the-strip-staleness-sentence` holds. The two
candidate resolutions — make every _through_ claim the interval's end, or make
this one the bar's own instant and reword it — are one owner's call across four
surfaces rather than four tasks' each.

**Owner: a condition — the first state grid that photographs the source note
and either region in one frame**, which is Task 4.7.9's by construction at 1440,
where the page is one column of regions and the note is its foot.

**Re-measure:** open `/` during a session at 1440, read the breadth footer and
the source note's `Observed through` from one settled page, and record whether
the two instants differ and by how much. The absent arm is free on any gated
machine — CI's store holds zero bars, so `observedAt` is omitted and **neither**
sentence is drawn.

**Verdict 2026-10-12 by Task 4.7.9, whose grid is the owning condition: the pair
is PHOTOGRAPHED, the measurement is one minute, and the surface count is FOUR
rather than three — so it is an owner's call now rather than a finding.**

Produced at 1440 from one frame, both strings verbatim off a settled page:

```text
source note    : … OBSERVED THROUGH Sep 16 · 14:01 EDT
Market breadth : … Nothing newer than Sep 16 · 14:02 EDT has reached us.
Movers         : … Nothing newer than Sep 16 · 14:02 EDT has reached us.
```

**One minute apart, both correct, and co-visible** — at 1440 the page is one
column of regions with the note at its foot. `e2e/specs/overview-degraded-grid.spec.ts`
row `05-session-running` is the row; `DEGRADED_GRID_PHOTOS=1` produces the
picture.

**The fourth surface was not in this entry and it reads the OTHER field.** The
three named above draw `observedAt`. `Market proxies` draws
`Sep 16 · 14:01 EDT · change from 2026-09-15's close`, and its middle clause —
`last prices of the session`, which appears between the instant and the basis —
is derived from **`computedAt`** through the trading calendar
(`market-proxies.ts`' `sessionTiming`, which argues it: there is no clock in the
browser to read and `a-second-clock-on-the-landing-page` refuses one on this
route). So one screen, from one frame, states the figures' instant **three
ways** and qualifies the session from a **fourth** field — and a reader meeting
`14:01` at the top, `14:01` at the foot and `14:02` in the middle has no way to
know the middle one is an interval's end.

What this does **not** change is the disposition: still not repaired here, and
for the reason this entry already gives — two of the three candidate resolutions
rewrite sentences another story settled, and the fourth surface makes it one
owner's call across **four** surfaces rather than three. What has changed is
that the owner now has the picture and the arithmetic rather than an argument.

**Re-measure (unchanged, plus one line):** and read `Market proxies`' qualifier
beside the other two, because it is the surface whose clause comes from the
field the other three stopped reading.

## The 2,000 ms floor is derived from a local pair, and a phone on cellular can cross it before the first frame

`useWaited`'s `SAY_NOTHING_ARRIVED_AFTER_MS` is **2,000 ms**, and it is the
instrument that turns four regions from _empty_ into _saying so_: `No prices
yet.`, `No count yet.`, `No sector moves yet.`, `No moves to rank yet.` The
number is measured rather than argued — time from navigation to the first
overview frame painting a figure, **277, 174, 182, 193, 184 ms**, five runs,
2026-09-26 — and the floor was set an order of magnitude above the slowest of
those precisely so that nobody in ordinary use ever sees the sentence.

**Every one of those five runs was a laptop talking to a dev server on
`localhost`.** The measurement bounds the _render_ and bounds nothing about the
link. On a phone on cellular mid-session — the sitting Task 4.7.10 owns — the
first frame has a TLS handshake, a WebSocket upgrade and a radio wake in front
of it, and 2,000 ms is a perfectly ordinary number for that sequence. When it
is crossed, all four sentences appear **and are then replaced by figures**,
which is exactly the promise-the-next-frame-breaks the floor exists to prevent:
the terminal sentence is the one state on this screen that claims _nothing is
coming_, and a reader who has just read it watching the page fill in has been
told something false by a timer.

**It is the floor's own failure mode rather than a regression.** The hold
`usePendingPanel` carries — a treatment that must not come _and go_ — was
deliberately left off this hook, on the recorded ground that this sentence is
_replaced by figures and never by itself_. That ground is a statement about
which state follows which, and it is true; what it does not cover is the state
arriving in the first place when it should not have.

**Nothing mechanical can see it.** `pnpm e2e` drives a browser against a pair
on the same machine; `pnpm verify` has no server at all; the harness in
`e2e/support/feed.ts` can _withhold_ a frame for ever but cannot make a real
one slow in the way a radio does, and a `page.waitForTimeout` before a send
would be this repository asserting its own number back to itself.

**Owner: Task 4.9.8's sitting** (corrected 2026-10-12 by Task 4.9.5 — this
read `Task 4.7.10's sitting`, a **complete** task whose sitting did not happen,
since Story 4.7 ships owing AC 5b; `THE-SITTING.md` is the protocol and
`LIVE-REHEARSAL.md`'s 4.7 row is where it lands), which is the only instrument in this
repository that is a real phone on a real network.

**Re-measure, and a phone can perform it unaided:** on a handset on cellular
(not on the venue's Wi-Fi), with the market open, cold-load `https://<the
deployed frontend>/` from a tab that has never been opened — a reload reuses
the socket's DNS and TLS and is not the case. Watch the four regions. Record
**(a)** whether any of the four sentences is drawn at all, and **(b)** if one
is, whether figures replace it afterwards. Either sentence drawn on a load that
then fills is the gap firing. Repeat three times, and record the signal bars:
the arm that matters is one or two, not five. The same run answers it for a
cold load against a **restarted replica**, which serves browsers for 45.8–46.5 s
before its own feed authenticates.

## `serveFeed`'s default still answers the browser's own retry, so a produced `disconnected` self-heals in about two seconds

`e2e/support/feed.ts`' `routeWebSocket` callback answers **every** connection
with a `live` snapshot, including the one the browser dials after a `drop()`.
`ABNORMAL_FIRST_MS` is **2,000 ms**, so a produced disconnection lasts about
two seconds and then the page is back on `LIVE` — which means **no spec that
visited any route had ever held a `disconnected` state for longer than that
until 2026-10-10**, and an assertion written inside that window was reading a
page that was about to heal itself.

**It is Task 3.10.9's fourth recorded instrument error arriving a second time.**
The repair for it lived in `scripts/state-grid.mjs`, which was deleted at that
story's close, and **it was never carried into the shared harness** — so Task
4.7.1 had to re-derive it two epics later. That is the cost of a throwaway
instrument carrying a repair rather than only a finding.

**What is repaired and what is not.** `serveFeed` now takes
`reconnect: "refused"`, which closes every connection after `drop()` and holds
the state for the length of an assertion; `feed.refusals()` counts the retries
it closed, which is what tells _the retry was refused_ apart from _the page
stopped retrying_. **The default is unchanged and is `"served"`**, deliberately:
`market-reconnect.spec.ts` exists to watch the retry **be** answered, and
`security-gap-fill.spec.ts`' quiet refill is driven by the connect sequence the
default serves. So the hazard is live for every spec that does not opt in, and
the shape of it is invisible — a healed page and a page that never dropped are
the same page.

**One shipped assertion is known to be inside that window and is left standing
on purpose.** `security-feed-degraded.spec.ts` asserts the footer does not
match `/\blive\b/iu` after a drop. It cannot hold once the state is held: the
shipped sentence **is** `The live feed is not connected.`, so the word is
present in exactly the state the assertion was meant to forbid. The shipped
behaviour is right and only the assertion is weak; it is green today because it
reads before the sentence renders.

**Re-measure:** `grep -ln 'drop(' e2e/specs/*.ts` and read each hit for a
`reconnect:` option. Any spec that drops a feed and then asserts on a degraded
state without one is asserting inside a two-second window.
_Added 2026-10-10 (Task 4.7.1), written down 2026-10-12 (Task 4.7.11)._

## `observedAt` is the only wire instant a liveness rule may read, and no grep can tell the per-security instant from the aggregate's folded one

`the-send-instant-is-not-a-clock` is a **denylist**: it refuses `sentAt` and
`computedAt` in `feed-liveness.ts`, `stream-connection.ts` and
`live-feed.ts`, because both are readings of a process clock. The field it
**permits** had never been written down in either direction until 2026-10-12,
and it is `observedAt` — a bar's own `startsAt`, stamped by the market, which
is what `feedStatusFrom`'s 60 s wall-clock arm legitimately reads and what all
three guarded files legitimately mention.

**The permission is now recorded beside the check, with its two mechanics**: it
is the **start** of the interval a bar describes, so a comparison against now
adds `OBSERVATION_INTERVAL_MS` (Task 3.3.4's defect, met again one surface over
by Task 4.7.4); and it is **absent** when nothing has been observed, which is
why `feedStatusFrom` returns `stale` on absence rather than inventing a now.

**What nothing holds is the distinction a grep cannot see.** The aggregate
carries the **same field name** folded over 518 securities
(`WireMarketOverview.observedAt`, Task 4.8.12), so a future author feeding the
universe-wide instant into a liveness rule writes the identifier this check
permits. Story 4.7 refused exactly that, with a measurement: it would make
**every gated run and every no-provider deployment read `stale` during a
session**, and it would make `/`'s connection word computed over 518 securities
while `/securities/:symbol`'s is computed over one — a route-dependent
connection word. **Nothing mechanical holds the refusal**; the comment beside
`CLOCKS` is the record, and a positive list cannot be written because the two
instants share a name.

**Re-measure:** `grep -n observedAt packages/shared/src/feed-liveness.ts
apps/frontend/src/market/live-feed.ts` — every hit must be a **bar's**
instant. A hit that arrives from `WireMarketOverview` is this gap firing.
_Added 2026-10-12 (Task 4.7.11)._

## A backgrounded tab's feed word lags by a throttled timer tick and the tab does not redial at all, and no figure exists for either

`use-live-feed.ts` re-reads the view on a **5 s interval that is ungated by
visibility**, while the **retry** is gated on `visibilitychange`. Browsers
throttle timers in a hidden tab to **once a minute or worse**, so a phone in a
pocket or a tunnel — which is the actual 390 scenario this story is about —
holds a word that is up to a throttled tick stale **and does not dial again
until the tab comes back**.

**Both halves are read from source and neither has been measured.** The lag's
size depends on the browser's own throttling policy, which differs by engine,
by power state and by how long the tab has been hidden; the redial's absence is
structural but its cost to a reader — whether the word is already correct by
the time the tab is looked at, because `visibilitychange` fires before the
paint — is not. **No figure exists for this**, and this repository has no
instrument that can take one: `pnpm e2e` drives a foreground page, and a
`page.evaluate` that fakes `document.hidden` does not make the browser throttle
its own timers.

**Owner: Task 4.9.8's sitting**, which is a real phone that can be locked
(corrected 2026-10-12 by Task 4.9.5 — it read `Task 4.7.10's sitting`, a
complete task; the eight phone steps are still Task 4.7.10's and
`THE-SITTING.md` references them rather than restating them).

**Re-measure:** on the deployed site, market open, read the market-feed cell,
lock the phone for five minutes with the network up, unlock, and record the
word **and** how long it takes to change if it is wrong. Then repeat with the
network taken away while the phone is locked: the question is whether the word
on unlocking is `LIVE`, how long it stays, and whether the page reconnects
without a reload.
_Added 2026-10-12 (Task 4.7.11), from Task 4.7.10's own brief._

## `scripts/deploy-gap.mjs` hard-codes the 165 s watchdog rather than importing it

`watchdogMs: 165_000` is written as a literal in the deploy-gap instrument,
beside `DISCONNECTED_AFTER_MS` in `packages/shared`, which is the shared
constant three thresholds are now derived from — `KEEPALIVE_INTERVAL_MS` is
`DISCONNECTED_AFTER_MS / 3` since Task 4.7.7, and the same constant arms the
backend's vendor watchdog. **A second spelling of a number that is derived in
one place is a disagreement waiting for the first re-derivation.**

**It is not a wrong number today**, and that is why this is a gap rather than a
defect: Task 4.7.7 re-derived the keepalive and left **165 s unchanged**, so the
literal still agrees. What it cannot do is follow the next change. ADR 0036's
own rule is that these are dated observations to be **re-derived** rather than
tuned, so the next re-derivation is the condition this fires on.

**Why it was not simply repaired:** `scripts/` is outside every package's
`tsconfig` and reads no built output, so importing the constant means either
reading `packages/shared/dist` from a script that runs before a build or
re-stating the value with a comment. The honest cheap repair is the second, and
it is a judgement about an instrument rather than about shipped code.

**Re-measure:** `grep -rn '165_000\|165000' --include='*.mjs' --include='*.ts'
scripts packages apps` and check every literal against
`packages/shared/src/feed-liveness.ts`.
_Added 2026-10-12 (Task 4.7.11)._

## The break registry is one 4,300-line file, and a lost brace between two entries is a parse error rather than a wrong entry — made mechanical 2026-10-12

`scripts/breaks.mjs` is a single array of sibling object literals, so the edit
a merge makes to it is **a lost `},` between two entries**. That is not a rotted
`find` — it is a `SyntaxError`, and `every-break-can-still-land` was written
around the half that rots. **It happened three times inside Story 4.7 alone**,
and every one of the three was caught by somebody running
`node --check scripts/breaks.mjs` **by hand**.

**Measured before the repair**, with the brace on the last entry deleted:
`node scripts/check-invariants.mjs` exits **1** with **17 lines of output**, all
of them Node's module-loader stack, **no invariant named and no summary line at
all** — so the other 53 checks are neither run nor reported, and the red reads
as a fault in the harness rather than in the registry. The two clauses ahead of
the import cannot see it: a lost brace removes no `name:` line, and the
export-shape clause is inside the `then` the import never reaches.

**What is mechanical now.** `every-break-can-still-land` gives its dynamic
`import()` a rejection handler, so the same defect arrives as **one named
invariant failure with the other 53 still collected and reported**. The break
is `the-break-registry-stops-parsing`, whose substitution is the lost brace
exactly. It does **not** reproduce `node --check`'s line number, measured
rather than assumed: a rejected module `import()` hands back a `SyntaxError`
whose `stack` begins at `compileSourceTextModule`, and the `file:…:4263` / `^`
preamble is the loader's own report rather than a property of the error. The
message names the one command that gives the line.

**What is still not covered**, and it is the standing half: this proves the
registry **parses** and that each `find` is present once. It cannot prove a
substitution still **expresses** the defect it was written for — that needs
`pnpm break <name>`, which is outside `pnpm verify` because several entries
need a browser or a database.

**Re-measure:** delete any `  },` that closes a registry entry, run
`node scripts/check-invariants.mjs`, and confirm the failure names
`every-break-can-still-land` and prints the summary line. Then restore and run
`pnpm break the-break-registry-stops-parsing`.
_Added 2026-10-12 (Task 4.7.11)._

## At 390 the whole difference between _the market is shut_, _the feed has stopped_ and _the backend is gone_ is two cells at opposite corners, and no person has read them

Measured twice, on seven states (Task 4.7.2) and again on thirteen (Task
4.7.9): over the five content surfaces — the proxy strip, the sector ladder,
the breadth ledger, the movers pair and the source note — `closes present with
nothing observed`, `the feed stopped mid-session`, `the feed stopped with the
market shut` and `the backend unreachable` are **byte-identical, at every
width**. They are one aggregate, and `main` is a pure function of the
aggregate, so there is nothing in `main` to tell apart. The whole distinction
is carried by **the masthead's session word** (top right, from the wall clock)
and **the status bar's connection word** (bottom, sticky) — and at 390 those
are opposite corners of the viewport.

**This is ADR 0029's one-home rule working rather than a defect**, and the grid
encodes it as declared collision classes rather than as a count, so it fails in
both directions. What nothing mechanical can answer is whether **a reader
consults both corners**. Two figures are in front of whoever asks: the sticky
bar grows **109 → 149 px** at 390 when the feed stops and **109 → 169 px** when
the backend goes too (5.1% and 7.7% of a 780 px viewport), against **2 px** at
1440 — so whatever a person concludes at 390 says nothing about a desk, and the
reverse. It is a **height** rather than a line count: `innerText` is identical
however the sentence wraps.

**Owner: Task 4.7.10's sitting, which is Story 4.7's single owed row**, and
Story 4.9's rehearsal if the calendar takes it.

**Re-measure:** `DEGRADED_GRID_PHOTOS=1 pnpm e2e overview-degraded-grid.spec.ts`
reproduces all thirteen states at four widths in colour and greyscale in about
1.4 minutes; rows 10, 11 and 12 are the three in question. The reading a
machine cannot take is a person's.
_Added 2026-10-12 (Task 4.7.11)._

---

## An aggregate is checkable by nothing, and this is what would catch one that is quietly wrong

**The claim.** `/` draws four aggregates — four proxy figures, eleven ranked
sectors, breadth over 501 equities, two ranked mover lists. **Every one is
correct or quietly wrong, and nothing in this repository can tell which.** A
breadth count that transposes `advancing` and `declining`, a mover list cut over
the wrong population, a sector row paired with the wrong benchmark — each of
those renders as a well-formed, correctly-coloured, plausible figure. **There is
no shape to be wrong.** This is the one thing Epic 4 owes that Epic 3 did not.

**Why nothing mechanical reaches it.** The guards that exist are real and they
guard **provenance and structure**, not **value**: `one-producer-of-the-overview-aggregate`
holds that there is one computation rather than three,
`breadth-is-counted-over-the-equities-alone` holds the population,
`the-population-is-never-a-literal` holds the denominator's source,
`one-pairing-of-a-sector-and-its-benchmark` holds the pairing, and
`one-comparator-for-the-order-of-a-move` holds the ordering rule. **All of them
are satisfied by an aggregate whose arithmetic is wrong.** And no test can close
the gap: **CI's store holds zero bars**, so every gated run draws `measured: 0`,
`eligible: 0` and two empty lists — **no gated machine has ever seen a breadth
figure at all, not a wrong one.** Every browser assertion runs against a frame
this product's own encoder produced, which is internal consistency and not a
market.

**What would catch it, and it is a person with an external list.** Of the four
aggregates, exactly one is checkable against something outside this product in
seconds: **`Movers` — ten tickers and ten percentages, comparable with any
public market screen in about fifteen seconds.** Breadth's five integers can be
compared with nothing; a proxy's price is a single quote; a sector row is one
ETF's own move and is checkable but is also the aggregate least likely to be
wrong, because it has no denominator at all. **So the answer to _what would
catch a quietly wrong aggregate_ is: a person reading the movers list beside a
public screen.** That is a legitimate answer and it is written down as one
rather than left implied.

**Owner: a person, at the cadence below.** Not an epic and not a story number.

**Condition — and it is two conditions, both of which make the external check
cheaper than the alternative:**

1. **Every sitting that fills a rehearsal row for a ranked surface takes the
   movers comparison first**, because it is fifteen seconds and it is the only
   external evidence available. `LIVE-REHEARSAL.md`'s 4.5 row and
   `THE-SITTING.md`'s step 1 both say so.
2. **The first aggregate region whose figures cannot be reconstructed from the
   frame the browser received.** Today they can — a top-N is a selection and
   every row carries its own key, so ordering, uniqueness and the interleave are
   checkable **from the frame**, and breadth's counts can be recounted from
   `GET /securities`' `lastCloses` in the session basis. The day a region ships
   a figure that is not reconstructible from what the wire sent, the external
   check stops being an improvement and becomes the only evidence there is.

**Re-measure:** there is no command. `pnpm e2e overview-breadth-counts.spec.ts`
asserts the screen equals the frame that drove it — a pass-through, stronger
than structure and **silent about whether the frame is right** — and its third
test, the independent recount from `lastCloses`, **skips on CI and on the
`observed` basis.** The reading is a person's.
_Added 2026-10-12 (Task 4.9.5), answering Story 4.9's acceptance criterion 5._

> **CONDITION 2 HAS FIRED — 2026-12-28 (Task 8.6.5), and the firing surface is
> not on `/` at all.** `get_industry_breadth` (Story 8.6) publishes
> `18 up, 2 down, 0 flat of 20 measured` for `NVDA`'s industry group, and
> **nothing a browser receives can reconstruct those three counts.** The
> market-wide count can be recounted from `GET /securities`' `lastCloses` in
> the session basis; this one cannot, because the frame carries per-security
> figures only for the four proxies, the eleven sector benchmarks and the ten
> mover rows — never for the twenty members of an industry group. The browser
> is handed the tally and nothing it is a tally of.
>
> **What the spec Story 8.6 shipped does reach, and what it does not.**
> `investigation-synthesis.spec.ts` grounds the claim's **population** outside
> the page — the industry NAME is checked against `GET /securities`' own
> `industry` field for the subject, a different route over a different table
> (Task 8.6.4 proved it with a plant). So _which twenty_ is externally
> checkable. **How those twenty moved is not**, on any machine, by anything.
>
> **And the external check is HARDER here than for `Movers`, not easier.**
> Fifteen seconds against a public screen answers ten tickers and ten
> percentages; answering this one means reading twenty securities' five-minute
> direction off a public screen and tallying them by hand against a window this
> product measured and the screen did not. So the condition fires and the
> remedy named above does not transfer — what transfers is the **subset**
> relation: the industry count is provably a slice of the market count drawn
> two rows above it, off one pass over one market at one instant, so the two
> can disagree with reality together but cannot disagree with each other.
> `Owner:` unchanged — a person — with the condition now **met** rather than
> watched.

---

## One shipped spec file is BINARY to `grep`, and a `grep -r` over the tree reports it as ABSENT rather than empty

**The claim.** `e2e/specs/overview-degraded-grid.spec.ts` contains a literal
**NUL byte** at byte offset 18,431 — deliberately, as a key separator:

```ts
.map((surface) => `${surface}\x00${reading[surface] ?? "\x01nothing"}`)
```

`file` reports the file as `data`. **GNU/BSD `grep` and ripgrep treat it as
binary and silently skip it**: `grep -c "import"` on a file containing eight
`import` lines prints **nothing at all** and exits 1. **Not zero. Absent.**

**Why it matters more than it sounds.** It produced a **false conclusion inside
the task that found it** (Task 4.9.3): two guards Task 4.7.9 records as
shipped — `the-session-word-has-one-home-and-it-is-the-masthead` and
`one-aggregate-the-empty-join` — were reported as _described in prose with no
mechanism_. They exist, at six sites. This is `CLAUDE.md`'s _a claim about a
mechanism reads identically whether the mechanism is there or not_, arriving
from the **opposite** direction: **the mechanism is there and the instrument
says it is not.** And it means Task 2.3.9's universe sweep has a hole exactly
there — that file carries `tracked: 503` ×7, `eligible: 503`, `measured: 503`,
and `/** CI's permanent state: 518 securities, zero bars, and four unknowns. */`,
none of which a `grep -rn` sweep can find.

**What is NOT affected.** `pnpm invariants` reads every corpus with
`readFileSync(path, "utf8")` and shells out to no grep — verified. So the build
is unexposed; **humans, agents and any shell-based audit are.**

**Re-measure:** `grep -c import e2e/specs/overview-degraded-grid.spec.ts; echo
"exit=$?"` prints nothing and `exit=1`;
`git grep -c import -- e2e/specs/overview-degraded-grid.spec.ts` prints `8`.
**Use `git grep`, or `grep -a`, for any audit that must be complete.**

**Owner: whoever next sweeps a figure across this tree.** Condition: the first
audit that reports a count over the tree without saying which tool took it.
_Added 2026-10-12 (Task 4.9.5), found by Task 4.9.3._

---

## `scripts/breaks.mjs` claims one entry per invariant, and nothing checks that direction

**The claim.** `breaks.mjs` line 3 states _"One entry per invariant in
`scripts/check-invariants.mjs`"_, and `CLAUDE.md` states _"Every one is
break-verified by a `pnpm break` entry."_ **Neither is checked.**

`every-break-can-still-land` checks **breaks → files**: that each entry's `find`
text still occurs exactly once. Its own comment says so, and says what it cannot
do. **Nothing checks invariants → breaks.** There are **55** invariant ids and
**157** break entries, of which about 75 target `pnpm invariants`, and the
pairing is carried **only in each break's `proves:` prose** — break names
deliberately describe the **defect** rather than the invariant, so no mechanical
link exists.

**The finding is the unreliability rather than a count.** Matching `expect`
strings against invariant source leaves ~22 ids unattributable, but that list is
itself wrong: `expect` strings are fragments of messages assembled across
template literals, so `the-overview-note-dates-the-arithmetic` plainly proves
`the-overview-note-dates-an-observation` and a matcher misses it. **The pairing
cannot be audited, so the claim cannot be checked, so a deleted invariant's
orphaned break and an invariant that never had a break are both invisible.**

**The repair, specified rather than taken:** add a `proves: "<invariant-id>"`
field to every break whose `command` is `pnpm invariants`, and one invariant
asserting the correspondence in **both** directions — every such break names an
existing invariant id, and every invariant id is named by at least one break.
That turns a prose claim in a file header into a `verify` step, which is this
file's own first rule. Break: delete the `proves` id from one entry; separately,
add an invariant with no break.

**Owner: the next change that adds an invariant.** Condition: the first
invariant added after 2026-10-12 — at which point the correspondence is one
field rather than a retrofit over 75 entries.
_Added 2026-10-12 (Task 4.9.5), found by Task 4.9.3._

---

## `changePercent` crosses the wire unrounded, and that is a decision rather than an oversight

**The claim.** `changePercent` in `packages/shared/src/live-change.ts` is
`((close − previous) / previous) × 100` and **nothing rounds it**, so a real
figure carries a 16-digit float — `1.6244720133889459` verbatim off this
product's own encoder — where the screen draws `1.62` at
`PERCENT_DISPLAY_DECIMALS`. Measured by Task 4.8.4: **~13 bytes a figure, ~350
bytes a frame** on a 25-figure aggregate whose ceiling is 4,078 B — **9% of the
aggregate**, and it is paid on every figure on every other frame too.

**The decision, taken by the owner on 2026-10-12: it stays unrounded.** Task
4.8.4 said in as many words to **ask rather than assume**, and the reason to ask
is that it is a **wire** change and a **product** decision, not an optimisation.

**The argument both ways, recorded so it is not re-litigated.** _For rounding_:
~350 B a frame off every aggregate, free, with no visible change — the screen
already draws two decimals. _Against_: **a consumer that re-ranks needs more
precision than the screen shows.** `moveRankingKey` is keyed on the
**displayed** figure today, so a browser is unaffected — but an agent or a later
analytical tool that sorts on the raw value would be, and ~1–2% of adjacent
pairs in a top-5-each-way are already display-equal and therefore structurally
immobile. **350 bytes buys a correctness property that is expensive to get
back**, and invariant 1 means the figures a tool reasons over must come from the
deterministic layer at full precision.

**Reversal trigger, condition-shaped:** the first frame whose measured size
exceeds its stated ceiling, **or** the first consumer of the aggregate that
rounds before ranking. Either makes the trade different; neither has happened.

**Re-measure:** `rg -n "changePercent" packages/shared/src/live-change.ts` for
the absence of rounding, and Task 4.8.4's record for the byte figures.
**Owner: Epic 14 if the first condition fires, Epic 10 or Epic 7 if the second
does** — whichever consumer arrives first.
_Added 2026-10-12 (Task 4.9.5)._

---

## Two product defects Epic 4 found and routed rather than repaired

**Confirmed out of scope by the owner at Gate 1 on 2026-10-12**, and recorded
here so that _routed_ does not decay into _forgotten_. Neither is Epic 4's and
neither is `PRODUCT_SPEC.md` §28's.

**1. ADR 0028's 160 ms cover is drawn over both plots during a refill nobody
asked for.** The defect `security-gap-fill`'s **repaired** predicate now
actually catches: every residual failure is `sample 0: ChartPending over Price`
**and** `over Volume`. 5.6% pooled over 144 executions at four workers
(Wilson 95% CI 2.8–10.6%), **0 / 24 at one worker**. **The old predicate read
zero against a deliberately covered page**, which is why this went unseen.
**It must not be counted in a flake rate** — a red there now means something.
**Owner: the developer.** Condition: the first reader report of the chart
greying during a session, or the next change to `withLiveEdge`'s refill path.

**2. A `color-contrast` reading of 4.32:1** on the result surface's active
option — `#0f7b50` on `#e7e8ef` at 13 px, against the 4.5:1 floor. **Reachable
on `main` today by typing a different letter**, and present on the full
universe as well as the trimmed sample. This is the **fifth** firing of
`VISUAL-LANGUAGE.md`'s standing exception (it had fired four times), and Task
4.9.6 corrects that count so the next reader does not record it as a first.
**Owner: UX/Design, through the standing-exception procedure** — adopt the
intent, not the value, and record the measurement beside the token. Condition:
the next change to the result surface's palette.
_Added 2026-10-12 (Task 4.9.5)._

---

## A replayed overview aggregate would compute over TODAY's universe, and the store holds no membership history

> **Half-discharged 2026-10-13 by Task 5.1.5, and the entry stays for the half
> that cannot be.** `security_memberships` exists — migration `0012`, append-only,
> one row per transition, written by `pnpm universe` inside the transaction it
> already runs, by a **state diff against the history** rather than from the
> transitions a run performed (the obvious implementation would have shipped an
> **empty table**, because a run over an unchanged universe changes nothing).
> Measured on a populated store: the first run wrote **518 rows**, the second
> wrote **nothing**. **What no mechanism guards is the part below**: nothing
> stops a replayed aggregate from reading `currentMarketState` and filtering on
> `status` as it does today, because nothing reads the new table at all yet —
> and the history **begins at 2026-10-12**, so a replay of any earlier session
> must refuse rather than fall back. Both constraints are written into Epic 13's
> own `EPIC.md`. **Re-measure:** `git grep -n security_memberships -- 'apps/'` —
> the day that returns a read site, this entry's remaining half is testable and
> owes an assertion that an earlier date refuses.

**This entry exists because ADR 0038 said it did.** The ADR's consequence list
records the point-in-time universe problem and states that it _"is recorded in
`docs/GAPS.md`"_ — **and it was not**, found 2026-10-12 by Task 4.9.4 going to
use it. That is `CLAUDE.md`'s own named defect: a claim about a mechanism reads
identically whether the mechanism is there or not. **Writing the entry is the
repair**; ADR 0038 now carries a dated amendment saying so, and the constraint
is also written into **Epic 13's own `EPIC.md`** in words that epic can act on,
because a hand-off belongs in the recipient's file rather than behind a pointer.

**The claim.** The landing page's four aggregates are one pure join over
`currentMarketState`, a closes lookup and an `asOf`. **`currentMarketState`
filters to `status = 'active'` against the universe as it stands now**, and the
store records **no point-in-time membership** — no column, no table, no audit
row saying which securities were tracked on a past date.

**And the universe has already moved, which makes this dated rather than
hypothetical.** Task 2.3.9 untracked `PSKY` and `WBD` on 2026-10-12 — the vendor
had never heard of either — taking the tracked set **518 → 516** and the equity
population **503 → 501**. Their rows and their ~215,161 stored bars are intact,
because `untracked` keeps everything; what changed is a predicate. **So a replay
of any session before 2026-10-12 must count 503 equities and will count 501 if
it filters on `status`.** True of the store today.

**The rule it violates** is `UNIVERSE.md` §12.2's: filter on `status` when
computing over the market we track **now**, never when showing or replaying
something we **stored**. A replayed aggregate is the second kind and would
behave like the first — counting securities that were not tracked then,
excluding ones that were. **Not a crash and not a blank: a well-formed,
correctly-coloured, plausible figure.**

**Re-measure:** `rg -n "status" apps/backend/src/market-state.ts` for the filter,
and `rg -n "point-in-time|membership" apps/backend/migrations/` for the absence
of the schema — it returns nothing today, and that absence **is** the gap.

**Owner: Epic 13's temporal plugin.** Condition: **the first caller of the join
whose `asOf` is not the wall clock.** The repair is additive and **starting late
is irreversible** — membership for past dates cannot be reconstructed from this
store, only written from the day somebody starts — so the decision belongs early
in that epic rather than at the point the first replayed breadth count is drawn.
A second, separate hole in the same path is already in this file: `closesAsOf`
takes the session and uses it only to decide **when to refresh**, never **what
to return**.
_Added 2026-10-12 (Task 4.9.5), discharging a claim ADR 0038 made about this file._

---

## `every-story-states-one-dependency` cannot see a disagreement about which EPIC a first story follows

**The claim.** The invariant added 2026-10-12 compares, per story, the set of
`N.M` identifiers in its own `**Depends on:**` line against the set in its
epic's `EPIC.md` table row — keyed on the `# Story N.M —` **heading** rather
than the directory name, because a re-order in this repository is always two
edits to the same fact in two files and the only way to get it wrong is to make
one. **47 stories compared, 47 agree.**

**What it cannot see, named here because the check's own comment names it.** The
brief for it said values outside the `N.M` pattern — `nothing`, `—`, `Epic N` —
should compare as **literals**. **That cannot be implemented as written, and
the expected agreement counts are the proof**: compared literally, four of
forty-seven are red today, all first stories, all defensible —

| Story | `EPIC.md`            | its own `STORY.md`                         |
| ----- | -------------------- | ------------------------------------------ |
| 1.1   | `—`                  | `nothing`                                  |
| 2.1   | `Epic 1 (1.6, 1.11)` | `Epic 1 (Stories 1.6, 1.11)`               |
| 3.1   | `Epic 2`             | `Epic 2 (2.6, 2.7, 2.9, 2.10)`             |
| 4.1   | `Epic 3`             | `nothing — this is the epic's first story` |

So the comparison is scoped to identifiers **belonging to the epic**, plus an
`Epic N` conjunct that fires **only where both sides name one**. **The residual
hole: a disagreement about which earlier epic a first story follows is invisible
unless both sides name one.** Story **4.1** is the live instance — `EPIC.md`
says `Epic 3`, its own file says `nothing — this is the epic's first story`, and
both are reasonable readings of a story that depends on an epic rather than on a
story.

**Re-measure:** `pnpm invariants` prints its own count; the clause reports
`47 stories compared, 0 disagree`. To see the hole, change one first story's
epic reference on one side only and observe that the check stays green.

**Owner: whoever next renumbers or re-orders an epic's first story.** Condition:
the first epic whose opening story changes which earlier epic it follows.
_Added 2026-10-12 (Task 4.9.5), and the disagreement with the brief is the
finding rather than the hole._

## The rail is an adjacency at `≥74rem` only, and nothing asserts it at any width

**Added 2026-10-13 by Story 5.1's close.** `/securities/:symbol` places its seven
regions by span in source order with `grid-auto-flow: row` and no
`grid-template-areas` at any breakpoint. At 1440 the arithmetic does produce a
right-hand rail — three Epic 5 regions in column 3, measured at **453 453 453**
— and the route's own comment says they _"share a column … rather than landing in
three unrelated corners of the page"_. **At 1024 that sentence is false**:
`.wide` collapses to `span 1`, `Abnormal-move indicators` and
`Relative performance` land in column 2 and `Anomaly history` lands in column 1
with `Connected securities` and `Relevant filings` between them, measured at x 41
and x 537.

**Nothing asserts it either way, at any width.** jsdom computes no layout, so the
rail and its absence render identically in every unit, component and integration
test; the browser suite asserts the regions' **order** and their tab stops and
says nothing about which column they resolve into. The claim this product makes
in prose — in the route's comment, in `VISUAL-LANGUAGE.md` and on the canvas —
is therefore **true at one width and unguarded at all four**.

**It is written as prose rather than made mechanical on purpose.** A
`pnpm invariants` grep cannot see a resolved grid track, and the browser
assertion that could — reading `getBoundingClientRect().x` for the three regions
at four widths — would pin a layout this epic is still filling, going red on the
story that legitimately changes it rather than on the defect. **Re-measure:**
`pnpm probe /securities/NVDA --all` and read the `grid` line. **The condition for
making it mechanical is the first story that makes the rail explicit at every
width** — at that point the claim stops being an accident of span arithmetic and
becomes a decision worth holding.

## Nine of this product's honest-nothing sentences are approved copy that nothing can check

**Added 2026-10-13 by Story 5.1's close.** `Relative performance` says one of
nine sentences whenever it cannot draw a comparison — `No comparison yet.`,
`Not heard from`, `No close to measure from`, `No move for this security yet`,
`No move for the reference yet`, `Measured from different closes`, `A
broad-market fund has no sector`, `This security is its sector's benchmark`, and
`level` for a difference of exactly zero. The owner approved all nine on
2026-10-13, so the register is inherited rather than re-invented by the stories
that fill the other two rail regions.

**What is guarded and what is not.** Each string is a named constant and the
component tests assert the right one appears in the right state, so a **state**
mapping to the **wrong** sentence goes red. What nothing checks is that a tenth
sentence written in a later story **matches the register** — short, no terminal
full stop except on the one region-level sentence, no connection word, and no
longer than the two-line reserve the derived cells are sized for. A longer
replacement re-flows every band under it and the region stops being one height,
which only `pnpm probe` can see. **Re-measure:** read the constants at the head
of `apps/frontend/src/market/relative-performance.ts` against this list, and
`pnpm probe --story market-relativeperformance--basis-refused --widths 390`.
**Owner: the first story that adds a tenth.**

## The 5-minute return has no external check, and its inputs are reconstructible from nothing the browser receives

**Added 2026-10-14 by Story 5.2's close.** `Abnormal-move indicators` draws a
figure whose two inputs are **minute bars held only in the backend's process
memory**. The frame carries the return, both endpoint instants and the observed
count — so a reader can check the **arithmetic** — but the two closing prices it
was computed from are on no frame, in no response, and in no store the page can
reach, because the window is fed by the live socket and there is **no
store-backed fill** (Gate 1 decision 3).

**This trips the second condition of _an aggregate is checkable by nothing_
verbatim** — _the first aggregate region whose figures cannot be reconstructed
from the frame the browser received_ — and the mitigation that entry prescribes
(ship the inputs) was taken only halfway: the instants ship, the prices do not.
Shipping both closes is **+2 numbers a frame** and was not taken because nothing
on the screen would draw them.

**So the only check that exists is a person with a public five-minute chart.**
`LIVE-REHEARSAL.md` row 5.2 carries it as item 4, fifteen seconds, and it is the
one item on that row that needs no judgement.

**Re-measure:** open the deployed page on a security that is trading and compare
the printed return with any public five-minute chart for the same name.
**Owner: the first sitting that fills row 5.2.**

## A pass-through browser spec proves fidelity, never correctness

**Added 2026-10-14 by Task 5.2.4, and it is a correction to a repair this
repository has been quoting for three stories.** Task 4.3.8 found four overview
specs green against a server with the ranking deleted, each furnishing the order
it then checked, and the repair — _forward the server's own frames_ — is
**necessary and not sufficient**. A pass-through forwards the bytes honestly, so
a producer broken into inventing a figure is drawn exactly as faithfully as a
correct one and **every _the page agrees with the frame_ assertion stays green**.

**Two shapes make a spec sufficient**, and a spec needs at least one: an
**independent recompute** (`overview-sector-ranking.spec.ts` sorts the displayed
figures itself; `overview-movers-ranking.spec.ts` recomputes all 503 moves), or
an **external reference** (`overview-breadth-counts.spec.ts` against
`GET /securities`; `security-abnormal-move.spec.ts` asking `GET /market-data`
whether a provider exists at all).

**The count, taken rather than assumed, 2026-10-14.** Of the five pass-through
overview specs: **three** carry a sufficient shape, **one**
(`overview-frame-sections.spec.ts`) asserts a frame contract where the question
does not arise, and **one** — `overview-movers-denominator.spec.ts` — is
insufficient **and says so in its own comment**: _`eligible` is a reduction with
no recoverable input on the frame_. That one is honest rather than broken, and it
is the shape this entry exists to keep visible.

**Re-measure:** for each spec using `openWithRecordedStream`, ask whether any
assertion would fail if the producer returned a plausible fabrication. If none
would, the spec proves fidelity only. **Owner: the next story that adds a
pass-through spec.**

> **Sharpened 2026-12-28 by Task 8.6.5 — the synthesis is the first claim in
> this product with NO FIGURE OF ITS OWN, and that changes what "sufficient"
> can even mean.** Every claim this entry's two shapes were written for carries
> a number: an independent recompute re-derives it, an external reference
> checks it. Story 8.6's composed claim carries **no digit at all**, by its own
> settled criterion — `Semiconductors & Semiconductor Equipment — the
five-minute move ran with its day`. There is nothing to recompute.
>
> **The example above was stale on the day it was written and is corrected
> 2026-12-28 by Task 8.6.6** — it quoted `… the price move set against its
breadth`, a string **struck at Task 8.6.3's own review** the day before this
> entry was added, and the sentence then changed a second time when Phase 3
> found that it named neither of the two spans it compares. The entry's
> argument is unaffected: a claim with no digit in it has nothing to recompute
> whatever its wording. Only the example moved.
>
> **What its spec does instead, and it is a third shape rather than one of the
> two.** `investigation-synthesis.spec.ts` grounds the claim's **population**
> against `GET /securities`' own `industry` field — a different route over a
> different table — and proves the grounding with a plant (a hard-coded
> `Widgets — the five-minute move ran with its day` turns exactly that
> assertion red and
> nothing else). So what is externally checked is **which group is being talked
> about**; the relation word (`with`/`against`/`neither`/`unmeasured`) is
> checked only against the two findings it was composed from, which is an
> internal consistency claim however faithfully the bytes travel.
>
> **The honest residue:** a synthesiser that inverted its own comparison — said
> `with` where the shipped rule says `against` — would be caught by a unit test
> over the relation table and by **nothing** in a browser, on any machine. That
> is acceptable here because the relation is a **total function of two findings
> the same frame carries**, so a reader can check it by eye from the rows
> beneath it; it would stop being acceptable the first time a composed claim
> rests on something the frame does not also show. **Owner for that: the first
> synthesis whose sources are not both drawn on the same screen.**

## Nothing measures what the trailing window costs on a machine serving a real market

**Added 2026-10-14 by Story 5.2's close.** The window's per-batch cost is
measured on one laptop against a furnished cadence, and three things about that
are not fixable from here: the cadence is furnished because **no offline feed in
this repository produces the real one**, a gapped Node sample inflates by a
factor the calibrator **does not divide out**, and the deployed replica has never
been instrumented at all. The figures are an **upper bound on the shape**.

**Re-measure:** the arms are in Task 5.2.5's record with their load averages and
n. **Owner: Epic 14, whose own figures carry the same three caveats.**

## No machine in this repository can draw a percentile at all, so every browser assertion about one is conditional

**Added 2026-10-14 by Task 5.3.4.** This is the sibling of _no gated machine has
ever seen a breadth figure_, with one turn more: a percentile needs **a measured
five-minute return AND a 60-session baseline**, and no machine here holds both.
CI's store is 516 securities and **zero bars**, so it has neither; a developer's
store has the baseline and **no market-data provider**, so the trailing window is
empty for ever and every `return` frame is `nothing-observed`.

**The consequence, stated plainly: every assertion in
`security-abnormal-move.spec.ts` about a drawn percentile is vacuous everywhere
except production.** The three that are not vacuous are the **negative** ones,
and they are grounded outside the frame: `GET /market-data` says whether a
provider exists at all (nothing observed ⇒ no figure ⇒ no comparison), and
`GET /diagnostics/baseline-cost` says whether the store holds `1m` coverage and
how many `sip` bars the baseline window holds — an upper bound on the
`sampleCount` a frame may claim, and on CI a flat refusal of any rank.

**Two breaks were performed on 2026-10-14 and both went red for the right
reason, which is also what showed the limit.** A producer fabricating a measured
figure with a `99th percentile` is caught by the **provider** claim — the
assertion that fires first — not by either percentile bound, because on a
machine with no provider the percentile claim is downstream of a figure that
cannot exist. The bound on `sampleCount` against `sipRows` has therefore
**never been exercised against a non-trivial value**, anywhere.

**Re-measure:** on a deployment with a provider and a baseline, open
`/securities/NVDA` mid-session and compare the drawn `n` with
`GET /diagnostics/baseline-cost`'s `sipRows` and with
`select sample_count from return_baselines` for that security. **Owner: the
first sitting on the deployed product after Epic 5 ships a percentile** — the
same sitting `LIVE-REHEARSAL.md` owes a person.

## No machine ON EARTH can draw the volume multiple, and the refusal is the shipped product

**Added 2026-10-20 by Task 5.5.4.** This is the percentile's entry one turn
further, and the turn is that it is not about **this repository**: the volume
multiple needs a **same-tape `iex` baseline** (Gate 1 decision 1), and the `iex`
tape begins on **2026-09-23**. Measured against the deployment on 2026-10-20 the
`iex` tape's median bucket holds **80 minutes** and achieves a relative standard
error of **10.65%**, against a target of 5% — so **NVDA, the best case in the
universe, cannot print one decimal and needs 132 sessions to**. On CI and on
every laptop there is no `iex` row at all, so the nightly pass writes **no row**
and every security is `no-same-tape-baseline`, permanently.

**The consequence, stated plainly: the six refusal sentences are what this story
ships, and the figure itself has been drawn only in Storybook.** Every assertion
in `security-abnormal-move.spec.ts` about a drawn multiple is vacuous everywhere,
including production, until the depth accrues. The one with teeth is the
**negative** claim, grounded outside the frame:
`GET /diagnostics/baseline-cost`'s `iexRows` at `0` means no same-tape baseline
can exist, so a drawn multiple is fabricated by construction —
`the-volume-multiple-is-fabricated-rather-than-refused` is that defect and it
went red on exactly that assertion.

**And the bound on `sampleCount ≤ iexRows` has never been exercised against a
non-trivial value**, for the percentile entry's reason above: the arm that fires
first is the one that says the tape is empty.

**Re-measure:** `curl "$BACKEND/diagnostics/baseline-cost?symbol=NVDA"` against
the deployment and read `volumeDispersion[tape=iex].relativeStandardError`
against `TARGET_RELATIVE_STANDARD_ERROR`. **Owner (re-owned 2026-10-29 by Task 5.7.6, because AC 8 forbids an epic number and Epic 5 is now closed): a condition — the first
session on which any security's `iex` bucket clears the floor.**
`LIVE-REHEARSAL.md` row 5.5 carries the sitting it owes, as **unwatchable**
rather than unwatched.

## The volume multiple is checkable against nothing on screen, and its comparand is worse than the percentile's

**Added 2026-10-20 by Task 5.5.4.** The percentile's entry below says a rank
against 4,620 samples from a table the browser never reads has no path to a
recompute. The multiple has **two** such halves: the numerator is a sum over
five minutes of a trailing window held in **process memory and on no frame**,
and the denominator is a **60-session per-minute median of one five-minute
bucket of the day** — a quantity nothing outside this product holds, including
every public chart a reader might check it against.

So the external check the percentile has — a public five-minute chart and a
calculator — **does not exist for this figure**. A reader with a volume chart
can see whether the last five minutes look busy; they cannot see whether they are
4.1× a typical minute at 10:05.

The frame carries the ratio, the counted `n`, the lookback, the bucket width and
the tape — enough to check the claim's **shape**, nothing to check the
**figure**. Shipping the bucket's own median would be a number no surface draws
and would still not be checkable.

**Re-measure:** there is nothing to re-run; this is discharged by a sitting that
compares the drawn multiple with `select bucket_medians[n] from volume_baselines`
and the page's own five minutes, or not at all. **Owner: the first deployed
sitting after the tape has depth.**

## A percentile is checkable against nothing on screen, and that is strictly worse than the return beside it

**Added 2026-10-14 by Story 5.3's close.** The five-minute return already tripped
_an aggregate is checkable by nothing_'s second condition — its two input prices
are in process memory and on no frame. **The percentile is worse**: it is a rank
against **4,620 samples drawn from 60 sessions of a table the browser never
reads**, so a reader, a spec and a screen-reader pass have **no path to
recompute it** from anything the page received.

The frame carries the rank, the counted `n`, the span and the baseline's tape —
enough to check the _claim's shape_, nothing to check the _figure_. Shipping the
breakpoints would be 101 numbers a frame for something no surface draws, and was
not taken.

**So the only external check that will ever exist is a person with a public
five-minute chart and a calculator.** `LIVE-REHEARSAL.md` row 5.3 carries it as
item 1. **Re-measure:** there is nothing to re-run; this is discharged by a
sitting or not at all.

## The percentile break cannot reach its own assertions on any machine here

**Added 2026-10-14 by Task 5.3.4.** `the-percentile-is-fabricated-rather-than-refused`
breaks the producer into answering a confident `99th percentile` where it should
refuse. It goes red — but **on the provider claim, not the percentile one**: a
percentile needs a measured return, which needs a trailing window, which needs a
provider, and **no machine here has one**. So the spec's `sampleCount ≤ sipRows`
assertion has **never been exercised against a non-trivial value**.

**Re-measure:** run `security-abnormal-move.spec.ts` against a deployment with a
provider configured and a baseline written, and confirm the percentile-specific
arm fires rather than the provider arm. **Owner: the first deployed sitting.**

## Nothing measures how much fatter the opening bucket actually is

**Added 2026-10-14 by Story 5.3's close.** The region states a known bias — _the
opening 30 minutes is the fattest-tailed bucket, pooled, this reads high_ — and
**nothing measures by how much**. If the opening bucket's 99th is 3× the
midday bucket's, _reads high_ is an understatement a reader will act on; if it is
1.1×, the sentence is noise occupying a line in a 142 px region.

The measurement is cheap and nobody has taken it: bucket the existing 2.19 M
samples by minute-of-session and compare the 99th percentile of the first six
buckets against the rest. **Re-measure:** that query against
`return_baselines`' own inputs. ~~**Owner: the first story that re-opens the bias
clause, or Story 5.6 when it scores this factor.**~~

**Amended 2026-10-21 by Task 5.6.1 — the owner condition FIRED (both halves of
it at once), and the half of this entry that was a RISK is discharged while the
half that is a MEASUREMENT is not.**

The clause was re-opened for an unrelated reason: `high` is one of the four
`ANOMALY_BANDS`, and this sentence draws in the region Story 5.6 puts the band
**word** in (a per-row chip at Task 5.6.7, moved into that region's head slot
the same day — the collision is with the word, and the word is still there), so
`anomaly.ts`'s own reversal trigger — _"the first surface that needs
to say **high** about something other than an anomaly score on the same
screen"_ — had already fired on it, undetected, since 2026-10-14.

**The repair deletes the verdict rather than measuring it.** The clause now
reads `· opening 30 minutes — the fattest-tailed bucket, pooled` and makes **no
claim about magnitude at all**. So the risk this entry described — _"if it is
1.1×, the sentence is noise occupying a line"_, and worse, _"if the opening
bucket's 99th is 3× the midday bucket's, `reads high` is an understatement a
reader will act on"_ — **is gone, because the sentence no longer tells a reader
how to act.** A stated fact with no verdict cannot be an understatement.

**What remains owed is the measurement itself, and it is now a smaller claim.**
Nothing still measures how much fatter the opening bucket is; the difference is
that nothing on screen depends on the answer. **Re-measure unchanged** (that
query against `return_baselines`' own inputs — and note it was NOT taken by
5.6.1, which had a dev server and a `verify` running and declined to start a
second heavy job on a shared store). **Owner: a condition rather than a story —
the first surface that states a magnitude for the opening bias, or the first
reader who asks how much.** A story number here would never fire again, because
the two stories this entry named have both now passed.

## The ranked list on `/` is COVERAGE-BIASED, and the denominator it states cannot say so

**Added 2026-10-16 by Task 5.4.4, which shipped the denominator and could not
make it carry this.** `Unusual activity` states _"Of the 501 companies we track,
466 were heard from in the last 5 minutes and 455 have a long enough history to
rank."_ Every figure in that sentence is true and read off the frame. **What it
cannot say is _which_ 466**, and for a surface that **selects the tail** that is
load-bearing rather than pedantic.

**The mechanism.** A row needs a pair of bars whose own `startsAt` are **exactly
five minutes apart**. IEX per-symbol minute coverage was measured at a **65.1%
median** with a worst case of **2.1%** (`ERIE`, `LIVE-REHEARSAL.md` note on the
2026-09-22 watch), so a sparsely covered security is eligible **only on the
minutes it happens to hold such a pair** — and a top-N over the eligible set is
not a sample of the market's most unusual behaviour but of _the most unusual
behaviour among the securities we happened to hear from twice, five minutes
apart_. Both populations in the sentence are **facts about our reach**, which is
the same thing `PRODUCT_SPEC.md` §9's dated amendment says about breadth's
counts — except breadth **counts** its population while this region **ranks**
within it, and a ranking concentrates the bias at exactly the end a reader
reads.

**Why no sentence was added.** Measured at the real widths in the real
paragraph: a clause up to ~45 characters is free, and beyond that it costs 16 px
at 390 and steps the lower page. More to the point it is a **product decision** —
whether to disclose a sampling property in a region whose footer already carries
three populations, two refusal kinds and an age — and the honest alternatives are
not a sentence at all: a **minimum `observed k`** for entry, or ranking over a
longer span where coverage is denser.

**Why nothing mechanical can hold it.** There is no figure to assert against.
The frame carries `tracked`, `eligible` and `scored` and **no per-security
coverage at all**; computing one needs the trailing window's occupancy per
symbol, which is process memory with no store-backed fill and has **never held a
single entry on any machine that is not serving a real market**. So this cannot
become a `pnpm invariants` entry, and a browser spec asserting it would be
asserting a number CI's store (516 securities, zero bars) can never produce.

**Re-measure:** take IEX per-symbol coverage again during a regular session —
`LIVE-DATA.md` §11 is the instrument — and compare the eligible set's coverage
distribution against the tracked universe's. If the eligible set is not
coverage-skewed, this entry closes. **Owner: a person, during a session, and the
same sitting that `LIVE-REHEARSAL.md` row 5.4 is owed.** **Condition for forcing
a product decision rather than a measurement: the first time a reader asks why a
security they expected is not on the list** — because that is the question this
bias produces and the denominator cannot answer.

## The deployed readiness probe requires BARS, so it would be permanently red against a zero-bar deployment

**Added 2026-10-16 by the deployed-check repair, and it is a bound rather than a
defect.** `check-deployed.mjs`'s new `probeSeries` requires a 200 whose
`series.bars` is **non-empty**, because that is the whole point of it: `/health`
answered fine at `up 91.6s` and `up 96.7s` on two deploys while
`/market-data/bars` could not yet be served, and the browser specs raced the
warm-up and lost. A probe that accepted an empty series would not have caught
either.

**But `bars: []` is a legitimate 200 on that contract**, and it is **CI's store
for every security** — 516 securities and zero bars. So pointed at a bare
deployment this probe is red for ever, and red for a reason that is not a fault.

**Nothing points it at one today, and that is the whole of why this is a bound.**
`deploy.yml`'s `check-deployed` job and `probe-deployed.yml` both pass the
production addresses, and nothing parses the script's output. The constraint is
recorded in the function's own docblock as well as here, which is this
repository's rule for a claim about data.

**Re-measure / condition:** **the first time `check-deployed.mjs` is pointed at a
deployment that is not the production pair** — a preview environment, a staging
store, or CI gaining a deployed smoke test. At that point the probe needs a
`sessions` window the target can actually answer, or an explicit
`allow-empty-series` mode, and **not** a relaxation of the non-empty rule for
production, which would restore the race it was written to close.

**Measured bound for sizing any such change**, production, 2026-10-16: the
5-session request is **214,003 bytes raw / 33,675 gzipped in 1.12–1.40 s**, and
Node's `fetch` sends `accept-encoding` by default so the probe pays the 34 kB.
The whole deployed check is **3.32 s**.

**And one real observation the probe made on its first run, worth keeping**: the
5-session window came back as **eight contiguous tape runs** —
`sip+iex+sip+iex+sip+iex+sip+iex` — because the window reaches into extended
hours, where the live writer's `iex` rows survive the nightly backfill that
covers only regular-session minutes. That is `TAPE.md`'s stitch behaviour
observed against the deployed store rather than argued, and the detail line now
prints the run count and the de-duplicated set.

## `Unusual activity` is one height in every state — and only `pnpm probe` has ever said so

**Added 2026-10-17 at Story 5.4's close.** The region is **491 px** at 1440 and
1024 and **458 px** at 768 and 390, identically in **eight** drawn states across
**six** viewport pairs, with `scrollHeight === clientHeight` in all 54 cells —
1440×680 included, which is the pair this story was founded on (`clientHeight
117` against `scrollHeight 121`). That claim is load-bearing: rows 2 and 3 of
`.regions` share one `fr`, so a region that changes height drags
`Sector performance`, `Movers` and `Market breadth` with it.

**Nothing mechanical holds it.** The kept degraded grid
(`overview-degraded-grid.spec.ts`) keys on **surface text, not geometry** —
proved twice, because Task 5.4.1 re-areaed the entire grid and Task 5.4.4 added
new footer strings and it passed both times with **no expectation changed in
either direction**. So **the grid's silence is not evidence** for this claim, and
no browser spec asserts a region's height anywhere.

**And the instrument has already lied once about it**, which is why this entry
exists rather than a looser one. Task 5.4.5's furnished instrument read **458
where Task 5.4.4 had recorded 491**, and it was proved to be the instrument by a
**control**: under a minimal furnished frame the **whole grid row collapses
together** (`Sector performance`, `Movers` and `Market breadth` all read 458
beside it), while the reservation row reproduces 5.4.4's figures exactly and the
**real page** reproduces `491 / 491 / 458 / 458 / 491 / 491` exactly. A furnished
height is therefore only comparable against another furnished height, never
against a probed one.

**Re-measure:** `pnpm probe / --widths 1440,1024,768,390` plus
`pnpm probe / --viewports 1440x680,1440x700,1440x900` — the `--viewports` flag
exists because Task 5.4.1 had to add it, `--widths` only filters a hard-coded
table — and **look at the screenshots**, because a box figure cannot show a
clipped glyph. **Condition for making it mechanical:** the first browser spec in
this repository that asserts a region's own height; at that point this claim and
`Movers`' 491 and `AbnormalMove`'s 142 all become one check.

## The anomaly ranking's correctness rests on an arm that has never run

**Added 2026-10-17 at Story 5.4's close, and it is the sharpest instance of a
doctrine this epic produced three times.** `overview-unusual-ranking.spec.ts` has
three arms. Against a producer planted to invent an `NVDA` row, **two of the
three went green on the fabricated row** — both the frame-derived ones. Only the
**out-of-frame** arm caught it: `GET /market-data` answering `{"feed":null}`
means nothing was observed, so any row is fabricated **by construction**.

**The arm that would check the ranking itself is skipped**, with its reason
printed, because this deployment ranks nothing. CI's store is 516 securities with
**zero bars and no baseline generation**, so `heldThrough()` is `undefined` for
ever; the local store has no `iex` row and no provider. **So no independent
recompute of this ranking has ever executed against data, anywhere.**

That matters more here than for `Movers`, whose recompute arm does run over all
503 moves: a mover's inputs are on the frame, and **a percentile's are not** —
re-deriving the cut needs the population's 101 breakpoints × 501 securities
(~417 KB), which is never going on this wire. Story 5.3 proved the layers are not
interchangeable: a planted `rank × 0.8 when n > 500` left the **golden sample
green** and was caught **only** by an independent recompute.

**Re-measure / condition:** **the first deployment or developer store that holds
both bars and a baseline generation** — at that point the skipped arm runs and
this entry narrows to whatever it cannot see. Until then the ranking's
correctness rests on the producer's own unit tests, the decoder's five
cross-field checks, and **a person with a public five-minute chart**, which is
`LIVE-REHEARSAL.md` row 5.4's sixth item and which **no sitting in that ledger
has ever taken**.

## FIVE tokens resolve to one amber, the chip-against-chrome greyscale step is 1.000, and the repair is DEFERRED with a condition

**Added 2026-10-29 by Task 5.6.8, with 56 photographs on file rather than an
argument.** `--anomaly-high`, `--feed-stale`, `--service-degraded`,
`--provenance-synthetic` and `UniverseTable`'s own `.markerAttention` all resolve
to **`--palette-amber: #e2b544`**. **Five positions, not the four every previous
record of this said** — the fifth was found by walking the stylesheets rather
than by reading the earlier note.

### The measurement, in this repository's own unit

The method was **calibrated against a figure this repository already records**:
linearRGB greyscale (≡ WCAG relative luminance) reproduces `market.css`'s
**1.12 / 1.43 / 1.59** to three decimals. The sRGB-space alternative gives
1.13 / 1.49 / 1.65 and **does not**, so every figure below is in the unit the
rest of the product is measured in, and the calibrator is asserted in the spec.

| pair                               | greyscale step |
| ---------------------------------- | -------------- |
| chip `high` → **any** chrome amber | **1.000**      |
| chip `extreme` → any chrome amber  | 1.587          |
| chip `elevated` → any chrome amber | 1.426          |
| ramp `normal → elevated`           | 1.120          |
| ramp `elevated → high`             | 1.426          |
| ramp `high → extreme`              | 1.587          |

**The collision is larger than the ramp it sits inside**: `high` against the
chrome is **1.000**, while `high` against its own neighbour `elevated` is 1.426.

### What is NOT true, and was asserted by four documents

**They are never adjacent.** Every previous record of this said _"adjacent at
390, roughly 700 px apart at 1440"_. **Measured centre to centre, the chip↔chrome
gap is 467–574 px at 390 and 564–1107 px at 1440** — the chip is in the rail and
the chrome is in a sticky foot, so they are never near each other **at any
width**. What _is_ 44–117 px apart, at 768 and 390, is the two **chrome** marks.

### Why it is correct and merely incoherent — which is why it is deferred

**Four channels separate the two marks and none of them is hue.**

- **ENCLOSURE, and it is the strongest by far** — the chip **contains its own
  band name** (`high`, `extreme`); the chrome marks contain nothing and are
  `aria-hidden` silhouettes beside a _sibling_ word.
- **SIZE** — `112 × 24` against `8 × 8`, at every width.
- **POSITION** — the rail against a sticky foot.
- **SHAPE** — square (`degraded`, `synthetic`) against disc (`stale`) — **and
  this one is weaker than `market.css` claims.** At 8 px in the 390 photographs
  the square and the disc are very hard to tell apart, **and it does not apply to
  the feed pair at all**: `live` and `stale` are **both discs**, separated by hue
  and the written word alone.

### The frame worth looking at first

**Row 06.** `SIMULATED · Generated test data. Not a market feed.` in amber at the
bottom-left, and `HIGH` in the same amber at the top-right. **Invented prices and
a genuine anomaly band in one hue on one screen** — the worst reading in the set.

Its mitigation is real but narrow: **production never ships synthetic data**, so
a frame holding both exists only on a fixture-backed deployment, **where the
scores are themselves synthetic** and the two amber meanings therefore agree.
`--provenance-synthetic`'s amber is also the one placement in `market.css` with a
**safety** argument rather than a legibility one — it must stay loud.

### The decision, and the condition

**Deferred by the owner on 2026-10-29, with the photographs in hand rather than
before them.** The repair — moving the chrome meanings off the ramp — is
architecturally free at the token layer (every consumer reads the semantic name,
and `market.css` says the indirection exists for exactly this move), but it needs
**a new value found and measured against both page grounds**, and it would
re-photograph the status bar **on all five routes** plus the kept degraded grid
plus this new spec.

**Condition for forcing it, rather than a story number:** _the first surface on
which an anomaly mark and a chrome amber mark fall within one glance of each
other_ — which the 467 px minimum says is not true of any surface today.

**Re-measure:** `AMBER_CONJUNCTION_PHOTOS=1 pnpm e2e security-amber-conjunction.spec.ts`,
then read `.capture/security-amber-conjunction/readings-<width>.json` for the
steps and the centre-to-centre gaps. **56 photographs, 7 states × 4 widths ×
colour and greyscale.**

### And a smaller thing this found, left alone on its own condition

**Neither `--service-degraded` nor `--provenance-synthetic` is in
`TOKEN_NAMES`** — nor is any `--service-*`, `--provenance-*` or `--market-*`
name. The startup throw does not cover them, so **a `var()` resolving to nothing
renders an invisible marker with correct DOM and a green `verify`**. Left alone
because it is conditional on one of them moving; **the day either does, both
names are owed to `TOKEN_NAMES` in the same change.**

## The volume factor is drawn by no machine and no person, and that is arithmetic rather than access

**Added 2026-10-20 at Story 5.5's close.** `Abnormal-move indicators` carries a
second band — `4.1× typical` with its baseline's terms and its tape named — and
**on every machine that exists it draws a refusal instead.**

**Amended 2026-10-21 by the first deployed nightly pass, and this heading is now
HALF false — kept, because which half is the useful part.** _Drawn by no
machine_ still holds for every **gated** machine and will hold permanently: CI
has zero bars, no provider and no pass. _Drawn by no person_ does **not** hold as
an impossibility any more. The pass for session 2026-10-20 reports `volume
buckets — 4 drawable of 39928 with samples, 39924 too few sessions, 0 zero
volume, 8 empty`, so **4 of 39,936 `(security, 5-minute bucket)` pairs draw the
figure on the deployment today — 0.010%**, and the pass prints the counts without
the pairs, so a person meeting one needs a query first. The heading's claim is
therefore **true of the gates and false of the product**, which is the distinction
this whole list exists to make.

**And the same pass falsified the sentence below about which refusal dominates**
— `no same-tape history 0`, because the live writer has stored every security the
socket carries since 2026-09-23. On the deployment the refusal is
`too-few-sessions` at **39,924 of 39,928 buckets (99.990%)**;
`no-same-tape-baseline` is the permanent state of **CI and every laptop only**.
Both wrong claims were written from the two stores that can reach exactly **one**
of the six refusals, which is the generalisable error: **a taxonomy cannot be
ranked from a machine that can only produce one of its members.**

The reasons are three and they compound. **CI and every laptop hold zero `iex`
rows**, so the pass writes no row at all and every security refuses
`no-same-tape-baseline`. **The deployed `iex` tape begins 2026-09-23**, so its
depth is weeks rather than years. And **one printed decimal needs a counted `n`
the data does not hold**: measured against the deployment on 2026-10-20, `NVDA`
— the best case in the universe — has **80 samples** a bucket, a relative
standard error of **10.65%**, and needs **132 sessions**.

**The scale, measured on the BETTER tape at FULL depth**, which is the figure
that makes this a standing gap rather than a wait: **38,448 of 40,248 buckets
refuse — 95.5%** — and **173 of 516 securities have no drawable bucket at all.**
So the refusal remains the common case _after_ depth accrues.

**What nothing mechanical can do about it.** No fixture buys the figure: a
recorded body proves the renderer and nothing about the producer, and _a
pass-through proves fidelity and never correctness_. `pnpm store:bare` proves
the refusal, never the figure. `pnpm test:database` exercises the arithmetic
against a hand-built two-tape store — which is real and is the highest-value
instrument this story added — but a store somebody built is not a market. **The
only machine on earth that can draw this is production**, and only after a date
nobody controls.

**The claims with teeth are therefore negative and out-of-frame, and this story's
are stronger than Story 5.3's**: `GET /market-data` answering `{"feed":null}`
means nothing was observed, and `baseline-cost`'s `iexRows` at `0`/`null` means
no same-tape baseline exists — so **a drawn IEX multiple is fabricated by
construction**. Both are asserted.

**Re-measure:** `GET /diagnostics/baseline-cost?symbol=…` against the
deployment, reading `volumeDispersion`'s `iex` entry. **Condition for this entry
narrowing:** the first session on which any security's `iex` bucket `n` meets
its floor — which is [ADR 0045](adr/0045-a-cross-tape-comparison-and-what-a-ratio-is-a-ratio-of.md)'s
own reversal trigger inverted. **Owner: a person, and
`LIVE-REHEARSAL.md` row 5.5 splits the sitting in two** — the refusals are
watchable **today** and are the shipped product; the figure waits.

## ~~A rule forbidding floating-point columns cannot see the same type as an ARRAY~~ — MECHANICAL since 2026-10-21

**Discharged 2026-10-21 by Task 5.6.2, and by the entry's own condition arriving
sideways.** The condition below was _the first scalar approximate column
somebody wants_. What arrived was a **fourth array** — `0016`'s
`excess_move_baselines.breakpoints`, 101 order statistics of `|excess move|` —
and four is enough that the rule's silence stops being an oversight and becomes
**a convention nobody wrote down**.

`migrate.database.test.ts` now carries two assertions where it carried one: _has
no **SCALAR** floating-point column anywhere_, unchanged, and _has no
**APPROXIMATE ARRAY** column outside the stated allowlist_, which reads
`udt_name` (`_float8`, `_float4`) rather than `data_type`, holds the four columns
by name with a reason beside each, and **fails on a sweep that finds no array at
all** — the blind-green state the original could not rule out. The break is
`an-approximate-array-escapes-the-allowlist`; it adds a fifth column to `0016`
and leaves the allowlist alone, which is the defect the **next** author writes
rather than the one this task wrote. Proved 2026-10-21 against the plant: the
scalar clause passed (`1 passed | 39 skipped`) while the array clause failed with
`expected [ …(5) ] to deeply equal [ …(4) ]` and 39 tests still collecting — so
the red is an assertion failure in the clause the plant was written for.

**The exemption's own argument is unchanged and is now stated rather than
accidental**: an array of approximate values is a _distribution_, where
exactness is meaningless and `numeric[]` would cost storage and arithmetic for
nothing, and nothing in any of these is summed so `migrations/README.md` §4's
non-associativity argument does not reach them. What was wrong was that the next
author reaching for `double precision[]` would have believed the rule permits
it. Now they get a list and have to add a line to it.

**What this does NOT close:** a `numeric[]`, a `jsonb` holding floats, or a
scalar `double precision` arriving through an extension's type. The scalar clause
covers the third; the first two are not forbidden by anything and nobody has
wanted either.

The original entry follows, left standing because its diagnosis is the part that
generalises.

**Added 2026-10-20 by Task 5.5.3, found by walking into it.** A draft gave a new
derived table's precision target `double precision`, and
`migrate.database.test.ts` **refused it outright** — it carries _has no
floating-point column anywhere_ and has **no exemption mechanism**, which is the
check behaving exactly as intended. The column is now `numeric(18, 6)` and 0.05
is exact.

**The gap is what that check cannot see.** It reads
`information_schema.columns.data_type`, which returns **`ARRAY`** for a
`double precision[]` and `double precision` only for a scalar. So
`0013_return_baselines.sql`'s `breakpoints` and `0015_volume_baselines.sql`'s
three parallel arrays **sit inside the rule by their type's shape rather than by
anybody's leave** — not an exemption anybody argued for, and not visible to the
guard that would otherwise forbid them.

**Why it is a gap rather than a defect**: an array of approximate values is a
_distribution_, where exactness is meaningless and `numeric[]` would cost
storage and arithmetic for nothing; the shipped columns are almost certainly
right. What is wrong is that **the rule's silence is an accident**, so the next
author reaching for `double precision[]` will believe the rule permits it.

**Re-measure:** `select data_type from information_schema.columns where
data_type like '%double%' or data_type = 'ARRAY'` against a migrated database.
**Condition for making it mechanical:** the first scalar approximate column
somebody wants — at which point the check needs a stated, argued exemption list
rather than a blind spot. Recorded in `0015` §6, `schema.ts` and ADR 0044's
amendment as well, because the argument is reached from three directions.

## ~~Nothing checks for `?? 0`~~, and backend factor purity is held by prose

**Added 2026-10-20 at Story 5.5's close, by verification rather than by
reading.** Two rules this product states repeatedly have **no mechanism at all**,
and Story 5.5's AC 8 restated both as if they were enforced.

**`?? 0` is forbidden and unchecked, repository-wide.** Every anomaly story since
5.2 has written _no `?? 0`_ into its criteria, `CLAUDE.md` records why — a `null`
under `"number"` reaches the wire as **`0`**, _"a plausible price rather than a
visibly empty string"_ — and **no `pnpm invariants` conjunct, lint rule or test
looks for it anywhere.** Verification at this close found **three live instances
in code Story 5.5 itself shipped**, one of them **on a median**, where an absent
breakpoint would have become a plausible _zero volume_. They were repaired in the
same change; **what has not been repaired is the absence of a check**, so the
fourth will land unnoticed.

**And no backend factor has ever been mechanically pure.** The clock rules —
`Date.now()` and a zero-argument `new Date()` — are `no-restricted-syntax`
entries scoped to **`packages/shared/src/**` only** (`eslint.config.mjs`), by
design, because that is the package both sides of the wire share. But every
anomaly factor lives in **`apps/backend/src`**: `five-minute-return.ts`,
`return-percentile.ts`, `return-baseline.ts`, `volume-baseline.ts`,
`volume-ratio.ts`. Their purity is real — checked by reading, and each takes its
instants as arguments — and it is held by **prose and unit tests**, not by the
rule their stories cite.

**Why this is one entry rather than two**: both are the same failure shape, which
`CLAUDE.md` already names — _a stated invariant that nothing checks quietly stops
being true_ — and both were found by somebody going to **verify** a criterion
rather than by reading the criterion.

**Why it was not made mechanical at the close**: a repository-wide `?? 0` grep
would surface instances in code Story 5.5 did not write, and widening the clock
rules to `apps/backend/src` would catch `index.ts` and the gateway, which read
the clock **legitimately**. Both need an argued, stated exemption list rather
than a blind widening — which is work, not a line.

**HALF DISCHARGED 2026-10-22 by Task 5.6.3, and the half that is NOT discharged
is named rather than left to be noticed.** The `?? 0` half is now
`no-imputed-zero-in-a-figure` in `pnpm invariants`, over **every shipped source
file in the three trees**, with the break `an-imputed-zero-reaches-a-figure`
behind it. The work this entry said was owed is the **exemption list**, and it
is three argued **shapes** rather than a file list — nine sites, zero residue:
a **cardinality** (`.length ?? 0`, where _no collection_ and _an empty
collection_ have the same size, so nothing is imputed); a **tally
accumulation** (`(map.get(k) ?? 0) + 1`, where the zero is addition's
identity); and a **third party's own JSON read by a diagnostic** (an optional
bracket access with a **string-literal** key — `explainWindowRead` reading
PostgreSQL's `EXPLAIN`, whose absent field is the planner's rather than ours).
The string literal is what keeps the third narrow: **an array index is never
one**, so `breakpoints[rank] ?? 0` — Story 5.5's own defect class — is not
exempt.

**Writing the check found three more live instances**, which is this entry's
own prediction (_the fourth will land unnoticed_) met three times over, and all
three were repaired in the same change: `breakpointsOf`' `sorted[lower] ?? 0`,
which would have put a **magnitude of zero** into a drawn percentile;
`heldRowCounts`' `Number(row?.sip ?? 0)`; and `live-series.ts`' coverage edge,
which would have dated a chart's coverage **from 1970**. All three are
unreachable today and all three are now a branch or a throw.

**The purity half stays open, unchanged, and is the whole of this entry now.**
Widening `eslint.config.mjs`' four clock rules from `packages/shared/src/**` to
`apps/backend/src` still catches `index.ts` and `market-gateway.ts`, which read
the clock legitimately, and still needs its own argued exemption list. What
Task 5.6.3 did instead was **site the new factor where the rules already
reach**: `packages/shared/src/composite-score.ts`, which makes Story 5.6's AC
12 _reads no clock, socket or handle_ a lint error rather than a reading — for
**one** factor, with the five in `apps/backend/src` still held by prose and
unit tests. **Owner: unchanged — the next story that adds a factor**, and the
cheapest discharge is now _put it in `packages/shared/src` too_, which is a
precedent rather than a widening.

**DISCHARGED 2026-10-29 by Task 5.7.6 — the purity half is now mechanical, and
the framing above is what had kept it open.** This entry argued that widening
the clock lint rules to `apps/backend/src` would catch `index.ts` and
`market-gateway.ts`, which read the clock legitimately, so it needed an argued
exemption list nobody wanted to write. **The corpus did not have to be the
package.** `a-factor-reads-no-clock` keys on `market-composite.ts` **plus the
local modules it imports** — the one translation site in front of the mint — so
the clause a re-implementer cannot avoid is the **import**, and no exemption
list is needed because the corpus contains only factors by construction.

Two things about it to know rather than assume. Its **plant was the draft this
entry's own text invites**: a check keyed on the five filenames printed above,
which is green on `apps/backend/src/breadth-factor.ts` holding
`const asOf = new Date();` — confirmed passing wrongly before it was fixed. And
it reads **direct** imports only, which is a stated false negative: a factor
reached through a third module is outside it. Break:
`a-factor-that-reads-the-clock`.

**The `?? 0` half of this entry's title was already discharged** by Task 5.6.3's
`no-imputed-zero-in-a-figure`, which is why the title carries a strike. So
nothing in this entry is now prose-only, and it is kept rather than deleted for
its argument: **a corpus does not have to be the directory the subject lives
in**, and the exemption list that blocks a check is often a sign the corpus is
drawn in the wrong place.

**Re-measure:** `grep -rn '?? 0' apps/backend/src packages/shared/src
apps/frontend/src --include='*.ts' | grep -v '\.test\.'`, and
`grep -n 'no-restricted-syntax' -A 40 eslint.config.mjs` for the clock rules'
scope. **Condition for making it mechanical: the first `?? 0` that reaches a
reader as a figure** — at which point the exemption list is cheaper to argue than
the incident. **Owner: the next story that adds a factor**, because it will
restate AC 8 and should either enforce it or stop claiming it.

## The excess-move factor is produced by nothing a reader can reach

**Added 2026-10-21 by Task 5.6.2, said plainly because the task's own done-when
reads _"the scored factor is produced in the backend"_ and that sentence is true
of a MODULE rather than of a surface.** `excessMoveFactor` and
`comparableExcessBaseline` are exercised by 24 unit tests and by nothing else:
no route builds one, no frame carries one, no component draws one, and
`pnpm e2e` cannot produce a figure from it at all. The nightly pass writes the
distribution; the thing that reads it does not exist yet.

**So three claims this task makes are held by unit tests alone**, and all three
are the kind a wire assertion would otherwise catch: that the factor inherits
`mixed-basis` rather than re-deriving it, that an absent reference close is
refused rather than read as `0`, and that the two structural absences are
`inapplicable` rather than refusals. **A pass-through spec could not have
corroborated any of them** — that is `MARKET-OVERVIEW.md` §9's trap 8, and it is
the reason the assertions are grounded in the producer rather than in a frame.

**Amended 2026-10-26, and the first of those three claims was TRUE AND THE
DEFECT.** The factor did inherit `mixed-basis` rather than re-deriving it — and
inheriting the drawn region's refusal meant inheriting the drawn region's
**inputs**: two `WireOverviewFigure`s, whose move is _the move since the basis
close_, differenced as the numerator for `0016`'s distribution of **five-minute**
excesses. Measured on the local store over 34,622 grid pairs in one session: the
shipped numerator ranked at mean **91.37** with **58.8% of samples at the 99th**,
against **46.08** for a correct five-minute numerator over the identical sample.
The factor paid its full 35 of 100 for the majority of the universe, and the
inflation grew through the session because `changeFromClose` does.

**Nothing mechanical could see it, which is the part to keep.** Both legs were
the same type, the percentile arithmetic was correct about the number it was
given, the score re-added to itself so `readAnomalyScore`'s five checks were
green, and with the repair's guard defeated `node scripts/check-invariants.mjs`
reports `72 invariants hold.` and the backend's other 1,285 tests pass. What was
missing was anything comparing **the numerator's span to the baseline's**:
`comparableExcessBaseline` checked the baseline's `span_minutes` and nothing
checked the figure's. That is now `the-excess-numerator-spans-its-baseline` in
`excess-move-factor.test.ts`, with the break `an-unspanned-excess-numerator`
behind it — **a test rather than a `pnpm invariants` clause because it must read
a value**: `RETURN_SPAN_MINUTES` is `TRAILING_WINDOW_SPAN_MS / MS_PER_MINUTE`, a
derived number, and a grep would have to re-implement that arithmetic.

**Re-measure:** `grep -rn "excessMoveFactor" apps/ packages/ e2e/` — today it
matches one declaration and one test file. ~~**Owner: Task 5.6.3** (the scorer)~~ **DISCHARGED 2026-10-29 by Task 5.7.6 at Epic 5's close, on this entry's own terms.** Its text says _"this entry is discharged the day a frame carries it"_, and a frame does — Task 5.6.4 shipped it. The 2026-10-26 amendment recording the span defect (mean rank 91.37 against the repaired 46.08, reproducing an independent instrument's 46.09) is **kept as a standing record** rather than deleted with the entry. The original owner (the scorer)
and **5.6.4** (the figure on screen), which are the two tasks that make it
reachable. This entry is discharged the day a frame carries it.

## No gated machine and no person has seen an excess-move percentile, drawn or refused

**Added 2026-10-21 by Task 5.6.2.** CI's store is 516 securities and **zero
bars**, so the nightly pass writes **no row at all** there — every security is
`absent` — and the factor would refuse `too-few-samples` for every security for
ever. The local store that produced this task's figures has 48.8 M bars and no
provider, so the **session** basis is the only one any machine has exercised, and
the live basis has never been computed from a real feed.

**The one thing a person could check is not checkable here either.** The
figure's inputs are 60 sessions of two securities' minute bars, differenced — so
there is no public screen that shows an excess-move percentile, and the only
external corroboration that will ever exist is a person recomputing one
five-minute pair by hand from two public charts. `LIVE-REHEARSAL.md` carries no
row for this task because it draws nothing; **row 5.6 is owed by Task 5.6.4.**

**Re-measure:** `pnpm store:bare`, then `pnpm baselines` — the pass reports
`no pairs 516 (no row written)`. ~~**Owner: Task 5.6.4, and then a person.**~~ **RE-OWNED 2026-10-29 by Task 5.7.6: Task 5.6.4 is merged, and an owner who can never act is worse than an epic number.** The task half is discharged — the frame exists. **Owner: a person, condition — the first sitting on a store holding both bars and a baseline generation**, which is `LIVE-REHEARSAL.md` row 5.6 and is watchable today. The former owner

## A security the store holds and the curated universe does not describe is counted ABSENT, silently

**Added 2026-10-21 by Task 5.6.2.** The nightly pass resolves each security's
benchmark from `UNIVERSE` — the curated, typechecked file — rather than from a
second read of `securities.kind` and `securities.sector`. That is `isEquity`'s
own precedent two lines above it in the same function, and it is correct while
the two agree: `pnpm universe` converges the store on the file and `deploy.yml`
loads it before either half of the code rolls.

**What is unguarded is the disagreement.** A row with `status = 'active'` whose
symbol the file does not describe has no resolvable reference, and the pass
counts it `absent` — _we could not reach it_, which a universe load repairs —
rather than `inapplicable`. That is the right classification and it is
**silent**: the pass's summary says `no pairs N` and does not say that any of
them were a vocabulary gap rather than a coverage gap. The deployed store has
been in a version of this state since 2026-10-12, when two symbols became
`untracked` (they are filtered out by `status`, so they do not reach this path).

**Re-measure:** `select symbol from securities where status = 'active'` against
`UNIVERSE`'s symbols. **Condition for repair:** the first pass whose `absent`
count is not explained by missing bars — at which point the summary needs to
separate the two, which is one more counter rather than a design question.

## The stored composite is written and read by NOBODY, and the pass's cold figure is not a cold figure

**Added 2026-10-26 by Task 5.6.6.** `0017_session_composite_scores` is applied,
the nightly pass writes it, and `session-composite-store.ts` and
`session-composite-cache.ts` read it — and **no shipped process constructs that
cache.** `index.ts` does not, `market-unusual.ts` does not read it, and no frame
carries it: the wire row's new shape and the session arm's ranking are **Task
5.6.7's**, deliberately, because they are browser-visible and were not folded
into a migration task.

So three things are true at once and only the first is guarded. The store's read
path is driven against a real table by
`session-composite-scores.database.test.ts` (26 tests, 383 in the suite), the
cache's floor and failure behaviour by `session-composite-cache.test.ts` — and
**the pair has never run in a process that serves anybody.** The startup load,
the warning a disagreement logs, and whether `COMPOSITE_RANKING_REFRESH_FLOOR_MS`
is the right floor against the real ask cadence are all unexercised.

**And on CI it is unexercisable, permanently.** CI's store is 516 securities with
**zero bars** and no nightly runner, so `readNewestSession` is `undefined` there
for ever and every assertion a browser could make about a stored composite is an
assertion about the honest-nothing state.

**The pass's "cold" figure is the other half, and it is named rather than
claimed.** Measured on the local store (48.8 M bars, 516 securities) on
2026-10-26: **24.434 s** on the first run after the migration, then **19.359 s**
and **18.418 s**. The first figure is _first run after a catalogue write_, **not
a cold heap**: a true cold reading needs the database's shared buffers and the
host page cache dropped, which means restarting the container, and a dev pair was
running against it. Task 5.6.2's `26.4 s cold, 17.0/19.2 s warm` for the three
baselines is the only cold reading this pass has ever had and it is a **dated
figure taken before this task's work existed** — so the composite's marginal cost
is **not measured**, only bounded above by the difference between two readings
taken on two days.

What is measured is that it issues **no read of its own**: every input is a value
one of the four stores already produced in the same iteration, and the only new
statements are 485 upserts and one pass row.

**Re-measure:** `pnpm db down && pnpm db`, wait for health, then
`time node scripts/compute-baselines.mjs` twice — with no dev pair attached.
~~**Owner: Task 5.6.7** for the reader, and **Task 5.6.8** for the cold figure~~ — **SPLIT AND RE-OWNED 2026-10-29 by Task 5.7.6, because both tasks are merged.** The **reader half is discharged**: Task 5.6.7 built it, and `/`'s `Unusual activity` reads `session_composite_scores` on roughly 80% of the week. The **cold-figure half stands**, re-owned to a condition — **the first measurement of this pass on a store that has not already served it**, because a figure taken after the pass has warmed its own cache is not a cold figure and no amount of re-running on this machine makes it one. The former owners, at
the story's close.

---

## The cohort rule is correct, invisible, and untested against a second cohort

**Added 2026-10-28 by Task 5.6.7.** `/`'s `Unusual activity` ranks within one
**cohort** — the set of factors a score was computed over — because two scores
are comparable only if they were computed over the same set (AC 3). The
machinery is complete: `selectLargestCohort` partitions, the largest is ranked
within, the section names it on screen and counts the rest, and
`a-ranked-score-list-is-one-cohort` in `pnpm invariants` fails the build on a
ranked surface that skips the partition.

**And it does nothing at all today.** Task 5.6.6 measured the local store: 501
tracked, **485 scored, 0 single-factor scores**, `max = 75` on every row — so
`{price, excess}` is not the dominant cohort, it is the **sole** one, and
`others` is `0` in every state any machine can produce. The reason is structural
rather than lucky: the price and excess factors refuse for the same root causes
(no bar the span back, no stored generation), so a security whose price factor
refuses has an excess factor that refuses too. The third factor is
`no-distribution` **unconditionally**, everywhere, until a nightly pass stores a
distribution of a volume rate.

**So the partition has never separated anything, and nothing it ships can.**
`composite-cohort.test.ts` exercises mixed cohorts over minted scores, which is
the strongest thing available and is a statement about the function rather than
about the product: no frame this product has ever built, on any machine,
contained two cohorts. The first one will be built on the day a volume
distribution exists, and the shapes that go wrong then — which cohort wins a
size tie, whether `others` reads as a restriction or as an error, whether the
footer's `2 of 3` sentence still fits at 308 px when it says `3 of 3` — are
unexercised.

**It is held by a CHECK rather than by a test for exactly this reason**, which
is the part worth keeping: a test over today's fixtures is **green with the
partition deleted**, so a test here would be a protection that certifies
nothing and that the next author removes as dead code.

**Re-measure:** after the first nightly pass that writes a volume distribution,
read `cohort.others` off an `overview` frame on `/` and open the region at 390 —
if `others` is still `0` the second cohort has not arrived; if it is not, the
footer's arity and the size tie-break both need a person's eye.
**Owner: the first story that gives the volume factor a distribution**, which
fires `ANOMALY_BAND_FLOORS`' own reversal trigger 1 in the same commit.

## `pnpm links` runs `git ls-files`, so a NEW document's links are unchecked until it is staged

**Added 2026-10-29 by Task 5.7.6, found by watching the count rather than the
verdict.** `scripts/check-links.mjs` builds its corpus with
`execFileSync("git", ["ls-files", "*.md"])`. An **untracked** Markdown file is
therefore invisible to it, and `pnpm links` reports **0 broken** over a tree
containing a brand-new document whose every link is unchecked.

Produced while writing ADR 0047: the run said `600 documents, 1907 cross-file
links, 0 broken` **before** the ADR existed, and said exactly the same thing
after it was written. One `git add` later it said `601 documents, 1911
cross-file links, 0 broken` — four links that had never been checked.

**Only the count betrays it.** The verdict line is identical in both states, so
a reader checking that `links` passed learns nothing about the file they just
wrote. The failure direction is the dangerous one: it is **silent, and it
affects precisely the document most likely to contain a wrong relative path**,
because a new file is the one whose `../..` depth nobody has got right yet.

It is arguably correct behaviour — `verify` runs in CI against a committed
tree, where nothing is untracked — so the gap is **local only**, and that is
exactly when a human is iterating on a new document.

**And a second mechanism in the same direction stopped being the only one on the
same day.** `apps/frontend/src/styles/tokens.ts` throws at startup if a
**declared** token is missing from the stylesheet, and `TOKEN_NAMES` was the
only thing in that direction — it does not reach a `var()` read naming a token
nothing declares. `a-var-read-resolves-to-a-declared-token` now does, over every
CSS module in the frontend, and **it found a live defect on `main` while being
proved**: `SourceNote.module.css` read `--color-ink-secondary`, a name this
product has never declared, six lines from six correct spellings of
`--ink-secondary` in the same file. It was a **visual no-op** and the reason is
worth knowing: an undeclared `var()` is invalid at computed-value time, so
`color` inherited — and `.note` sets the very same token, so the two agreed by
accident. It would have bitten the first day those two inks differed.

**Re-measure:** write a Markdown file with a deliberately broken relative link,
run `pnpm links` before and after `git add`, and compare the **document count**,
not the verdict. **Mechanisable?** Probably not worth it: making the corpus
`git ls-files` **plus** untracked non-ignored Markdown would make the check
disagree with CI, which is a worse property than this one. **Owner: a
condition — the next time a new document ships with a broken link that CI
catches and a local run did not.**

## Three claims Epic 5 leaves standing that are NOT a single grep, and should not be made into one

**Added 2026-10-29 by Task 5.7.6.** Story 5.7's AC 6 names three candidates for
mechanisation. **All three are prose, and the honest answer is that none of them
is a check** — recorded here so the next reader does not spend the effort
discovering it.

**1. The two-tape row inflation is ~25% of steady state, and it was never
written down at all.** `market_bars` keeps both tapes, so a minute may hold an
`iex` row and a `sip` row — and a 60-session baseline window exposes roughly 15
sessions of `iex`, because the live writer started **2026-09-23**. Any row count
over that window is therefore inflated against its own steady state, and the
figure moves every session until the window is wholly post-writer.

**This entry is the third recorded occasion of a claim handed to this file and
never arriving.** Task 5.3.5's record states that this inflation _was_ written
here; it was not. Its two siblings from the same list are both present, which is
what makes the absence invisible — a reader checking that the sweep happened
finds two of three and stops.

It needs a store with `iex` rows: the local store holds **48,449,712** `sip` and
**zero** `iex`, and CI holds zero bars. **Re-measure, deployed only:**
`count(*) filter (where feed = 'iex')` against `count(*)` over the baseline
window, index-only. **Owner: a condition — the first session on which the
60-session window contains no pre-2026-09-23 sessions**, at which point the
inflation is zero by construction and the entry can be deleted rather than
re-measured.

**2. The pooled distribution's open-reads-unusual bias has no magnitude, and its
mechanisable half already shipped.** The grep-able part — that the bias clause is
read off **the figure's own instants** rather than a wall clock — is held by
`the-opening-bias-is-read-off-the-figure`. What remains is a **number**: the 99th
percentile of the first six minute-of-session buckets against the rest, over
2.19 M samples on a real store. That is a reading, not a shape. Its owner is
already a condition and is correctly written; **leave it.**

**3. The relative-move weighting effect is unquantified, and the clause is
already one home.** `one-home-for-the-cap-weighting-clause` holds the sentence
saying a benchmark ETF is capitalisation-weighted. What nothing has measured is
the **effect**: that cap weighting correlates a group's scores, so a ranked list
may fill with one sector. That is a cross-sectional measurement over scored
securities on a store with baselines — no grep can see it. **Owner: a
condition — the first ranked anomaly list drawn against a store with a baseline
generation and more than one sector represented.**

## Nothing checks that every `pnpm invariants` entry OWES a break, and a grep cannot audit it

**Added 2026-10-29 by Task 5.7.6.** `CLAUDE.md` states _"Every one is
break-verified by a `pnpm break` entry"_ and this file states _"Every one is
break-verified through `pnpm break`"_. **Nothing asserts either sentence**, and
it is `every-break-can-still-land` with the arrow turned: that check holds each
**break's** `find` text still lands in its file, and nothing holds that each
**invariant** still has a break at all.

**And it cannot be audited by grep**, which is why it is prose rather than a
check. A break's `expect` is sometimes the invariant's **id** and sometimes a
substring of its **failure message** — so a naive pass over `scripts/breaks.mjs`
reported 29 invariant ids as unproven, and spot-checking two of them found
breaks keyed on messages instead. **The real coverage number is unknown to
everything, including this entry.**

The repair is a `provesInvariant: "<id>"` field on each registry entry, making
it one grep and one anchor — and it is a touch on every invariant-facing entry
in a ~6,000-line registry, which is why it is recorded rather than taken here.
**Re-measure:** nothing cheap exists; that is the finding. **Owner: a
condition — the next change that touches `scripts/breaks.mjs`' entry shape for
any other reason**, so the field arrives as part of work already opening the
file rather than as a sweep of its own.

## The deployed live feed was dead for a whole session and nothing said so — because the one check that would have caught it runs on MERGES, and that was the day we deliberately did not merge

**Added 2026-10-30, found by checking the deployment before a rehearsal rather
than by any instrument.** At 02:45 EDT on 2026-10-30, `/diagnostics/feed` on the
deployment read:

```
{"provider":"alpaca","feed":"iex","status":"disconnected",
 "observedAt":"2026-10-29T12:55:00.000Z","marketOpen":false, …}
```

`observedAt` is **08:55 EDT on 2026-10-29 — thirty-five minutes before the
bell** — against a process whose uptime was **21.6 hours**. So the socket died
in pre-market, the 2026-10-29 regular session opened with it dead, and **the
deployed product observed none of that session.** Restarting the replica (a
merge, 16 minutes before this entry was written) brought it straight back to
`status: live`, so the cause was a **stale process holding a dead socket** and
not anything upstream.

**The first thing to correct is a wrong conclusion, because the right one is
more useful.** This was initially written down as _nothing checks the deployed
feed's connection_. **That is false.** `scripts/check-deployed.mjs`' condition 2
is exactly this check and is correctly written:

```js
if (marketOpen === true) {
  if (feed !== "iex" || status !== "live") { … fail … }
}
```

**The gap is WHEN it runs, not what it asserts.** `check-deployed` executes as
the last step of `deploy.yml`, i.e. **on a merge** — `CLAUDE.md` says so in
terms: _"A deployed check runs after a merge, so it gates nothing… It is not
required, and it is not a monitor."_ The three deploys on 2026-10-29 ran at
**03:01, 03:22 and 05:09 EDT**, all before the 09:30 open, so every evaluation
of condition 2 that day happened with `marketOpen: false` and the condition
**gated itself off**. Nothing merged during the session — because the session was
being kept clear for a rehearsal, which is this repository's own rule — so the
check was never once evaluated while the market was open.

**So the shape is: the only instrument that can see this fires on an event we
deliberately suppress during exactly the window the fault matters in.** The
merge freeze protects a sitting; the check needs a merge; the fault needs a
session. All three cannot hold at once.

**And the two healthy-looking signals are both correct, which is why nothing
looked wrong.** `/health` reads `ok` — the process is fine, it is the socket
that is not. And `/diagnostics/freshness` reads `sessionsBehind: 0` with
**nothing unexplained**, because the **overnight backfill** filled 2026-10-29
from `sip` at 00:30 UTC. **The store is complete precisely because the thing
that failed is not what fills it.** A reader checking either one learns nothing
about the live path.

**What was actually lost**, which is not the store: the `iex` tape gained no
depth for that session, so `volume_baselines` is one session further from the
132 `NVDA` needs; the live basis of every Epic 5 surface was the honest-nothing
state all day; and a sitting held that evening would have found a `DISCONNECTED`
chrome rather than any of the figures it was scheduled to watch.

**Re-measure:** `curl $BACKEND/diagnostics/feed` during a session and read
`status` against `marketOpen`, and `observedAt` against the clock — an
`observedAt` in pre-market with the market open is the signature. Do **not**
read `/health` or `/diagnostics/freshness` for this; both are correct while it
is happening.

**Mechanisable?** Partly, and the part that is not is the interesting half. A
**monitor** — anything on a schedule hitting `/diagnostics/feed` during market
hours — would catch it, and this product has no monitoring of any kind by
design. A cheaper half-step exists: `backfill.yml` already runs nightly against
the deployment, so a conjunct there could assert _the session just ended
produced `iex` rows_, which is a **statement about the tape rather than about
the socket** and catches the consequence rather than the cause. **Owner: a
condition — the next time a session's live data is missed, or the first time
anything in this product is put on a schedule for an operational reason rather
than a data one.** The second is a decision rather than a task, because it is
the first monitoring this product would have.

## Nothing checks that the real universe still matches the topology fixture's eleven per-sector counts

**Task 6.1.1.** `packages/shared/src/topology-fixture.ts` generates a universe
of the real **shape** — 501 equities distributed `73 / 59 / 76 / 47 / 22 / 83 /
34 / 21 / 31 / 30 / 25` across the eleven sectors, taken on 2026-10-30 from the
deployed `UNIVERSE` table — because the real curated universe
(`apps/backend/src/universe.ts`) depends on `packages/shared` and so cannot be
depended on by it, and the recorded `GET /securities` fixture inside
`apps/frontend` is dated to before the 2026-10-12 curation that untracked two
symbols. The topology model's own tests (22 of them, `topology.test.ts` and
`topology-layout.test.ts`) run against this generated universe and prove the
graph-building and layout code correct **over a universe with these counts**.

**What that cannot certify: that the real universe still has these counts.**
Nothing in `packages/shared` can check it, because the real universe sits
downstream of this package rather than upstream. A curation change — a sector
reclassification, a new listing, Task 2.3.9's kind of untracking — moves the
real topology graph's shape (its 501/512 totals, its per-sector radii, its
proportional wedge allocation) while every test here stays green, because they
are asserting against a fixture that no longer describes the market.

**Re-measure:**

```
node -e "const {UNIVERSE}=require('./apps/backend/dist/universe.js');
  const c={}; for (const s of UNIVERSE)
    if (s.kind==='equity' && s.status==='active') c[s.sector]=(c[s.sector]||0)+1;
  console.log(c)"
```

against `TOPOLOGY_FIXTURE_SECTOR_COUNTS` in `topology-fixture.ts`.

**Mechanisable, and the fix is named rather than built here.** The assertion
wants to live in `apps/backend`, beside `universe.ts`: build the topology graph
from the real `UNIVERSE` and assert 501 equity nodes, 11 sector-ETF nodes, 4
market-proxy nodes and 512 edges. **Owner: the first task in
`apps/backend` that imports `buildTopologyGraph` for a real purpose** — Epic
7's `get_related_securities` is the likely trigger, and that task should add
the cross-check rather than take the fixture's counts on faith.

## Nothing compares two drawings of the topology, and there is no screenshot-diff mechanism anywhere in this repository

**Added 2026-10-30 by Task 6.1.2.**

Story 6.1's acceptance criterion 3 wants the layout _deterministic and
reproducible_, and the mechanical half of that is held in `pnpm test`:
`topology-layout.test.ts` asserts every node placed exactly once, no two
coincident, and cluster centroids in `SECTORS`' own declared order — claims that
hold under any conforming `Math.sin`/`cos`/`sqrt` and therefore survive the
Node-against-Chromium difference a checked-in coordinate fixture would be red
on.

**What nothing holds is that two runs draw the same PICTURE**, and the honest
reason is that **there is no screenshot-diff infrastructure in `e2e/` at all** —
not for this surface and not for any other. `overview-degraded-grid.spec.ts`
photographs 104 states and asserts **text and geometry**, never pixels. So a
renderer change that moved every node by a hair, mirrored the market about the
horizontal, or dropped the halo entirely would be green on `pnpm verify`, green
on `pnpm e2e`, and visible only to a person.

Two specific things that are invisible today and were each found by looking:
**a label colliding with a neighbouring cluster** (`CONSUMER DISCRETIONARY`
crosses into Financials at the fitted scale), and **a node drawn in an
inherited font rather than a token's** — both green on 3,6xx unit tests,
`tsc -b` and `pnpm lint` when they shipped.

And `getTokens()` throws in the test environment by design, so **no level below
a real browser can verify a single colour this renderer draws**. That is
structural, it is the same limit every other token reader lives under, and it is
why `pnpm probe` is the verification level for this half rather than a
preference.

**Re-measure:**

```
pnpm --filter @marketpulse/frontend storybook
pnpm probe --story components-markettopology--whole-universe
```

and read `.probe/`. Compare against `.capture/topology/candidate-B-pass-2.png`,
which is this task's own record of what it drew on 2026-10-30, by eye.

**Owner: a condition — the first story that needs to tell two drawings of this
graph apart mechanically.** Story 6.7's live updates and Epic 14's synthetic
5,000-node mode are the likely triggers; a pixel-diff harness built before one
of them exists is infrastructure ahead of the iteration that needs it, and
claiming one exists today is the thing this entry is here to prevent.

## ~~A sector's label still crosses into a neighbouring cluster's circle, and no value of the ring radius fixes it generally~~

**Closed 2026-11-01 by Task 6.2.2.** The diagnosis below (added 2026-10-30 by
Task 6.1.3) was correct in full — no single ring radius fixes a box-dependent
collision, and the owner note at its foot named the right fix a story early:
_"a renderer-side, scale-aware label treatment… has a reason to exist."_ Task
6.2.2 built two things rather than one, and the combination is what closes
this rather than narrows it:

1. **The ring is elliptical** (`TOPOLOGY_RING_RADIUS_X = 800`,
   `TOPOLOGY_RING_RADIUS_Y = 340`), with wedge allocation changed from
   angle-proportional to **arc-length**-proportional — the part that actually
   keeps clusters disjoint on a non-circular ring, not the stretch alone. A
   naive squash at the canvas's own first-guess figures (`540×185`, same
   angle-proportional allocation) produces a **−53.2-unit** cluster-to-cluster
   overlap, proving the stretch alone is the wrong fix in kind.
2. **The renderer draws no sector label below a derived fit-scale threshold**
   (`TOPOLOGY_SECTOR_LABEL_MIN_SCALE = 0.38` in `renderer-canvas.ts`) —
   Decision 8, the scale-aware treatment the note above asked for.

**Measured against the real route, not a guessed box.** Task 6.2.1 measured
`Region.content`'s real resolved size on `/` at the four widths `pnpm probe`
uses: `998×425` (1440), `570×425` (1024), `686×425` (768), `308×425` (390).
Their fit scales are **0.4604, 0.3033, 0.3650, 0.1639.** Only 1440 clears
`0.38`, and at 1440 the worst label/circle clearance is **+14.99 px**
(`consumer_staples` against `energy`'s circle — a different pair from the one
this entry was written about, because the ellipse's longer `x` axis moves
which bearing is tightest). At the other three widths no sector label draws
at all, so the negative geometry there — real, and recorded in
`topology-layout.test.ts` — never reaches a reader.

**Both halves are now mechanical.** `topology-layout.test.ts` carries a
correctness claim (`toBeGreaterThan(0)`) at the 1440 box, proved wrong-then-
right against the superseded circular ring in the same file, plus a test that
the three narrower real boxes' fit scales sit below the renderer's own
threshold. `pnpm break` has an entry for each. The historical diagnosis below
is left standing because the arithmetic in it is still correct and still the
reason a single ring radius was never going to be the fix.

---

**Added 2026-10-30 by Task 6.1.3, replacing a claim this same task shipped and
then found wrong within the same day.**

`The graph at rest.dc.html` §06 places every sector's label directly above its
own cluster — same x as the benchmark ETF, smaller y. At a bearing near three
or nine o'clock that "above" direction is nearly tangential to the ring rather
than radial, so a label's lateral extent competes for the same clearance the
circle-to-circle wedge allocation protects. Task 6.1.2 found this collided for
real at `TOPOLOGY_RING_RADIUS = 335`: `CONSUMER DISCRETIONARY` crossed into
`Financials`' circle and `COMMUNICATION SERVICES` crossed into `Consumer
Discretionary`'s.

**Task 6.1.3's first repair raised `R` to 400 and verified it with a test that
compared the wrong units** — a label's width in CSS pixels, directly against
this layout's own abstract units, as though they were the same thing. They are
not: `renderer-canvas.ts` draws label text at a constant CSS-pixel size
regardless of the fit scale (the design work's own rule — type does not scale
with zoom), while a circle's radius and position shrink with it. The two
quantities are only commensurate when a renderer happens to fit this layout at
exactly one layout unit per pixel, which no real rendering of it is.

**Re-measured through the real fit scale, the collision is smaller but not
gone.** At `{ width: 1392, height: 520 }` — Story 6.2's own target box, already
used as `apps/frontend/src/topology/fit.ts`'s test reference — the fit scale is
≈0.515, and the worst pair (`communication_services` → `consumer_discretionary`)
moved from **−37.3 px at `R = 335` to −28.0 px at `R = 400`**: real progress,
and a real, visible collision still photographed at
`pnpm probe --story components-markettopology--whole-universe`.

**Why raising `R` further is not the fix.** The layout-unit room a label needs
at a given box is `(label width in CSS px) / (fit scale)`, and fit scale
shrinks as the box narrows — so the required clearance grows without bound as
the box narrows, while `R` is one constant this module commits to independent
of any box. Swept over the real layout:

```
R      1392x520 clearance   390x522 clearance
335    -37.3 px             -26.5 px
400    -28.0 px             -26.4 px   <- shipped
700     +1.4 px             -17.0 px
1600   +29.6 px              +0.9 px
```

335→400 bought 9 px at the reference box and essentially nothing narrower — and
clearing the reference box outright costs `R ≈ 700`, which drops whole-graph
ink density toward the ~2%-reads-as-empty floor `The graph at rest.dc.html`
itself names as a concern. **No single `R` is the right lever for a
box-dependent problem.**

**Re-measure:**

```
pnpm --filter @marketpulse/frontend storybook
pnpm probe --story components-markettopology--whole-universe
```

and look near `COMMUNICATION SERVICES`; or re-run the arithmetic in
`packages/shared/src/topology-layout.test.ts`'s `a sector label against a
NEIGHBOURING cluster's circle` test, which carries a regression floor (−30 px
at the reference box) rather than a correctness guarantee, so a future change
that moves the figure past −30 is caught even though 0 is not yet achieved.

**Mechanisable in part — the regression floor above is the mechanical half.**
What it cannot do is prove the collision is gone, because that is not
currently true. **Owner: the next story that fits this layout into a real box**
— Story 6.2, which already owns deriving a different ring shape (elliptical,
`R_x ≈ 540`/`R_y ≈ 185`) for `Market overview.dc.html`'s real 1392×520 region,
and is the first place a renderer-side, scale-aware label treatment (the
renderer is the one thing in this picture that knows its own fit scale) has a
reason to exist. Until then, a reviewer reading this graph in Storybook meets
one real, minor visual collision near `COMMUNICATION SERVICES`.

## The topology's 60 FPS and no-task-over-50ms figures are local, one laptop, and not §28's scale

**Added 2026-10-30 by Task 6.1.4, closing Story 6.1.**

`PRODUCT_SPEC.md` §28 targets 60 FPS at 500 nodes / 5,000 edges and >45 FPS in
a synthetic mode at 5,000 nodes / 25,000 edges. Every frame-rate figure this
story took — ADR 0048's Decision 1 table, the regression-floor numbers beside
it — was measured by `scripts/topology-instrument.mjs` on **one development
machine** (an Apple M3, both headed and headless), against the **real** tracked
universe as recorded in `apps/frontend/src/fixtures/securities.ts` (518 nodes,
514 edges — see the fixture-dating entry below), on the **built Storybook**,
with **no route and no deployed measurement at all**.

That is deliberately not §28's number. This story's own Gate 1 settled that the
real-universe measurement prices the two renderer candidates against each
other rather than against §28's ceiling — _"both candidates will pass §28's
60 FPS comfortably at this size … this story's measurement prices the two
candidates rather than separating them at scale"_ — and the figures confirmed
it (zero `longtask` entries, zero gaps over 50 ms, in every arm). **What that
does NOT establish is whether the shipped Canvas2D renderer still holds 60 FPS
at 5,000 nodes / 25,000 edges**, which is more than 48× this story's edge
count, nor whether it holds >45 FPS in Epic 14's synthetic 5,000/25,000 mode,
nor what any of this costs on a machine slower than a laptop bought for
development.

**Re-measure:** `scripts/topology-instrument.mjs` is written to take a
candidate list and a universe; Epic 14's synthetic-mode generator is the
missing half, and re-running the same instrument against it (rather than
building a new one) is the point of having kept the script rather than
deleting it as a throwaway.

**Owner: Epic 14, condition: the first synthetic-mode measurement at scale.**
Until then, "60 FPS" for this renderer is a claim about 516 real securities on
one laptop, not about the performance target's own numbers.

**Amended 2026-11-01 by Task 6.2.5: the cold-load HALF of this entry now has a
route-level, real re-measurement — the frame-rate-under-interaction half does
not, and remains exactly as described above.** Story 6.2 put the graph on `/`
for real and Task 6.2.5 re-took `/`'s cold load against the built route via
`overview-instrument.mjs`: **0 of 10 loads over 50ms on either long-frame
channel, worst rAF gap 18.6–18.7ms**, against the 447-node/24.7ms/34.7ms
baseline — still one laptop, still not a deployed measurement, but no longer
"no route measurement at all" for this one figure. The frame-rate-under-
interaction claim is unchanged by this: `pnpm probe`'s scripted pan/zoom path
still has no entry point on `/` — it is wired only in
`MarketTopology.stories.tsx` — so whether the shipped renderer holds 60 FPS
while being dragged or zoomed on the real route, at real-universe scale or at
Epic 14's synthetic one, is still unmeasured. `TOPOLOGY.md` §4 carries the
same distinction, dated the same day.

**Amended 2026-11-13 by Task 6.9.3: the frame-rate-under-interaction half is
now measured on the real route, at real scale — only the SYNTHETIC half of
this entry's own gap remains.** Story 6.7 built exactly the missing
instrument this entry named: `scripts/topology-instrument.mjs` gained a
`--live` arm driving the real `/` route through a production pair, with a
continuous pan+zoom gesture running concurrently with real burst arrivals —
the thing `pnpm probe`'s scripted path could never reach, because that path
only ever wired into `MarketTopology.stories.tsx`'s fixed Storybook
container. **The figure: 16.7 ms median frame time — the 60 FPS line
exactly — on every arm**, at the real shipped graph's size (516 nodes,
~2,372 edges, not the fixture's stale 518/514), both the software-rendered
regression floor (clean across two full runs) and a real Apple M3 GPU (clean
on the great majority of frames across three runs, with isolated,
non-reproducible contention attributed to this specific machine rather than
to the product). `TOPOLOGY.md` §7 carries the fuller account.

**What that still does not establish, and the entry's own `Owner: Epic 14`
line is unchanged by this amendment**: the shipped renderer's standing at
§28's own 500-node/5,000-edge figure (516/~2,372 is close in node count but
under half the edge count) and Epic 14's own 5,000-node/25,000-edge synthetic
mode remain exactly as unmeasured as before — this amendment narrows which
half of the gap is closed, it does not close the whole entry. Epic 14's own
`EPIC.md` carries the matching amendment, written in the same change
(Task 6.9.1).

## `a-var-read-resolves-to-a-declared-token` cannot see a canvas, and `TOKEN_NAMES` is the real mechanism for this renderer

**Added 2026-10-30 by Task 6.1.4, closing Story 6.1.**

The product's token-discipline invariant (`a-var-read-resolves-to-a-declared-
token`) is keyed on CSS Module `var()` reads, because that is where every
other component in this application spends a token. The topology renderer
spends tokens differently — `apps/frontend/src/topology/palette.ts` reads them
through `getComputedStyle` via `styles/tokens.ts`'s `getTokens()`, into a
`<canvas>` that emits no `var()` anywhere a static check can see. So this
renderer's token discipline is **structurally invisible** to the mechanism
every other component's colour correctness rests on.

**The mechanism this renderer actually has is `styles/tokens.ts`'s own
hand-maintained `TOKEN_NAMES` list plus its startup throw.** Every token
`palette.ts` reads — `--chart-volume`, `--ink-primary`, `--chart-grid`,
`--chart-reference`, `--surface-raised`, `--ink-secondary`, `--font-sans`,
`--font-data`, `--font-size-micro`, `--letter-spacing-micro` — is named in that
list, and `getTokens()` throws at call time if any of them is missing or
malformed from the stylesheet. That is a real guard, but it is a **different
shape** of guard than the one every CSS Module file gets: it catches an absent
or broken token, never a token spent that should not have been (a literal hex
value, a wrong token name that still happens to resolve) — `palette.ts`'s own
`pixels()`/`em()` functions throw rather than default, which is the half of
"a literal would be invisible" this module can actually close, and
`no-renderer-type-in-the-graph-model` (`packages/shared`) separately refuses a
colour literal in the **model**, but nothing refuses one in the **renderer**.

**Re-measure:** grep `apps/frontend/src/topology/palette.ts` for every
`tokens["--…"]` read and confirm each name is in `styles/tokens.ts`'s
`TOKEN_NAMES`; a name present in one list and absent from the other is this
gap firing for real.

**Owner: Story 6.1's acceptance criterion 6, properly discharged.** The AC
asked for "every colour read from a token, never a literal," which
`palette.ts`'s throw-rather-than-default rule satisfies; what it does not yet
have is a mechanical check **forbidding a hex literal inside
`apps/frontend/src/topology/`** the way `no-renderer-type-in-the-graph-model`
forbids one in `packages/shared`. Task 6.1.3's own record names this as not
written and not owed by that task. **Condition: the first task that touches
`renderer-canvas.ts`'s drawing code** is the natural point to add it, since
that is the one file a colour literal could land in today.

## The recorded `full.json` universe fixture is 518 securities, dated before the 2026-10-12 untracking, and every topology Storybook story reads it

**Added 2026-10-30 by Task 6.1.4, closing Story 6.1.**

`apps/frontend/src/fixtures/securities.ts`'s `full.json` body — the recorded
`GET /securities` response every `MarketTopology` Storybook story is built
from (`WholeUniverse`, `OneSector`, `MarketProxies`, and the four failure
variants' underlying `securitiesFixtureView` calls) — was recorded 2026-09-11,
**before** Task 2.3.9's 2026-10-12 curation untracked `PSKY` and `WBD`. So
every topology picture reviewed in this story's Storybook draws **518 nodes
and 514 edges**, not the deployed universe's 516 and 512 — two nodes and two
edges more, which is the conservative direction for a frame-rate or bundle
figure but **not** for a geometry one: the per-sector counts, the derived
cluster radii, the ring's wedge allocation and the label-clearance figures ADR
0048 and `docs/GAPS.md`'s label-collision entry both quote are all taken
against this slightly-wrong universe.

**This is a separate fixture from `packages/shared/src/topology-fixture.ts`**,
which this story's own earlier `docs/GAPS.md` entry already covers (_"Nothing
checks that the real universe still matches the topology fixture's eleven
per-sector counts"_) — that one is a synthetic shape generator used by
`packages/shared`'s unit tests; this one is a **recorded, dated HTTP body**
used by `apps/frontend`'s Storybook stories and `apps/frontend/src/topology/
fit.test.ts`. The two gaps rhyme but do not discharge each other.

**Task 6.1.1's own tests do filter on `status === "active"`** —
`buildTopologyGraph` is a _computing-over-the-market-we-track-now_ reader by
design — which makes this moot for `packages/shared`'s own test suite (it uses
the synthetic fixture, not `full.json`, and that generator has no untracked
rows to filter). It is **not** moot for `apps/frontend`'s Storybook stories,
because `full.json`'s `PSKY` and `WBD` rows carry `status: "active"` (the file
predates the untracking, so it was never written with `status: "untracked"`
for them) and pass the filter straight through.

**Re-measure:**

```
node -e "const b=require('./apps/frontend/src/fixtures/securities/full.json');
  console.log(b.securities.length, b.securities.filter(s=>s.symbol==='PSKY'||s.symbol==='WBD').length)"
```

against `UNIVERSE.md` §17's current count.

**Mechanisable in part.** Re-recording `full.json` against the real,
2026-10-12-and-later universe is the real fix and is explicitly **not** this
task's — the fixture is formatted and shared by six other components' stories
(per `topology-fixture.ts`'s own note on the same tension), so a re-record is
a cross-cutting change outside Story 6.1's scope. **Owner: the next story that
re-records `full.json` for its own reason**, or — failing one — the first
story in this epic whose geometry figures need to be exactly right rather
than conservatively close.

## The topology's anomaly-band legend is hidden below 390 px, with nothing mechanical confirming it reappears above it

**Added 2026-11-03 by Task 6.3.5, closing Story 6.3.**

`MarketOverview.module.css`'s `.topologyLegend` carries
`@media (width <= 390px) { display: none; }` — measured with `pnpm probe`
at Task 6.3.4: the static `normal · elevated · high · extreme` key fits
beside `Reset view` with the content box completely unchanged at
1440/1024/768, and at 390 it does not (the title collapses to 0 px, the
header grows 59 → 69 px, the content box loses exactly that 10 px). The
CSS comment states the measurement and the condition for revisiting it —
_the first story that grows this region's header at 390, or narrows the
`Reset view` control enough to leave room beside it_ — but nothing in
`pnpm verify` or `pnpm e2e` asserts that the legend is actually PRESENT at
1024/768/1440 or actually ABSENT at 390. A future change could silently
widen the breakpoint, or silently break the legend everywhere, and every
check in this repository would stay green.

**Re-measure:**

```
pnpm probe / --within "Market topology" --all
```

and read the `topologyLegend` row's box at each width — non-zero at
1440/1024/768, `0×0` at 390.

**Not mechanised.** A browser-level assertion over four widths is a real
option (`overview-market-topology.spec.ts` already asserts other structural
facts about this exact region) but was not added here, because this is a
**cosmetic** fact (a glossary that duplicates vocabulary the accessible
sentence already states in full) rather than a correctness one — the
region works, and is accessible, with the legend absent at every width, so
the cost of a dedicated spec was weighed against a low-consequence
regression and not spent. **Owner: the first story that touches this
region's header again** (a strong candidate: Story 6.4, whose own focus
treatment may also want head-slot room) — add the assertion in the same
change if the header's own geometry is already being touched, since the
measurement will need re-taking then regardless.

**Candidate checked and not touched, 2026-11-06 at Story 6.4's close.**
That story's own focus/selection treatment stayed entirely inside
`MarketTopology`'s own frame (a readout plate, bottom-left inside the
canvas's own box) rather than in the region's `meta` slot where `Reset
view` and this legend sit — `MarketOverview.module.css` was not touched by
any of Story 6.4's five tasks. The owner clause stands unfired, for the
next story that genuinely does touch this header.

## The topology's real anomaly-band distribution is one measurement, on one local store, from one session

**Added 2026-11-03 by Task 6.3.5, closing Story 6.3.**

STORY.md's AC 5 (and this epic's own Epic 7 hand-off) states the real band
distribution as `normal` 33.4%, `elevated` 41.4%, `high` 21.9%, `extreme`
3.3% — counted once, by Task 6.3.1, against this one developer's local
Postgres store's single stored `session_composite_scores` instant
(session `2026-09-11`, 485 rows). It is corroborated by one independent
figure (`CLAUDE.md`'s own citation of "16 `extreme` securities in the whole
universe" from Task 5.6.3, same store, same session, read a different way)
but is **not** a distribution across sessions — the inherited figure it
replaced claimed to be a per-instant mean over an unstated number of
instants, and this story's own replacement is explicit that it is **one**
instant rather than a mean, precisely because nothing records how many
instants the original was ever averaged over. Whether 33.4/41.4/21.9/3.3
is typical of an ordinary session, or whether it is the one session this
developer's store happens to hold data for, is unanswered — `ANOMALY.md`
§0's own standing rule (almost every claim in Epic 5 is a claim about a
_store_) applies here with the same force it always has.

**Re-measure, on the deployed store, across more than one session:**

```sql
SELECT observed_at, band, count(*)
FROM session_composite_scores
GROUP BY observed_at, band
ORDER BY observed_at, band;
```

against the production database, once it has accumulated more than the
one session's worth of nightly passes this repository's own local copy
currently holds.

**Not mechanised, and not mechanisable as a `pnpm invariants` entry** — this
is a claim about the shape of real market data, which varies session to
session by definition, not a claim a static check could hold true or false.
**Owner: whichever later story next needs a real figure for this
distribution** (Epic 7's own hand-off above is the most likely first
reader) — re-take it against the deployed store rather than citing this
one instant forward.

## ~~The topology's hover/selection readout has never shown a real band word, on any machine~~ — DISCHARGED the same day

**Added 2026-11-06 by Task 6.4.5, closing Story 6.4 — and discharged hours
later by the same task, while photographing an unrelated defect.** Driving the
running pair against this developer's local store, the plate was read three
times with a real composite score behind it: `STZ / Consumer Staples /
ELEVATED` and `WMT / Consumer Staples / NORMAL` by pointer, and `ADBE /
Technology / HIGH` by the keyboard walk — all three photographed at 3×, none of
them an authored frame. So the specific claim below is false: a real `high`
band has reached this specific DOM element on a real store. **What is NOT
discharged is `extreme`, and `Not scored yet` against a store that has scores
for some equities and not others.** The entry is kept in full below, struck
rather than deleted, because the reasoning is still the right reasoning for
those two and because _the measurement was taken by going to USE the surface
rather than by reading about it_, which is this repository's own recurring
lesson arriving on an entry four hours old.

AC 1 reads a scored equity's band into the plate — `elevated`, `high`,
`extreme`, or the stated absence `Not scored yet` — and the browser specs
that assert this (`overview-market-topology-hover.spec.ts`) author the band
through `serveFeed`/`sendOverview`, reusing Story 6.3's own mocking
mechanism, precisely because no gated store can produce a real one: CI has
zero bars and no composite generation, and the local developer store this
epic has otherwise drawn real bands from (Task 6.3.5's own distribution
entry, immediately above this one) was not exercised through the hover
plate specifically while writing this story — every manual check recorded
in Tasks 6.4.1–6.4.4 either used an authored frame or found the local
store returning `unscored` for the equity under the pointer at the time.

So the chain is real (the vocabulary is shared with `Unusual activity`'s
own builder, proved by the same tests that prove everything else about
this surface) but the specific claim _a reader who hovers a real `high` or
`extreme` equity sees the right word in this plate_ has been exercised
only against an authored frame, never against a real composite score
reaching this specific DOM element. Task 6.3.5's own entry already covers
the ring, the legend, and the accessible sentence seeing a real band on one
local store and one session; this entry is narrower and newer — the
**readout plate** specifically, which did not exist until this story.

**Re-measure**: open `/` against a store with real `session_composite_scores`
rows (the same local Postgres instance Task 6.3.1 used, or the deployed
store once Epic 5's nightly pass has run against it), hover an equity this
epic's own composite score has marked `high` or `extreme`, and read the
plate's own `band` line — it must show the word, not `Not scored yet`.

**Not mechanised** — the same reasoning as Task 6.3.5's own entry: this
needs a real store with real scores, which no gated run produces and which
an authored frame can only simulate rather than prove. **Owner: whichever
later story next sits in front of a real composite-scored store with this
region on screen** — the deployed-store sitting `LIVE-REHEARSAL.md` already
owes Epic 5's own composite score (row 5.6) is the natural first occasion,
since it already requires exactly this precondition.

## The topology's readout plate still covers real nodes, and translucency only makes them perceivable rather than legible

**Added 2026-11-06 by Task 6.4.5, closing Story 6.4 — a defect a UX reviewer
found by driving the real running app, and one nothing mechanical can see.**

`MarketTopology.module.css`'s `.readout` was a 288×98 card positioned inside
the canvas's own frame, bottom-left — **grown to 288×130 on 2026-11-10 by
Task 6.7.3**, which added two more reserved line slots (staleness and
direction) and re-measured the count below rather than letting a now-stale
figure stand. The renderer's `fitView`/`measure()`
(`apps/frontend/src/topology/fit.ts`, `renderer-canvas.ts`) fit the **entire**
frame box; neither has any notion that part of that box is covered. Counted
against the shipped layout at **288×98**: 14 securities sat behind the plate
at 1440, 46 at 1024, 64 — 12.7% of the universe — at 768, and 0 at 390.
**Re-measured at the current 288×130**: **35 at 1440, 97 at 1024, 104 at
768, and 7 at 390** — every width worse, 390 now non-zero for the first
time, because the taller card reaches into the fitted graph's own bounds at
a width that previously cleared it entirely. The plate's own `100% -
2 * --space-8` cap still keeps it clear of the fitted graph in principle;
it is the card's own GROWTH that moved the goalposts, not a change to that
cap. A reader can select one of them — by the keyboard walk, or by pointing
through the plate's `pointer-events: none` — and then see neither its
selection ring nor its ground
disc, because the card describing it is drawn over it.

**What shipped is a mitigation, chosen deliberately over the two real fixes.**
The plate's ground became `color-mix(in srgb, var(--surface-raised) 80%,
transparent)` — the first translucent colour anywhere in `apps/frontend/src` —
so whatever the canvas drew behind it survives as a wash. The 80% is measured
(the table is in that rule's own docblock) and the binding constraint turned out
**not** to be the type: `--ink-secondary`, this plate's palest ink, is still
6.14:1 over a field of solid `--ink-primary` at 80%. What binds is the other
side — a node's own perceivability against the plate's ground reaches only
**1.232:1**, and the selection ring against its own disc only **1.480:1**.

**So the residue is this: a node behind the plate is now perceivable and is
still not legible.** Its ticker label, its anomaly band and the direction of its
ring are all unreadable through the card, and at 768 that is true of 64
securities at once. The two fixes that would actually close it are both larger
than this change:

- **Carve the plate's footprint out of the fitted viewport**, so the graph is
  never laid out under it. This reworks `fitView`'s symmetric centring and
  everything that reads it — the pan clamp, the zoom clamp, `reviewport` — and
  moves where the whole graph sits on screen at every width, which is a visible
  change to a picture three stories have measured.
- **Move the plate out of the canvas into a reserved row beneath it.** This
  changes the region's own height budget, which Stories 5.4 and 6.2 each
  measured and asserted against `MarketOverview.module.css`'s grid, and
  `MARKET-OVERVIEW.md` §1.4's trigger has already fired on this region twice.

**Re-measure**: `pnpm probe / --within "Market topology"` for the plate's box,
then count nodes under it — the figures above were counted at 1440, 1024, 768
and 390 against the shipped layout; and look at a 3× crop of the plate with a
node selected behind it, which is the only way to judge whether 80% is the right
trade.

**Not mechanised, and it is not obvious that it can be.** Nothing below a
browser computes a layout, and nothing in this repository compares two drawings
of the topology (see the screenshot-diff entry above) — so _a card is covering
part of a picture_ is a judgement a person makes by looking. **Owner: the first
story that changes what this region's canvas is fitted into** — a node-size
encoding (Story 6.6), a correlation-edge pass (6.5) or live updates (6.7) each
touch the fit, and the carve-out belongs with whichever of them moves it first.

**Amended 2026-11-13 by Task 6.9.3: all three named candidates have shipped,
and none moved the fit.** Confirmed by `git log -- apps/frontend/src/topology/
fit.ts`: its last touch is Story 6.2's own Task 6.2.3, and Stories 6.5, 6.6,
6.7 and 6.8 — the remainder of this epic — all shipped without a commit
touching that file. Node size was refused rather than shipped (6.6), the
correlation pass added a drawing layer rather than a fit change (6.5), live
updates added mark/plate content rather than fit geometry (6.7), and
filtering is a draw-time mask over the unchanged fit (6.8, per this epic's
own `the-topology-layout-is-built-from-the-whole-universe` invariant). **The
gap is fully open with no remaining Epic 6 story to carry it.** Owner moved
to: the first story in any epic that next changes `fit.ts`, `fitView` or
what the canvas's viewport is computed against — a condition rather than a
story number, since none is currently named or scheduled.

## A canvas node now carries a second, unauthored affordance: the browser's own context menu

**Added 2026-11-06 by Task 6.4.5, closing Story 6.4 — flagged at Task 6.4.2's
own close, routed here rather than decided, because nobody ever took the
decision it asked for.**

Before Task 6.4.1 the topology was a picture; nothing on it responded to a
press at all. Since Task 6.4.2 a node is pressable, and `canvas` elements get a
browser's native `contextmenu` ("Save image as…", "Inspect") for free, on a
right-click or a long-press, with no code in this product asking for it.
Task 6.4.2's own record named this in as many words — _"worth a decision
somewhere in this story rather than here, since it is now a second, unauthored
affordance on a surface AC6 is explicit about having exactly one"_ — and no
later task in this story (6.4.3, 6.4.4, or this one) took it up. **This is an
open decision reaching the story's own close undecided, not a new finding.**

AC6 refused a second **product** affordance (`Investigate`) on exactly this
reasoning — a row, or a node, has one activatable thing, and a second is two
answers to what a press does. A native OS/browser menu is not that same kind
of thing (it is not drawn by this product, is not reachable by keyboard, and
is identical to what any other canvas on the web offers), but it is still a
second response to the same press a selection now answers, and nothing has
ever asked whether that is acceptable, confusing, or worth suppressing with
`onContextMenu={e => e.preventDefault()}`.

A second, smaller finding travels with it, same task: `onPointerDown` does not
filter `event.button`/`isPrimary`, so a right-click also selects the node
underneath, alongside opening the menu above it — a pre-existing shape (a drag
answered the same way before this story), newly consequential now that a
press commits to something.

**Closed 2026-11-11 at Story 6.8's own Gate 1.** The disposition: **the native
menu is left alone.** Filter controls (sector, band) live in the region's own
chrome, never as a third kind of canvas press, so this entry's own firing
condition — "before Story 6.8 adds a third kind of press to the same
surface" — never fired. Suppressing a standard browser affordance over a
product's own canvas was judged to cost something (a reader's own "save image
as", "inspect") and buy nothing here. **The second, smaller finding is fixed**
— Task 6.8.2 added the `event.button`/`isPrimary` guard `onPointerDown` was
missing, so a right-click no longer also moves the node selection; the native
menu opens over the node that was already there, nothing more.

## A thinly-traded security's correlations attenuate toward zero, so the edge ranking is biased against exactly the securities a reader can least verify

**Added 2026-11-06 by Task 6.5.1, and accepted rather than discovered** —
Story 6.5's own Open Decision 2 took this trade explicitly at Gate 1 and asked
for it to be named here rather than silently absorbed.

A pairwise correlation is computed over the anchors **both** securities printed
a 5-minute grid bar on. Median stored coverage is 82.8% with a long thin tail —
`ERIE` at 2.1% — so a thinly-traded security's overlap with any partner is
smaller than a liquid one's, and a correlation measured over fewer shared
observations **attenuates toward zero**. The edge layer ranks by `|r|`, so the
securities with the least stored history are systematically the least likely to
be drawn with an edge at all: a reader looking at the graph sees the most liquid
names related to each other, and the names they would most want corroboration
for drawn as isolated.

**Measured on the first real pass** (this developer's populated local store,
48.8 M bars, 60 sessions ending 2026-09-11): the retained set's counted overlap
runs **466 to 4,620**, mean **4,004** — a tenfold spread **within one
generation**. The thin end is not a theoretical tail.

**What is already in place, and why it is not a repair.** The significance floor
is a two-tailed 95% Fisher-z interval on the pair's **own** counted overlap, so
it widens as the overlap falls — a pair at `n = 4` needs `|r| > 0.961` and one
at `n = 4,620` needs `|r| > 0.029`. That **bounds** the damage: a thin pair
cannot be promoted on noise. It does nothing about the direction of the bias,
because attenuation moves a thin pair's coefficient **down** and the floor only
refuses it; neither pushes it back up. There is no honest correction — scaling a
coefficient by a coverage ratio is the computed adjustment `PROVIDER.md` §3.5
forbids and ADR 0045 rejected for volume, under the same argument: an applied
correction's error is invisible.

**And the alternative was rejected on a worse number.** A 60-session
**daily-close** correlation has a uniform `n = 60` and therefore no coverage
bias at all — and a Fisher-z standard error of **≈0.13**, so a top-5 selection
over it re-orders close to randomly from one night to the next, which would make
a measurement read as a judgement. The 5-minute grid gives SE ≈ 0.015 at the
ceiling and costs no additional read of `market_bars`.

**Re-measure**, on any store with bars, by reading the pass's own summary line:

```
pnpm baselines 2>/dev/null | grep "retained correlations"
```

which prints `|r| <min>–<max>, n <min>–<max> (mean <n>), <k> of <total>
same-sector (<share>%)`. The figure to watch is the **low end of the `n`
range**: if it falls further while the retained count holds, the bias is
growing. On the deployed store, against the generation a session actually drew:

```sql
SELECT min(sample_count), max(sample_count), avg(sample_count), count(*)
FROM return_correlations
WHERE observed_at = (SELECT max(observed_at) FROM return_correlations);
```

**Taken on the deployed store by Task 6.5.4, 2026-11-07, against the session
2026-11-06**: `n` **445–4,543**, mean **3,936**, **1,853** retained, **83.6%**
same-sector. Against the local figures above (466–4,620, mean 4,004, 1,860
retained, 82.4%), the low end moved down by 21 and the retained count held —
the re-measure's own stated direction for "the bias is growing" is a FALL in
the low end with the retained count held, which is what this is, though by a
margin (21 of 445, ~4.5%) too small to call a trend from one further point.
Recorded as the second reading rather than argued from the first.

**Not mechanised, and not mechanisable as a `pnpm invariants` entry** — this is
a claim about the shape of real market coverage, which varies by security and by
session, not a claim a static check could hold true or false. The nearest
mechanical thing would be a floor on the retained set's minimum `n`, which is a
**second** bound on top of the derived one and is exactly the chosen round number
Story 6.5's AC 4 forbids.

**Owner: the first story that compares correlation strength ACROSS securities of
very different liquidity** — a surface that says _this security's strongest
relationship is weaker than that one's_, or a node-size encoding keyed on how
many edges a node has (Story 6.6 is the nearest candidate, and node size is its
own). Until then the bias affects which edges are drawn and not any figure a
reader is shown, because no surface prints a coefficient at all.

## No gated machine draws a correlation edge, and the dash reset that keeps every other mark in the frame undashed is invisible to every level

**Added 2026-11-06 by Task 6.5.2**, which is the task that put the measured
edges on screen — so the claims below are the ones that task leaves standing
rather than ones it found lying around.

**CI's store has 516 securities, zero bars, no provider and no nightly
correlation pass**, so `GET /market-data/relationships` answers
`{"correlations":[]}` with **no `pass`** there, for ever. Every gated run draws
the same graph the topology drew before Story 6.5 existed, and the one clause
it checks is _this has not been measured here_. The three things no gated
machine will ever see are **a drawn correlation edge**, **the measured clause's
real figures**, and **the clamp below doing anything at all** — the branch that
clamps a short segment is not entered when the array is empty.

**The dash reset is the sharpest half, because nothing can see it fail.**
`renderer-canvas.ts` sets `context.setLineDash([3, 2])` for the correlation
batch and resets it with `setLineDash([])` immediately after the stroke. Delete
the reset and **every later pass in the frame is dashed** — four node bodies,
the `unscored` outline, two anomaly rings, both focus rings — on a store that
has correlations. jsdom has no 2d context (the component tests mock the
renderer whole), `pnpm e2e`'s own topology spec compares the canvas's data URL
between two arms and would see **both** arms change together on a store with
no pass, and on CI the branch is not entered at all. So the only machine that
could ever catch it is a developer's populated store, by looking.

**Re-measure**, on a store with a nightly pass (`pnpm baselines` after a
backfill):

```
pnpm probe / --within "Market topology"
```

and look at `.probe/1440x900.png` at a node: a dashed node outline or a dashed
anomaly ring is the defect. The positive control is that the **edges** are
dashed and the **nodes** are not.

**The drop figures this task derived its clamp from are one store, one
generation, one session** — 1,860 pairs over 496 eligible equities, the four
content boxes `pnpm probe` reports for `/` (996/568/684/306 × 411). The clamp's
own claim — _no correlation edge is dropped at any width, and the only one that
shows no ink is one its two endpoints' bodies cover entirely_ — is arithmetic
and does not depend on that generation, but the **share** covered does: at 390
it was 395 of 1,860 (21.2%), and that share is a function of node density in
the real clusters, which moves with the curated universe.

**Not mechanisable as a `pnpm invariants` entry.** A grep can see that
`setLineDash([])` is present in the file; it cannot see that it is reached on
every path that set a rhythm, which is the thing that matters, and a check that
asserts the text is present would be green on the defect the day somebody moves
the reset inside a conditional. What would catch it is the screenshot-diff
mechanism `docs/GAPS.md` already records this repository as not having.

**Owner: the first sitting that opens `/` against a store with a nightly
correlation pass** — which is this developer's own machine today and the
deployment from the first night `backfill.yml` runs after this ships. Story
6.5's own close is the nearest scheduled one.

**The deployment half fired on 2026-11-07T00:26Z; the sitting half has
not.** Found by Task 6.5.4, at this story's own close, going to check the
deployed route rather than reading the claim above: the deployed
`baselines` job ran the correlation phase for the first time that night
(1,853 retained, 83.6% same-sector, completing in 1,351 s), and the
deployed route has been serving those rows to every real visitor since.
**The machine has drawn them. Nobody has looked.** This entry's own
"first sitting" is therefore still open — the deployment exists to be sat
in front of, and no person has done it. Epic 6 has no `LIVE-REHEARSAL.md`
of its own (unlike Epic 3); the real home for that sitting is Story 6.9's
own rehearsal-and-sweep pass. **Owner, corrected: Story 6.9**, with the
deployed store now ready for exactly the check this entry was written for.

## `/`'s cold load was not re-taken after Story 6.5 added a second request and a full renderer re-mount

**Added 2026-11-07 by Task 6.5.4, found during Gate 2 verification rather
than by either of the tasks that changed the cost.** Story 6.5 added two
things to `/`'s cold load that Story 6.2's own cold-load figure (0 of 10
loads over 50 ms, worst rAF gap 18.6–18.7 ms) was taken before: a second
HTTP request (`GET /market-data/relationships`, measured at 91,914 bytes
on a populated store against `GET /securities`' 190,498 — a +48% payload
on this one region), and a full renderer re-mount the first time the
relationships request resolves after the universe already has (re-create,
re-fit, redraw 516 nodes plus 512 membership edges plus up to 1,860
correlation edges, once per page life — `MarketTopology.tsx`'s own
documented reason, not an accident).

**Neither figure has been re-taken.** The server side is not the
suspect — the route's own response time is 1.7–2.0 ms server-side on a
cached read — but the main-thread cost of the extra payload's parse and
the renderer's own re-mount are both unmeasured, on a path with a real
prior figure and a standing `PRODUCT_SPEC.md` §28 budget.

**Not mechanisable** — this needs the same three-channel browser
instrument (`long-animation-frame`, an rAF-gap recorder, `longtask`) every
other cold-load figure in this product has been taken with, proved by a
plant per channel, against a real build.

**Re-measure**: `scripts/overview-instrument.mjs`'s own method, against
`/` with a populated store holding a nightly correlation pass.

**Owner: the first story that changes this region's own cost profile
again** — Story 6.6 (node-size encoding touches the same renderer) or
Story 6.7 (live updates, which would make the re-mount recur rather than
fire once) are the likely next candidates, and either should take this
figure rather than add to an unmeasured baseline.

**Amended 2026-11-13 by Task 6.9.3: both named candidates shipped, neither
took it, and Story 6.8 shipped past it too.** Confirmed by grep across
Stories 6.6, 6.7 and 6.8's own task files for "cold load" — zero hits in
any of the three. Story 6.6 refused node size rather than touching the
renderer's mount path; Story 6.7's own cold-load-adjacent work was the
burst-absorption and live-update costs, a different measurement than this
entry's cold-start parse-and-remount; Story 6.8's filter is a draw-time
mask that adds no new request and no new mount. **This is now the same
stale-candidate shape as the readout-plate entry above, and the gap is
fully open with no remaining Epic 6 story to carry it.** Owner moved to:
the first story in any epic that next changes `/`'s cold-load request set
or the topology renderer's mount/re-mount path — a condition rather than a
story number, since none is currently named or scheduled.

**Amended 2026-12-02 by Task 7.6.3 — the owner condition FIRED, and half of
this entry is discharged.** The owner above was moved, on
2026-11-13, to _the first story in any epic that next changes `/`'s cold-load
request set or the topology renderer's mount/re-mount path_. **Story 7.6
changed the request set** — `Current investigations` fetches `GET
/investigations` on mount, which is a third request on this route's cold load —
so the condition fired, and Task 7.6.3 took the figure rather than adding to an
unmeasured baseline.

**What was taken, and it is not a breach.** Ten cold loads per condition on a
production build, every load's own **long-frame observer** proved by that
load's own planted 120 ms block: **0 of 10 loads over 50 ms** and a worst rAF
gap of **18.7 ms** with zero investigations held, and **0 of 10** and
**18.7 ms** with five held and the poll timer armed. The new request's own
cost does not show in either channel. (An earlier draft of this amendment
published **27.5 / 20.5 ms** from a first run and read them as clean against
the superseded band below; re-taken on a settled machine both conditions read
18.7 ms, so that reading was the laptop.)

**Read against Story 6.2's figure, not the one above it.** This entry's own
baseline paragraph quotes **447 nodes / 24.7 (p50) / 34.7 (p95) ms**, which is
Task 4.8.6's 2026-10-09 reading, taken **before `Market topology` existed**.
Story 6.2's Task 6.2.5 re-took the same route by the same method and beat it —
**565 nodes, 0 of 10 loads over 50 ms on both long-frame channels, worst rAF
gap 18.6–18.7 ms** — so **18.6–18.7 ms is the line a later figure is read
against**, and the older band is slack a regression could hide in. Two real
methodological differences with it, named rather than erased: Story 6.2's run
used `DATABASE_NAME=marketpulse` (518 securities, real bars) with a **4,000 ms**
acceptance window per load, and this arm uses `marketpulse_bare` with a
**2,500 ms** one.

**And the poll's timer is ARMED in the second condition rather than
exercised.** `INVESTIGATIONS_POLL_INTERVAL_MS` is 10,000 ms against a 2,500 ms
acceptance window, so no `GET /investigations` lands inside any single cold
load — what that row prices is the mount fetch and the five-row markup. The
poll's own cost is the separate entry at the foot of this file.

**What the plant proves here, scoped.** `everyPlantProved` covers the
**LoAF/`longtask` observer** only; the rAF-gap recorder's own plant-proof is
drained away before the measurement window opens on purpose (Task 6.2.5's
finding — a draft without that drain read 117–143 ms "worst gaps" on every
load, clustered on the planted figure). The gap recorder is plant-proved in
the feed-cadence arms instead, at `worstGapAfterPlantMs` 167.1 / 166.7 ms
against a 180 ms plant.

**What is still open is the half that entry was actually about.** Those loads
ran against `marketpulse_bare` — no bars, no nightly correlation pass — so the
**91,914-byte relationships payload and the renderer re-mount it causes were
not in them**. The parse-and-re-mount figure on a populated store remains
untaken, and the entry above stays open for exactly that.

**And a page-level DOM-node total is retired as non-comparable**, which is a
correction rather than a measurement: 447 was taken before `Market topology`
(Story 6.2 — which measured 565 on the same route), `Unusual activity`
(Story 5.4) and `Current investigations` (Story 7.6) existed, so a page total
on this route today is a sum over four stories and attributes nothing to any
of them. The cold-load arm now reports **the region's own subtree** beside the
page's, and the next story to add a region here should report its own term the
same way rather than comparing a page total against a figure from four stories
ago. The figures: `Current investigations` is **64 nodes of 542** with nothing
held and **63 of 541** with five rows drawn, invariant across ten loads in
each condition and reproduced exactly on a second run.

**Re-measure:** `node scripts/overview-instrument.mjs --investigations --loads
10`, which prints both counts per load.

**Owner: unchanged** — the first story that next changes `/`'s cold-load request
set or the topology renderer's mount path, against a **populated** store.

## A specific e2e test has now failed across a SEVENTH session, and for the first time the established one-worker control did not clear it on the first attempt

**Added 2026-11-07 by Task 6.5.4, amended the same day with a fifth
occurrence.** `overview-degraded-grid.spec.ts`'s "nine surfaces, every
state, and the declared collisions" test, at 768 and/or 390 px, has
failed four times on `page.goto` / `net::ERR_ABORTED` timeouts during
Story 6.5's own three tasks: once on PR #662's first CI run (768 px,
re-ran green), and twice more locally during Task 6.5.4's own
full-suite verification (768 and 390 px, both cleared at `--workers=1`
with load read before rather than during the run — `25.8 s` against a
`90 s` timeout). Task 6.5.3's own record called the first occurrence "a
single occurrence, not a measured rate" — accurate when written, now
stale.

**The fifth occurrence, on the same checkout minutes later, is a
different symptom of the same spec rather than a repeat of the first
four** — worth recording as its own data point rather than folded in
silently. A full `pnpm e2e` run at default parallelism (load average
11.17/21.06/16.30, read before the run) failed the 390 px case on a
content assertion rather than a `goto` timeout: `reading["Market
proxies"]` contained `"No prices yet."` where the test asserts it must
not, at line 1728 — a live-feed race rather than a dead navigation. The
immediate re-run, same spec, `--workers=1`, load read again before
starting, passed clean in 25.9 s. Two different concrete failure shapes
from the same one spec, both cleared by the same one control, is
stronger evidence for "the longest spec in the suite loses races under
contention" than a fourth `goto` timeout would have been — a single
cause (resource contention under default parallelism) can plausibly
surface as either a dead navigation or a socket/render race depending on
which stall wins, and both are symptoms this spec's own length and
breadth make it the likeliest one to hit.

**The sixth occurrence, 2026-11-09 on PR #666's CI run, is a THIRD distinct
symptom shape.** At 1440 px this time (not 768/390), on a row-pairing
assertion rather than a `goto` timeout or a content race: the
`06-session-rejoined-after-the-bell` row's `Market topology` sentence was
missing its `"Nothing has been scored yet, so no security is drawn as
calm — every one is unscored."` clause against the expected reading, which
the test takes from a sibling row in the same run. Re-run locally,
`--workers=1`, load read before (4.28/3.45/4.44), passed clean in 37.4 s —
the same control, the same result, a third time over a third kind of
symptom. Task 6.6.1's own diff touches the correlation batch and the
accessible sentence's correlation clause only; the missing clause is the
anomaly-band one, in a file this task did not change.

**The seventh occurrence, 2026-11-10 during Task 6.6.3's own verification,
is the first that genuinely strained the established control.** Two full
`pnpm e2e` runs at default parallelism, minutes apart, both failed this
spec — the first at three widths (1024/768/390) with load read mid-run at
**26.40** (over 3× this machine's own 8-core ceiling, climbing from a
settled 5.98 at the start — confirming the repository's own standing
finding that _the suite is its own plant_), the second at the same three
widths with load again elevated (24.44, risen from 5.98 at the start of
that run too). The one-worker control — `pnpm e2e
overview-degraded-grid.spec.ts --workers=1` — cleared 1440/1024/768 but,
for the first time across seven occurrences, **did not clear 390 on the
first attempt**: `Test timeout of 90000ms exceeded`, the spec's own
extended ceiling, after running third-to-fourth in a sequential
single-worker pass that had already carried whatever residual load the
prior three widths' own browser contexts left behind. A **second,
narrower** isolation — the 390 case alone, nothing else in the file
running before or after it, `-g "390.*declared collisions"` — passed
clean in 30.3 s. So the control still works; what changed is that under
sufficiently extreme load (the 24–26 range, roughly 3× anything recorded
in this entry before), one level of isolation (`--workers=1` across the
whole file) was not always enough, and a second, narrower one was needed.

**Still not a measured rate, and still not attributed to any one story's
diff.** Nothing in Story 6.6 touches the overview aggregate, breadth,
movers, the socket, or the anomaly-band scoring pass, and SOME level of
isolation has now cleared every occurrence, seven sessions out of seven,
across four different concrete symptoms (a dead navigation, a live-feed
content race, a cross-row sentence mismatch, and now a cross-width
timeout under extreme load). Seven points is still short of a measured
rate (this repository's own standing rule: the floor for separating a
flake from a regression is n = 24 on one checkout), but the growing
severity under genuinely extreme load (3× this entry's own prior worst
reading) is worth a sharper note than "still not negligible": a control
that stops at `--workers=1` is not a guaranteed clear any more, and the
next occurrence under similarly extreme load should go straight to the
narrower per-test isolation rather than treating a `--workers=1` failure
as itself surprising.

**Not mechanisable as a check** — it is a property of machine contention
under a specific test runner configuration, not of the product.

**Re-measure**: `pnpm e2e overview-degraded-grid.spec.ts --repeat-each=24
--workers=1` against `--workers=4`, with load read before each run, to
take the real rate this repository's own floor asks for rather than
continuing to treat each occurrence as news.

**Owner: the first task that needs to cite a flake rate for this spec
rather than re-run past one** — until then, the correct response to a red
run of this specific test is a one-worker control first, and — new as of
this occurrence — a narrower single-test isolation if `--workers=1`
itself still fails under visibly extreme load, rather than treating that
as a regression on the strength of one data point.

**An EIGHTH session, 2026-12-28 (Task 8.6.5), and the heading's "SEVENTH" is
left standing as a dated record rather than rewritten each time.** Task
8.6.1's own full local `pnpm e2e` failed this spec at **1440 and 390** (not
768 — a new width pair for this entry) inside a six-failure run begun at load
**41.79**, and a scoped one-worker re-run cleared all four widths
(`4 passed (1.9m)`) **at load 14.16** — a higher load than the run that
failed, which is the reading this entry's own "machine contention" wording
does not quite fit. The pooled argument is now at _a reproducible CONCURRENCY
sensitivity, not a load one_ at the foot of this file: the discriminator this
epic has measured four times is **worker count**, not load. **The
`--repeat-each=24` characterisation asked for above is still not taken**, and
this occurrence does not substitute for it.

## A real performance cost of the correlation-strength encoding exists only on software-rendered Canvas2D, and no gate can see it

**Added 2026-11-09 by Task 6.6.1.** Drawing correlation edges at three
quantised stroke widths (weak/moderate/strong, one `stroke()` call per
class rather than one for the whole batch) was measured twice, on the
same test harness, with opposite results. Headless Chromium — this
harness's default, software rendering via `ANGLE (Google, Vulkan 1.3.0
(SwiftShader Device …))`, the same GPU Story 6.5.3's own frame-rate
baseline was taken on — showed a real, reproducible regression: rAF-gap
p95 **50.1–50.9 ms** (against the pre-task baseline's 18.2–18.3 ms), 14–23
of ~210 frames over 50 ms, and **48 `longtask` entries across 48 frames
drawn** — one on every single frame. The interleaved `membership` arm,
untouched by this task, stayed clean in the same runs (p95 17.3–17.5 ms,
0 over 50 ms, 0 `longtask`), which is what makes the regression
attributable rather than machine noise. Re-taken with `--headed` on a
real GPU (`ANGLE (Apple, ANGLE Metal Renderer: Apple M3, …)` — the same
hardware ADR 0048's own original renderer bake-off used): **no
regression** — p95 17.5–17.6 ms, 0–1 of ~170 frames over 50 ms, 0
`longtask` entries, matching the pre-task baseline almost exactly.

**Not mechanisable, structurally.** Neither `pnpm verify` nor `pnpm e2e`
launches Chromium with real GPU acceleration — this harness's own instrument
needs the explicit `--headed` flag and a machine with one, which CI does
not have. So the one channel that shows this mechanism's real cost is
permanently invisible to every gated run, and the one channel every gated
run CAN see (headless/software) shows a cost that does not reflect what an
actual reader's browser does. A future change to this same drawing loop
that regresses ONLY under software rendering — symmetrically possible —
would be equally invisible.

**Re-measure**: `node scripts/topology-instrument.mjs --headed`, two
interleaved runs, load read before each, compared against this entry's own
figures.

**Owner: the same future rehearsal/sitting that owns watching the deployed
correlation edges for the first time (Story 6.9)** — a person on a real
machine with a real GPU is the only verification this mechanism's actual
cost has ever had or can mechanically have.

## The eleven sector benchmark ETFs draw as unlabelled squares at three of the four widths this product tests, exactly where Story 6.6's own Open Decision 2 called them the most important nodes on the screen

**Added 2026-11-09 by Task 6.6.2, found while answering Story 6.6's Open
Decision 2 (whether the fifteen non-equity landmark nodes get a treatment
beyond the shape they already have).** The decision's own framing named
the eleven sector ETFs and four market proxies "the anchors of every ETF
edge and arguably the most important nodes on the screen" — and a
measurement taken while answering it found that the thing that would let
a reader identify WHICH anchor each square is, its sector label, does not
draw at three of the four widths this product tests.

**The mechanism is `TOPOLOGY_SECTOR_LABEL_MIN_SCALE = 0.38`
(`renderer-canvas.ts`), Task 6.2.2's own decision 8: below that fit scale
a sector name does not draw at all, because no ring shape clears the
longest one (`CONSUMER DISCRETIONARY`, 163 px) at every box this layout
is fitted into.** It is a deliberate, already-accepted trade-off, not a
new defect — but nobody had previously stated it specifically in terms of
the eleven named landmark squares it leaves nameless. The real fit scales
at `/`'s four tested widths put only one of them above the threshold:
**1440 clears it (~0.45–0.46); 1024 (~0.30), 768 (~0.36) and 390 (~0.16)
do not** — so at three of four widths, every sector ETF on screen is an
unlabelled square among a cluster of unlabelled circles, distinguishable
from its own equities only by size (10px against 8px) and fill token.

**Why this is a labelling problem rather than an encoding one, and why
Story 6.6 did not fix it.** Open Decision 2 asked whether the landmarks
need a NEW visual treatment (a ring, a second shape, a value step) to
read as more important than an ordinary node — and the answer there was
no, because they already carry five separating channels (shape, size,
fill token, being the only labelled nodes on the resting canvas, and
edge topology) and a sixth would over-decorate the clearest things on
screen. The finding here is different: the channel they already have —
the label — is the one that is silently absent at most widths, which no
new node-level treatment would fix. A reader who already knows the
colour wheel of sectors could still infer `XLK` from its position and
member cluster; a reader who does not has no way to ask which square is
Technology without a label.

**Not mechanisable as a `pnpm invariants` check** — this is a question
about whether a fit scale clears a threshold on a real layout at a real
viewport, which is exactly what `pnpm probe` answers and a grep cannot.

**Re-measure**: `pnpm probe / --within "Market topology" --widths
1440,1024,768,390` and read the resolved content box against
`TOPOLOGY_FIT_MARGIN` to re-derive the four fit scales, comparing each
against `TOPOLOGY_SECTOR_LABEL_MIN_SCALE`.

**Owner: a future labelling-specific task** — candidates are a label
treatment reserved for the fifteen landmarks specifically (a much smaller
geometry problem than the 501-equity case Task 6.2.2's own trigger
describes, since fifteen nodes at known ring positions rather than 501 at
arbitrary ones might clear the same longest-name constraint differently),
or accepting the trade-off as stated and relying on a reader's own
positional memory. Neither is decided here.

## The real-GPU `--live` route arm of the topology instrument shows isolated, non-reproducible single-frame contention noise, and three runs could not separate it from this laptop's own background load

**Added 2026-11-10 by Task 6.7.4, extending the same mechanism Task 6.6.1's
entry above names (a real performance channel invisible to every gated
run) with a second instance of it, found while taking Story 6.7's own AC1
figure for the first time.** `scripts/topology-instrument.mjs --live
--headed` drives the real `/` route on a real Apple M3 GPU through a
continuous pan+zoom gesture running CONCURRENTLY with a live-update burst
every few seconds, over two populations (`marketpulse_bare`, the
membership-only control, and `marketpulse`, the full graph with real
correlation edges), interleaved twice — four arms a run. The quantum-tight
half of the figure never moved across any arm of any run: `gapP50 16.7
ms`, `gapP95 17.4–17.6 ms`, every time. What did move, across three
independent runs (twelve arm-runs total, taken as load settled from a
measured peak of 25.0 across 8 cores — ratio ≈ 3.1 — down to 0.50–0.69):
a single `gapsOver50` or a single-to-few `longEntriesOver50` entry
appeared in 6 of the 12 arm-runs, never more than 2 entries on either
channel, never in the same population/arm-position/channel combination
twice across the three runs, and every captured `long-animation-frame`
entry carried `scriptMs: 0` and `invokers: []` — no script this product
wrote is attributable to any of them. `ps` taken during the elevated
reading showed a running Virtualization VM (32.3% CPU), a Microsoft Teams
VDI session (23.9%) and Chrome (21.8%) all independently active on the
same machine. The headless (software-rendered) arm of the same instrument,
run twice over the same two populations, was perfectly clean — `0`
`gapsOver50`, `0` `longEntriesOver50` — on all eight of its own arm-runs,
both before and after the headed runs above, which is the control this
repository's own standing rule (`CLAUDE.md`'s _the calibrator does not
divide out_ / _before attributing a flake to a branch_ passages) asks for
before writing "regression": a genuine product cost on this specific
drawing path would not vanish under software rendering the way Story
6.6.1's own correlation-stroke regression did NOT.

**Not mechanisable as a check, for the same reason Task 6.6.1's entry
above gives** — neither `pnpm verify` nor `pnpm e2e` launches Chromium with
real GPU acceleration, so the one channel that could show a real cost on
this exact concurrent pan+zoom+live-update path is permanently invisible
to every gated run, and the channel every gated run CAN see (headless) is
clean throughout. The scattered, non-repeating shape of the three headed
runs here is itself evidence against a reproducible product defect, but
three runs on one contended development laptop cannot rule one out with
the confidence a from-rest sitting would.

**Re-measure**: `node scripts/topology-instrument.mjs --live --headed`,
with `uptime` read immediately before the run and nothing else started on
the machine for its ~90 s duration — ideally several interleaved runs, as
this entry's own finding came from comparing three rather than trusting
one.

**Owner: the same future rehearsal/sitting that owns watching the deployed
correlation edges for the first time (Story 6.9)** — a real machine with a
real GPU and nothing else running on it is the only way this mechanism's
actual headed-arm cost has ever been, or can mechanically be, cleanly
separated from ordinary laptop contention.

## The live-update mechanism is the one feature in this epic a gated machine CAN exercise despite the permanent zero-bar store, because it is socket-driven rather than store-driven

**Added 2026-11-10 by Task 6.7.4.** Every other live-data claim in this
epic's own account above — band ring colours, correlation edges, the
composite score a node's ring reads — is **store-gated**: CI's database
has 516 securities and zero bars, so composite generation never runs
there and the feature is structurally unreachable on any gated run, for
ever, by construction (`CLAUDE.md`'s own repeated phrasing: "what no
gated machine will ever see"). Story 6.7's own live-update mark, and the
burst-absorption behaviour AC3 measures, are different in kind: they are
driven by a `bars` frame arriving over the market-stream WebSocket, which
`e2e/support/feed.ts`'s `serveFeed`/`send` harness furnishes directly over
a mocked socket — no stored bar, no provider, and no nightly pass is
needed anywhere in the path. **The result is that
`e2e/specs/overview-market-topology-burst-absorption.spec.ts` is a
genuinely gated, CI-reachable proof of this story's central behaviour**
(no frame over the 50 ms ceiling across 3 consecutive bursts, at the real
516-ish population and a furnished comparison population), which is an
unusual, worth-stating positive for this epic rather than a gap in the
ordinary sense this file otherwise records. The gap that remains is
narrower than the rest of this epic's: AC1's own `--live` route harness
(above) DOES need a real production pair and, for its authoritative
headed arm, a real GPU — so the fps FIGURE stays unreachable on CI even
though the absorption BEHAVIOUR it depends on is proved there every run.

**Not an entry needing a re-measure or an owner** — recorded for the
contrast it gives the rest of this epic's own account, not as an open
item.

## A rollback aggregate still draws a DEGRADED region in the picture this screen uses for one nobody has BUILT, and `Current investigations` is now the only badged hatch left to tell them apart by

**Added 2026-11-11 by Task 6.8.3, which closed the half of this that is the
market topology's own and found the rest sharper rather than smaller.** Task
4.7.11 routed this finding to Epic 6 with the condition _the first commit that
renders a graph node_; that condition fired at Story 6.2 and the question it
asked is settled **for the topology**, by measurement:
`overview-market-topology-degraded.spec.ts` asserts the region draws
`solid plain` in all nine of its degraded states at all four widths, against
`Current investigations` reading `dashed hatched` on the same page in the same
run — `MarketTopology` always renders children, so `Region`'s `reserved`, which
is keyed on `children === undefined`, structurally cannot engage there.

**What is still live is every region that is a function of an aggregate
SECTION.** A rollback frame — a new bundle meeting a pinned previous image, the
state `overview-degraded-grid.spec.ts` rows 08 and 17 produce — leaves
`Market breadth`, `Movers` or `Unusual activity` with no children, so each draws
the hatched ground and the dashed hairline a **deferred** region draws, and the
only difference is the absence of an `EPIC n` badge. Filling `Unusual activity`
(Story 5.4) and the topology (Story 6.2) each removed a badged hatch, so there
is now exactly **one** left on this screen — which makes a badge-less hatch read
**more** like house style than it did when the finding was written, exactly as
that finding predicted it would.

**Why it is not mechanisable as it stands**: the two states are the same
component in the same state by construction, so no check can separate pictures
that are identical by design. The repair is a product decision — a second
treatment for _degraded_, or a sentence in the region's body saying which it is
— and it belongs to whoever owns the next rollback-reachable region rather than
to a check.

**Re-measure**: `DEGRADED_GRID_PHOTOS=1 pnpm e2e overview-degraded-grid.spec.ts`
and look at rows `08-rollback-no-breadth-section` and
`17-rollback-no-unusual-section` beside `Current investigations` at 1440.

**Owner: the first story that fills `Current investigations` (Epic 7+)** — the
condition is **the last badged hatch leaving this screen**, because at that
point every hatch a reader can meet on `/` is a degradation and the badge stops
distinguishing anything at all.

## A counted noun in `topology/filter.ts`' population sentence did not agree with its count, and no store this epic has run against could reach the state

**Added 2026-11-11 by Task 6.8.3, which fixed the sibling defect in
`MarketTopology.tsx`'s own band sentence and routed this one rather than
widening that task.** **Closed the same day by Task 6.8.4, taken up on this
entry's own cheaper route** rather than left for the first session that
happens to produce the state. `topologyFilterWords`' population clause read
`1 of the 501 companies we track **are** high` — `countInWords(1)` returns the
digit `"1"` rather than a word, so the `count === 1 ? "is" : "are"` idiom this
sentence's own sibling already used (`isAre`, `MarketTopology.tsx`) was simply
missing from this builder. Repaired with the same idiom, inline
(`matchedVerb`), at both of the clause's two call sites (band alone, and band
stacked with a sector).

**Reachable on the deployed product any session where exactly one security is
`high` or `extreme` alone** — the one populated store this epic has measured
against held 122 (`high` plus `extreme`) and 16 (`extreme` alone), so the
defect was a plausible count away rather than hypothetical, the same shape as
the sibling defect Task 6.8.3 found and fixed. Held by a new unit test
constructing the exact state by hand (`filter.test.ts`, "spells a matched
count of exactly 1 with `is`, never `are`"), since no store this epic has
measured against reaches it — the first mechanical test of this specific
clause at `count === 1`.

**Not an entry needing a re-measure or an owner** — closed.

## Story 6.8's sector/band filter has never been drawn on the design canvas

**Added 2026-11-12 by Task 6.9.2, found while verdicting every topology-related
canvas page against what shipped.** `727b5b14-fe78-47c1-9d9c-fb84b6ce5280`'s
full file listing (33 pages) has `The graph at rest.dc.html` (Story 6.1) and
`Hover, select, and the way out.dc.html` (Story 6.4) but no page for the
sector/band filter controls, the hide-vs-de-emphasize treatment, or the
sector/band query-string surface Story 6.8 shipped — confirming the condition
this story's own "Design work" section named at Gate 1 ("there was no topology
page on the canvas when this epic began") is still true for this surface
specifically, not merely true in general.

**Why it is not mechanisable**: whether a canvas page exists for a shipped
treatment is a fact about a design-tool project, readable only by a `DesignSync`
call — no local check can grep the canvas (the same structural blind spot
`The mark multiplied by five hundred.dc.html` §08 names for stale story
numbers). A check here would need to run outside `pnpm verify`'s no-network,
no-credentials contract.

**Re-measure**: `DesignSync.list_files` against the canvas project ID above;
confirm no page's title or content names the sector/band filter.

**Owner: the first story that next touches the topology's filter UI** — the
condition is a design change to that surface, at which point the chain
`canvas → VISUAL-LANGUAGE.md → tokens.css → components` needs a canvas page to
start from rather than reverse-engineering one from the shipped component.

## Story 7.1's two <500 ms figures are loopback-only, and no person has watched the investigation engine against a deployed backend

**Added 2026-11-17 by Story 7.1's own Phase 3 sweep.** `PRODUCT_SPEC.md` §28's
investigation target has a real figure for the first time — a paint-anchored
instrument measured press→first-paint (p50 8.6 ms, p95 21.5 ms, n=20) and
press→stream-confirmed (p50 52.8 ms, p95 57.5 ms, n=20) against the real dev
backend — and both sit roughly an order of magnitude under the 250 ms midpoint
of the target. But server and browser were one machine with no network between
them, the same caveat §28's own market-updates figure already carries, and
`get_security_snapshot` has only ever run against one developer's own
populated store: **CI's store has zero bars**, so the `ok` outcome this figure
measures — a completed step with a real duration — has never been drawn by any
gated machine, and no person has opened the deployed product, pressed
`Investigate`, and watched any of it happen against the real network a browser
and a deployed backend actually sit across.

**Why it is not yet mechanisable**: a real-network figure needs a deployed
backend reachable from outside its own host, and a person watching needs a
person — neither is a check `pnpm verify` or `pnpm e2e` can produce.

**Re-measure**: re-run the same paint-anchored instrument against
`pnpm e2e:deployed`'s two addresses once a deployed backend carries bars for a
tracked security; watch a real sitting the same way `LIVE-REHEARSAL.md`'s
existing rows for Epics 3/4/5/6 were taken.

**Owner: Story 7.7 (the rehearsal, the sweep and the epic close)** — the
condition is that story's own opening of `LIVE-REHEARSAL.md`'s first row for
this epic, which Epic 3's and Epic 4's own close stories each did for
themselves rather than deferring to a later epic.

**Widened 2026-11-20 by Task 7.2.7, and the subject is now a six-step run
rather than a one-step one — the entry is amended rather than copied, because
it is one fact with one home.** `PRODUCT_SPEC.md` §28 carries the re-take
(press → all six rows painted p50 13.5 ms; press → five rows complete p50
32.0 ms, n=20, 1440×900), and three things about it are worse than the figure
above rather than better. The machine it was taken on had **no database
reachable at all**, so the sixth step — `calculate_rolling_correlation`, the
one tool in the pipeline that reads `market_bars` — threw instead of
completing and the run ended `failed`: the distribution is five in-memory
tools, and the whole-pipeline figure this story's AC 7 asked for does not
exist on any machine. **Nobody has watched a five-step run anywhere** — not
deployed, not against a real session, and not on a store with bars; the only
checklists any person has ever seen complete are a one-step run (Story 7.1)
and this task's own five-of-six refusals. And `LIVE-REHEARSAL.md` still
carries **no row at all for Epic 7**, which this task deliberately did not
open: Story 7.7 owns that ledger, and a row opened by a task that cannot
produce a sitting would be a row that looks taken.

**Half discharged 2026-12-07 by Task 7.7.4, and the surviving half is the
word _watched_.** The machine half is closed: a six-step run now exists as a
real figure on a populated local store **and against the deployed backend
over the real network** (24 presses each, all six steps `completed` on 48 of
48, `PRODUCT_SPEC.md` §28's 2026-12-07 amendment), so "the whole-pipeline
figure does not exist on any machine" is false as of today and
`calculate_rolling_correlation` has answered with a figure. **No person has
watched any of it** — both arms are a headless browser — so the entry stands
for its own original subject, now narrowed to exactly that: a sitting.
`LIVE-REHEARSAL.md` carries Epic 7's rows, the fourth of them written by
Task 7.7.3 for this surface.

## No reader has ever seen a step's own outcome — an inapplicable or a refused step draws the same checkmark as a figure

**Added 2026-11-19 by Task 7.2.4**, which is the first task to produce an
outcome kind that is neither a figure nor a wait. `compare_securities` answers
`{ kind: "inapplicable", because: "is-benchmark" }` for all eleven sector SPDRs
and `because: "no-sector"` for the four market proxies — _the question does not
arise_, a claim no backfill will ever turn into a figure — and it answers
`{ kind: "refused", reason: … }` for an equity whose window or baseline is thin,
which is a wait. **The checklist draws neither.**
`investigation-checklist-state.ts` takes `TOOL_CALL_COMPLETED` and returns its
state unchanged (Task 7.1.4's own decision: `STEP_COMPLETED` is what the
checklist draws, and a step's own outcome is Story 7.3's reader), so all three
kinds render as the same completed row with the same duration. A reader
investigating `XLK` sees five ticks and has no way to know that one of them
means _we will never answer this_ while another means _ask again after
tonight's generation_.

**It is the full stack minus the last centimetre, and the rest is proved.** The
third kind reaches the SSE wire with the right word — asserted in
`routes/investigations.test.ts` for a sector ETF and a market proxy, against
the real curated universe — and the browser's decoder reads it rather than
dropping the whole event (`the-tool-outcome-decoder-branches-on-every-kind`,
with a `pnpm break`). What is missing is a surface that spends it.

**Why it is not mechanisable**: nothing can check that a distinction a reader
needs is _legible_. A check can prove the word is on the wire and that the
decoder keeps it — both now exist — but whether a person meets five ticks and
understands that one of them is permanent is a question only a person looking
at the screen answers, and the screen does not draw it at all yet.

**Re-measure**: open an investigation for `XLK` (a sector ETF) and one for an
equity with a thin window, and read the two checklists side by side. They are
byte-identical today.

**Owner: the first surface that draws a step's own outcome** — Story 7.3 by
intent (findings), though the condition is deliberately the surface rather than
the story number, because a step's outcome word could equally arrive on the
checklist row itself before a finding exists.

**Discharged 2026-11-24 by Story 7.3, found while sweeping this entry at
Task 7.3.4's own close rather than claimed in advance — and the discharge
itself was INCOMPLETE for a few hours, corrected the same day by
Task 7.3.5.** The condition named above fired, named by the surface
rather than guessed at by a story number exactly as it was written to be.
**What Task 7.3.4 first recorded here was the weaker half**: every
completed row drew a second line — the claim — for both `ok` and
`refused`, and drew **nothing** for `inapplicable`, so the two kinds were
at least no longer byte-identical (an equity with a thin window showed a
tick and a refusal sentence; `XLK`'s own `compare_securities` step showed
a bare tick). That was recorded as an _implicit_ distinction — a line
present against a line absent — with the explicit word still missing.

**Task 7.3.5, the same day, found that gap too — Phase 3's own integrated
check against `STORY.md`'s AC 3, which this entry's own earlier correction
had not been read against.** Gate 1's actual decision was never "nothing
for `inapplicable`" — it was "the row draws the inapplicability's own
sentence with no confidence mark at all," which Task 7.3.1's own record
had WRONGLY claimed already existed ("Story 7.2 already ships" it), when
Story 7.2's own Task 7.2.4 had explicitly deferred it by name. Fixed in
the same task: `XLK`'s `compare_securities` step now reads `Sector
comparison — it is the sector benchmark itself`, an explicit sentence with
zero confidence mark, built from a new, closed `TOOL_INAPPLICABILITY_
CLAIMS` record mirroring `TOOL_REFUSAL_CLAIMS`'s own shape. The two rows
are now distinguishable by an explicit sentence, not merely by a line's
presence.

**What this still does NOT claim**: whether this explicit sentence reads
clearly to a listener who has not read this document is the standing
screen-reader item's own question, asked again — unconfirmed, for the
same reason as every other entry in that section.

## Five of the pipeline's seven steps can never draw a figure on a gated machine, and the other two draw an `ok` whose every count is zero

**Added 2026-11-20 by Task 7.2.7**, as the pipeline's own completion made the
shape of this visible for the first time: with six steps rather than one, it is
no longer "the tool refuses on CI" but a property of the whole investigation.
On a gated run (CI: 516 securities, zero bars, `provider=none`, no live socket
and no composite generation):

- `get_security_snapshot` — `refused: nothing-observed`, for every tracked
  security, permanently. Story 7.1 recorded this.
- `calculate_return_percentile` — `refused`, always: the numerator is a
  5-minute return out of a process-memory trailing window fed by a live
  socket, and the baseline is a nightly table nothing generates there.
- `calculate_volume_ratio` — `refused: no-distribution`, on **every** machine
  that exists, by design (`0015` stores a median and a dispersion, not a
  distribution). The one step whose gated answer is also its deployed answer.
- `compare_securities` — `refused`, always, for the same reason as the price
  step: both legs come out of the same trailing window.
- `calculate_rolling_correlation` — `refused`, always: two `market_bars` reads
  over a store with no bars give an overlap of zero.
- `get_market_breadth` — **`ok`**, and this is the subtle one. A browser
  attaching makes the gateway compute a pass, so the tool reads a real
  aggregate and answers `ok` — with every count zero and `observedAt` absent,
  because nothing has been observed. It is a correct `ok` about an empty
  market, and it is the only `ok` any gated machine has ever produced in this
  pipeline.

**Why it is not mechanisable**: it is not a defect to fix, it is what the
store is. Every one of those refusals is the honest answer on that machine, and
`security-investigate.spec.ts` is written to be insensitive to which arm a tool
reaches for exactly that reason — it asserts the pipeline ran, never a figure.
What no check can do is tell anybody whether an investigation that **answers**
reads well, because no gated machine can produce one.

**Re-measure**: press `Investigate` on `/securities/NVDA` against a store with
bars, during a session (the price, peer and correlation steps all need a live
trailing window; the correlation step needs only stored closes), and read which
of the six draw a figure. On a laptop out of hours, expect the correlation step
alone to reach `ok`.

**Owner: the first sitting that watches an investigation against a real
session** — `LIVE-REHEARSAL.md`'s first Epic 7 row, Story 7.7's to open.

> **Swept 2026-12-28 by Task 8.6.5 — the TITLE was stale and the body is
> sharper now, which is the half of a sweep that usually goes missing.** The
> pipeline is **seven** steps since Task 8.6.1, so _four of six_ and _the
> fifth_ were both wrong on their face while every sentence beneath them was
> still true. The seventh step is `get_industry_breadth`, and it lands in
> **exactly** the `get_market_breadth` arm above: a browser attaching makes the
> gateway compute a pass, the tool reads it, and the answer is a correct `ok`
> about an empty market — `0 up, 0 down, 0 flat of 20 measured`.
>
> **And a smaller denominator makes the zero look MORE confident, not less.**
> `0 of 501` reads as _we heard from nobody_; `0 of 20` reads as a tidy,
> complete census of a small group — a sentence a reader has no reason to
> distrust, drawn over a market nothing has been observed in. The two breadth
> rows are the only two `ok`s any gated machine has ever produced in this
> pipeline, and they are now **two** confident-looking zeroes rather than one.
>
> **Measured, 2026-12-28** (`node scripts/investigation-instrument.mjs
--only-press --bare`, 24 presses against `marketpulse_bare` — CI's own
> shape, rebuilt with `pnpm store:bare` immediately before the run): **all
> seven rows reach `completed` on 24 of 24 presses**, whole run `p50 47.6 ms`,
> the seven steps' own durations `p50 0, 0, 0, 0, 0, 0, 2 ms`. So the honest
> summary of a gated investigation is _five refusals and two empty counts,
> arriving in 48 milliseconds_ — **`five` since 2026-12-28, corrected by Task
> 8.6.6: `seven` plus `two` is nine outcomes for a seven-step pipeline, and
> this entry's own title had it right in the line above** — which nobody had
> measured before this date,
> on any machine, despite this entry and four others reasoning from it.

## ~~The correlation tool's two database reads have never been timed, on any machine, and they are a named §28 breach candidate on the deployed tier~~ — TIMED 2026-12-28, at n = 12 on each side of a deliberate restart

**Added 2026-11-20 by Task 7.2.7**, and it is the one figure this task's own
AC 7 set out to take and could not. `calculate_rolling_correlation` is the only
tool in the six-step pipeline that touches PostgreSQL: two per-security window
reads (the subject and `SPY`) through `readWindowCloses`, the same read the
nightly baseline pass issues 516 times and whose own docblock records that it
was budgeted **for a GitHub runner, not for a 0.25 vCPU container**. Every
figure in `PRODUCT_SPEC.md` §28's investigation amendment is therefore a
five-step figure: the sixth step threw on the machine the measurement was taken
on (no database at all), and nothing anywhere has ever timed it against bars.

**What makes it a breach candidate rather than a worry.** §28's own target is
<500 ms to visible feedback, which the client-seeded first paint settles at
13.5 ms whatever the tools do — so the risk is not the target as worded. It is
the two unmeasured reads landing on the tier `HOSTING.md` describes at **10
MiB/s** of disk, inside a request a reader is watching, where the laptop figure
for one such read is **11.78 s warm / 20.67 s cold for the whole universe**
(Story 5.3) and the per-security share of that has never been isolated. A
single investigation issues two of them, on demand, per press.

**Why it is not mechanisable**: `pnpm verify` has no database by design and
CI's store has no bars, so no gate can produce a read with rows in it. A
deployed timing needs a deployed backend and a press.

**Re-measure**: on a populated local store, press `Investigate` and read the
correlation step's own `durationMs` off the checklist (it is on the wire
already, free); then take the same figure against the deployed backend. Both
arms want n ≥ 20 and the cold/warm distinction stated, because the first read
after a deploy pays for a cold heap.

**Owner: the first task that presses `Investigate` against a store with bars**
— deliberately the condition rather than a story number, because it is
answerable in thirty seconds by anybody with a populated store and is owed
before Story 7.7 reports this epic's figures.

**HALF-DISCHARGED 2026-12-07 by Task 7.7.4 — the shape this entry suspected is
confirmed, and the deployed number is the one worth knowing, but neither arm
reached the `n ≥ 20` this entry's own `Re-measure:` line asked for.** The
condition above fired: `scripts/investigation-instrument.mjs` (kept, not
throwaway) pressed `Investigate` 24 times against a populated local store and
24 times against the deployed pair, and all six steps completed on 48 of 48
presses — the real `n = 24` `allCompleted` distribution this entry's broader
question needed. But the correlation step's own wire `durationMs` — **66 ms
local**, **1,054 ms deployed** — is read once, from `finalRows` after the
LAST press of each arm, so it is **`n = 1` per arm, not n ≥ 20**: this entry's
suspicion was right about the shape and an order of magnitude out about the
size on that one sample (the deployed read costs ~16× the laptop's, and it
is **~63% of that same last press's own total**, 1,054 of 1,680 ms), but a
per-step duration distribution across all 24 presses is still owed before
this is fully discharged. Not a §28 breach as that target is worded (visible
feedback is p50 29.5 ms deployed, client-seeded, n = 24), and the laptop's
11.78 s whole-universe figure does **not** scale down the way a per-security
share would have suggested. What is **not** discharged, and is now this
entry's live residue: the first press after a deploy paid **5,943.5 ms**
against a container whose only kept `/health` reading (**70.2 s** of uptime)
was taken before this arm's plants and presses ran, not at that specific
press — so the cold-start inference is plausible rather than measured, and the
cold arm is one sample rather than a distribution either way.
**Owner: the first task that presses `Investigate` against a container it
restarted on purpose, capturing a per-step duration on every press** —
n ≥ 10 cold presses with the correlation step's own `durationMs` read each
time, which nothing to date has taken. `PRODUCT_SPEC.md` §28 and
`INVESTIGATIONS.md` §20 carry the figures.

**DISCHARGED 2026-12-28 by Task 8.6.5, and one of its two predictions was
wrong in the interesting direction.** The instrument now reads **every step's
own `durationMs` on every press** rather than once from `finalRows`, and the
deployed container was **restarted on purpose** (one action, authorised in
advance by the Product Owner) so a cold arm exists. Four arms, the step-6
figure quoted verbatim:

```
local        n=24  p50  56 ms  p95   69  min  44  max   120
local-bare   n=24  p50   2 ms  p95    4  min   1  max    11
deployed     n=12  p50 944 ms  p95 3973  min 876  max  3973
deployed-cold n=12 p50 886 ms  p95 1397  min 685  max  1397
```

**The n = 1 weakness is gone**: every figure above is a distribution over
every press of its arm, with the step keyed on its own row index and carrying
its drawn description (`Compare against the broad market`), so it cannot be
attributed to the wrong tool.

**The cold arm found no cold penalty, which is the opposite of what this entry
predicted.** `deployed-cold`'s first press — the only genuinely cold one —
read **2,096.5 ms** whole-run and **1,397 ms** at step 6; the **warm** arm's
own first press read **4,845.8 ms** and **3,973 ms**. So the worst press of
the two arms is the warm one, by 2.3×, and the cold arm's p50 (886 ms) sits
**below** the warm arm's (944 ms). The honest reading is that **the first press
against a freshly-opened page costs more than the first press against a
freshly-restarted container** — a connection-and-bundle effect rather than a
heap one — and that 7.7.4's `5,943.5 ms` cold-start inference is now
positively **contradicted** rather than merely unmeasured.

**Three caveats that travel with the deployed figures.** Presses 2–12 of the
cold arm are a post-restart **warm** distribution, not eleven cold reads —
only press 1 is cold, and `n ≥ 10 cold presses` is therefore met in letter
(ten-plus presses after a restart) and not in spirit (one cold read).
`/health` read **15.1 s** of uptime immediately before the arm, which is a
real reading at a real instant rather than 7.7.4's inherited one. And both
deployed arms contain an internet round trip per request and are **not**
comparable with the local ones.

**Still not a §28 breach as that target is worded** — visible feedback is
`firstRow` p50 **30.8 ms** deployed and **30.9 ms** deployed-cold, n = 12 each,
client-seeded. **What remains open and is re-owned rather than closed:** the
whole-run figure on the deployed tier is **1,414.2 ms** (warm) and
**1,245.8 ms** (cold) p50, of which step 6 is 60–70% — nobody has decided
whether a reader waiting ~1.3 s for a seven-step run to finish is acceptable,
because §28 has no target for _the run completes_ at all. **Owner: the first
story that gives §28 a completion target, or the first reader who complains.**

## `Abnormal-move indicators` is taller than the 390×780 scroll-padding box with ANY checklist in it, and the guard that would have caught it goes blind above the viewport height

**Added 2026-11-20 by Task 7.2.7**, which went looking for the 4px of headroom
Story 7.1 measured and found it gone — not by 4px, by 168. Measured against
this developer's running pair (no database, so the region draws its refusal
sentences; a populated store may differ, which is itself part of the gap):

```text
viewport   panel unpressed   panel with the checklist   scroll-padding box
1440x780        603 px               763 px                  690 px
1024x780        603 px               763 px                  690 px
 768x780        603 px               781 px                  670 px
 390x780        603 px               781 px                  613 px
```

**The region's own ADR-0039 tab stop lands behind the masthead at 390**: its
top edge is at **10 px** against a 94 px chrome, a clearance of **−88 px**.
Three things make this worth an entry rather than a fix in that task.

**It is not the checklist's doing, and no row treatment reaches it.** The
UNPRESSED panel is already 603 px against a 613 px box, so the first row of
anything (26 px plus a 12 px separator) overflows it. Measured by injecting
three progressively tighter row treatments — no row padding, then a 4 px gap,
then micro type — the panel came down 781 → 781 → 761 → 743 px and the
clearance moved −88 → −88 → −78 → −69 px. **Negative in every arm.** Fitting a
checklist at 390 needs the panel under ~613 px, which is 150+ px of a region
that was 603 px before this epic touched it.

**The shipped guard cannot see it, and it got blind as the panel got worse.**
`search-keyboard.spec.ts`' `focusIsObscured` excludes an element at least as
tall as the viewport — a deliberate measurement, argued in its own docblock
(the browser does not scroll a target it already considers in view, so nothing
about it is obscured) — and the panel crossed 780 px at 768 and 390 when the
fifth tool landed. At 1440 and 1024 it is 763 px, inside the predicate's
reach, with a clearance of exactly **0 px**. So the 1440 arm passes by nothing
at all and the two narrow arms pass by being excluded.

**And by that predicate the walk is clean**: 13 stops at each of the four
widths, **0 obscured**, every button and field clear by 13–606 px. Nothing
here is a WCAG 2.4.11 failure — the focused region is partially visible, not
hidden — which is why this is a gap rather than a defect, and why the repair is
a design decision rather than an arithmetic one.

**Why it is not mechanisable**: the one mechanism that could hold it is a
height ceiling on the region, and nobody has decided what the region should do
when its content exceeds one. The three candidate answers are all product
decisions — the checklist moves into its own region on this page (a second tab
stop, and a collision with Story 7.6's `Current investigations`), the checklist
collapses to a summary line below some width (the topology legend's own
precedent), or the budget is withdrawn as a target and the predicate's
viewport-height exclusion is adopted as the real rule.

**Re-measure**: with a pair running, press `Investigate` on `/securities/NVDA`
at 390×780, Tab from the page heading to the `Abnormal-move indicators`
region, and read `document.activeElement.getBoundingClientRect().top` against
`document.querySelector("header").getBoundingClientRect().bottom`. Thirty
seconds, and it wants re-taking on a store WITH bars, where the region's own
content is longer than the refusals measured here.

**Decided 2026-11-20, same day, by the Product Owner: the third answer.** The
605 px/390×780 fit-budget this component's own docblock has carried since
Story 7.1 is withdrawn as a target; the shipped predicate's viewport-height
exclusion (an element at least as tall as the viewport is not "obscured",
because the browser will not scroll a target it already considers in view) is
adopted as the real rule going forward, on the stated reasoning that this is
Epic 7's foundational-engine story rather than a polish pass and that Story
7.3's own findings column will grow this panel again regardless of any fix
taken now. **Owner: the first story that adds anything else to this region**
— Story 7.3 by intent, which inherits the adopted rule rather than re-opening
the three-way choice.

**Amended 2026-11-27 (Story 7.4's Phase 3 e2e repair): the adopted RULE was
right and its IMPLEMENTATION was wrong, and `search-keyboard.spec.ts` went red
on `/securities/NVDA` at 390×780 for exactly the gap this fixes — not a new
design question, the one already decided above finally being honoured
correctly.** `focusIsObscured`'s exemption compared `box.height` to raw
`window.innerHeight`, never to the room actually left between the sticky
header **and** the sticky footer — so the **unpressed** panel (601–603 px,
this entry's own baseline row, never over 613 px in the table above) was
**never exempted at all**, on any day where the two pieces of chrome together
reserve more than `780 − 603 = 177 px`. That held on 2026-11-20 and stopped
holding on 2026-11-27, because the masthead's own clock sentence is
content-dependent (`"Opens at 09:30, closing early at 13:00"`, the day-after-
Thanksgiving half session) and measured **131 px** that day against whatever
shorter sentence this entry's own 613 px figure was taken against — the same
kind of runtime chrome variability `TASK-07`'s own text names for the footer
("the feed's connection state") without naming it for the header. The decided
rule's own stated reasoning — "the browser will not scroll a target it already
considers in view" — was always about the room between **both** sticky edges,
not about raw viewport height; comparing to raw `innerHeight` was the
predicate failing to implement the rule it was already supposed to be.
Corrected in both `search-keyboard.spec.ts`'s `focusIsObscured` and
`overview-focus-ring.spec.ts`'s `readStop` to `window.innerHeight − header −
footer`, re-verified clean on `/securities/NVDA` at 390×780 (601–603 px panel
against **~565–578 px** of actual room, correctly excluded) and on `/` at all
four pairs. **Nothing about the three-way product decision has reopened** —
no height ceiling exists on this region today and the gap's own "why it is
not mechanisable" paragraph is unchanged; what closed is the predicate's own
accuracy, not the design question.

**Amended 2026-12-28 by Task 8.6.5 — the owner condition FIRED at Story 8.6 and
the panel is now half as tall again as this entry's own worst row.** _The first
story that adds anything else to this region_ was named as Story 7.3 by intent;
Story 8.6 added a **seventh checklist row** to it (`get_industry_breadth`),
which is the same condition firing a second time. The adopted rule is inherited
rather than re-opened, exactly as this entry's own decision says it should be.

**The figures, from Task 8.6.1's own probe against a real running backend on
2026-12-23** — the first measurement of this panel with seven rows anywhere:

```text
viewport   panel with the seven-row checklist   (this entry's six-row row)
1440x900                 983.5 px                       763 px
 390x780                1095.5 px                       781 px
```

**So the gap is not 168 px any more, it is ~315–482 px**, and the direction of
travel is the one this entry predicted in as many words (_Story 7.3's own
findings column will grow this panel again regardless of any fix taken now_) —
it has now been grown twice more, by findings and by a seventh step.

**Two honest limits on this amendment.** The 2026-12-23 figures were taken on a
store **with** bars, where each row draws a claim, so they are not comparable
row-for-row with this entry's own table (taken with no database, where every
row draws a refusal sentence) — the comparison above is between two different
contents as well as two different row counts, and that is stated rather than
smoothed. And **the focus-clearance half was NOT re-taken by this task**: the
`Re-measure:` walk above (activeElement's `top` against the header's `bottom`
at 390×780) has not been run since 2026-11-27, and the only thing that has kept
it honest since is the corrected viewport-height exemption, which excludes this
panel at every width where it now matters.

**Owner: unchanged in kind and sharper in condition — _the first story that
puts anything in this region which is not a checklist row_.** A further row is
now known to cost ~110 px and to be excluded by the predicate; what nobody has
measured is what a second _block_ here does, and Story 8.6's own Gate 1
refused to put one here for exactly that reason (a predicted ~940–975 px panel
at 390×780 against 781 px, with the reversal condition _the first time the
security page's own panel is given room it does not have today_).

## `overview-market-topology-burst-absorption.spec.ts` has failed on TEN of ELEVEN separate PRs — eight documentation-only, two touching unrelated application code, one (the eleventh) a solo failure of its sibling spec instead — with `overview-market-topology-live-mark.spec.ts` failing on three of the eleven, twice as a co-failure and once alone

**Added 2026-11-21, found while shipping Story 7.2's close and Story 7.3's
Gate 1 — neither of which touched any application code.** CI `e2e` runs
have now failed this story's own work four times, each on a PR whose diff
was Markdown only (`STORY.md`/`TASK-NN-*.md`/`CLAUDE.md`/`docs/GAPS.md`
edits, no `apps/`, `packages/` or `scripts/` changes — `git diff --stat
HEAD~1 HEAD -- apps/ packages/ scripts/ e2e/` returns nothing for the
fourth, confirmed before writing this), which is the cheapest control
this repository's own rule asks for before blaming a branch — and it has
now been run four times without asking for it, by accident, because each
PR happened to be doc-only. **A specific sub-test inside the same file
failed each time, and the fourth repeats the first's own sub-test rather
than finding a new one:**

- PR #698 (run `44504120506`): `overview-market-topology-burst-absorption.
spec.ts:256:1 › a furnished, narrower population (the pre-6.7.1 ~30)
absorbs the same 3 bursts, for comparison` — verbatim: `furnished arm (30
symbols): burst 3 produced a task over 50 ms within 1 s of arriving:
[{"type":"long-animation-frame","ms":56.59999999997672,
"at":9973.800000000047}]`. `overview-market-topology-live-mark.spec.ts:
70:1 › a live burst produces one decaying graph-level mark, and the loop
is proved running rather than assumed` co-failed in the same run.
- PR #701 (run `44705640695`, first attempt): `overview-market-topology-
burst-absorption.spec.ts:246:1 › the real subscribed population (516)
absorbs 3 consecutive bursts with nothing over the 50 ms ceiling` —
  the **real** population this time, not the furnished comparison arm.
  `overview-market-topology-live-mark.spec.ts:70:1` co-failed again, the
  same test as PR #698's.
- PR #702 (run `44864244413`, after an unrelated Prettier fix): `overview-
market-topology-burst-absorption.spec.ts:299:1 › the same 3 bursts are
absorbed with a BAND FILTER active — Task 6.8.2's own regression arm` —
  a **third** distinct sub-test in the same file. `live-mark` did not
  co-fail this time.
- PR #707 (run `45354964518`, this story's own close): `overview-market-
topology-burst-absorption.spec.ts:256:1 › a furnished, narrower population
(the pre-6.7.1 ~30) absorbs the same 3 bursts, for comparison` — **the
  same sub-test PR #698 failed on**, not a new one. Verbatim: `furnished arm
(30 symbols): burst 2 produced a task over 50 ms within 1 s of arriving:
[{"type":"longtask","ms":51,"at":9409.799999999988}]` — a **different
  burst index** (2, against #698's 3), a **different channel**
  (`longtask` against `long-animation-frame`) and a figure **1 ms** over the
  ceiling, against #698's 6.6 ms over. `live-mark` co-failed again, making it
  **two of four** rather than two of three.
- PR #725 (run `46391872839`, Story 7.5's own close, documentation-only —
  `git diff --stat` against the PR confirms `CLAUDE.md`, `docs/GAPS.md`,
  `LIVE-REHEARSAL.md` and three `planning/` files only): `overview-market-
topology-burst-absorption.spec.ts:246:1 › the real subscribed population
(516) absorbs 3 consecutive bursts with nothing over the 50 ms ceiling` —
  the **same sub-test** PR #701 failed on. Verbatim: `real population (516):
burst 3 produced a task over 50 ms within 1 s of arriving:
[{"type":"longtask","ms":57,"at":9301.700000000012},{"type":"long-
animation-frame","ms":69.09999999997672,"at":9292.200000000012}]`. **335
  passed, 1 failed, 14.3 m total** — inside this workflow's own documented
  range rather than grossly elevated like three of the four prior
  occurrences, so the "was this run itself under contention" signal is
  weaker here than for #698/#701/#707, though the sub-test, the population
  and the shape of the failure (a `longtask`/`long-animation-frame` pair
  just over the ceiling) are otherwise identical. `live-mark` did not
  co-fail this time.

**The pattern, read honestly rather than smoothed into "it's just flaky."**
Every sub-test that has failed asserts the same thing — zero main-thread
tasks over `PRODUCT_SPEC.md` §28's 50 ms ceiling across three consecutive
market-stream bursts the test itself furnishes over a mocked socket —
across three **different** populations (furnished ~30, real 516,
band-filtered), with the furnished-population sub-test now the one
repeat. That the specific sub-test varies while the assertion shape does
not is the same shape this repository has already recorded once for a
different spec (`overview-degraded-grid.spec.ts`, above): a length- or
timing-sensitive test surfacing different concrete symptoms under
contention rather than one broken assertion. **The fourth occurrence is
the weakest evidence yet for anything but contention**: 1 ms over a 50 ms
ceiling, on the one run of four whose own job log shows `Browser
journeys` running 18m15s against this workflow's own documented 69–73 s —
a run already identified, independently, as under unusual contention
before this specific test was read. `live-mark`'s co-failure in half of
all occurrences, always the identical sub-test, is suggestive of shared
underlying machinery (both specs drive the mocked feed's burst delivery
and read `PerformanceObserver` timing) but is not itself proof of one.

**What was NOT done, and why it matters**: the correct next step per this
repository's own established protocol for a CI-contention flake — re-run
the specific failing spec locally with `--workers=1`, load read before
the run, per the `overview-degraded-grid.spec.ts` entry's own "Owner" line
— **could not be taken**. This machine has no Docker, so no local
PostgreSQL exists, and `GET /securities` (which the topology's own graph
is built from) 500s with no database reachable even though the burst
itself is socket-furnished and needs no stored bar. The backend was
confirmed to start and serve the market-stream socket cleanly with no
database at all (`database unreachable, continuing without it`) — the
blocker is specifically the universe table, not the bars this spec's own
subject is. Three `gh run rerun --failed` calls were made before this was
diagnosed, which is itself the wrong response this repository's `retries:
0` policy and its own comment (`e2e/playwright.config.ts`: "this
repository has never once responded to a failure by re-running it") name
by name — recorded here as the correction rather than repeated silently.

**Not mechanisable as a check** — a 50 ms ceiling under real contention is
a property of the CI runner at the moment it ran, not of the product; the
same ceiling has never been breached on a settled local machine with a
real GPU (Story 6.7's own 16.7 ms median, `docs/GAPS.md`'s own earlier
entry on that story). **Four occurrences is still far short of this
repository's own n = 24 floor** for telling a measured flake rate from a
regression, and — the one solid piece of evidence available without a
database — **zero application code changed across all four**, which is
the strongest argument available that this is CI-runner variance in a
50 ms-ceiling test rather than anything introduced by Epic 7's own work.
The fourth occurrence adds a second, independent piece of evidence this
entry did not have before: the SAME run's own job log shows `Browser
journeys` taking 18m15s against this workflow's own documented 69–73 s
(this file's own separate entry on that), so the runner this specific
failure happened on was already measurably, unusually slow before this
test was ever read — contention named by a second, independent channel
rather than only inferred from the failure itself.

**Re-measure**: the first person with a local PostgreSQL reachable
(`pnpm db && pnpm migrate && pnpm universe`) should run `pnpm e2e
overview-market-topology-burst-absorption.spec.ts
overview-market-topology-live-mark.spec.ts --workers=1 --repeat-each=24`,
load read before the run rather than during it, against `--workers=4` for
comparison — the same instrument this file's own `overview-degraded-
grid.spec.ts` entry already asks for, extended to this pair of specs.

**Owner: the first task that needs to cite a flake rate for this pair of
specs rather than re-run past one** — until then, the correct response to
a red run of either is to check whether the failing PR touched any
application code at all before treating the failure as news, and to stop
at that check rather than re-running CI to make the signal go away.

**Amended 2026-11-30 by Story 7.5's own close (PR #725): a FIFTH
occurrence, and the count above is corrected rather than restated.**
Five occurrences, not four — still short of this file's own n = 24 floor,
and the fifth is weaker evidence for contention than the three strongest
prior ones (its run finished in 14.3 minutes, inside this workflow's own
documented range, rather than the 18+ minutes that flagged #698/#701/
#707 as plausibly under load) but is otherwise the same shape: the same
real-516-population sub-test PR #701 failed on, a `longtask`/`long-
animation-frame` pair landing just over the 50 ms ceiling, zero
application code in the PR's own diff. `live-mark` did not co-fail this
time, which is now two of five rather than two of four.

**Amended 2026-12-05 by Story 7.7's own Gate 1 decomposition (PR #733): a
SIXTH occurrence, again on a Markdown-only diff** (`gh pr diff 733
--name-only` returns five `planning/` files, nothing under `apps/`,
`packages/`, `scripts/` or `e2e/` — confirmed before writing this). The
**same furnished-population sub-test** PR #698 and PR #707 failed on
("a furnished, narrower population (the pre-6.7.1 ~30) absorbs the same 3
bursts, for comparison"), making it the repeat sub-test's third
occurrence against the real-516-population sub-test's two. Verbatim:
`furnished arm (30 symbols): burst 1 produced a task over 50 ms within 1 s
of arriving: [{"type":"long-animation-frame","ms":50.40000000002328,
"at":7865.299999999988}]` — **0.4 ms over the 50 ms ceiling**, the
smallest overage of any of the six occurrences recorded here (the next
smallest was the fifth's, inside its own documented normal range). The
run's own `e2e` job spanned 20m8s (13:21:19–13:41:27 UTC), longer than the
fifth occurrence's 14.3-minute run and in the same band as the three
occurrences already flagged as plausibly contended. **Six occurrences is
still short of this file's own n = 24 floor**, and the pattern is
unchanged: zero application code in the PR's diff, a `long-animation-
frame`/`longtask` reading landing just over a 50 ms ceiling under a
mocked socket, on a run whose own duration suggests it was not settled.
Re-run via `gh pr checks`/re-triggering the workflow rather than
`gh run rerun --failed`, which this session's own permission settings
refused — recorded as the mechanism that was actually available, for
whoever hits this next.

**Amended 2026-12-06 by Task 7.7.1's own PR #734: a SEVENTH occurrence —
the first on a PR that touches application code at all, and the first
test of whether that changes the right response.** `gh pr diff 734
--name-only` lists `apps/backend/src/scripted-agent-provider.{ts,test.ts}`,
`apps/frontend/src/investigations/investigation-event.ts`,
`packages/shared/src/investigation.{ts,test.ts}`, `scripts/breaks.mjs`,
`scripts/check-invariants.mjs` and two planning files — the investigation
orchestrator, an LLM-import invariant, and a step-level timeout. **None
of it touches `MarketTopology`, the market-stream socket, the burst
decoder, or anything `overview-market-topology-burst-absorption.spec.ts`
reads** — the control this repository's own rule asks for (confirm the
failing PR touched application code before treating a red run as news)
still clears, because touching code and touching the SUBJECT the failing
spec exercises are different questions, and this entry's existing
protocol already answers the second one, not just the first. A **third**
distinct sub-test failed — "the same 3 bursts are absorbed with a BAND
FILTER active — Task 6.8.2's own regression arm," the same one PR #702
failed on, verbatim: `real population (516), band filter active: burst 1
produced a task over 50 ms within 1 s of arriving:
[{"type":"longtask","ms":66,"at":7757.40000000014},{"type":"long-
animation-frame","ms":93.39999999990687,"at":7731.90000000014}]` — 16 ms
and 43.4 ms over the 50 ms ceiling respectively, well above the sixth
occurrence's 0.4 ms and among the larger overages recorded here. The
run's own `e2e` job spanned 19m48s (08:41:37–09:01:25 UTC), in the same
contended band as four of the six prior occurrences. **Seven occurrences,
still short of this file's own n = 24 floor**; the repeat sub-test is now
band-filter (twice) rather than furnished-population (three times) or
real-population (twice) — no single sub-test dominates, which is itself
evidence for shared timing-sensitive machinery under contention rather
than one broken assertion.

**Amended 2026-12-08 by Epic 8's decomposition PR (#743, commit
`36bf6384`): an EIGHTH occurrence, documentation-only again, and the
largest overage recorded here by a wide margin.** `gh pr diff 743
--name-only` lists nine `planning/` files only, nothing under `apps/`,
`packages/`, `scripts/` or `e2e/`. The **same furnished-population
sub-test** PRs #698 and #733 failed on ("a furnished, narrower population
(the pre-6.7.1 ~30) absorbs the same 3 bursts, for comparison") failed a
fourth time — the repeat sub-test's fourth occurrence against the
real-population sub-test's two and the band-filter sub-test's two.
Verbatim: `furnished arm (30 symbols): burst 1 produced a task over 50 ms
within 1 s of arriving: [{"type":"long-animation-frame","ms":
447.20000000001164,"at":7103.299999999988}]` — **397.2 ms over the 50 ms
ceiling**, nearly ten times the seventh occurrence's largest reading
(43.4 ms over) and by far the largest of any of the eight occurrences
recorded here. The same run's own preceding sub-tests (the real-516 and
band-filtered arms, both immediately before the failing one in the same
file) read a clean worst rAF gap of 16.8–33.4 ms with zero entries over
50 ms, so the contention arrived specifically around the furnished arm's
own burst rather than persisting through the whole spec file. The run's
own `e2e` job spanned 16m39s (08:08:03–08:24:42 UTC), well inside the
contended band four of the eight occurrences now share. **Eight
occurrences, still short of this file's own n = 24 floor**; re-triggered
by pushing a new commit, per this entry's own established mechanism,
rather than `gh run rerun --failed`, which this session's permission
settings again refused.

**Amended 2026-12-10 by Task 8.1.2's own PR (#746, commit `f108d770`): a
NINTH occurrence — the second on a PR that touches application code at
all, and the band-filter sub-test's third occurrence.** `gh pr diff 746
--name-only` lists `apps/frontend/src/investigations/index.ts`,
`use-investigation-attachment.{ts,test.ts}` (deleted),
`use-investigation-replay.{ts,test.ts}` (new),
`apps/frontend/src/routes/InvestigationRun.{tsx,test.tsx,module.css}`,
`docs/GAPS.md` and one planning file — the investigation replay hook and
its route, nothing under `MarketTopology`, the market-stream socket, or
the burst decoder. The control this entry's own protocol asks for still
clears for the same reason PR #734's did: touching application code and
touching the subject a failing spec exercises are different questions.
The failing sub-test — "the same 3 bursts are absorbed with a BAND
FILTER active" — is the same one PRs #702 and #734 failed on, its third
occurrence against the real-population sub-test's two and the
furnished-population sub-test's four. Verbatim: `real population (516),
band filter active: burst 2 produced a task over 50 ms within 1 s of
arriving: [{"type":"longtask","ms":62,"at":9514.900000000023}]` —
**12 ms over the 50 ms ceiling**, a smaller overage than the eighth
occurrence's 397.2 ms and inside the range the first seven span. The
run's own `e2e` job spanned 19m33s (09:14:23–09:33:56 UTC), inside the
contended band eight of the nine occurrences now share. **Nine
occurrences, still short of this file's own n = 24 floor**; re-triggered
by pushing this very amendment, per this entry's own established
mechanism, rather than `gh run rerun --failed`, which this session's
permission settings again refused.

**A TENTH occurrence, 2026-12-17, PR #761 (run `49997373871`), Task
8.3.3 — documentation plus one e2e spec that SKIPS on CI.** The control
is unusually clean here: that PR's only non-Markdown file is
`e2e/specs/investigation-band-greyscale.spec.ts`, which `test.skip`s
whenever `GET /market-data` answers `{"feed": null}` — CI's permanent
state — and it duly appears in the run's own `21 skipped`, so it executed
no browser work at all. Nothing in the PR touches `apps/`, `packages/` or
`scripts/`. The failing sub-test is
`overview-market-topology-burst-absorption.spec.ts:256:1 › a furnished,
narrower population (the pre-6.7.1 ~30) absorbs the same 3 bursts, for
comparison` — **the furnished arm's fifth occurrence**, the one PRs #698
and #707 also failed on. Verbatim: `furnished arm (30 symbols): burst 1
produced a task over 50 ms within 1 s of arriving: [{"type":"long-
animation-frame","ms":52.300000000046566,"at":7033.5}]` — **2.3 ms over
the ceiling**, a **first** burst index this time (#698's was 3, #707's
2), on the `long-animation-frame` channel. The job ran 14m41s against
`verify`'s 6m40s and `database`'s 1m16s in the same run, inside the
contended band nine of the ten occurrences share, and
`overview-market-topology-live-mark.spec.ts` did **not** co-fail — still
two of ten. `365 passed, 21 skipped, 1 failed (13.5m)`.

Worth noting beside it, because it is the opposite result: the same PR's
own **local** full suite, at a load average of 22.82, failed
`live-mark:70` and `investigation-workspace.spec.ts:307` and **passed**
`burst-absorption` — so the local and CI runs of one unchanged tree
failed three different specs between them and no spec twice, which is
what a pool of load-shaped flakes looks like rather than any one
regression. `investigation-workspace.spec.ts:307` then **passed on CI**
in this very run (`✓ 25`), which is recorded in its own entry below.

**Ten occurrences**, still short of the n = 24 floor; re-triggered by
pushing this amendment, the established mechanism, because
`gh run rerun --failed` was refused again.

**An ELEVENTH occurrence, 2026-12-17, PR #762 (run `50006371352`), Story
8.3's own Phase 3 sweep.** The cleanest control yet: the PR's only
changes are `CLAUDE.md`, `planning/epic-08-…/EPIC.md` and
`planning/epic-08-…/WORKSPACE.md` — no file under `apps/`, `packages/`,
`scripts/` or `e2e/` at all. `overview-market-topology-live-mark.spec.ts:
70:1 › a live burst produces one decaying graph-level mark, and the loop
is proved running rather than assumed` failed **alone** this time —
`burst-absorption` did not co-fail and did not fail on its own either,
the first occurrence where `live-mark` is the sole failure rather than a
co-failure or the thing co-failing. `387 passed, 1 failed`, the `e2e` job
reporting 15m24s against `verify`'s 4m42s and `database`'s 1m20s in the
same run — inside the contended band ten of the eleven occurrences now
share.

**Eleven occurrences**, still short of the n = 24 floor; re-triggered by
pushing this amendment, the established mechanism, because
`gh run rerun --failed` was refused again.

**Amended 2026-12-28 by Task 8.6.5 — a TWELFTH occurrence, and it is the first
one that happened LOCALLY rather than on a CI runner.** Task 8.6.1's own full
`pnpm e2e` — `6 failed · 18 skipped · 366 passed (12.1m)`, begun at load
average **41.79** against the same suite's **8.9m** earlier that day — failed
`overview-market-topology-burst-absorption.spec.ts:299` (the BAND FILTER arm)
**and** `overview-market-topology-live-mark.spec.ts:70` in the same run, which
makes the co-failure count **three of twelve**. All six of that run's failures
passed on a scoped one-worker re-run (`30 passed (4.8m)`, then
`18 passed (3.4m)`) with the machine **still at 29.33** — a _higher_ load than
the run that failed them.

**That is new evidence of a kind the eleven CI occurrences cannot supply**: the
failure reproduces off the CI runner entirely, on one developer's laptop, and
the thing that separates the failing run from the passing one is the **worker
count** rather than the load. See _a reproducible CONCURRENCY sensitivity, not
a load one_ at the foot of this file, which is where that pooled argument now
lives. **The n = 24 characterisation this entry has asked for since 2026-11-21
is still not taken**, and this occurrence does not substitute for it.

## A full `e2e` run took 17.0 minutes against this workflow's own documented 69–73 s, with zero test failures

**Added 2026-11-24, found on Task 7.3.2's PR (#705, run `45342893692`), by
investigating rather than waiting it out.** `verify.yml`'s own comment above
the `Browser journeys` step states the measured figure: `69.2-72.6 s here
against 62-64 s locally`. This run's `Browser journeys` step was still
executing after 17 minutes — **14–15× that figure** — with no `timeout-
minutes` on the job to bound it, so left alone it would have run toward
GitHub's own 360-minute default.

**It was not a hang, and the distinction matters.** Rather than re-running
blindly (this repository's `retries: 0` policy, named above), the run was
cancelled specifically to force its logs to become available — `gh run
view --job --log` refuses to return anything for a job still `in_progress`
— and the recovered log showed the suite had been making steady, if slow,
progress the entire time: test 38 by 06:48:54 (1.5 minutes in), test 295 by
07:02:04 (just over 14 minutes in), finishing at 07:04:17 with
`20 skipped\n326 passed (17.0m)` **and zero failures**, moments after the
cancellation request landed. The job's own step list confirms every prior
step (install, build, migrate, start the pair) completed in its ordinary
time; only `Browser journeys` itself ran long, uniformly across its whole
length rather than stalling at one point.

**The `FATAL: role "root" does not exist` lines flooding the postgres
service's own log (visible at container teardown, one roughly every 10 s
for the run's whole duration) are a red herring, not the cause** — they
are `--health-cmd pg_isready`'s own unauthenticated probe, which does not
need to authenticate to report the server as accepting connections; the
same lines appear on every run of this exact service configuration and
are not new.

**What this means for the diagnosis, stated at the strength the evidence
supports.** With zero failures across 326 executed tests and no single
test individually slow in a way that points at one spec, the only
candidate is runner-level contention — GitHub's shared `ubuntu-latest`
pool having a noisy neighbour on this particular run — which is exactly
the shape `CLAUDE.md`'s own flake-rate guidance describes for a different
spec (`overview-degraded-grid.spec.ts`, this file's own earlier entries):
a property of the moment the runner ran rather than of the product. One
occurrence is far short of any n that could separate "this specific runner
instance was unusually slow" from "this workflow has gotten slower,"
and nothing in this change (two new `pnpm invariants` entries, a CSS
component, a markdown doc edit) plausibly explains a 14× wall-clock
regression in a job whose own work is unchanged in kind.

**The repair taken: re-queue the cancelled run, record what was found, and
move on** — not a code change, because nothing in the evidence points at
one. The cancellation itself is the one dated **cost** of this incident:
326 tests that had already passed were discarded and had to run again.

**Re-measure**: if a `Browser journeys` step on this repository's own
`e2e` job is observed running past roughly 5 minutes again, pull `gh run
view --job <id> --log` only after cancelling (it cannot be read while
`in_progress`) and check **which** test index the log had reached against
elapsed wall-clock time, rather than assuming either a hang or a flake —
a log reaching a late test index at a slow, steady rate is this incident
repeating; one stuck at an unchanging index for minutes is a genuine hang
and a different investigation. Add `timeout-minutes` to the `e2e` job if
this recurs enough to warrant bounding it rather than relying on a human
noticing.

**Owner: the first task that sees this pattern a second time** — a single
occurrence with zero test failures is not evidence of a regression in this
workflow, and the correct response found here (investigate via cancellation
rather than wait indefinitely or re-run reflexively) is the one to repeat
rather than escalate from on one data point.

## `CLAIM_CEILING` is a measurement of the PRODUCERS, not the probe figure AC 6 asks for

**Added 2026-11-23 by Task 7.3.1, which set the constant and is recording
what it did not measure rather than letting the number read as a layout
figure.**

`packages/shared/src/finding.ts`' `CLAIM_CEILING` is **72**, and what that is
derived from is the **longest claim the six shipped `toFinding` functions can
mint** — asserted in each tool's own unit suite, across every `ToolOutcome`
arm it can reach, plus `refusalClaim` over the whole `FindingType` ×
`ToolRefusal` cross product. So the bound is real and it is checked; it is a
fact about the producers.

**Story 7.3's AC 6 asks for a different number.** It wants the ceiling taken
from `pnpm probe` against a **zero-bar store** at all four widths, on the
reasoning that refusal claims are the longest sentences this product draws
and the empty store is therefore the worst case rather than an edge case —
and on CI's store, which is permanently that, **five of the six rows draw a
refusal claim**. Nothing in this task measured a drawn claim at any width.

Two reasons it was not taken here, and the first is the real one. **The
surface this task ships is deliberately unstyled** — a bare `<p>` with no
class, no grid and no confidence mark, which Task 7.3.2 replaces with the
real two-line row — so a probe of it would measure a layout that is
scheduled for deletion. And **no database was reachable** on the machine
this task was built on (no Docker, so no `pnpm db`), which is also why
`pnpm test:database` and the browser suite were not run.

**Half-discharged at Task 7.3.2, against the real two-line grid — and the
other half is the SAME Docker gap this whole session has carried.** The
surface reason is gone: `InvestigationChecklist`'s real grid, with a real
`ConfidenceMark`, now exists, so there is a layout worth probing. Probed
against it directly, through Storybook rather than the live route (no
Docker on this machine either, so `pnpm db`/`pnpm store:bare` were as
unreachable as they were at Task 7.3.1): `pnpm probe --story
"investigations-investigationchecklist--claims-at-the-ceiling"` at all four
widths, against `ClaimsAtTheCeiling` — six rows, one per confidence level
cycling, each claim padded to exactly `CLAIM_CEILING` (72) characters with
`·` so the line is at the bound **by construction**. Quoted verbatim from
that run, 1440×900 (one line, no wrap): `— SUPPORTED Market correlation —
the benchmark’s history crosses a price break·s·s·s`. At 390×780 the same
claim wraps to two lines inside its own `.claim` area with **no truncation,
no third-row collision and no row-height jump beyond the wrap itself** —
`row 374×65 … rows 18 35` through `374×66 … rows 18 36`, one pixel apart
across the six rows, which is the "no narrow-width hiding" half of AC 6
confirmed at the real ceiling rather than at today's 66-character maximum.
Screenshots at all four widths are in this task's own PR description.

**What this does NOT discharge.** The probe target is a Storybook fixture,
not `/securities/NVDA` after a real `Investigate` press — so the 160 ms
cover threshold, the real six-tool pipeline's actual timing, and a genuine
zero-bar-store refusal (rather than a hand-built fixture imitating one) are
still unmeasured. **Re-measure**: `DATABASE_NAME=marketpulse_bare pnpm dev`
(`pnpm store:bare` builds CI's own 516-security, zero-bar store) and
`pnpm probe /securities/NVDA --within Abnormal` after pressing
`Investigate` — reading each claim's own `clientHeight` against its
`scrollHeight`, which is how Task 5.4.1 found a shipped region scrolling its
own placeholder sentence. The constant's own reversal trigger is unchanged
and did not fire: **the first probe of a drawn claim at 390 that wraps to a
third line, or the first claim a tool wants to mint that 72 refuses.**
Neither happened — the Storybook probe wraps to exactly two lines at every
width, by construction.

**Discharged in full 2026-12-27 by Task 8.6.2 — the trigger's second half
fired, the probe was taken against real prose, and the paragraph above was
RIGHT about the number for the wrong reason.** `get_industry_breadth` wants
to name the group it counted over and every grammar that does breaches 72,
so the constant moved to **104** — the longest producible claim, enumerated
by computation in `tool-industry-breadth.test.ts` over all 25 curated
industry labels × both bases × every reachable partition of every reachable
`measured`, and itself exactly the next multiple of eight.

**The probe figure this entry has recorded as owed since 2026-11-23 now
exists.** At 390, the binding width — at 768 and above every one of these
claims is a single line — reading each row's resolved grid tracks in a 280px
claim column:

```
105 chars   rows 18 35   two lines
112 chars   rows 18 35   two lines
114 chars   rows 18 36   two lines
116 chars   rows 18 36   two lines
117 chars   rows 18 52   THREE lines
120 chars   rows 18 52   THREE lines
```

So the drawn budget is **116 characters in two lines** and the ceiling sits
twelve inside it. The rows are **65–66 px** carrying a 104-character claim —
**identical to the figure quoted above for a 72-character one**, so naming
the industry costs no height at any width.

**And the construction the paragraph above calls a guarantee was the
defect.** `ClaimsAtTheCeiling` padded with `·c·c·c…`, which CSS line
breaking treats as **one unbreakable token**: it overflowed the claim column
rather than wrapping, so the row height was independent of the constant.
Raising the ceiling and re-probing returned byte-identical grid tracks,
which reads exactly like a stale build and was diagnosed as one on a first
attempt. (A stale build was _also_ present and is worth knowing separately:
plain `tsc -b` would not re-emit `packages/shared` under a running
`tsc -b --watch`, and `tsc -b --force` plus a Storybook restart was needed.)
The padding is now a space plus the level's initial, so the story moves when
the constant does; the figures above were taken against real prose, because
a character count is a proxy for a pixel budget and spaced single letters
are narrower per character than a sentence.

**What is still NOT discharged**, unchanged and re-owned: the probe target
is a Storybook fixture rather than `/securities/NVDA` after a real
`Investigate` press, so the 160 ms cover threshold, the real seven-tool
pipeline's timing and a genuine zero-bar-store refusal are still unmeasured.
**Re-measure** exactly as above. **Owner:** the first task that presses
`Investigate` against `DATABASE_NAME=marketpulse_bare`.

**Enforcement, added at Task 7.3.2**: the ceiling was already asserted
per-tool at Task 7.3.1; `finding-claim.test.ts` now asserts it over the
**whole** `FindingType` × `ToolRefusal` cross product in one place
(independent of which tools exist today) and over `breadthClaim`'s **both**
bases at a four-digit population — the `observed` tail (`in the last 5
min`) is four characters longer than `session`'s (`on 2026-09-11`), which
the original stress test did not cover and this task's own measurement
found. A `pnpm invariants` entry was considered and not added: the
cross-product test already fails `pnpm test` (and therefore `pnpm verify`)
on a violation, calling the real functions rather than re-deriving their
output from text, which is a strictly stronger check than a static scan
could be — a second, parallel mechanism for the same fact would be the
defect `docs/adr/README.md`'s "one fact, one home" rule exists to forbid.

**Owner: the first task that runs this against a real deployment or a
Docker-equipped machine**, condition unchanged from Task 7.3.1's own.

## The claims have never all been produced against a real store together, and the pipeline is EIGHT claims now rather than six

**Added 2026-11-23 by Task 7.3.1.**

Every `toFinding` is unit-tested across every arm it can reach, with pairwise
distinctness and the ceiling asserted. What that does not establish is that a
**real** store produces the figures those claims quote:
`calculate_rolling_correlation` is the one tool in the pipeline that reads
`market_bars`, no database was reachable on the machine this task was built
on, and `pnpm test:database`'s own `rolling-correlation.database.test.ts` was
therefore not run — so its claim
(`Positive co-movement with SPY — 48 anchors, 60 sessions`) exists only
against `ReadonlyMap`s this task furnished.

**On CI it is worse and it is permanent**: zero bars means five of the six
rows draw a refusal claim for ever, so the **refusal grammar is the shipped
product for every gated run** and the measured claims are reachable only on a
real deployment or a populated local store. `ANOMALY.md` §0's own rule
applies verbatim — almost every claim in this area is a claim about a
_store_.

**Re-measure**: with a populated store, `pnpm test:database` and then
`pnpm dev` + press `Investigate` on `/securities/NVDA`, reading all six claim
lines off the page and checking each figure against the same figure drawn in
`Abnormal-move indicators` a hundred pixels above it. The two can
legitimately differ — the ledger reads the live frame while these tools read
at `context.asOf` — which is exactly why every claim states its own `n` and
span, and why the pair is worth photographing together rather than arguing
about.

**Owner: a person with a populated store, before Story 7.3 closes** — and
~~`LIVE-REHEARSAL.md` carries no row for Epic 7 at all yet, which Story 7.7
owes~~ — **false since 2026-11-27, corrected 2026-12-02 by Task 7.6.4's
sideways check.** That ledger now carries **three** Epic 7 rows (7.4 written at
Story 7.4's Phase 3 close, 7.5 at Story 7.5's Gate 2, 7.6 at Story 7.6's), all
three **unwatched**. What Story 7.7 still owes is **registering Epic 7 in
`REHEARSAL_LEDGER_EPICS`** — the mechanical gate that refuses an epic's close
over an unwatched row does not yet know this epic exists — and a row for the
sitting this entry is about, which none of the three covers.

> **Swept 2026-12-28 by Task 8.6.5 — the TITLE said six and the count is eight,
> and the body's own "five of the six rows" is now "five of the seven".** The
> pipeline gained `get_industry_breadth` (Task 8.6.1) and the run gained a
> composed **eighth** claim that is not a step's at all (Task 8.6.3), so the
> heading was wrong on its face while every sentence beneath it stayed true.
> Correcting the body and leaving the heading is the failure this sweep exists
> to avoid, and it had already happened here.
>
> **Half of this entry is DISCHARGED and the discharge is Task 8.6.2's.** The
> original claim — that the rolling-correlation claim exists only against
> furnished `ReadonlyMap`s because no database was reachable — rested on a
> belief this epic later found false (Task 8.2.4: the database was there all
> along; what was down was the Docker daemon, which `pnpm ready` reports in
> words that read like _no database exists_). Task 8.6.2 then read **all
> seven** claim lines off a real `POST /investigations` against this
> developer's own populated store, verbatim, including
> `SUPPORTED | Positive co-movement with SPY — 4,620 anchors, 60 sessions`.
>
> **What is NOT discharged, and it is the eighth claim.** The **composed**
> claim's strongest arm has never been produced on any machine here: it needs
> **both** sources at `SUPPORTED`, and the price step refuses on every store
> this product has — CI's for want of bars, this laptop's for want of a
> provider. See _`SUPPORTED` on the synthesis is structurally unreachable_
> below, which is where that half now lives.
>
> **And the photograph this entry asks for is still owed**: nobody has put the
> seven claim lines beside `Abnormal-move indicators`' own ledger a hundred
> pixels above them and checked each figure against its neighbour.
> **Owner: unchanged — a person with a populated store**, now with
> `LIVE-REHEARSAL.md` row 8.6 as the place it lands.

## A TWELFTH entry for the standing screen-reader item — a transcript becomes a summary, and six items become a list, both reasoned from structure alone

**Added 2026-11-24 by Task 7.3.3**, which built both repairs and is recording
that neither has been confirmed by an actual listener — the eleven entries
before it (`grep -c "screen reader\|screen-reader" docs/GAPS.md` reads 20
occurrences across those eleven on this date, which is the count of mentions
rather than of entries; the entries themselves are named by ordinal in their
own headings, and the highest before this one is `ELEVENTH`, Task 6.4.4,
2026-11-06) are each a dated account of a region reasoned about rather than
heard. This one closes two gaps Story 7.3's own AC 12 named rather than
discovering a new one.

**The first half: `InvestigationChecklist`'s terminal announcement was a
transcript problem, and it is now a summary.** Before this task, a run's
`role="status"` region spoke only the LAST-completed step's own sentence —
`liveRegionText`'s own terminal branch read `checklist.steps.findLast(step
=> step.status === "completed")`. Six findings landing in one sub-second run
(this pipeline's own ordinary case — Story 7.2's own measured figure is
single-digit milliseconds a step) therefore spoke **one** of six to anyone
not reading the screen; the other five existed only in the DOM. The repair —
`confidenceCountSummary`, `4 findings supported, 2 unknown` — is reasoned
from the same structural argument entry one of this list states for the
chart's own spoken reading: a polite region speaking **once** per terminal
event cannot carry six facts as a transcript, so it has to carry them as an
aggregate instead. **What only a listener can confirm**: whether a bare
confidence-count sentence, with no step named and no "investigation
complete" framing, reads as the right level of detail for a result a reader
cannot yet inspect further (Epic 8's evidence panel is the first surface
that lets them), or as too little — this task picked the shape the
Gate-1-approved AC text itself names (`4 findings supported, 2 unknown`) and
went no further than that.

**The second half: the row's own markup was a problem this entry's own
reasoning predicts rather than measures.** `InvestigationChecklist` drew a
`<div>` of `<div>`s; it is now a `<ul>` of `<li>`s, so a browse-mode screen
reader should announce "list, 6 items" and reach each item's description,
claim and confidence together as one unit rather than as three
indistinguishable paragraphs in a flat sequence. **Reasoned from the DOM
API's own documented behaviour, not confirmed against a reader**: this
product has never had a browse-mode pass taken against ANY of its regions
(the standing item this whole section is under), so whether six list items
with no accessible name beyond their own text content actually read as
navigable and distinct — rather than, say, a list whose items are
announced with no boundary a listener notices between one step's claim and
the next step's description — is exactly the unknown every entry before
this one has left standing.

**A third, smaller structural question this task's own design decided
without a listener**: `ConfidenceMark`'s `stale` prop and `.claimStale`
dim the ink to `--ink-disabled` with no second channel (no word, no glyph) —
a deliberate departure from this product's own "colour is never the sole
encoding of anything" rule, reasoned as acceptable because the two inks in
play (`--ink-secondary`/`--ink-disabled`) are both achromatic, so the
distinction a greyscale simulation or a colour-blind reader loses is a
LIGHTNESS one, not a hue one, and the actual accessibility question —
whether that lightness difference alone is a strong enough signal, visually
or in whatever a screen reader does with a dimmed, non-`aria-disabled`
paragraph (nothing marks it as disabled in the accessibility tree; it is an
ordinary, fully-enabled `<p>`) — is unanswered by this task and is not
mechanically answerable at all.

**Not mechanisable as a check** — all three are questions about what a real
assistive technology does with real markup, which is the standing item's own
condition, repeated rather than discharged. **Re-measure**: a person with a
screen reader on `/securities/NVDA`, pressing `Investigate` to completion,
listening to the terminal summary, then navigating `Abnormal-move
indicators`' checklist in browse mode to confirm it reads as a list of six
reachable items, then pressing `Investigate` a second time and listening for
whether a stale claim being read aloud (with no "previous run" word attached
to it) causes any confusion about which run's answer they are hearing.

**Owner: a person with a screen reader, before Epic 11 hands this surface to
an agent** — the same owner and the same condition every entry in this
section has carried since the first one.

## ~~AC 5b — the confidence mark beside the band chip, in greyscale — was never photographed, on two compounding grounds rather than one~~ — DISCHARGED 2026-12-17

**Discharged 2026-12-17 by Task 8.3.3, Story 8.3's own close, and the
discharge answers a question this entry did not ask.** Both of the
independent grounds below are gone, and they went in **opposite** ways. The
second — _no screen in this product draws the two in one ROW_ — was closed by
**deciding never to draw it**: Story 8.3's Gate 1 put the band in the
workspace's subject header as a plain word and left the confidence mark on
each finding row, because the band is a fact about the **security** and the
mark a fact about **one claim**, and the two belong at the levels of the page
that match. So the literal one-row re-measure this entry queued for "Epic 8's
evidence panel" will never fire: there is no row, by design.

What AC 5b actually wanted — _are these two distinguishable by shape and
stroke alone, in greyscale, looked at rather than argued_ — was taken for
real, which closed the first ground too. `e2e/specs/investigation-band-greyscale.spec.ts`
is a **kept** spec (it produces the picture and asserts only that both facts
are present and that nothing under `main` paints the amber ramp), and the
four photographs are reproducible with the command in **Re-measure** below.

**The conditions, stated, because this entry's own lesson is that a figure is
a claim about a store.** `NVDA`, local store, 48,797,343 real `sip` bars and
the real nightly generations behind them (`return_baselines` 516 rows,
`excess_move_baselines` 501, both dated 2026-09-11, sample counts 4,377–4,620
on the securities probed). The band was **`extreme`, score 75 of a maximum of
75**, with both the price and the excess factor `ranked` and the volume factor
in its permanent `no-distribution` state — a real composite, computed by
`compositeAnomaly` against those real baselines. **The current price input was
not real**: this machine's store is 67 sessions behind, so the replay provider
(which reads real stored bars) has nothing at `now − 7 days` to replay, and
the photograph was taken under `MARKET_DATA_PROVIDER=fixture` with
`NON_LIVE_MARKET_DATA=permitted`. That is immaterial to what AC 5b asks —
the question is about two **typographic treatments**, and the integer behind
the word changes neither — but it is stated rather than smoothed, and the
status bar in all eight captures reads `SIMULATED · Generated test data. Not
a market feed.`, which is the product saying so itself.

**The verdict, by looking: two distinguishable facts at all four widths, and
greyscale removes nothing from either.** Five differences, each visible in
the photographs rather than read off a stylesheet — they sit at different
**levels** (the band on the panel's header rail, on `Findings`' own baseline;
the marks indented inside rows); they use **disjoint vocabularies**
(`normal`/`elevated`/`high`/`extreme` against
`CONFIRMED`/`SUPPORTED`/`POSSIBLE`/`UNKNOWN`, with lower case against upper
case and no word in both sets); they have different **geometry** (the band
word carries no leading glyph, every confidence mark is preceded by a short
rule whose weight carries the level — a solid dash for `SUPPORTED`, a dotted
one for `UNKNOWN`, both legible in greyscale); their **multiplicity** differs
(one band, six marks); and each is **labelled** (`ANOMALY` immediately before
the band, a visually-hidden `Confidence` before each mark). The colour
captures beside the greyscale ones are the sharpest form of the answer: the
whole panel is already achromatic, the only hue anywhere on the page being
the masthead's crimson accent and the status bar's `SIMULATED` dot, so
`grayscale(1)` changes **nothing inside `Findings`**. Amber elements under
`main`: **0 at 1440, 1024, 768 and 390.**

**Re-measure:** with a provider configured and the band drawn, `pnpm e2e
investigation-band-greyscale.spec.ts`, then open the eight files under
`.capture/investigation-band-greyscale/`. With no provider the spec **skips**
— confirmed here, `1 skipped` — which is CI's permanent state and every
machine's state out of session, since the band reads the gateway's `return`
frame and that has no store-backed fill.

**Owner, for what survives: nobody, and the condition that would reopen this
is _the first surface that puts a band and a confidence mark in one row_** —
which Story 8.3 decided this product should not have. The history below is
left standing.

---

**Added 2026-11-24 by Task 7.3.4, Story 7.3's own close.** AC 5 named a
measured check: with `ConfidenceMark` and `AnomalyBadge` both drawn for
real, confirm by looking — not by arguing — that the two are
distinguishable by shape and stroke alone, in greyscale, at all four
widths. `ANOMALY.md` §0 and this repository's own standing lesson (_four
greyscale simulations once passed against a chart that was wrong_) are
exactly why "I read both stylesheets and the shapes clearly differ" is not
the check AC 5b asks for, however correct the reasoning — only a rendered
screen, actually looked at, is.

**Two reasons it could not be taken here, and they are independent —
closing one would not have closed the other.** First: no Docker on this
machine (the whole session's own standing constraint), so no database, so
`AnomalyBadge` never draws a real band — CI's and every fresh store's own
permanent `0 of 3 factors` state renders no chip at all, for the same
reason Epic 5's own composite score needs stored daily closes it does not
have here. Second, and the one that would hold even with a database: **no
screen in this product yet draws the two in one ROW**, which is AC 5b's
own literal word. Today's `/securities/NVDA` stacks them as vertical
siblings — `InvestigationChecklist` then `AbnormalMove`,
`SecurityExplorer.tsx`'s own render order — roughly 12px apart, which is
close but is a column, not a row. The one-row arrangement is Epic 8's
evidence panel, unbuilt.

**What was checked instead, and what it does and does not establish.**
Read from `AnomalyBadge.module.css` and `ConfidenceMark.module.css`
directly: every band state draws a fixed-`min-width` (`6rem`) rectangular
box — filled for `elevated`/`high`/`extreme`, bordered for `normal` — and
`ConfidenceMark` draws no box, no border and no `min-width` at all, a
`the-confidence-mark-spends-no-fill-and-no-colour`-enforced structural
fact rather than a stylistic one. That is a real, mechanically-held
guarantee about the two components' SHAPES in isolation. It is **not** a
confirmation that the two, rendered together at a real width with a real
level and a real band, read as distinguishable to a person looking at
them — stylesheets do not compose the way a reader's eye does, and this
repository's own greyscale lesson exists because a reasoned argument and a
looked-at screen have disagreed before.

**Re-measure**: the first developer with a populated local store
(`pnpm backfill` against stored daily closes is enough for the excess
factor alone — `ANOMALY.md` §0's own note that a composite score draws on
an ordinary laptop) presses `Investigate` on a security with a real,
non-`normal` composite band, photographs `/securities/<symbol>` at all
four widths in `grayscale(1)`, and states plainly whether the stacked
mark-then-chip pair reads as two different facts or as one ambiguous
ramp. The literal one-row AC 5b condition is a second, later re-measure,
against Epic 8's evidence panel once it exists.

**Owner: Epic 8**, whose evidence panel is the first surface that will
ever put the two in one row — until then, the column arrangement above is
the nearest re-measure available and is itself unwatched.

## ~~`packages/shared/src/topology.ts` carries a literal NUL byte, and every plain `grep` over it — human or scripted — silently finds nothing~~ — DISCHARGED AND MECHANISED 2026-12-07

**Discharged 2026-12-07 by Task 7.7.3, and the discharge found a second file
this entry did not know about.** Both raw bytes are replaced with their escape
sequences — `` `${from}\0${to}` `` in `packages/shared/src/topology.ts` and
`` `${surface}\0…\u0001…` ``/`.join("\u0002")` in
`e2e/specs/overview-degraded-grid.spec.ts` — which produce byte-identical
runtime strings and make both files plain UTF-8 text again. Measured either
side: before, `grep -c buildTopologyGraph packages/shared/src/topology.ts`
returned nothing and exited 1 where `grep -ac` returned 7, and
`grep -rln SECTORS packages/shared/src` did not list the file at all; after,
`grep -c` returns 7.

**The second file is the part worth keeping.** This entry named
`return-correlation-selection.ts` as the file to check beside it — **that file
does not exist** (the real sibling is `return-correlation.ts`, which is clean)
— and the file that actually carried the same defect was
`e2e/specs/overview-degraded-grid.spec.ts`, whose collision key was built from
raw NUL, SOH and STX bytes. So the **kept** degraded-grid spec, the one this
repository has already lost once and had to re-derive two epics later, was
equally unsearchable and nobody had noticed. A named pair of files is a corpus
that cannot see the file the claim is about; the check below is a walk.

**Mechanised rather than repaired alone**, because this entry's own owner line
("the next person touching `topology.ts`") is the shape that lets a defect
return the next time somebody wants an unambiguous separator.
`pnpm invariants`' `a-source-file-stays-greppable` reads every `.ts`/`.tsx`/
`.css`/`.mjs` file under the three shipped source trees, `e2e/` and `scripts/`
with `readFileSync(path, "utf8")` — **never a shell `grep`, because that is
precisely what the defect makes lie** — and refuses any raw C0 control byte
except `\t`, `\n` and `\r`. 817 files read on the run that landed it, with a
collapse anchor refusing a corpus under 200. Break:
`pnpm break a-source-file-stops-being-greppable`, which plants the byte back
into the pair key it was originally written in.

**Why the claim is the whole control-byte class rather than NUL alone**: NUL is
the byte that triggers `grep`'s binary detection, but SOH and STX were sitting
beside it in the same expression in the second file, and the next author
reaching for a separator reaches for whichever one is at hand.

The original entry follows, unchanged, because it is the record of how long
this stood and how it was found.

Found 2026-11-26, incidentally, while independently verifying Task 7.4.1's
fix-up commit: a `grep -r "TOPOLOGY_EDGE_KINDS" packages/shared/src` returned
**nothing**, even though that constant is declared at `topology.ts:106` in
plain sight. `file` reports the source as `data` rather than text, because
Story 6.5's own correlation-pair key (`` `${from}\u0000${to}` ``, landed by
`1a616de3`) writes a **raw** NUL byte inside the template literal at offset
26588 rather than the `\0` escape sequence — and `grep` without `-a` treats any
file containing one as binary and refuses to search it at all, with no error
and no warning.

**This is exactly the failure mode this file's own first rule describes —**
_"a grep that matches nothing looks exactly like a grep that passes."_ —
arriving on the file that states that rule the most often. `pnpm invariants`
and every `pnpm break` are unaffected, because they `readFileSync(path,
"utf8")` rather than shelling out to `grep`; what is affected is every
**human** sweep of this file (a renumbering check, a "grep for every `Story
N.M`" hand-off sweep, a plain reading pass) and any **future** script-based
invariant written the obvious way, with `grep` rather than a Node read. The
immediate, concrete near-miss: Task 7.4.1's own verification agent hit this
directly while checking that `TOPOLOGY_EDGE_KINDS` is correctly re-exported —
and caught it only because the expected match count was known in advance and
zero was visibly wrong, which will not be true of a sweep with no prior
expectation.

**Re-measure:** `grep -c "TOPOLOGY_EDGE_KINDS" packages/shared/src/topology.ts`
returns nothing (treated as binary, by design) where `grep -ac` returns the
real count; `file packages/shared/src/topology.ts` reports a `data`/non-text
verdict until repaired.

**Owner: the next person touching `topology.ts`.** The fix is mechanical and
cheap — replace the raw byte with the `\0` escape (`` `${from}\0${to}` ``),
which produces the identical runtime string and makes the file plain UTF-8
text again; `return-correlation-selection.ts`'s own key, built from the same
pair, should be checked for the same byte while there. Not fixed here because
it is unrelated to the change that found it and this file's own rule is to
route rather than repair in passing.

## `readWorkspaceCommand` accepts every member of `WORKSPACE_COMMAND_TYPES` but hard-codes `type: "highlightNodes"` in its return — silently relabelling rather than rejecting the day a second command type exists

Found 2026-11-26 during Task 7.4.1's independent verification. The decoder's
own `type` check validates the incoming value against the whole shared
vocabulary, which today has exactly one member
(`WORKSPACE_COMMAND_TYPES = ["highlightNodes"]`) — but the object it
constructs afterward spells the literal `"highlightNodes"` rather than
narrowing on the value it just checked. Harmless while the union has one
member: every value that passes validation **is** `"highlightNodes"`. The day
invariant 2's own named examples (`focusSymbols`, `openPriceChart`,
`compareSymbols`, `setTimeWindow`, `pinEvidence`) grow the vocabulary to two or
more, a command that validates as the new type would be **silently relabelled**
to `highlightNodes` rather than rejected — the same shape of defect
`relations`' pre-fix ordering bug was (a claim the type does not actually
back), traded from a loud, reachable failure to a quiet one, because
`HighlightNodesCommand` would remain a structurally legal
`WorkspaceCommand` regardless of which arm actually matched. In practice the
`relations`-are-real-edge-kinds and `subject`-not-in-`symbols` conjuncts would
reject most differently-shaped payloads today, which is why this is a named,
owned condition rather than a fix made now rather than a defect blocking
anything.

**Re-measure:** add a second member to `WORKSPACE_COMMAND_TYPES`, construct a
command of that shape, and confirm `readWorkspaceCommand` returns it
relabelled as `highlightNodes` rather than returning `undefined` or the real
shape.

**Owner: the story that adds the second `WorkspaceCommandType`** (Epic 10's by
name, per invariant 2's own example list) — the repair is a discriminated
switch over the validated `type` rather than a single return statement, and
should land in the same change that adds the second member, not before it is
needed.

## Story 7.4's AC 8 says a terminal investigation event clears the highlight, Gate 1's own record says it must not, and the measurement says the AC's reading is unreachable — so the shipped behaviour is Gate 1's, and the AC is open

Found 2026-11-26 while implementing Task 7.4.3, which was commissioned to
build exactly the clause that turns out to be self-defeating.

`STORY.md`'s AC 8 lists four ways a highlight ends, one of which is **"on any
terminal investigation event"**. Four lines further down the same file, Gate
1's own recorded decision says the lifetime is investigation-scoped and the
highlight persists until a reader clears it, a later command supersedes it, or
its channel dies — **"never until the investigation's own _completion_, which
would close the window before any reader could navigate to see it"**. Both
sentences were in the file before this task started.

**They cannot both hold, and the arithmetic decides which is reachable rather
than taste.** Story 7.2 measured **five of its six steps** completed at **p50
32.0 ms** — **corrected 2026-11-27 at Phase 3's own review**, which found this
entry (and two sibling sites) calling it "the whole six-step pipeline": the
sixth step is the only one reading `market_bars`, and it has never completed
on any machine with a database reachable, so its own duration against a
populated store is **unmeasured** rather than covered by this figure. The
conclusion is unaffected — the command is emitted after step 4 of 6
(`scripted-agent-provider.ts`), so `INVESTIGATION_COMPLETED` lands tens of
milliseconds after the command on CI/loopback and almost certainly on a
populated store too, before a reader's hand has left the `Investigate`
control and always before they can reach `/` — but the reasoning should name
the condition rather than imply a figure that covers it. A highlight
cleared on a terminal event is therefore **unobservable on every machine this
product runs on** — the same defect Gate 1 caught in AC 7's original
step-scoped wording and fixed, arriving a second time through the clause
beside it. It would also turn `overview-investigation-highlight.spec.ts`'s
merged headline journey red, because that spec navigates to `/` **after**
waiting for a step's own duration to paint.

**What shipped** is Gate 1's reading, in one named, one-expression home:
`highlightOutlivesChannelEnd` (`apps/frontend/src/investigations/workspace-highlight.ts`)
answers `true` for a terminal last event and `false` for an unaccounted-for
one, reading `isTerminalEventType` rather than any list of names — so Story
7.5's cancellation is covered with no change there — and
`workspace-highlight.test.ts` iterates `TERMINAL_EVENT_TYPES` over it. AC 8's
other three clauses (the reader's gesture, the dead channel, supersession) are
built and asserted.

**Re-measure:** read `STORY.md`'s AC 8 against its own "Resolved at Gate 1"
section; if the AC's wording still stands, flip
`highlightOutlivesChannelEnd`'s return and run
`pnpm e2e overview-investigation-highlight.spec.ts` — the headline journey
failing is the measurement, not a flake.

**Decided 2026-11-28 at Story 7.4's Gate 2: the clause is struck.** The
Product Owner took the one-line decision between the AC and the Gate-1 record
in favour of the shipped behaviour — `STORY.md`'s AC 8 carries the dated
strike in place, matching `highlightOutlivesChannelEnd`'s own unchanged code.
No further re-measure is owed; this entry is closed.

## A THIRTEENTH entry for the standing screen-reader item — the highlight's Gate-1 premise is FALSE: no surface in this product names the peers in text

**Added 2026-11-26 by Task 7.4.4, and it is a falsification rather than a
deferral.** Story 7.4's Gate 1 decided that the graph highlight is **announced
to nobody** — no new live region, no extension of the existing
selection-announcement region — and recorded one explicit condition on that
decision: _"This is only honest if the peer-comparison step's own result
already names its peers in text on the security page — confirm this is true of
Story 7.2's shipped result surface before relying on it."_ Task 7.4.4's own
`Done when 8` required the confirmation to be taken rather than assumed.

**It was taken, against the shipped claim text, and the premise does not
hold.** `compare_securities`' own `Finding.claim` —
`toCompareSecuritiesFinding` in `apps/backend/src/tool-compare-securities.ts` —
is built as:

```
`${formatSignedPoints(reading.excessPoints)} against ` +
  `${reading.referenceSymbol} over ` +
  `${String(reading.spanMinutes)} min — ` +
  `${percentileOrdinal(reading)} of ` +
  formatCount(reading.sampleCount)
```

which renders, verbatim from this epic's own workshop fixture,
`−3.10 pts against XLK over 5 min — 92nd of 3,180`. That names **one** ticker
and it is the **sector benchmark ETF**, by a deliberate Gate-1 decision of
Story 7.3's own (_"The benchmark is NAMED, and it is the one ticker a claim
carries"_, that function's docblock, which also records that the investigated
ticker is omitted because the route and the identity block already carry it).
It names **no peer security at all** — and it cannot, because the comparison it
describes is subject-against-benchmark rather than subject-against-peers.

**And `get_related_securities` reaches no result surface whatever.** It is not
a checklist step: the orchestrator calls it after `compare_securities`'
`STEP_COMPLETED` (`workspace-command-pipeline.ts`' `afterTool`), and its answer
becomes a `WORKSPACE_COMMAND` and nothing else — no `TOOL_CALL_COMPLETED`, no
`Finding`, no row, no claim. The security page's own `Connected securities`
region is still a `RegionPlaceholder`, owned by _"the first story that reads
one security's own strongest relationships"_. So the complete inventory of what
any surface says in text about the peer set is `/`'s topology structural
sentence, read on demand through the canvas's `aria-labelledby`:

```
 Highlighting NVDA and the 61 related securities it is joined to — sector
 peers and correlated securities. Every other equity is drawn quieter.
```

A **subject**, a **count** and the **kinds**. No ticker.

**What that means, stated without softening.** The capability _which securities
are the peers_ is reachable **by eye only**, from the drawn canvas, on one
route. A listener can learn that 61 securities were pointed at and cannot learn
which. Gate 1's no-announcement decision is still the right one for the reasons
it gives — the existing `role="status"` region has exactly one subject, and a
61-ticker sentence spoken unprompted would be a wall — but the **fallback it
rested on does not exist**, so the net position today is a visual encoding with
no textual equivalent anywhere.

**Deliberately not repaired here, and the reason is the task brief's own.** The
cheap repair is on the **security page**, where the peers belong beside the
comparison that produced them — either `Connected securities`' own region or a
clause on the peer-comparison claim — and that is a surface this task does not
own and a decision this task may not take (Gate 1 settled the announcement
question and reopening it is the Product Owner's call, not a developer's).
Inventing an announcement on `/` instead would put 61 tickers in a region whose
whole design is one subject, which is the alternative Gate 1 already weighed and
refused.

**Not mechanisable as a check.** What a listener can learn from a surface is the
standing item's own condition, and the specific gap here is an **absence of a
string** rather than a property of one — nothing can grep for a fact no file
states. What _is_ mechanical and is already green: that the structural sentence
carries the subject, the count and the kinds, and that nothing speaks
unprompted (`MarketTopology.test.tsx`, _"speaks nothing — the fact is in the
structural sentence, read on demand"_).

**Re-measure:** read `toCompareSecuritiesFinding`'s claim construction and ask
whether any peer ticker appears in it; then grep the frontend for a surface that
renders `RelatedSecuritiesAnswer`'s `related` rows as text. Both answers are
`no` on this date.

**Owner: the Product Owner**, as a one-line scope decision for the first story
that touches `Connected securities` — whether the peer set gets a textual home
on the security page, which would also discharge this entry. The listening pass
itself remains **a person with a screen reader, before Epic 11 hands this
surface to an agent**, the same owner and condition every entry in this section
carries.

**Amended 2026-12-07 (Task 7.7.2, at Epic 7's close) — the owner above is
sharpened from a scope decision into a NAMED REGION with a condition, and two
facts were checked rather than assumed.** Epic 7's Gate 1 ratified both this
entry and its sibling (the 390 illegibility) as measured limitations rather than
defects to fix, and asked this task to name an owner for the one repair that
would actually discharge them: **giving the peer set a textual home.**

**It is `Connected securities`, on `/securities/:symbol`, and the condition is
_the first story that fills that region_.** Not Epic 8 by number, and not the
Product Owner's scope decision alone — the region is the only surface in this
product whose stated subject already _is_ the answer: its `filledBy` sentence
reads _"Which securities move with this one, and the evidence for saying so."_
(`SecurityExplorer.tsx`), which is a description of
`get_related_securities`' own output with the word _evidence_ in it. A clause on
the peer-comparison claim is the cheaper alternative and the worse one, because
a claim names one benchmark by design (`toCompareSecuritiesFinding`'s own
decision) and a 61-ticker clause on it would be the `/` announcement Gate 1
already refused, moved one route over.

**Fact 1, checked: the data a textual home needs now exists, and it did not when
that placeholder's condition was written.** `RelatedSecuritiesReading` carries
each related security **with its own edge kinds**, per row — not a count and not
a set-level summary — so a region drawing one row per peer with its relation
named needs no new backend read. What it needs is a surface.

**Fact 2, checked, and it is why the placeholder's own wording is still
correct.** That region's stated condition is _the first reader that asks for one
node's edges without reading the whole generation_ (`0018` §7's own index
trigger, which is why there is deliberately no index on `security_high_id`).
**It has NOT fired.** `related-securities.ts` reads the whole nightly generation
through `generationAsOf(asOf)` and then walks it in memory — so Epic 7 built the
adjacent capability without firing that trigger, and the index is still
correctly absent. Do not read "the data exists" as "the read exists": a region
rendering this per page load, rather than once per investigation, is the thing
that fires it.

## The highlight's de-emphasis is illegible at 390, and the note is the only thing that says anything there

**Added 2026-11-26 by Task 7.4.4**, from the large-highlight probe that task's
own `Done when 7` required — and it is a finding a person made by looking,
which nothing mechanical in this repository can see.

**What was looked at.** `pnpm probe --story components-markettopology--highlighted-peers`
at 1440/1024/768/390, against the real recorded 518-security universe with the
real measured band distribution, driving the real Technology-equity command:
`NVDA` plus `XLK` plus 72 sector-mates — **73 peers, 74 drawn nodes, ~14% of
the graph**, which is the upper half of the 10–18% band Story 7.4's Gate 1
predicted for this case.

**The verdict, by width.** At **1440 and 1024** the Technology cluster is
visibly solid against ten receded ones; the separation is unambiguous and
nothing changed hue. At **768** it still reads, with less margin. At **390 it
does not read at all**: at that fit scale each node is a ~3 px disc inside an
amber `elevated`/`high` ring that the de-emphasis correctly does not touch,
sector labels are already suppressed (Story 6.6's threshold), and the whole
difference between quiet and full is the lightness of ink on a disc smaller
than the ring around it. A person could not tell which cluster was Technology
from the 390 screenshot, nor that any cut had been made.

**A second, smaller finding from the same sitting, true at every width.** 73
nodes at full strength in one cluster read as _this sector is the subject_
rather than as _these are this security's peers_ — a reader cannot find
`NVDA`, which is drawn as an ordinary member of its own highlighted set by
Gate 1's own decision (a selection disc or a sixth mark would both lie about
what the reader did). That is the encoding working as designed; it is recorded
because the feature's name invites the other reading.

**Not repaired, and the reason is scope rather than cost.** The obvious move
is the one this surface has made twice — suppress the layer below the
fit-scale threshold, as Story 6.6 does for sector labels and Story 6.5 for the
correlation mesh — which at 390 would leave the note alone to carry the fact.
It is a **design** decision about whether a reader is better served by a
picture that changes illegibly or by one that does not change, and Task 7.4.4
did not own it. What is certain either way is that the note is correct and
legible at 390 (two wrapped lines, measured: `notes` 372×42, and 372×92 with
a filter clause beside it).

**Not mechanisable as a check.** _Does a reader see the peers_ is the fourth
design test, and the one instrument is a person in front of the screen —
`TOPOLOGY.md` §11.2 carries the full account and the screenshots' own figures.
Nothing below `pnpm e2e` can reach the canvas at all, and a browser spec can
read the note and not the ink.

**Re-measure:** `pnpm probe --story components-markettopology--highlighted-peers`
with a Storybook running, and look at `.probe/390x780.png`. If a later story
suppresses the de-emphasis below `TOPOLOGY_SECTOR_LABEL_MIN_SCALE`, this entry
is discharged by that change.

**Owner: the Product Owner**, as a design decision at Story 7.4's close or the
first story that revisits this canvas's small-viewport behaviour — the same
owner the two earlier fit-scale suppressions were settled by.

**Updated 2026-11-27, at Phase 3's own tester verification — the 1440/1024/768
verdict is confirmed, and on a real scored store it reads MORE clearly than
the Storybook sitting above, not less.** Driven against a real local pair (a
populated store with 106 `high`/16 `extreme` bands and 1,860 retained
correlation edges) rather than the recorded Storybook fixture: every
non-Technology body visibly steps from mid-grey to pale while the Technology
cluster keeps its ink, and the undimmed amber anomaly rings sit on top of the
now-pale bodies rather than muddying them against a background that was
already closer to full strength — comparison screenshots taken and described
in that task's own report. The **390 verdict is unaffected and, if anything,
sharper on the real route**: with the correlation mesh drawn (suppressed in
the Storybook story this entry's own probe used) and the idle readout plate
occupying the bottom of the frame, the real picture at 390 with both a filter
and a highlight active is a legible band of roughly 85 px between two fixed
overlays, narrower than either sitting alone suggested. The fourth-design-test
verdict above is unchanged by either reading.

## `overview-market-topology-live-mark.spec.ts` fails about one run in five, on `main`, and the `e2e` required check is where that lands

**Measured 2026-11-26 by Task 7.4.4**, which met it twice in two full-suite
runs and then took the control this repository's own rule asks for rather
than attributing it to the branch.

**The figures, interleaved on one settled machine.** The spec was run
`--repeat-each=12` on the task's branch and then, with `apps/frontend/src`
checked out from `main` and nothing else changed, twelve more times:

| Tree       | Failures | Rate |
| ---------- | -------- | ---- |
| the branch | 3 / 12   | 25%  |
| `main`     | 2 / 12   | 17%  |

Those are one distribution — the Wilson 95% intervals (8.9–53% and 4.7–41%)
overlap almost entirely — so **the flake is pre-existing and nothing on the
branch caused it**. The first reading that prompted this was 2 failures of 8
on the branch at a load average of 21 against 0 of 8 on `main` at 17, which is
exactly the misleading pair `CLAUDE.md`'s own _before attributing a flake to a
branch_ passage warns about: two draws from one distribution, read as a
regression, at an n that cannot separate them.

**Which assertion, and why it is load-shaped.** The failing expectation is the
last one — `expect(await settledCanvasImage(page)).toBe(atRest)`, _the loop
stops on its own and the canvas returns to exactly the pre-burst picture_.
`settledCanvasImage` polls for two consecutive identical reads, so a decay
loop that stalls can settle on a **partially faded** frame and compare it
against a baseline it will never equal. The 600 ms wait before it is measured
against a 900 ms `--motion-duration-decay` plus however long the frame loop
actually took, which is the quantity under contention.

**Not repaired here, deliberately.** This task changed nothing the spec
exercises — it sets no highlight, and `topologyHighlightDrawsAnything(null, …)`
returns on its first line so the drawn partition is byte-identical — and
repairing a flaky assertion in somebody else's spec on the way past is the
kind of unreviewed change this repository's own rules are against. What it
needs is the wait replaced by a poll with a real deadline, or the comparison
tolerant of the last frame of a decay.

**Re-measure:** `pnpm e2e overview-market-topology-live-mark.spec.ts -g "a live burst produces one decaying" --repeat-each=12`,
with the load average read **before** the run. Count failures per execution
and state the worker count — the rate is a property of both.

**Met again 2026-12-09, on a PR that does not touch this spec or anything it
exercises.** Epic 8's Task 8.1.1 (PR #745) — a new `/investigations` route and
a widened SSE decoder arm, confirmed by `gh pr diff --name-only` to touch
`apps/frontend/src/App.tsx`, `apps/frontend/src/investigations/`,
`apps/frontend/src/routes/paths.ts`/`InvestigationWorkspace.tsx`/`InvestigationRun.tsx`
and one `e2e/specs/market-clock.spec.ts` fix for an unrelated, genuine
regression that PR's own first CI attempt found — hit this spec's same
failing assertion (`a live burst produces one decaying graph-level mark, and
the loop is proved running rather than assumed`) on its second CI attempt, job
duration 14m52s (10:45:47–11:00:39 UTC), inside the contended band this entry
already measures. Re-triggered by pushing this very amendment, per the
established mechanism (`gh run rerun --failed` refused by this session's
permission settings). No repair attempted here for the same reason Task
7.4.4 declined one — fixing a flaky assertion in an unrelated spec on the way
past is the unreviewed change this repository's rules are against.

**Owner: the next story that touches this spec or the live-mark loop**, and
until then every full `pnpm e2e` run has roughly a one-in-five chance of a red
`e2e` check that is nobody's defect. That is work owed under this project's
own _pipeline jobs never go red_ rule, which is why it is written down rather
than left as a thing people re-run.

**A further occurrence, 2026-12-28 (Task 8.6.5), recorded here rather than
left to the sibling entry.** Task 8.6.1's own full local `pnpm e2e` (`6 failed
· 18 skipped · 366 passed (12.1m)`, begun at load **41.79**) failed
`overview-market-topology-live-mark.spec.ts:70` alongside the burst spec and
two degraded-grid widths; all six passed scoped at **one worker** with the
machine still at **29.33**. The one-in-five rate this entry measures is a
**four-worker** rate — Task 7.4.4's own figures were taken at the default
worker count — and the 0% this epic keeps seeing at one worker is consistent
with it rather than a correction to it. The pooled argument now lives at _a
reproducible CONCURRENCY sensitivity, not a load one_ at the foot of this
file; this entry's own n = 12 interleaved characterisation is still the only
real rate measurement either spec has.

## A zero-peers subject (`QQQ`, `DIA`, `IWM`) gets no sentence anywhere, and the wire gives the browser nothing to write one from

**Added 2026-11-27 by Story 7.4's Phase 3**, which found it on the tester's own
exploratory pass and then decided **not** to repair it, because every repair
available in the browser today is a guess dressed as an answer.

**What a reader meets.** Press `Investigate` on `/securities/QQQ` and the
investigation runs correctly, all six steps, and **no `WORKSPACE_COMMAND` is
emitted** — verified on the wire. That is right: `QQQ`, `DIA` and `IWM` carry no
membership edge of any kind (`buildTopologyGraph` refuses to invent one — there
is no stored constituent list for the first two, and `IWM` is disjoint from the
S&P 500 by construction), so `get_related_securities` answers an empty `related`
list and `scripted-agent-provider.ts` turns that into no command rather than an
empty highlight. What is **not** right is that nothing says so: `/`'s topology
shows no note (correctly — there is no command), and the security page says
nothing either, because `subjectUntracked` is `false` for all three. They are
genuinely tracked; they simply have no _related securities_ answer under this
tool's definition. Task 7.4.4 gave the **untracked** subject a real sentence
(`UNTRACKED_SUBJECT_SENTENCE`) for exactly this reason, and this is the sibling
state it did not cover.

**Why it was not fixed, which is the part worth keeping.** The absence is
**silence on the wire**, and three distinct causes produce the identical
observable:

- an untracked subject (`related-securities.ts`' `untrackedRefusal`);
- a tracked subject with no related securities (this entry);
- a **producer that threw** — `propose` reaches a real database read, and Story
  7.4's own review made that failure local and silent on purpose, so the rest of
  the investigation survives it.

On top of that, _no command yet_ and _no command ever_ are also one observable
until the run reaches a terminal event, and even then the throw case is
indistinguishable from this one. So there is no signal in the decoded stream a
sentence could be conditioned on. `investigation-checklist-state.ts` holds
nothing for a `WORKSPACE_COMMAND` by decision, and adding a _no command arrived_
flag there would be a claim about a cause the wire never stated.

**And the one browser-side alternative is a second home for the tool's own
answer — which is the real reason this is recorded rather than shipped, not
the one this entry first gave.** The security page does hold the universe
(`use-securities.ts`), so `buildTopologyGraph` plus a re-implementation of
`neighboursOf` would answer the **curated** half directly. **Corrected
2026-11-27, at Phase 3's own review: for `QQQ`/`DIA`/`IWM` specifically, a
browser-side curated-graph check would NOT be wrong about the measured half**
— the nightly correlation pass's population is `equityTickers()`
(`return-correlation-store.ts`'s own documented population, confirmed by a
database test asserting no sector ETF or proxy is in it), so a market proxy
can never carry a `return_correlation` edge, and "this security has no
related securities" would be sound for these three symbols without reading
the nightly table at all. The objection that holds is a different one:
re-implementing `neighboursOf` in the browser is a second home for a fact the
tool already answers, it buys one sentence for exactly three symbols, and it
leaves the real three-cause taxonomy (untracked / zero-peers / a thrown
producer) untouched — a reader of `PSKY` or a reader whose investigation's
producer threw still gets silence either way. That is the reason to defer,
not a false claim about data the browser has not read.

**The clean repair is a wire change, and it belongs to a story rather than a
sweep.** Either the `WORKSPACE_COMMAND` event gains a **refused/absent arm**
carrying the reason (`untracked`, `no-relations`, `unavailable`) — which is also
what would let the three causes above be told apart at last — or
`compare_securities`' own step gains a published field for it. Both are new wire
shape with a decoder, a permission question and an `invariants` entry behind
them, which is more than a Phase 3 fix.

**Re-measure:** `POST /investigations {"symbol":"QQQ"}` then
`GET /investigations/<id>/events?from=0` and read the body — no
`WORKSPACE_COMMAND` frame, and nothing in any other frame naming the reason.
Then open `/securities/QQQ`, press `Investigate`, and read the panel: no
sentence. Discharged by the first event arm that states why no command was
produced.

**Re-owned 2026-11-30 at Story 7.5's own Gate 1, which took the taxonomy
question and declined this one.** Story 7.5 built the equivalent
"honest absence vs. real failure" distinction for tools (`STEP_FAILED`
vs. a `refused`/`inapplicable` outcome) but deliberately did not extend
it to the `WORKSPACE_COMMAND` producer path — taking it would have been
a third new wire shape in one story (`STEP_FAILED` and
`INVESTIGATION_CANCELLED` are the other two), and the Product Owner
judged that too much for one story's time budget. **Owner: the first
surface that is supposed to tell a reader why no highlight was
placed** — a condition rather than a story number, matching
`workspace-highlight.ts`'s own reversal trigger for the sibling "a
command was refused" case. Epic 8's evidence workspace is the likely
home.

**Arrived a THIRD time, 2026-12-28 (Task 8.6.5), and Epic 8's evidence
workspace shipped without acting — so the "likely home" guess above went the
way Story 6.9 found two other entries' guesses going.** The same shape is now
reachable one grain down: a subject with **no industry group at all** — the
fifteen landmarks, `industry: null` — gets an `inapplicable` industry-breadth
step, which mints **no finding**, so the synthesiser has one source instead of
two and composes **nothing**, and `/investigations/:id` draws **no synthesis
block and no sentence saying why**. A reader investigating `XLK` meets a panel
that simply has no composed claim in it, exactly as a reader investigating
`QQQ` meets a graph with no highlight and no explanation.

**Three occurrences, one shape, three producers** — a `WORKSPACE_COMMAND` that
was never emitted (Story 7.4), a tool outcome that explains nothing about a
missing command (Story 7.5), and now a composition that did not happen. **What
they share is that the absence is a decision the server took and the wire
carries no record of.**

**Re-owned, and the condition is widened rather than re-pointed at another
story's name.** Story 6.9 found two entries that had each named a later story
as the likely fixer, all of which shipped without acting; naming _Epic 8's
evidence workspace_ was the same mistake and it has now been made. **Owner: the
first wire event in this product that states why something was NOT produced** —
any of the three paths, because one arm would serve all three and none of them
can be repaired without it. Until then every one of the three is a silence the
browser cannot distinguish from a success.

## No performance figure exists anywhere in Story 7.4, and two of its tasks added a per-live-batch cost to the one region with a published 60 FPS figure

**Added 2026-11-27, at Phase 3's own technical-analyst review.** Checked every
task completion record in the story: the only `ms` figures any of them cite are
_quotations_ of Story 7.2's own p50 32.0 ms (used to argue the AC 8 lifetime
decision), never a measurement of anything Story 7.4 itself built. No
`docs/GAPS.md` entry and no task record states a frame-time or render-count
figure for this story's own work.

**What is unmeasured, specifically, rather than hypothetically.** Task 7.4.2's
`setBands` → `renarrow` → `regroupAnomalyTreatments` path now calls
`topologyHighlightDrawsAnything`, a 516-node walk; Task 7.4.4's
`applyAnomalyBands` → `writeTopologyFilterNote` → `filterAccount` →
`topologyHighlightCut` path walks the universe a second time on the same
path. Both run at the live feed's own measured cadence (6.8–16.1 batches a
minute), on the one region whose 60 FPS / 16.7 ms median figure (Story 6.7)
was taken before either of them existed.

**Why this is a gap rather than a defect, stated so the next reader does not
over-react to it.** Both new walks are gated on a highlight being in force:
`topologyHighlightDrawsAnything` returns on its first line for
`highlighted === null`, and `filterAccount` short-circuits at the same
condition — so the added cost is **exactly zero** in the state every gated
machine and every reader-before-pressing-Investigate is permanently in. The
unmeasured case is specifically _a highlight in force while the live feed is
also running_, which needs a real backend, a real investigation, and a live
market socket all at once — nothing in this story's own test infrastructure
combines all three.

**Re-measure:** `scripts/topology-instrument.mjs`'s `--live` route-level arm
(Story 6.7's own instrument, built for exactly this kind of claim), with a
`WorkspaceCommand` applied via a real or scripted investigation press before
the measurement window starts, against both the software-rendered regression
floor and a real GPU, read against the 16.7 ms median this region's own
exit criterion was verdicted on.

**Owner: not yet named.** This is Epic 7's own addition to Epic 14's standing
performance-validation backlog, not a defect any shipped task owns; the next
story that touches this region's render path, or Epic 14 itself, is the
natural fixer.

---

## Cancellation is unreachable through the HTTP route on every store this product has, and the figure says why

**Added 2026-11-30 (Task 7.5.2), with a measurement rather than a suspicion.**
`AgentProvider.cancel()` has a real body since this task: a `Stop` press halts
the orchestrator before its next queued step starts. **Nothing that goes
through `POST /investigations/:id/cancel` has ever halted anything**, on the
one machine that can run the real pipeline.

**Measured against the running local pair.** `POST /investigations` returned at
**24.9 ms**; the cancel request for that run's own id was answered at
**28.3 ms** — by which time all six steps had been started and the run reached
`INVESTIGATION_COMPLETED`. Repeated over five consecutive symbols (`NVDA`,
`AMD`, `AAPL`, `MSFT`, `TSLA`): **5 of 5** answered `202 · running` and **5 of
5** completed, with `6` `STEP_STARTED` frames each and no
`INVESTIGATION_CANCELLED` anywhere.

**The shape behind it is Story 7.2's own record rather than a surprise.**
`calculate_rolling_correlation` is the only step that reads `market_bars`, so
steps 1–5 complete inside the POST's own round trip and the cancel always lands
during step 6 — where there is no next iteration for the check to stop.

**This is Gate 1's own recorded decision arriving with a number, not a new
finding.** Story 7.5's Gate 1 settled: ship the correct mechanism, verify it at
the unit level with a promise-gated fake tool through the real orchestrator,
and record the observability gap rather than build a production-only per-step
delay to manufacture a window. Eight orchestrator-level tests and five
`app.inject()` route tests cover the mechanism; what no machine has produced is
a cancellation through a browser press.

**A second, narrower unreachability, found by a failing test rather than by
reading.** `notRunStepCount === tools.length` — a run where no step started at
all — has **no producer anywhere**. `runInvestigation` is an `async` function
whose body runs synchronously to its first `await`, and that `await` is
`tool.run(...)` for step **one**, two frames down inside `runSteps`; so by the
time control returns to any caller that could press `Stop`, step 1 has already
been minted, announced and entered. The only earlier instant is before the
investigation exists, and `requestCancel` deliberately ignores an id the store
does not hold. The orchestrator's test asserts the earliest **reachable** press
(step 1 completes, the rest stay `queued`) and names the unreachable one.

**Re-measure:** start a run and cancel it from one process against a running
pair —
`node -e` with two `fetch`es and the event stream read afterwards — and read
which terminal event the stream carries. The condition that makes this stop
being a gap is **a pipeline step that takes longer than a press**: Epic 10's
model-driven runs are the first thing that will.

**Owner: Epic 10**, which is where a run first takes long enough for a reader
to stop it. Story 7.7's own rehearsal row is where a person first watches the
control at all.

---

## A FOURTEENTH entry for the standing screen-reader item — the mechanism is unchanged and every string it speaks for a stopped or partly-failed run is new

**Added 2026-11-30 by Task 7.5.3.** The thirteenth is Story 7.4's own
(`get_related_securities` names no peer anywhere in text); this one is about the
region that announces an investigation's end.

**The mechanism is untouched, which is the whole of what can be claimed.** The
same persistent, visually-hidden `role="status"` paragraph
`InvestigationChecklist` has rendered since Task 7.1.4 — first in the tree,
never removed — and the same single writer, `use-investigation.ts`'s
`liveRegionText`, writing **once** per terminal event. No new region, no second
live region, no per-step announcement (six steps failing independently inside
one ~32 ms run would queue six polite writes no listener could parse, which is
Task 7.3.3's own transcript-into-summary argument arriving at a failure rather
than at a finding).

**What is new is every string a non-ordinary run now speaks.** Before this
task, a terminal run spoke a confidence count and nothing else, whatever had
happened to it — a run a reader stopped after three of six steps and a run that
completed all six spoke the identical sentence. They now differ:

```
Stopped after 3 of 6 steps. 2 findings supported, 1 possible
5 of 6 steps completed, 1 failed. 4 findings supported
None of the 6 steps could answer.
The investigation failed after 4 of 6 steps.
```

**Three things only a listener can answer, and all three were reasoned.**

**Whether a two-sentence polite write is heard as two facts or as one run-on.**
The outcome sentence and the finding count are one write, separated by a full
stop — chosen because two writes would race each other inside one frame, which
is the defect this region was repaired for in the first place. Whether a reader
pauses at that stop, or runs `…of 6 steps. 2 findings supported` together into
something a listener parses as one clause, is a property of a specific reader on
a specific platform.

**Whether the region is spoken AT ALL when it has been empty for the whole
run.** A sub-160 ms run never writes the "running" sentence (the latch never
fires), so for the ordinary case this region goes from empty to its terminal
sentence in one step — which is entry six's own unanswered question (_does a
`role="status"` region that is EMPTY on mount and later filled get spoken, or
does a reader that took its initial snapshot treat the fill as a first
render?_), arriving here with a different string in it.

**And whether a polite update written ~30 ms after the reader's own keystroke
queues behind the "running" sentence or replaces it.** This is the same
unanswerable this list has carried eleven times over, from Task 2.12.6 onward,
and it is sharper here than anywhere except the topology's key-repeat case: on a
run that DOES cross the 160 ms floor, the "running" sentence and the terminal
one can land within a single step of each other. **Stated, not defended**: there
is no mechanism in a DOM, a timing or an agent that answers it, and nothing in
this task tried to.

**Not mechanisable as a check.** What _is_ mechanical is already done and is not
what is missing: `use-investigation.test.ts` asserts the exact text content (not
a DOM snapshot) at every terminal shape, including the counted-noun agreement at
one and two, and `run-outcome.test.ts` holds the agreement over every
shape at denominators of 1 through 6. None of that is evidence that a person
hears any of it.

**Re-measure:** a person with a screen reader on `/securities/NVDA`, pressing
`Investigate` to completion and listening to the terminal sentence — and then
the partly-failed one, **which IS producible on an ordinary developer machine
and was, on 2026-11-30, by this task's own review**. The draft of this entry
said the other sentences _cannot be produced on any machine this product has_;
that is true of a **store** and false of a **machine**, and the difference is
the whole of this paragraph. A zero-bar store makes every tool **refuse**,
which is an outcome rather than a throw — but `calculate_rolling_correlation`
is the one step that reads a database, its `await tool.run(…)` sits inside
`scripted-agent-provider.ts`' per-step `try`, and an unreachable database
**rejects**. Measured: a second backend started beside the dev pair with
`PORT=3099 DATABASE_PORT=5499 node apps/backend/dist/index.js`, one
`POST /investigations` for `NVDA`, and the stream answered **6
`STEP_STARTED`, 5 `STEP_COMPLETED`, 1 `STEP_FAILED`,
`INVESTIGATION_COMPLETED`** — which is `5 of 6 steps completed, 1 failed.`
exactly, against the same run with the database up answering 6 and 6. So that
sentence is **listenable today**, with no code change and nothing stubbed.

The other three still are not: `None of the 6 steps could answer.` needs all
six to throw where only one reads a database, and both cancelled arms and the
orchestrator-`failed` arm wait on the condition the entry above names —
**a pipeline step that takes longer than a press**, which is Epic 10's
model-driven runs.

**Owner: a person with a screen reader, before Epic 11 hands this surface to an
agent** — the same owner and the same condition every entry in this section has
carried since the first one.

## A tool that never resolves no longer sticks an investigation, but nothing in the backend bounds a QUERY — there is no `statement_timeout` or `query_timeout` anywhere, and the orchestrator's own deadline is the only thing standing there

**Added 2026-11-30 at Story 7.5's Gate 1 shaping, recorded rather than
fixed per that story's own stated scope** (`STORY.md`'s AC 1: "a
reader's action, not a timeout").

**Repaired in part and reworded 2026-12-05 (Task 7.7.1).** The stuck-forever
half is **closed**: `scripted-agent-provider.ts` now races every
`await tool.run(...)` against a per-step deadline (`STEP_DEADLINE_MS`,
30 s — derived from two measured bounds, a 16.16 s floor from Task
3.7.6's migration-lock rehearsal and a 240 s ceiling from the SSE
transport's own ingress idle timeout, neither of them argued), and a
tool that never settles is converted into the `STEP_FAILED` row the
product already draws, with its own new `StepFailureReason` word
(`tool-timed-out`). The run then reaches `INVESTIGATION_COMPLETED`, the
entry becomes evictable, and the next press for that symbol starts a
fresh investigation. Proved by a controllable fake tool whose promise
never settles, run through the real orchestrator
(`scripted-agent-provider.test.ts`, "a tool that never resolves fails
only its own step, with its own honest reason") — and the assertion
goes red, by timing out, with the deadline removed.

**What is NOT closed, and is the subject of this entry as it now stands.**
There is still **no query-level timeout anywhere in this backend**:
`database.ts` sets `connectionTimeoutMillis`, which bounds _acquiring_ a
connection and not running a query, and neither `statement_timeout` nor
`query_timeout` is configured on the pool, on a connection, or in any
migration. So a hung read is **abandoned rather than cancelled** — the
orchestrator stops waiting, the step fails honestly, and the query goes
on holding a pool connection and whatever locks it took until the server
decides otherwise. At the pool's own size that is a resource this process
cannot reclaim on demand, and the deadline makes it _invisible_ where it
used to be loud. Accepted as a named, owned standing risk at Story 7.7's
Gate 1 rather than fixed here.

**And the deadline covers the tool call only.** The workspace-command
producer loop in the same iteration (`producer.propose`, which reaches
`RelationshipsCache`'s own database read) is awaited **outside** it: a
hang there is caught by nothing and sticks the investigation in exactly
the old shape. It is one line from being covered and is deliberately not
covered here — the per-step deadline is the thin slice Gate 1 asked for,
and widening it owes a test and a second honest word for a failure that
is purely cosmetic.

The account below is the 2026-11-30 record of the defect, left standing
because the reasoning is why the repair took the shape it did.

Two real safety nets now guard against an investigation sitting
`running` forever: Task 7.2.1's original net (a thrown tool, now
narrowed by Task 7.5.1 to catch only a genuine orchestrator-level
failure — a store write, the clock, an event append) and Task 7.5.1's
own per-step `try` (a thrown tool specifically, converted to
`STEP_FAILED`). Neither catches the case where `await tool.run(...)`
simply **never settles** — a hung database connection, a vendor API
that never answers, a promise nobody rejects. That leaves the
investigation `running` forever, un-evictable at the store's 200-entry
cap (the eviction predicate explicitly never reclaims a running entry),
with `POST /investigations`' second-press idempotency handing the stuck
run back to every later press for that symbol — the identical
stuck-forever shape Task 7.2.1 was written to close, reopened through a
door neither of the two existing nets was built to watch.

**Cancellation does not help here either, by this story's own design.**
`Stop` is a reader's action: if nobody notices the run is stuck, nobody
presses it. And even a reader who does press `Stop` only sets a flag the
orchestrator's loop checks **between** steps — a step that never returns
is a step the loop is still inside, so the flag is recorded and never
read.

**Why this was recorded rather than fixed in Story 7.5**: a timeout needs
a chosen duration, and no tool in this pipeline has ever been measured
against a real vendor under real failure conditions (every one of this
epic's own figures is taken against a healthy local store or a healthy
deployed one) — picking a number then would have been invented rather
than measured, exactly the thing `CLAUDE.md`'s own "a tolerance is
measured, never argued" rule exists to prevent. **That objection is
answered rather than overruled**: the shipped figure is bounded by two
real measurements taken elsewhere in this repository rather than chosen,
and what remains unmeasured — a distribution of real hung reads — is
named in the figure's own docblock.

**Re-measure, as the claim now stands:** `grep -rn
"statement_timeout\|query_timeout" apps/backend/src` returns exactly one
line today, and it is the comment in `scripted-agent-provider.ts` that
records their absence. When it returns a line of CODE, this entry is the
one to correct. The behavioural half is mechanical and lives in
`scripted-agent-provider.test.ts` ("a tool that never resolves fails
only its own step"); remove the `withDeadline(` call at the one site
that makes it and that test times out rather than passing.

**Owner: the first `await` in an investigation's own run that reaches a
step's outcome — `TOOL_CALL_COMPLETED`/`STEP_COMPLETED`/`STEP_FAILED` —
without passing through the orchestrator's per-step deadline.** Scoped
to a step's own outcome deliberately, because the workspace-command
producer path named below already meets the wider wording ("not covered
by the deadline") on the day this is written, which would make the
trigger the identical defect this correction exists to fix — a condition
already true can never fire. Narrowed this way, it has NOT already
happened: every step's own `TOOL_CALL_COMPLETED`/`STEP_COMPLETED`/
`STEP_FAILED` today passes through `withDeadline`, with no exception.
The plausible author is a tool reached by something other than
`runSteps`' own loop — Epic 10's model-driven orchestrator, since it
decides its own call order.

**The workspace-command producer path is a separate, already-named gap,
not a trigger.** `producer.propose` is awaited outside the deadline
today, in its own `try`/`catch` that only `warn`s and `continue`s — a
hang there pins an investigation `running` in the old shape, after the
step's own outcome has already been emitted. Left unfixed here
deliberately (Gate 1 asked for the per-step slice; this path needs its
own test, not a new vocabulary word, since it never reaches
`STEP_FAILED` at all) and named here so it is not rediscovered as a
surprise. **Owner: the first story that gives this path a deadline or a
test of its own** — a condition this entry does not treat as unfired,
because it is not a trigger, it is a known residue.

Beyond both: the query-level half is owned by **the first read in this
process that must be cancellable rather than merely abandonable** — a
vendor round trip inside a tool, most plausibly, which is the one case
where abandoning the promise leaves a socket rather than a pool
connection.

## `Panel`'s `reserved` state is no longer reachable on any real route, so _a degraded region reads as one nobody has built_ is no longer provable from `/`

**Added 2026-12-02 (Task 7.6.1), as the recorded half of a decision Task 7.6.2's
own task file named and handed forward.**

Task 4.7.11 routed a finding rather than repairing it: a **degraded** region
borrowed the **deferred** region's hatch, so _a gateway that is behind_ and
_this is next year's_ were one picture. `overview-market-topology-degraded.spec.ts`
answered the nearest reachable form of that question with a pair — the degraded
topology beside `Current investigations`' `reserved` hatch as its **positive
control**, so that the difference it asserted was a difference rather than a
selector that had stopped matching.

**That control is gone, because the state is.** `/`'s three remaining
`reserved` regions were filled in order — `Market topology` (Story 6.2),
`Unusual activity` (Story 5.4) and `Current investigations` (Task 7.6.1) — and
with the last of them there are **zero** `reserved` regions anywhere in the
shipped product. The spec's positive control was retired in the same change
rather than patched around: what it still asserts is the degraded region's own
treatment in absolute terms (`solid plain`, no `Epic \d` anywhere in it, four
buttons and a named `Try again`), which is the half a single region can carry.

**Why not held at Storybook level instead.** `Panel`'s `reserved` state is
already reviewed side by side in its own stories, so the shape is not
unverified — what cannot be verified is the **comparison**, and a comparison
between two stories in a workshop is not the claim Task 4.7.11 made. The claim
is about two regions a reader meets on one screen, and that screen no longer
holds one of them.

**Re-measure:** when a region on `/` is next deferred, restore the pair — the
degraded topology's treatment against that region's hatch, at all four widths,
in `overview-market-topology-degraded.spec.ts`' own test.

**Owner: the next region deferred on this screen** — a condition rather than a
story number, and one that may never fire. Until it does, Task 4.7.11's finding
is **undischargeable** rather than discharged, which is the honest status and
the reason this entry exists at all.

## `GET /investigations` is not scoped to a visitor — every visitor sees every investigation this process holds

**Added 2026-12-02 (Task 7.6.1), the task that added the route.**

`/`'s `Current investigations` region reads `GET /investigations`, which answers
`selectCurrentInvestigations` over **the whole store** — every investigation the
backend process holds, whoever pressed `Investigate` to start it. So one
visitor's run appears on another visitor's landing page, with that run's subject
ticker and its status word.

**This is accepted rather than a decision the route can make differently.**
There is no authentication anywhere in this product — _real authentication_ is
in `CLAUDE.md`'s own out-of-scope list for V1 — so there is no identity to scope
a read to and no session to key one on. A per-browser scoping invented here
would have to be a client-supplied token the server trusts, which is scoping in
appearance only, and `InvestigationStore` is a 200-entry process-lifetime cache
with no owner field to filter on.

What follows from it is worth stating because it is a **product** consequence
rather than only a security one: the region's own denominator (`Showing 5 of 9`)
counts other visitors' runs, so two readers on one deployment see one list and
neither is told it is shared.

**Re-measure:** two browsers against one deployment, `Investigate` pressed in
one, `/` opened in the other — the row appears. Nothing mechanical guards this,
because the behaviour is correct for the route as specified.

**Owner: the first story that gives this product a real identity** — a condition
rather than a story number. Epic 12's persistence is the first place an
investigation outlives the process and therefore the first place an owner column
would have somewhere to live, but it is the identity rather than the persistence
that this needs.

## A run started after this list settled all-terminal does not appear on `/` until the next page load

**Added 2026-12-02 (Task 7.6.2), as the stated cost of Story 7.6's Gate 1
decision rather than a defect in it.**

`/`'s `Current investigations` region polls `GET /investigations` on a derived
10-second interval **only while the answer it is holding contains a `running`
row**, and stops the moment it does not. That is Gate 1's decision, taken for
`use-securities.ts`' and `use-relationships.ts`' own reason: an all-terminal list
has nothing left to wait on, so a poll over one is standing traffic per open tab
to re-learn a set of facts that cannot move.

**What it costs is one direction of freshness.** A reader with `/` open whose
list is all-terminal — which is every reader a few seconds after any run they
started, because Story 7.2 measured the whole pipeline at p50 32.0 ms — does not
see a run started afterwards **on another surface or by another visitor** until
they load the page again. The region is never wrong about what it drew; it is
simply not told about a row that did not exist when it last asked.

**AC 8's own direction is the other one and is built**: a `running` row this
region is already drawing reaching its terminal state is reflected with no
reload, which is what the poll exists for and what
`overview-investigations-live.spec.ts` proves.

**Why not a longer-lived poll, or a socket.** A poll that never terminates is
the thing three separate hooks in this application argue against by name. A
socket would couple this region to the market stream's cadence, which Gate 1
rejected explicitly — three independent shaping passes found it would make the
region silent out of hours and permanently silent on CI, because that cadence is
a fact about the market and an investigation is a fact about this process.

**Re-measure:** open `/`, wait for the region to settle with no `running` row,
`POST /investigations` for an untracked-by-any-other-spec symbol from a second
client, and watch the region for longer than the poll interval. Then reload and
see the row.

**Owner: the first producer of an investigation that is not a press on the
surface currently on screen** — Epic 10's agent, which is ADR 0050's own
amendment and Gate 1's recorded reversal trigger for this transport, stated as a
condition rather than a story number. Until something starts runs a reader did
not start, a list that is stale only about somebody else's work is a limitation
nobody can meet.

## Story 7.6's cost figures are a count on one laptop at a furnished cadence, and the poll has never crossed a real network

**Added 2026-12-02 by Task 7.6.3, as the stated bound on the figures that task
took rather than as a defect in them.** AC 7 is answered — `/`'s `Current
investigations` region costs **the same number of commits per applied batch
whether it is empty or holding five rows with the poll armed**, so its own
per-batch cost is **zero** — and the poll is **5.94 requests and 4,065 B a
minute while a `running` row is held and exactly nothing when one is not**,
one commit per answer. Four things that measurement cannot say.

**The per-batch ABSOLUTE is 2 or 3 and the two runs disagree, which is a
property of the instrument's own stated ambiguity rather than of this
region.** The first run read `[2,2,2,2]` in both conditions — Epic 4's
published figure unmoved — and a second, independent run read `[3,3,3,3]` in
both, with inter-frame gaps in the same 7–11 ms band. What moved is
`ambiguousAtClockPhase`, from **0** in both arms to **10** and **8**: the
fixture stream ticks on a 60 s interval from process start, and when its
frames land on a wall-clock second boundary a batch's commit and
`useMarketClock`'s own 1 Hz commit are indistinguishable by construction
(`CLOCK_PHASE_MS = 20`). Nothing in this repository can separate them. So the
figure this entry stands behind is the **difference between the two
conditions**, which is zero in both runs; the level is not citable without a
clock-phase-free instrument that does not exist.

**The cadence is the fixture's, not the market's.** `createFixtureStream` ticks
every 60 s and nothing this repository can run offline reproduces the market's
measured 6.8–16.1 batches a minute (`LIVE-DATA.md` §9.5/§10.2), so **n = 4
batches an arm** and every per-minute render figure on this screen stays
**derived** (2 × 6.8–16.1 = 13.6–32.2, using Epic 4's own published level
rather than either of this arm's readings). The real gateway was used anyway
rather than `page.routeWebSocket`, because Task 4.8.2 measured that a
furnished socket's narrower inter-frame gap gives the **wrong commit count** —
so the comparison is sound and the rate is arithmetic.

**The poll has only ever answered over loopback, from a process holding at most
seven investigations.** A **686-byte** answer on a deployed backend costs a
round trip rather than a hop; the browser's own 5-second `API_TIMEOUT_MS` has
never been anywhere near its floor on this path; and nothing has measured what
the route answers when the store holds hundreds of rows, where
`selectCurrentInvestigations` sorts the whole list on every ask.

**And the 4,065 B/min above is read off a FURNISHED body, 684 B rather than 686.** The arm holds one row at `running` through `route.fetch()` so the poll
is armed at all, and `running` is two bytes shorter than the `completed` the
store actually holds — both figures measured, the real route's own answer for
five completed rows being **686 B** (`content-length`, verbatim). At the same
5.94 requests a minute the deployed figure is **4,077 B/min**. Small, and
stated rather than smoothed, because it is a different quantity: one is what
the page received, the other is what the product would have sent.

**And nobody has watched any of it.** ~~`LIVE-REHEARSAL.md` carries no row for
Epic 7 at all~~ — **corrected 2026-12-02 by Task 7.6.4's sideways check: it
carries three (7.4, 7.5, 7.6), all unwatched; what Story 7.7 owns is
registering Epic 7 in `REHEARSAL_LEDGER_EPICS` so the close gate can see
them** — so these figures are a local store with
no bars in it, one machine, load 3.21–4.12 across 8 cores, and the aggregate is
~2.0 KB of `unknown` for ever.

**Re-measure:** `node scripts/overview-instrument.mjs --investigations`, whose
own arm is the instrument — four batches an arm, both conditions, every channel
proved by a plant on the page that produced the figure. Against a populated
store (`DATABASE_NAME=marketpulse` is refused with a stream, by that harness, on
purpose — build a scratch store with bars in it) or on the deployed pair, the
`bars` frame grows and the aggregate stops being `unknown`, and the commit count
is what to watch.

**Owner: the first story that gives this region a producer it does not have
today** — Epic 10's agent, which is this transport's own recorded reversal
trigger, because a list that changes without a reader pressing anything is the
first state in which the poll's interval is a product decision rather than a
cost. Until then the figure above is the whole of what a count can say.

## `Current investigations` is one height because a PERSON read twenty-two boxes, and nothing re-reads them when its CSS next moves

**Added 2026-12-02 by Task 7.6.4 at Story 7.6's close, for a criterion that
says so on its own face.** AC 5 reads _"The region holds the same height across
its own states … **This is a person's own look (`pnpm probe`, height viewports
included), verified by nothing below it.**"_ — so this entry is not a
discovered gap, it is the criterion's own stated instrument written down where
the next author will meet it.

**The figure is 259 px, and it is twenty-two readings rather than an
invariant.** Task 7.6.3 produced each content state by seeding the running
backend's own store through `POST /investigations` and read
`panel.scrollable.areaInvestigations` off `pnpm probe`'s box output: **259 px**
in the zero, one, five and truncated (`Showing 5 of 7`) states at **1440×900,
1024×900, 768×800, 390×780 and 1440×500** — twenty of twenty — and **259 px**
again at **1440×680** in the zero and five-row states, the second of the two
height pairs this screen is known to be sensitive at (`Market topology`
scrolls at 1440×500, `Unusual activity` at 1440×680). `document scrollHeight`
read **1,919 at 1440 in every state**, which is the claim the held pads exist
for: the lower page does not step. The region did not scroll in any reading —
`pnpm probe` prints `clientHeight` against `scrollHeight` only when they
differ, and it printed neither.

**Nothing mechanical holds any of it.** jsdom applies no stylesheet and
computes no layout, so every unit and component test in this repository is
blind to this figure by construction; `overview-degraded-grid.spec.ts` and
`overview-current-investigations-degraded.spec.ts` photograph this region's
**states** and compare them to each other, never its **height** against a
number. A `grid-template-rows` edit, a `composes:` target moving, a row's line
box growing by a token — the defect Task 5.6.7 produced on `Unusual activity`'s
own row, 33 px in an 18 px line box, **green on all 3,652 unit tests** — would
move the whole lower page of `/` with every check in this repository still
green.

**And the pictures do not survive, which is worth knowing before going to look
for them.** `pnpm probe` clears `.probe/` on every run, and its screenshot is
viewport-scoped while this region sits at **y ≈ 1,433** on `/` — so none of the
twenty images contained the subject at all. The box output above is the record.
A throwaway third instrument beside it scrolled the element into view and read
its own `boundingBox()`: **259 px, twenty of twenty, a third time**.

**Re-measure:**

```
pnpm probe / --viewports 1440x900,1024x900,768x800,390x780,1440x500 --within "Current investigations"
pnpm probe / --viewports 1440x680 --within "Current investigations"
```

once per content state, each state seeded through `POST /investigations` with
symbols no `e2e/specs/` file investigates, and read
`panel.scrollable.areaInvestigations`. Four states, two commands, under ten
minutes — and the figure to beat is **259**.

**Owner: the next change to `CurrentInvestigations.module.css` or to
`RankedList.module.css`'s own `.investigations` track list** — a condition
rather than a story number, because those two files are the only places a
change can move this figure, and the author of that change is the only person
who will be looking at this region at the moment the measurement matters.

## The region's zero-state sentence is honest about THIS PROCESS and reads as a claim about history

**Added 2026-12-02 by Task 7.6.4 at Story 7.6's close. Nothing is wrong with
the shipped sentence; what is unstated is the scope it is true in.**

`InvestigationStore` is a **200-entry in-memory map with process lifetime**
(`apps/backend/src/investigation-store.ts`). A deploy, a crash-loop restart or
a scale event on Azure Container Apps empties it completely, and
`GET /investigations` then answers `{"investigations":[],"total":0}` —
whereupon `/`'s `Current investigations` region draws
`NO_INVESTIGATIONS = "No investigations yet."`
(`apps/frontend/src/investigations/current-investigations.ts`).

**That sentence is correct about the only thing the product knows and wrong
about the thing a reader will take from it.** _Yet_ is a word about history: it
says nobody has started one. What is true is that **this process has no memory
of one**, and five real runs a reader watched complete half an hour ago can
have been started, drawn, and read — and the sentence still says `yet` after
the next deploy. There is no third state to draw, because a restarted process
cannot tell _nothing was ever started_ from _I have forgotten_: the distinction
needs a store that outlives it, and the honest alternative today would be a
sentence hedged about a mechanism (_"nothing since this backend started"_) that
would be noise on the 99% of loads where the two readings agree, and which this
screen's own register — short, noun-first, no connection word, no second clock
— refuses by name.

**So the sentence stays and the limitation is recorded.** It is the same shape
as `Panel`'s `reserved`-state entry two sections up: a surface that cannot be
wrong but can be read as claiming more than it knows.

**The reader-visible blast radius is wider than the sentence.** The region's
own denominator (`Showing 5 of 9`) resets with it, and the `docs/GAPS.md` entry
above — _a run started after this list settled all-terminal does not appear
until the next page load_ — compounds with it: a reader whose tab survives a
backend deploy holds a list of five rows the backend no longer has, until their
own next load replaces it with `No investigations yet.`

**Re-measure:** start an investigation, confirm the row on `/`, restart the
backend (`pnpm --filter @marketpulse/backend start`, or any deploy), reload `/`
— the sentence reads `No investigations yet.` with five completed runs having
genuinely happened.

**Owner: Epic 12's persistence** — the first point at which an investigation
outlives the process, and therefore the first point at which a store can tell
_never started_ from _not remembered_ and a different sentence can be true.
Stated as the condition rather than only the epic number: _the first store that
holds an investigation across a process restart_. (Note the neighbouring
no-auth entry above names Epic 12 too and is deliberately **not** owned by it —
that one needs an **identity** to scope a read to, which persistence alone does
not supply; this one needs only durability, which persistence is.)

**Measured incidentally 2026-12-28 by Task 8.6.5, and it is worse than "a
deploy makes that sentence true again": the deployed process went away on its
own.** That task wrote **twelve** real investigations to the deployed backend,
confirmed on the wire (`total: 12`), and read the same route **about 75 minutes
later**: `{"investigations":[],"total":0}`, with `/health` reporting an uptime
of **2,904 s** — a process that began roughly **27 minutes after** the task's
own one deliberate restart, and is not the process that served those twelve
runs. `maxReplicas` and `minReplicas` are both **1**, so this is not a second
replica answering; it is the one process having been replaced.

**Two readings, neither asserted**: the platform recycled the replica on its
own, or the deliberate restart's own rolling replacement completed later than
its `"Restart succeeded"` suggested. Either way the observable fact stands —
**five real rows a visitor could have seen disappeared with nothing on screen
ever having said they were temporary, and no deploy was involved.** So the
sentence this entry is about becomes true again at a cadence nobody controls
and nobody measures, not only at deploys. **The owner is unchanged**, and the
condition is sharper: durability has to outlive a replica replacement, not just
a release.

## `one-home-for-the-investigation-stream` does not catch a second caller of `streamInvestigationEvents` — only a second transport

**Found 2026-12-10 by Task 8.1.2's own independent review, and confirmed
twice over** — once by the task's own implementer testing a claim its own
task file had made, once by the reviewer re-running the identical
experiment and reading the check's source first. Both produced the
identical verbatim output.

Task 8.1.1's own amendment to `TASK-02-the-replay-hook-and-the-six-claims.md`
had asserted that `one-home-for-the-investigation-stream`
(`scripts/check-invariants.mjs`) would refuse a page holding two
subscriptions to the investigation SSE stream — a claim never tested
before being written down. It is false. The check greps two literal
strings, `"/events?from="` and `".getReader()"`, and insists each appears
in exactly one shipped file — a guard against a second **transport
implementation** re-deriving the SSE framing, never against a second
**caller** of the already-exported `streamInvestigationEvents` function.
Proved by construction rather than by reading alone:
`apps/frontend/src/investigations/use-investigation.ts` is already a
second caller of that function today (the first being
`use-investigation-replay.ts`), and `pnpm invariants` is green on it.
Reproduced directly: a second shipped file **calling** the function left
`106 invariants hold.` unchanged; a second file **spelling both
literals** (re-implementing the transport) went red, naming exactly that
file.

**So the one-subscription-per-page property `/investigations/:id` relies
on — that `useInvestigationReplay` is this page's only caller, satisfying
invariant 2's and the frontend's own feature-module boundary rule about
one subscription owning the state that interprets it — is covered by
nothing mechanical today.** The only thing standing between a future
author adding a second hook that also calls `streamInvestigationEvents`
on this page and a silent double subscription is a unit test on
`use-investigation-replay.ts` itself, which proves that ONE hook's own
discipline and nothing about a second one appearing beside it.

**Re-measure:** read `scripts/check-invariants.mjs`'s
`one-home-for-the-investigation-stream` entry, then add a second call site
of `streamInvestigationEvents` anywhere reachable and confirm
`pnpm invariants` stays green — it will.

**Owner: the first story that adds a second hook or component reading the
investigation event stream** — a condition rather than a story number,
since Epic 8's own later stories (8.4's keyboard model, 8.5's chart
linking) are the most likely to reach for this stream a second time.
Whether the repair is a widened invariant (grepping for every call site of
`streamInvestigationEvents` and capping it at one per page/route) or
accepted as a convention held only by review is that story's own call.

## A FIFTEENTH entry for the standing screen-reader item — a focus-recovery sentence and a replay's own live region, neither heard by a real listener

**Added 2026-12-14 by Story 8.1's own Phase 3 close.** The new
`/investigations/:id` route adds two things a screen-reader user meets
that no person using one has ever heard: a programmatic focus target
(`<p tabIndex={-1}>` carrying the failure sentence) that a keyboard
reader is moved to when an outstanding attach resolves into a failure
while they were standing on the panel that held the stop — built and
proved at the unit level and in a real, sighted browser (`document.activeElement`
read directly, before and after), never by a person listening to what
actually gets announced when focus moves there; and the page's own
single live region, inherited from `InvestigationChecklist` but fed a
different sentence builder (`announcementFor` in
`use-investigation-replay.ts`) than the security page's own hook
produces, which could in principle read differently to a listener even
though both land in the identical DOM element.

**Nothing here is a defect a mechanical check could find.** The focus
move is asserted by reading `document.activeElement`, which proves
WHERE focus goes, never WHAT a screen reader says when it arrives
there — the same unanswerable shape every one of the fourteen entries
above this one already carries, arriving on a fifteenth surface rather
than a new question.

**Re-measure:** with a real screen reader running, open
`/investigations/<a made-up id>` with the network throttled enough that
the attach genuinely takes longer than 160 ms, tab into the panel
during the cover, and let it resolve to the failure sentence — listen
for whether the reader announces the sentence the focus move lands on,
and whether it reads as a sensible recovery or as a confusing jump.

**Owner: the same person with the same screen reader**, before Epic 11
hands any of this surface to an agent.

## A SIXTEENTH entry for the standing screen-reader item — the evidence disclosure's toggle, caption and `<dl>` structure

**Added 2026-12-15 by Story 8.2's own Phase 3 close.** `/investigations/:id`
now has, on each finding row, a chevron toggle with a built `aria-label`
("Show evidence for …"), and — inside the disclosed panel — a
visually-hidden caption per evidence item and a `<dl>` of label/value
pairs with fields that are present or genuinely absent rather than
dashed. All three are proved structurally (`aria-expanded`, `aria-controls`,
the caption's text content, the `<dl>`'s children) and by `expectNoAxeViolations`
on an expanded card, which checks `definition-list`/`dlitem` structure
and `color-contrast` — never by a person listening to what the sequence
of toggle, caption and field list actually sounds like read aloud.

**Nothing here is a defect a mechanical check could find**, the same
shape every one of the fifteen entries above this one already carries,
arriving on a sixteenth surface rather than a new question.

**Re-measure:** with a real screen reader running, open a real
`/investigations/:id`, tab to a finding's toggle, activate it, and
listen to what is announced — the toggle's own label, then the
panel's caption, then the first field pair — and judge whether that
sequence reads as one coherent disclosure or as three unrelated
announcements.

**Owner: the same person with the same screen reader**, before Epic 11
hands any of this surface to an agent.

## A SEVENTEENTH entry for the standing screen-reader item — the comparison chart's own two-series sentence

**Added 2026-12-22 by Story 8.5's own Phase 3 close.** The comparison
chart's second channel is **stroke pattern**, which is not in a DOM, an
axe pass or a screenshot — so `comparison-alternative.ts` builds one
static, visually-hidden paragraph naming how many series are drawn,
which is the subject, how each is drawn, where each finishes and what
the value axis measures. It is deliberately not a live region (this
page has one, and it stays single-writer) and it is deliberately
distinct from the region's own structural sentence, which names the
mechanism rather than the picture.

**Every word of it is proved structurally and none of it has been
heard.** Worse than the sixteen entries above it in one specific way:
the sentence names a drawn series, so it has **never rendered at all
on a real route** — this store is 70 sessions behind with no provider
and CI's has zero bars, so the only machine that has ever produced the
two-series form is Storybook over recorded bodies.

**Re-measure:** with a real screen reader running, against a
deployment (the one machine that can draw a pair), focus a
`RETURN_CORRELATION` finding and listen to whether the sentence reads
as a description of a picture or as a list of facts about nothing —
and specifically whether "drawn dotted" means anything to a listener
who cannot see the stroke it names.

**Owner: the same person with the same screen reader**, before Epic 11
hands any of this surface to an agent.

## The dashed comparator rhythm has been drawn nowhere but the workshop, and the one picture that would test it hardest does not exist

**Added 2026-12-22 by Story 8.5's own Phase 3 close**, carrying forward
a condition Task 8.5.4 named and Task 8.5.5 answered only in part.

Task 8.5.4 measured the stroke channel's own duty cycle as the share
of the plot's 960 x-columns carrying each line's ink, on a real
1,950-bar pair: solid subject **91.0%**, `10 4` dashed **68.6%**,
`1 4` dotted **42.8%** (with `butt` caps — `round` caps had inflated
the dotted rhythm to 62.6%, which is the defect that measurement
found). Task 8.5.5 then looked at the real picture and judged:
**separable where the two lines are apart, marginal where they
cross.**

**The case the picture does not contain is the one that matters.** A
`RELATIVE_MOVE` pair that hugs its sector benchmark for most of the
window is exactly where a 68.6% rhythm would be hardest to tell from
a 91.0% one — and `RELATIVE_MOVE` **refuses on every machine this
product has** (it mints no comparator when refused), so the dashed
rhythm has been drawn only in Storybook, never once on a real route.
The dotted rhythm is unmistakable and is not in question.

**Re-measure:** against a populated store or a deployment, open a
`RELATIVE_MOVE` finding whose subject tracked its benchmark closely
over the window, and say plainly whether the dashed comparator reads
as a separate line or as a slightly broken copy of the subject. If it
does not, the lever is the rhythm (a longer gap), not the ink —
colour is spent nowhere on this plot by decision.

**Owner: the first person who sees a `RELATIVE_MOVE` comparison drawn
against a populated store.**

## A two-series comparison and a live batch cannot be co-observed on any machine this product has

**Added 2026-12-22 by Task 8.5.5's own performance run.** AC 7's figures
are real and show no breach — press→paint p50 **24.9 ms** at the
default window, **25.8 ms** at a synthesised 9,750-bar cap, **25.5 ms**
with a live batch arriving, **0 frames over 50 ms** in all three arms,
three channels each proved by a 120 ms plant. But the three arms are
three runs, not one.

**The reason is structural rather than an oversight.** A drawn
comparator needs the populated local store; a live batch needs a
provider; and `startProductionPair` refuses any provider against that
store **by name**, because it would write synthetic bars into the
developer's own store. So "a reader holding an arrow key while a batch
lands on a two-series chart" — the one arm that would exercise both
costs at once — was measured as two halves and never as itself. The
live half ran 1,480 and 1,500 consecutive presses with a real `bars`
frame landing inside them.

**Re-measure:** against a deployment, where a populated store and a
real provider coexist by construction. Run the kept instrument's
held-arrow arm with a `RETURN_CORRELATION` finding selected during a
session, and compare against the 25.5 ms live-half figure above.

**Owner: the first deployed run of `scripts/investigation-instrument.mjs`'s
held-arrow arm.**

## `ComparisonChartHandle.resetView` is implemented, tested, and called by nothing

**Added 2026-12-22 by Task 8.5.5, which built it and said so in its own
docblock rather than leaving a reader to find out.** This story's own
Gate 1 corrected AC 6's justification away from "a handle a future
caller could drive" and toward "a handle this story's own selection
wiring actually calls" — and `setSubject` is exactly that, reached by
all 53 of the route's own focus tests and by a real `ArrowDown` on a
real route. `resetView` is the half that is not: it is real (it
re-keys the drawn subtree, dropping the held `stale` answer, since
this plot has no pan or zoom for the topology's meaning of the word to
transfer to) and nothing in the application calls it.

**It is a smaller instance of the shape Story 8.1's reserved chart
slot was struck for**, kept rather than struck because it is three
lines behind an interface that already exists rather than a layout
built four tasks early — but it is the same question and is recorded
as such rather than argued away.

**Re-measure:** `grep -rn "resetView" apps/frontend/src --include="*.tsx"
--include="*.ts" | grep -v MarketTopology`. If the only hits remain its
own definition and its own test, this entry stands.

**Owner: the first control or producer that asks this region to show
only what it has been answered** — a window control on this route, or
Epic 10's agent clearing a comparison it placed.

## `EvidenceLedger`'s `stale` rendering has no reachable call site on any route, and only a holistic look at three tasks together shows it

**Added 2026-12-15 by Task 8.2.4's own final pass**, which is the check
Story 8.1's close proved is load-bearing: each of Story 8.2's three prior
tasks is individually correct and the gap is in the space between them.

`EvidenceLedger` takes a `stale` prop and `EvidenceLedger.module.css`
declares a `.stale` rule for it — a carried-forward second press's
provenance, dimmed to `--ink-disabled` beside the claim it belongs to,
exactly as `.claimStale` and `ConfidenceMark`'s own `stale` do. The
reducer really does carry `ChecklistStepView.evidence` through
`resetForNewRun` (Task 8.2.2), so the state it draws is real and the
code is right. **It is nevertheless unreachable today**, and the reason
is a pair of facts neither task could see alone:

- `resetForNewRun` is called from `use-investigation.ts` — the **press**
  hook, whose only caller is `/securities/:symbol`, where `showEvidence`
  is `false` and no ledger is drawn at all.
- `/investigations/:id` is the only surface with `showEvidence` on, and
  it reads `use-investigation-replay.ts`, which has **no press, no
  second run and no `resetForNewRun`** — its own header says so.

So the one surface that can draw a stale ledger never has a stale one,
and the one surface that has stale state never draws a ledger. The path
is exercised by a unit test and a Storybook story and has been rendered
by no route, on any machine. **This is not a defect**: it is the
shipped, correct treatment of a state that becomes reachable the moment
either half moves, and building it now rather than later is the cheaper
side of the trade — the alternative is a dimmed claim sitting above
provenance drawn at full strength.

**Re-measure:** `grep -n "resetForNewRun" apps/frontend/src/investigations/*.ts`
and `grep -rn "showEvidence" apps/frontend/src/routes/`. If one call site
appears in a file the other's surface reads, the path is reachable and
this entry is discharged — open that route, press twice, and confirm the
disclosed card dims with the claim above it rather than staying bright.

**Owner: the first surface that draws `InvestigationChecklist` with
`showEvidence` on AND can be pressed a second time** — Story 8.3's band
move and Story 8.5's chart both touch this component, and either could
be it; so could a later decision to turn the disclosure on for the
security page, which Story 8.2's own Gate 1 refused on a measurement
(`603px` before any press at 390×780) rather than on principle.

## A FOURTH known browser-suite flake: `investigation-workspace.spec.ts`'s `CONNECTION_LOST` assertion is a strict-mode violation waiting on a race, not a timing one

**Found 2026-12-16 by Task 8.3.2 and routed rather than repaired; recorded
here 2026-12-17 by Task 8.3.3.** This repository has had three characterised
browser flakes and two of them — `overview-market-topology-burst-absorption.spec.ts`
and `overview-market-topology-live-mark.spec.ts` — are **load-shaped**: a decay
loop that stalls under contention settles on a frame the baseline will never
equal. This one is not. It is a **strict-mode violation**, which means the
locator matched two elements and Playwright refused to guess, and no amount of
quiet machine makes that go away.

**The assertion.** `e2e/specs/investigation-workspace.spec.ts:338`,
`await expect(page.getByText(CONNECTION_LOST)).toBeVisible()`, in
_a stream that stops mid-run…_, where
`CONNECTION_LOST = /Connection lost — investigation state unknown/u`.

**Why the product is right and the spec is wrong.** The sentence has two
legitimate homes when a stream dies mid-run: the route's own `role="status"`
region, which is where a reader is told the connection went, and a dropped
step row's own description, which is why **that row** has no answer. Both
carrying it is the correct rendering — `getByText` is a substring match and
will find both — and the spec is written as though only one element can ever
hold it. So this is a spec that encodes a false premise about the product
rather than a product defect, which is why it goes red on a **settled**
machine and why re-running it is not a diagnosis.

**What was observed, verbatim conditions.** The first run of a two-file pair
failed on it; the same test alone passed immediately afterwards (`1 passed`),
the whole file alone passed (`9 passed`), and the same two-file combination
passed on a re-take (`14 passed`). That pattern is what makes it look like the
other three and it is **not** one: whether the row is still mounted when the
assertion runs depends on where the orchestrator got to before the stream was
cut, which is a race against the run's own progress and not against the
machine's load. Task 8.3.2's own frontend change was three CSS declarations
and a comment, so nothing on that branch could reach it.

**Not repaired there, deliberately**, on the same reasoning as the live-mark
entry above: repairing a fragile assertion in a spec a task does not otherwise
touch is the kind of unreviewed change this repository's rules are against.
What it needs is `.first()`, or a locator scoped to the `role="status"` region
alone, or `toHaveCount` with the real number — a decision about **which
element the test means**, which the person who next reads that test is the one
to take.

**Re-measure:** `pnpm e2e investigation-workspace.spec.ts -g "a stream that
stops mid-run" --repeat-each=24 --workers=1`, with the load average read
**before** the run. Count failures per execution and state the worker count.
Then read the failure message: `strict mode violation … resolved to 2
elements` is this entry; a timeout is one of the other three.

**Reproduced the same day it was written, in Task 8.3.3's own full suite
run.** `pnpm e2e` at a load average of **22.82** read
`2 failed, 17 skipped, 368 passed (9.8m)`, and one of the two was this
assertion — `investigation-workspace.spec.ts:307:1`, _a stream that stops
mid-run says nothing more is arriving, not that the run failed_. Both specs
re-run alone ten minutes later at load **23.02**: `11 passed (11.0s)`. That
is a **second** independent sighting on a branch that touches neither the
spec nor anything it exercises, which is what lifts this from one task's
observation to a characterised flake — and the clean re-run at an almost
identical load average is also the sharpest evidence for the paragraph
above, that load is **not** the variable here.

**And it PASSED on CI in the same run that the local failure came from**,
which is the third data point and the one that pins the mechanism down.
PR #761's CI `e2e` job logged
`✓ 25 [chromium] › e2e/specs/investigation-workspace.spec.ts:307:1 › a
stream that stops mid-run says nothing more is arriving, not that the run
failed (1.1s)` — on a job that ran **14m41s** and was contended enough to
fail `overview-market-topology-burst-absorption.spec.ts` in the same pass.
So of three executions of one unchanged tree: red locally under load, green
locally alone, **green on CI under worse load**. Load does not order them.
What does is where the orchestrator had got to when the stream was cut,
which decides whether a dropped row is still mounted to carry the sentence
a second time — a race against the run's **own progress**, which is exactly
what this entry claims and what separates it from the other three.

**Owner: the developer who next touches that assertion** — which is also the
condition, since nothing else in this product will make it fire more or less
often.

**DISCHARGED 2026-12-28 by Task 8.6.4, and this entry's own diagnosis was
right in every particular — which is worth saying because the three tasks
either side of it filed the same failure as contention.** The condition fired:
Story 8.6 touched that assertion. CI caught it on PR #785 and named it in
exactly this entry's words — `strict mode violation … resolved to 2 elements`
— and the mechanism was one degree more precise than the paragraphs above
guessed: the **live region fills only once `pastCoverThreshold` is true at
160 ms**, so the locator matched **one** element before that instant and
**two** after it. The ambiguity was always there; concurrency only moved the
timing across the threshold.

Repaired by **scoping to the drawn sentence** — the third of the three options
this entry listed, _a decision about which element the test means_ — and proved
in both directions: `9 passed`, and with the row's own sentence planted away,
_element(s) not found_.

**The lesson this leaves behind is not about the spec.** The same failure
recurred in **every** four-worker run across Story 8.6 and was routed as
contention for **three consecutive tasks** before CI read the message out
loud. This entry had already said, twice, that re-running it is not a
diagnosis and that the failure message is what tells the four flakes apart —
and three tasks re-ran past it anyway. See _a reproducible CONCURRENCY
sensitivity, not a load one_ at the foot of this file: **a contention verdict
is a hypothesis about a cause, and this is the worked example of it being
wrong.**

## The greyscale-capture idiom in this suite deletes the page's own design tokens after its first photograph

**Found 2026-12-17 by Task 8.3.3, by its own first run**, and it is the
instrument rather than the product.

**Two** specs photograph in greyscale by injecting
`html { filter: grayscale(1) !important }` with `page.addStyleTag` and then
removing it by **scanning every `<style>` in the document for the text
`grayscale(1)`** — `security-amber-conjunction.spec.ts:854-862`, where the
idiom was written, and `overview-degraded-grid.spec.ts:1705-1718`.
(`overview-current-investigations-degraded.spec.ts:585` and
`overview-market-topology-degraded.spec.ts:871` inject the same rule and never
remove it, so they are outside this entry — whether that is safe is a property
of how each of them scopes a page, and nobody has checked.)

`pnpm e2e` drives the **Vite dev server**, which injects CSS Modules and the
global stylesheets as `<style>` tags **with their comments intact**. Both
`apps/frontend/src/styles/tokens.css` (line 313) and
`apps/frontend/src/styles/market.css` (line 157) contain the literal
`grayscale(1)` inside a comment — each explaining, correctly, what the
greyscale rule does to a token. So the cleanup deletes the design tokens and
the market palette along with its own tag.

**Measured, in the run that found it.** Four captures of one page at four
viewports. At 1440, the first, `var(--anomaly-elevated|high|extreme)` resolved
to `rgb(240, 221, 164) / rgb(226, 181, 68) / rgb(192, 138, 18)` and **0**
elements under `main` painted any of them. At 1024, 768 and 390 — the same
page, after the first cleanup — the three tokens resolved to a single
`rgba(0, 0, 0, 0)`, because they no longer resolved to anything at all, and
**118** elements then "matched" the ramp by being transparent. Three of the
four photographs would have been taken against a page with no tokens.

**It is invisible in the first capture and fatal in every one after it**,
which is the shape that matters: a spec capturing one state per navigation
never meets it, and the same spec extended to loop over widths or states on
one page silently starts photographing an unstyled page. Nothing in
`pnpm verify` or `pnpm e2e` can see it — the captures are output, not
assertions, and a page with no tokens still renders.

**The repair, and it is one line.** `page.addStyleTag` returns a handle;
remove the tag through it. `investigation-band-greyscale.spec.ts` does that,
and asserts the ramp resolves to **three** colours at every width, which is a
claim that the stylesheet is still there — the general cure for the whole
class.

**Not applied to the three existing specs here**, because each would need its
own re-photograph and re-read to confirm nothing in its recorded figures was
taken against a stripped page, and that is a task rather than a change made in
passing.

**Re-measure:** `grep -n "grayscale(1)" e2e/specs/*.ts apps/frontend/src/styles/*.css`.
If a spec removes its tag by a text scan and any shipped stylesheet still
contains that literal, the defect is live. Then run that spec and print
`getComputedStyle` of `var(--anomaly-high)` before each capture: three
resolved colours means the tokens survived.

**Owner: the next story that takes more than one greyscale photograph of one
page** — or the first that re-reads a figure recorded by one of the three
specs above.

## `SynthesisView.stale` has no reachable call site on any route — the SAME defect as `EvidenceLedger`'s `stale`, found by going to build it

**Added 2026-12-27 by Task 8.6.4**, which was told by its own task file to
establish this rather than assume it, specifically so a second dead path
would not be built believing it was live.

Task 8.6.3 put `stale` on `SynthesisView` and carries it through
`resetForNewRun`, dimming a previous press's composed claim rather than
blanking the first thing in the panel. The reducer is right and its test
is real. **The flag is nevertheless unreachable**, for exactly the pair of
reasons the `EvidenceLedger` entry above records:

- `resetForNewRun` is called from `use-investigation.ts` — the **press**
  hook, whose only caller is `/securities/:symbol`, where `showSynthesis`
  is `false` and the block is not drawn at all.
- `/investigations/:id` is the only surface with `showSynthesis` on, and
  it reads `use-investigation-replay.ts`, which has **no press, no second
  run and no `resetForNewRun`**.

**So Task 8.6.4 did not build a `stale` arm**, which is the one difference
from the entry above: there is no `.synthesisStale` rule, the block passes
no `stale` to `ConfidenceMark`, and the flag is read by nothing in the
component. Drawing it would have been the same dead path twice in one
epic, which that entry's own existence is the argument against. The cost
is that the day the two halves meet, a carried-forward composed claim is
drawn at full strength above seven dimmed rows — a visible inconsistency
rather than a silent one, which is the side of the trade that gets
noticed.

**Re-measure:** `grep -n "resetForNewRun" apps/frontend/src/investigations/*.ts`
and `grep -rn "showSynthesis" apps/frontend/src/routes/`. If one call site
appears in a file the other's surface reads, the path is reachable — open
that route, press twice, and look at whether the block reads as a current
claim or a carried-forward one.

**Owner: the first surface that draws `InvestigationChecklist` with
`showSynthesis` on AND can be pressed a second time.** The reversal
condition on the prop's own docblock — _the first time a reader is
expected to read a composed claim without opening the investigation_ — is
the likeliest way that happens.

## An EIGHTEENTH entry for the standing screen-reader item — the composed claim's block is first in the panel and says nothing at all

**Added 2026-12-27 by Task 8.6.4**, and it is owed rather than open: the
silence is a decision taken at that task's own Gate 1 and written into its
Boundaries, not an oversight.

`/investigations/:id` draws a claim about the other claims above the seven
rows — an eyebrow, a sentence, a `ConfidenceMark` and two controls that
move focus onto the rows the claim rests on. **None of it is announced.**
Story 8.4 narrowed this page to exactly one live-region writer
(`useInvestigationReplay`'s own `announcement`) and a second writer is the
defect that story protected against, so the block carries no
`role="status"`, no `aria-live` and no `aria-describedby`: a listener
meets the claim by walking into the panel, where it is first in document
order.

**Three things only a person with a reader can answer**, and all three
were reasoned rather than heard:

- **Does _first in the panel_ actually reach a listener first?** The
  panel is a named `<section>` that is itself a tab stop (ADR 0039), and
  what a browse-mode reader meets after entering it is the eyebrow —
  `TAKEN TOGETHER`, an upper-cased micro label that is deliberately **not
  a heading**, so it is not in any heading list and cannot be jumped to.
- **How the qualification line is spoken.** `textContent` runs it
  together as `Confidence: POSSIBLE From Measure price anomaly ·
Calculate industry breadth` — measured verbatim in this task's own
  browser spec — and whether the `·` is spoken, skipped, or heard as a
  pause differs by reader, which is the same unanswerable this list
  already carries three times.
- **What pressing a source control sounds like.** Focus moves onto an
  `<li>` that carries no role and no accessible name of its own — three
  `<p>`s in a grid line — so what a listener is handed on arrival is the
  row's own strings run together, with nothing saying _you have been
  moved_. The visible half is proved (`document.activeElement` is the
  right `<li>`, by pointer and by keyboard, at the browser level); the
  audible half is not.

**Re-measure:** open `/investigations/<a real id>` with a reader, enter
the `Findings` panel, and listen to the first thing spoken; then press
each source control and listen to what follows.

**Owner: the same person with the same screen reader**, before Epic 11
hands this surface to an agent.

**Amended 2026-12-28 by Task 8.6.5 — one thing this entry does not name, and
it is a first in this product.** Each source control's accessible name **is
another element's own text**: the button is labelled with the contributing
step's `description`, and the row it moves focus to draws that identical
string in its own `<p>` a few centimetres below. Every other control in this
product has a name of its own (`Investigate`, `Stop`, `Try again`, `Reset
view`, a ticker). So a listener walking this panel hears `Measure price
anomaly` as a control and then, on arrival, `Measure price anomaly` again as
content — and whether that reads as _you have arrived at the thing you
pressed_ or as _the reader is stuck_ is a question only a person with a reader
answers. It is deliberate (one home for the step's sentence; a second spelling
would be a string to keep in step) and it is untested by any listener.

## `SUPPORTED` on the synthesis is structurally unreachable on every gated machine, permanently — and this is a fact rather than a gap

**Added 2026-12-28 by Task 8.6.5**, at Story 8.6's close, and worded as a
**permanent structural fact** rather than as a coverage gap, because nothing a
backfill, a schedule or a longer session can do will change it on the machines
a gate runs on.

**The claim.** `SYNTHESIS_CONFIDENCE` answers `SUPPORTED` only where **both**
sources are `SUPPORTED` or better (`packages/shared/src/finding.ts`). The two
sources are the **price** finding (`calculate_return_percentile`) and the
**industry-breadth** finding. The breadth half answers an honest `ok` anywhere
a browser has attached. The price half needs a five-minute return out of a
process-memory trailing window fed by a **live socket**, and a 60-session
baseline out of a **nightly table**:

- **CI** has zero bars, no provider, no live socket and no baseline
  generation, so the price step refuses on every gated run, for ever.
- **This developer's store** has the baseline and **no provider**, so the
  trailing window is empty and the price step refuses there too.
- **Only a real deployment, mid-session**, can put both halves at `SUPPORTED`
  at once.

So the composed claim's strongest arm — the one Epic 8's own exit criterion is
written around — has been produced by **no machine in this repository and no
person**, and `POSSIBLE` is the answer every gate and every laptop sees.

**Why it is not mechanisable**: it is not a defect. Each arm of
`SYNTHESIS_CONFIDENCE` is unit-tested over all sixteen cells, and the wire and
the reducer are proved; what cannot be produced is the **input state**, which
is a property of the store and the clock rather than of the code.

**What that costs, concretely.** The `SUPPORTED` mark has never been drawn
beside a composed claim in any browser, on any route, anywhere — so the one
visual state this story's own confidence derivation exists to reach is the one
nobody has seen. Its three siblings (`POSSIBLE`, `UNKNOWN`, and the
no-mark-at-all arm) are all drawn in Storybook and two of them on a real route.

**Re-measure:** on the deployed product, between 09:35 and 15:55 ET on a
trading day, press `Investigate` on `/securities/NVDA`, open
`/investigations/<id>`, and read the mark beside the composed claim. Anything
other than `SUPPORTED` means the price step refused and the reason is on that
row.

**Owner: `LIVE-REHEARSAL.md` row 8.6** — a person, mid-session, on the
deployment, which is the only configuration that can produce it.

## A reproducible CONCURRENCY sensitivity, not a load one: three instruments failed at four workers and passed alone at HIGHER load — and one of the four occurrences turned out to be a real defect

**Added 2026-12-28 by Task 8.6.5**, pooling four occurrences across Story 8.6.
It wants an entry of its own rather than another line on an existing contention
note, because **every existing contention entry in this file reasons from
load**, and every reading in this story says load is not the discriminator.

**The readings, with the load average taken BEFORE each run** (never during —
`CLAUDE.md`'s own rule, and a full suite is its own plant):

| Instrument                                    | Failed at load     | Passed at load                         |
| --------------------------------------------- | ------------------ | -------------------------------------- |
| `pnpm e2e`, 4 workers                         | 41.79 and **3.76** | scoped, 1 worker, at **14.16**         |
| `pnpm verify` → `test:process`                | 14.10              | alone, at **30.44** (41/41)            |
| `pnpm verify` → `pnpm -r run test` (frontend) | **2.91**           | suite alone ×2, at **12.87** (2502 ×2) |
| `pnpm verify` → `test:process` ×2             | 52.38              | —                                      |

**A run that failed at 2.91 and a run that passed at 30.44 are the whole
argument.** The discriminator is **worker count**, not machine load.

**`pnpm verify` creates its own concurrency and nothing refuses it.**
`pnpm -r run test` runs the shared, backend and frontend suites **in
parallel** — 2,502 frontend tests beside 1,634 backend ones — and
`test:process` then spawns real child processes and real sockets. The
heavy-job lock covers `pnpm e2e` **only**. Three `verify` runs produced three
**different** failure sets (one process test, then one frontend test, then two
process tests), which is this file's own _"a different random set of tests on
each run, each failure carrying a real assertion message… the worst shape a
failure can have, because nothing about it looks like a flake"_ arriving at
`pnpm verify` rather than at the browser suite. The one unambiguous reading:
`closes the market stream on SIGTERM` took **91,700 ms** under load 52.38,
against a test whose whole subject is a shutdown ceiling.

**AND ONE OF THE FOUR WAS NOT CONTENTION AT ALL — this is the part worth
keeping.** `investigation-workspace.spec.ts:308` recurred in **every**
four-worker run and was filed as contention for **three consecutive tasks**
before CI caught it on PR #785 and named it: `strict mode violation … resolved
to 2 elements` — the drawn sentence and its visually-hidden spoken twin. The
assertion was unscoped and the live region fills only once
`pastCoverThreshold` is true at **160 ms**, so it matched **one** element
before that instant and **two** after it. **Concurrency changed the timing;
the ambiguity was always there.** Repaired in Task 8.6.4 by scoping to the
drawn sentence, proved in both directions (9 passed; the row's sentence
planted away → _element(s) not found_).

**So a four-worker run exposing a real racing assertion is the instrument
working**, and the honest split is: **one** of the four occurrences was a real
defect, now fixed; the other three (the degraded grid's three widths, the
process suite's socket and SIGTERM tests) remain unexplained by anything but
concurrency and have **not** been shown to be defects.

**The lesson, and it is the reason this entry exists at all: a contention
verdict is a HYPOTHESIS ABOUT A CAUSE, and this story has a worked example of
it being wrong.** A scoped one-worker re-run that passes is consistent with
contention **and** with a race the extra workers happen to expose; it does not
distinguish them. What distinguished this one was CI reading the assertion's
own message.

**And the orchestrator was repeatedly its own plant**: two of the four
occurrences followed runs it had started minutes earlier.

**Why it is not mechanisable**: nothing can tell a contended failure from a
regression from the exit code, which is the whole subject. What **could** be
mechanised and is not: `pnpm -r run test`'s parallelism, and the heavy-job
lock covering `verify` as well as `e2e`. Both are product decisions about the
gate rather than defects.

**Re-measure:** `uptime` before the run, then `pnpm verify`; on a failure,
re-run **the failing suite alone** and record both load averages and the
worker count. Read **which** assertion failed, never only that one did.

**Owner: the first task that is prepared to serialise `pnpm -r run test`, or
to put `pnpm verify` under the heavy-job lock** — a condition rather than a
story number, and either one closes the measurable half.

---

## The exit criterion's "concentrated within semiconductors" half is never composed — `MARKET_BREADTH` is not a source of the synthesis finding

Found at Story 8.6's own Gate-2 acceptance pass, **after** all six tasks had
closed and each had been reviewed clean — the same shape as Story 8.1's own
close, where a defect was visible only once four separately-correct tasks were
looked at together.

Epic 8's exit criterion names one sentence: _"The move is broader than NVDA
but concentrated within semiconductors."_ The shipped synthesis finding
composes from exactly **two** sources — `PRICE_ANOMALY` and
`INDUSTRY_BREADTH` — and that is enough for the first half. It is **not**
enough for the second: _concentrated_ is a contrast between **the industry
and the wider market**, and the market's own breadth figure, which the
pipeline computes one row away at step 4, **reaches the composer as nothing
at all**.

So the shipped claim cannot distinguish two genuinely different markets:

```
the whole market rose and semiconductors rose with it
semiconductors rose while the market did not
```

Both compose the identical sentence. On the real `NVDA` run photographed at
this story's close the two rows sit adjacent —
`334 up, 165 down, 2 flat of 501` and `18 up, 2 down, 0 flat of 20` — so the
information **is on the screen**; what is absent is any claim **over** the
pair. A reader must make the comparison themselves, which is precisely the
work a synthesis finding exists to have already done.

**This is a bounded, named divergence rather than a defect**, and the three
reasons it was not repaired at the close: widening the source set changes
`SYNTHESIS_CONFIDENCE`'s arity from 4×4 to 4×4×4 (a total record this story
derived cell by cell and the Product Owner ratified); the composed claim
already sits at **102 of its 104-character ceiling**, so a third clause
cannot be added without re-deriving the ceiling against the drawn block a
second time; and a three-source claim is a different grammar, not a longer
one — the `with`/`against`/`neither`/`unmeasured` vocabulary describes a
relation between **two** quantities.

**What this entry is NOT**: a claim that the figure is missing. Market
breadth is computed, stored, wired, drawn, and already carries its own
`SUPPORTED` finding. The gap is one hop later.

**Re-measure:** `grep -n "MARKET_BREADTH" apps/backend/src/finding-synthesiser.ts`
— zero matches is the current, deliberate state. The entry is discharged when
that grep returns a line **and** the composed claim says something about the
pair.

**Owner: the first story that composes a claim from more than two findings** —
a condition rather than a story number, and the most likely occasion is Epic
9's filing evidence arriving as a third `kind` the composer can read.

---

## `Anomaly history` is 268 px in every state because a person read a probe, and the one defect that proves it matters was invisible to 2,533 passing tests

Added 2026-12-30 by Task 8.7.2, and written by the orchestrator rather than the
implementer because the second half is about the implementer's own change.

The region reserves its room band by band — never a `min-height` — and probes
**268 px at all four widths** (419×268 / 446×268 / 318×268 / 308×268) and
**268 px again** across its `Scored`, `PassRanAndNeverScored` and `NeverScored`
stories at 1440 and 390. That is `Relative performance`'s discipline one region
down, and it matters here for the reason it mattered there: this region sits in
a rail whose siblings reserve room for each other, so a region that changes
height with its content steps the whole lower page.

**Nothing mechanical holds any of it.** jsdom computes no layout, so a region
that silently grew by 40 px would pass every unit and component test in this
repository.

**The worked example is this task's own first draft, and it is the best
argument in this entry.** The date cell was sized `4.5ch` ≈ 33 px against a
`Sep 11` that takes 44 px, and a `nowrap` cell with no `overflow` **spills
rather than clips** — so the region rendered `Sep 11xcess` and `Sep 10rice`,
the date overprinting the factor word, **at every width**. At that moment:
**2,533 frontend tests passed, `pnpm lint` was green, and `pnpm invariants`
held at 112.** It was found by looking at a screenshot. Repaired to `6.5ch`
with `overflow: hidden` as a backstop.

**Re-measure:** `pnpm probe /securities/NVDA --within "Anomaly history"` at
`--widths 1440,1024,768,390`, then at
`--viewports 1440x900,1440x680,1440x500,390x780`, and **read the screenshots**
rather than only the box figures — the defect above was in the figures too
(the cell was the width it was told to be) and only the picture showed the
overprint.

**Owner: the next change to `AnomalyHistory.module.css` or to the rail's grid
in `SecurityExplorer.module.css`** — a condition, not a story number, and
either one can move this figure without any test noticing.

**Amended 2027-01-01 by Task 8.7.5 — the owner condition FIRED, twice, and the
figure held; the entry is dated rather than swept, and half of it is now
mechanical.**

The condition is _the next change to `AnomalyHistory.module.css`_, and
`git log b4efc209..HEAD -- AnomalyHistory.module.css` names **two** commits
after the one that wrote this entry (`4d9a8c95`, Task 8.7.3's four sentence
bands and the dropped `0`; and this task's own re-reading). Re-taken on
2027-01-01 against the running pair:

| Viewport   | `content` | `population` | `footer` | `document scrollHeight` |
| ---------- | --------- | ------------ | -------- | ----------------------- |
| 1440 × 900 | 419 × 268 | 419 × 32     | 419 × 48 | 20,719                  |
| 1024 × 900 | 446 × 268 | 446 × 32     | 446 × 48 | 24,058                  |
| 768 × 800  | 318 × 268 | 318 × 32     | 318 × 48 | 30,898                  |
| 390 × 780  | 308 × 268 | 308 × 32     | 308 × 48 | 32,370                  |
| 1440 × 680 | 419 × 268 | 419 × 32     | 419 × 48 | 20,719                  |
| 1440 × 500 | 419 × 268 | 419 × 32     | 419 × 48 | 20,719                  |

**Every figure reproduces, to the byte.** So does the state coverage, and it is
wider than the entry claims: **268 px in all TEN Storybook states** —
`Scored`, `OneSession`, `PassRanAndNeverScored`, `ScoredNeverThisEquity`,
`WeightsOrFloorsChanged`, `NeverScored`, `Loading`, `Failed`, `Untracked`,
`StaleRecord` — at all six pairs, and on the real route for `/securities/NVDA`
(a drawn record), `/securities/SPY` (a landmark) and `/securities/ZZZZ` (an
untracked symbol, the failed request).

**And the claim is no longer held by a person alone**, which is the part that
changes this entry's status rather than its figures.
`e2e/specs/security-anomaly-history.spec.ts` asserts the three route-reachable
states are **the same height as each other** at all six pairs, on every run of
`pnpm e2e`. What is still nobody's but a person's is the **absolute** — a
suite that asserts three equal heights is green when all three are 300 px —
and the **picture**, which is the half that found the `Sep 11xcess` overprint
and which no assertion of any kind would have.

**One literal claim in the record does NOT reproduce**, and it is Task 8.7.3's
rather than this entry's: that task's close says _"there is now no
`⚠ scrolls` line on any element of this region in any state at any width."_
`pnpm probe --all` prints **four** of them per state at every width —
`visuallyHidden.visuallyHidden 1×1 ⚠ scrolls 1/18 (+17)`, one per named row,
which is the shipped 1 px clip idiom every visually-hidden string in this
product uses and is not a defect. What was true is the sentence that preceded
it: no element of the region's own **drawing** scrolls. The figures that
conclusion rests on are unaffected.

**Amended again 2027-01-02, because the mechanical half now measures a
RESIZE rather than a load, and that is a weaker instrument unless it is
checked.** PR #794's CI run timed the height test out on a `page.goto` — 18
documents at two workers against Playwright's 30 s — so it navigates three
times and resizes through the six pairs instead. The risk that buys is
specific to this route: `AppHeader` and `AppFooter` each **measure
themselves** and publish `--sticky-chrome-height` / `--sticky-footer-height`,
so a value captured on mount could go stale across a resize and give a height
a fresh load never produces. Measured before the change shipped, both shapes
in one process over all three routes: **0 of 6 keys disagree**, on the region's
box and on both published sticky heights, which move correctly under resize
(`chrome` 57 → 94, `footer` 33 → 53 → 73). **If that ever stops being true the
test is measuring something the product does not do**, and the re-measure below
is how to find out.

**Re-measure, amended:** the probe above, plus
`pnpm e2e security-anomaly-history` for the relative half — and on any change
to the sticky chrome, re-take the navigate-versus-resize comparison rather
than trusting the resized figures — plus
`pnpm probe --story market-anomalyhistory--<state>` for the seven states that
have no route. **Owner is unchanged** — the same condition, which has now
fired twice without moving the figure and should be expected to fire again.

---

## ~~`policyBreak` reaches the browser and is read by nothing~~ — DISCHARGED 2026-12-31 by Task 8.7.4, and the shape is worth keeping

**`grep -rn "policyBreak" apps/frontend/src` now returns a line**, which is
this entry's own re-measure: `apps/frontend/src/market/scored-sessions.ts`'
`spanClause` counts the flag over every carried session and the region's band 4
states `Weights and band floors unchanged.` or `Weights or band floors
changed.` — two grammars, both measured to fit the three-line reservation at
every width. ADR 0052 is the decision; `a-broken-session-is-counted-never-
dropped` is the mechanism that keeps the reader from going away again, and its
own anchor fails with exactly the message this entry's title used to be.

**The named-in-advance half worked**, which is the part to copy: this was the
third instance of correct-code-with-no-reader in one epic and the only one of
the three discharged by the task its own entry named. The two before it
(`EvidenceLedger`'s `stale`, `SynthesisView.stale`) are still open and are
still owned by conditions rather than by anybody.

**What replaces it is narrower and is below**: the clause says _that_ the
figures changed, never _where_, and nothing on any route has ever drawn it.

The original entry, left standing because the ordering argument in it is the
reason the gap was acceptable while it was open:

Added 2026-12-30 by Task 8.7.2, verified by grep rather than taken from a
report: `apps/backend/src/routes/market-data.ts:667` derives it, and
`packages/shared/src/anomaly-history-response.ts` types it (`readonly
policyBreak?: true`) and validates it — and **no file under
`apps/frontend/src` mentions it at all.**

So a session scored under weights or band floors that differ from the reading
bundle's is marked on the wire, correctly, and the region draws nothing
different for it. **This is not a defect**: it is Task 8.7.2 landing the
producer and Task 8.7.4 owning the reader, which is the right order — the flag
is cheap to derive while the pass row is already being read, and inventing a
treatment for it before the ADR that decides what a break _means_ would be
deciding it twice.

**It is the third time this epic has produced this exact shape**, which is why
it is written down rather than assumed: `EvidenceLedger`'s `stale` rendering
(Story 8.2) and `SynthesisView.stale` (Story 8.6) are both correct code with no
reachable call site, each found by a later story going to use it. The
difference here is that this one is **named in advance with its reader's task
number**, which is the only thing that stops it becoming the fourth.

**And the state is unreachable on every machine that exists**, which is why no
test covers the drawn half: one policy tuple has ever been written
(`40/35/25 · 32/63/73`), so `policyBreak` is `false` on all 8,235 local rows and
on every deployed row. Producing it needs a store seeded with two policies.

**Re-measure:**
`grep -rn "policyBreak" apps/frontend/src` — zero matches is the current,
deliberate state. Discharged when that grep returns a line **and** the region
draws something a reader can act on.

**Owner: Task 8.7.4**, which writes ADR 0052 and owns what a break says.

---

## A policy break says THAT the yardstick moved and never WHERE, and no route has ever drawn it

Added 2026-12-31 by Task 8.7.4, as the narrower residue of the entry above.

**The clause a reader meets in the break state is
`Weights or band floors changed.`** It does not name the session the six
figures changed at, so a reader cannot tell which of the sixty columns are
comparable with which — only that some pair of them is not. The actionable
version — _comparable back to 2026-08-20 only_ — was written, measured and
dropped.

**Dropped on a measurement rather than on a judgement.** Band 4 reserves three
lines and its two existing clauses already take **all three** at 768 px and
390 px against the widest producible footer, measured in line boxes on the real
rendered element. That leaves ~39 characters, and word-wrap rather than the
count decides: `Earlier weights or band floors differ.` (38) fits where
`Comparable back to 2026-08-20 only.` (35) does not, and every wording carrying
a date ran to a fourth line and **64 px**. A break state one line taller than
the ordinary state would make the region two heights and step the lower page
**the one time it matters**, which is the reservation rule this region is built
on inverted.

**And nothing on any route has ever drawn either arm.** One policy tuple has
ever been written — measured 2026-12-31 on this developer's store: 8,235 score
rows over 17 passes, **exactly one** `(40, 35, 25, 32, 63, 73)` group — and
`writePass` reads the weights and the floors out of the bundle and takes no
policy argument, so **no shipped writer can produce a second tuple**. The break
arm is proved by a seeded pass row in `pnpm test:database` and by one Storybook
story; the agreement arm draws on any store with a scored session, which is this
developer's and the deployment.

**Re-measure:** with the region on screen, set the footer's `textContent` to
the widest producible head plus a dated break clause and count line boxes —
`getClientRects()` over a `Range` on the element, distinct `top` values — at
390 × 780 and 768 × 800. A fourth line is the refusal. The budget moves the day
the maximum clause's own wording changes.

**Owner: the first session whose recorded weights or band floors differ from
~~the reading bundle's~~ the newest carried pass's** — **corrected 2027-01-02 at
Story 8.7's own acceptance pass, which found that this line and ADR 0052's
reversal trigger 1 both named a comparison the shipped flag does not make.** The
code compares each carried session against the newest carried pass; a rollback of
the reading bundle is a second, different condition, under which every stored row
disagrees with the bundle, `policyBreak` draws nothing, and the rows are dropped
one at a time into `disagreed` instead. ADR 0052's trigger carries the same
correction. This is when _where did it change_ stops being hypothetical and
starts being a question somebody is actually asking of a drawn strip.

---

## No gated machine will ever draw a single column of `Anomaly history`, and the deployment has never drawn one either

Added 2026-12-30 by Task 8.7.2. This is `ANOMALY.md` §0's standing shape
arriving at the last region on the security page, and it is sharper here than
anywhere before it because **the region's subject IS the depth**.

Measured, per store, rather than inferred:

| Store                   | `session_composite_scores`                            | What this region draws                        |
| ----------------------- | ----------------------------------------------------- | --------------------------------------------- |
| CI / `marketpulse_bare` | **0 rows, 0 sessions**                                | the honest-absence state, **permanently**     |
| this developer's store  | 8,235 rows, **17 sessions** (2026-08-14 … 2026-09-11) | the only machine that has ever drawn a column |
| the deployment          | unreadable — no route, Entra-only auth                | **nobody has ever looked**                    |

Three consequences worth separating, because they are usually collapsed:

1. **CI's absence is permanent and structural**, not a gap waiting to close:
   zero bars, no provider, no composite generation. Every browser arm a gate
   runs proves the _empty_ region and nothing else.
2. **The deployed figure quoted throughout this story — ~40 sessions — is
   arithmetic from `0017`'s landing date, not a measurement.** There is no
   route reporting the table's distinct-session count and the deployed database
   offers no password authentication, so AC 2's own figures are unchecked on
   the one store with a real history.
3. **`LIVE-REHEARSAL.md` carries no row for Story 8.7 at all** (grep confirms
   the only `8.7` in that file is `Task 3.8.7`, unrelated), and **Epic 8 is not
   registered in `REHEARSAL_LEDGER_EPICS`**, so the mechanical gate that
   refuses an epic's close over an unwatched rehearsal row does not know this
   epic exists. That is Story 8.8's job and it does not make the row less owed.

**Re-measure:** `select count(distinct observed_at) from
session_composite_scores;` on whichever store you are claiming about, and name
the store beside the figure. For the deployment, the honest answer today is
_unknown_, and saying so is the entry.

**Owner: the first sitting that opens `/securities/:symbol` on the deployed
product**, plus **Story 8.8** for the ledger row and the epic registration — a
condition and a named job, not a date.

---

## No row of `Anomaly history` has ever been checked against anything outside this product, and none ever can be

Added 2027-01-01 by Task 8.7.5, which is the task that went looking for a
grounding and found there is not one.

**This is not the usual version of this entry.** The usual one says _nobody
has compared our figure to a public source yet_, and its re-measure is _go and
compare it_. This one says the comparison is **unavailable in principle**, and
the difference is what the entry is for.

A drawn row is a **composite score**: `round(w × u / 100)` summed over the
factors that could be ranked, where each `u` is a **percentile of that
security's own last 60 sessions** of five-minute returns. So checking one row
against an outside source would mean reproducing, from outside this product:
the 60-session window this product chose, the five-minute span ADR 0043
defines, the eligibility pass `0017` ran that night, the weights and floors
that pass recorded, and the same bars off the same tape. **No public market
screen publishes any of that**, because none of it is a market fact — it is
this product's own policy applied to this product's own stored bars. The
inputs are 60 sessions of a table **no browser reads**.

**What IS checkable, and what it proves.** Task 8.7.5 added an independent
recompute at the only place one can stand: raw SQL against the same tables,
outside Kysely, outside the store module and outside the wire
(`security-anomaly-history.database.test.ts` → _"agrees with a raw-SQL
recompute of its own depth, reach and floor"_). Run against this developer's
real store on 2027-01-01, the frame and the SQL agree exactly:

```
raw SQL   depth 17  reach 2026-09-11  floor 2026-08-14  NVDA scored 17  SPY scored 0
the route depth 17  reach 2026-09-11  floor 2026-08-14  NVDA scored 17  disagreed 0
```

That catches **the wrong security's rows, the wrong session and a silently
truncated range** — the three defects that produce a short or misattributed
record on which every individual figure is well-formed. It certifies
**nothing whatever** about whether a score is right: both sides read the same
stored rows, so a nightly pass that computed a figure the wrong way
reproduces identically on both. That has happened once already, to 485 rows,
and was found only because a later story went looking (Epic 5's excess-span
defect) — and ADR 0052's own third policy dimension, **a factor's
derivation**, is recorded nowhere and detectable by nothing, so the same class
of defect would move no column and no assertion today.

**The nearest available outside check, and it is a different claim.** A person
with a public five-minute chart can confirm that `NVDA` moved sharply on
2026-09-11 and barely on 2026-09-10 — the **direction and the rough
magnitude** of the underlying move, which the row's glyph and its band loosely
track. That is worth taking and is not a check of the figure; it would catch a
record drawn from the wrong security or a sign inverted, and nothing else.

**Re-measure:** the database case above, on whichever store you are claiming
about. For the stronger claim there is no command, which is the entry.

**Owner: a person, under the condition _the first time a drawn score is
disputed by somebody who did not build it_** — not a command and not a story
number, because the work is only worth doing when there is a disagreement to
settle, and because deriving a second implementation of the policy to check
the first is two homes for one fact.

---

## A NINETEENTH entry for the standing screen-reader item — a listener gets the counts and not the shape, and a landmark gets an empty list

Added 2027-01-01 by Task 8.7.5. The count was **eighteen** before it, taken
rather than cited —
`grep -oE "## An? [A-Z]+ entry for the standing screen-reader item" docs/GAPS.md`,
whose highest was `EIGHTEENTH`. **Note what that command does NOT count and
what the obvious one gets wrong**: `grep -c "for the standing screen-reader
item"` reads **14**, because the first eight entries are amendments living
inside other entries' bodies and have no heading of their own, while several
headings are cross-referenced from elsewhere. Drafted here with the wrong
command and corrected by running it, which is this file's own rule landing on
its own content.

**`CLAUDE.md`'s own count line is NOT swept by this change** and is owed —
routed to the orchestrator in this task's report, the same division Task
8.6.4 recorded. That line has now been stale five times.

**Amended 2027-01-02 — one of the four is discharged and `CLAUDE.md` is swept.**
Task 8.7.6 gave the `<ul>` an `aria-hidden` keyed on whether any row in it is
reachable, so a landmark security is no longer handed `list, 0 items`; the
attribute changes no pixel and was proved red by removing it, with the positive
control (a store with a real record is still offered the list) green through the
plant. **The other three stand** — a row reads as five unlabelled tokens, the
ceiling clause arrives after the list it qualifies, and the dominant-factor word
has no label anywhere — and **nobody with a real reader has heard any of it,
including the repair**: what is proved is that Chromium's tree no longer holds an
empty list, not what a reader's software does with the absence. `CLAUDE.md`'s
count line is now at nineteen and carries the argument for making it mechanical,
which is still owed by the first task willing to write the check.

`Anomaly history` is deliberately split down the middle for a listener: the
record **strip** is `aria-hidden` (sixty columns is noise, and every quantity
in it is printed in the rows or stated by the two sentences), and the four
named rows and both sentences are not. What that produces, read verbatim off
the rendered region on 2027-01-01:

```
region "Anomaly history"
  heading "Anomaly history"
  text: Newest 4
  paragraph: Our nightly pass covers 17 sessions, the newest 2026-09-11.
             NVDA has a score in 17 of them.
  list:
    listitem: down Sep 11 price 61 elevated
    listitem: down Sep 10 excess 14 normal
    listitem: down Sep 9 excess 26 normal
    listitem: up Sep 8 price 69 high
  paragraph: Our nightly pass has not run before 2026-08-14. Scored out of
             75, not 100 — one of the three factors had no data. Weights and
             band floors unchanged.
```

**Four things only a person with a reader can answer**, and all four were
reasoned rather than heard:

- **A row is five bare tokens with no field labels.** `down Sep 11 price 61
elevated` — a direction, a date, a word, a number and a word, with nothing
  saying which is which. Visually the five sit in five named columns and a
  reader's eye resolves them by position; aurally the position is gone. `61`
  in particular is a bare number **between a date and a band word**, and the
  region's own maximum clause (_out of 75, not 100_) is in the paragraph
  **after** the list, so a listener is handed four scores and then told what
  they were scored out of — the `Market proxies` ordering problem this list
  already carries once, on a different screen.
- **`price` is the dominant factor and nothing anywhere says so.** Task
  8.7.3's close raised this as a visible question and left it; aurally it is
  strictly worse, because the visible version at least has a row shape.
  **Raised a third time at Story 8.7's own Gate 2, 2027-01-02, with a measured
  reading finding beside it — a first-time reader takes `price` for a noun
  belonging to the `61` next to it, i.e. _the price was 61_ — and the Product
  Owner's decision was to leave the row alone.** Any label, column header or
  reworded cell is measured against the region's 268 px, and the cheapest
  candidate (one word in the head slot) competes with `Newest 4`, which is
  already there. So the visible half is now a **decision** rather than an
  omission; the aural half below it stands unanswered.
- **`Newest 4` is loose text with no relation to the list.** It is in
  `Region`'s `meta` slot, which is in the header and not in the list's own
  accessible name, so a listener is told _Newest 4_ several elements before
  meeting a list and is never told the list is what it bounds.
- ~~**A landmark is handed an EMPTY LIST**, and this is the sharpest of the
  four. On `/securities/SPY` the four held rows are `aria-hidden`, correctly —
  they are reserved room and not content — so the snapshot reads
  `list` with no items at all. A `<ul>` with zero children is typically spoken
  as _list, 0 items_ or skipped entirely, and either is a structure promising
  content beside a paragraph that has just explained there is none. Whether a
  listener hears a contradiction, a redundancy or nothing is unanswerable from
  a DOM.~~ — **repaired 2027-01-02 by Task 8.7.6, and it is the one of these
  four that did not need a listener to settle.** The `<ul>` now carries
  `aria-hidden` wherever **no row in it is reachable** — the landmark, any
  security with no scored session, and the empty instrument every gated
  machine is permanently in — so the list and its four held rows leave the
  accessibility tree together and a listener is offered no structure at all
  between the two sentences. A **mixed** list still announces, with only its
  own held rows hidden. Proved in Chromium's accessibility tree rather than in
  the markup (`security-anomaly-history.spec.ts`, _no empty list is offered in
  any state where no row is reachable_, with a separate positive control so
  that _the list never announces_ could not satisfy it), and the region is
  **still 268 px in all three route states at all six viewport pairs** — the
  held rows keep doing their real job, which is why the repair was an
  attribute rather than not rendering the list. **What a listener has still
  never heard is the rest of this entry**, and the three bullets above are
  unchanged.

**What is already proved mechanically**, so that a listening pass does not
re-do it: the strip's and the held rows' `aria-hidden`, the four sentences'
presence and distinctness, the absence of the word `history` from every
sentence (`the-anomaly-record-never-says-history`, two clauses and four
breaks), and that this region has **no live region at all** — nothing is
pressed and nothing changes, so there is deliberately nothing to announce.

**Re-measure:** with a real screen reader running, open
`/securities/NVDA` on a store that holds scored sessions, enter the
`Anomaly history` region, and listen to a row and then to both paragraphs;
then open `/securities/SPY` and confirm that what a listener meets is two
sentences with no structure between them — the empty list is gone as of
2027-01-02, and what that _sounds_ like is the half still owed.

**Owner: the same person with the same screen reader**, before Epic 11 hands
this surface to an agent.

---

## A FIFTH characterised flake, and the first that is not a browser test: the gateway's "healthy client" cannot be kept healthy under load

Added 2027-01-02 by Task 8.7.6, after it fired **three times in one session**
on three unrelated changes, none of which touched a backend file.

`apps/backend/src/market-gateway.process.test.ts` →
_a slow browser is dropped rather than tolerated (Task 3.5.7)_ →
**`leaves a HEALTHY client on the same process untouched`**

```
AssertionError: expected +0 to be 1 // Object.is equality
```

**Measured, across two independent sittings rather than asserted from one
failure:**

| Sitting                | Arm                                 | Result                                  |
| ---------------------- | ----------------------------------- | --------------------------------------- |
| Task 8.7.4's own round | the spec alone, ×10, load ~10.7     | **8 passed, 2 failed**                  |
| Task 8.7.6's own round | `test:process` whole, ×5, load 45.1 | **3 passed, 2 failed**                  |
| **Pooled**             |                                     | **11 of 15 — about a 27% failure rate** |

**What it is, and why it is not the racing-assertion shape this repository has
now fixed twice.** The assertion is `expect(slow.gateway.clientCount()).toBe(1)`
and it reads **0** — so **both** clients were dropped, not only the slow one.
The test publishes the whole universe in a tight loop until the slow client is
dropped, and on a saturated machine the client it calls **healthy** also falls
behind the 1 MiB buffer limit and is dropped by the same rule.

So the fixture **cannot guarantee its own premise under load**, and the
test's own comment is the reason it exists: _"**Criterion 4, and the reason it
is separate.** *We dropped everybody* also satisfies a naive reading of 'the
slow one was dropped'."_ Under load the product does drop everybody — and
**whether that is a defect or correct behaviour is the open question**, not a
detail. A browser that cannot keep up being dropped is what the 1 MiB limit is
for; a browser that is merely on a busy machine being dropped is not.

**This is deliberately NOT fixed by the task that characterised it.** 8.7.6 is
a one-attribute accessibility change touching no backend file, and a repair
here would be the mid-measurement mistake this story has already avoided
twice. It is also not a scoping fix: the two flakes this repository repaired
(`investigation-workspace.spec.ts`'s strict-mode violation, and
`InvestigationRun.test.tsx`'s unscoped `getByText`) were ambiguous
**assertions** over an unambiguous product. This one is an unambiguous
assertion over a fixture whose premise the machine can falsify.

**Why it matters beyond this test:** `test:process` is a `pnpm verify` step
and therefore a required CI check. A 27% failure rate on a gate means roughly
one run in four is red for a reason that has nothing to do with the change
under it — which is exactly the condition that teaches a reader to re-run a
gate rather than read it.

**Re-measure:** `pnpm --filter @marketpulse/backend test:process` ×10, reading
`uptime` **before** each run and recording it beside the result. Report the
pair, never the rate alone — the two sittings above differ by 4× in load and
the rate moved far less than that, which is itself the finding.

**Owner: the first task prepared to decide whether a browser on a busy machine
being dropped is correct.** A condition, not a story number. If it is correct,
the test needs a fixture that cannot be starved — a client the publisher does
not flood. If it is not, the 1 MiB rule needs a reader's own liveness in it,
and that is a product change with an ADR behind it.

---

## `Anomaly history`'s strip is ordinal-by-pass, so a session nobody passed draws as nothing at all unless it sits at the left edge

Added 2027-01-02 by Story 8.7's own acceptance pass, and it is the story's own
AC 1 landing one grain finer than six tasks of review saw.

AC 1 asks that three session states be distinguishable and **none of them
silently absent**: scored, the pass ran and this security got no score, and no
pass ran at all. The first two are drawn and are structurally distinct — a bar
above the rule, a descender below it, decided by an explicit `kind` rather than
by `score ?? 0`. The third is drawn **only at the left edge**, as the empty
frame `recordBeginsAt` reserves, because `anomalyHistory` allocates one slot per
**wire entry** and the wire carries one entry per **pass row**:

```
const drawn = oldestFirst.slice(-ANOMALY_HISTORY_SLOTS);
const empty = ANOMALY_HISTORY_SLOTS - drawn.length;
```

Every empty slot goes to the left; the carried entries then draw contiguously.
So a session inside the span that nobody passed is **not a slot**. It draws as
nothing, leaves no gap, and no sentence mentions it.

**Measured rather than argued, on the store every reviewer of this story meets.**
The seventeen local passes run `2026-08-14 … 2026-09-11`, and three ordinary
trading Mondays inside that span have **no pass row and 390 NVDA minute bars
each**:

```
2026-08-14 | pass | 390        2026-08-27 | pass | 390
2026-08-17 | ----  | 390       2026-08-28 | pass | 390
2026-08-18 | pass | 390        2026-08-31 | ----  | 390
2026-08-24 | ----  | 390       2026-09-11 | pass | 390
```

(2026-09-07 is the one real holiday in the span and is correctly absent from
both columns.) The region draws seventeen contiguous columns and says
`Our nightly pass covers 17 sessions, the newest 2026-09-11.` Three instances of
AC 1's third state are inside the drawn record and are invisible.

**The consequence beyond AC 1 is that the x-axis does not measure time.** Twenty
trading sessions of calendar draw as seventeen evenly-spaced columns inside a
frame whose stated meaning is the 60-session baseline window. A reader who reads
spacing as elapsed time reads it wrongly.

**On this laptop the three holes are a seeding artefact** — `pnpm baselines
--session` was run seventeen times by hand, not twenty. They are not an artefact
in production: `CLAUDE.md` records that a missed nightly run leaves a hole that
is never recoverable, so the deployed record will acquire interior gaps the
first time the `baselines` job fails or is skipped.

**Recorded as a stated limit rather than repaired — the Product Owner's
decision at Story 8.7's Gate 2, 2027-01-02.** The reasoning is that
calendar-aligning the strip changes the slot allocation, the ladder and the
measured 268 px, and that this stops being a fact about a hand-seeded laptop
only when a deployed record carries a real missed run. So the criterion is
accepted **Met in part**, with the shortfall named here rather than rounded up.

**Owner: the first deployed record that carries a session with bars and no pass
row.** At that point the repair is to allocate slots against the trading
calendar, so an interior hole draws as an `absent` slot in the same vocabulary
the left edge already uses — and the 268 px is re-measured, not assumed.

Re-measure: join the `session_composite_score_passes` dates against the dates
`market_bars` holds for any tracked security, over the same span, on any store
with passes.

---

## `disagreed` reaches the browser and nothing reads it, so a row this product will not stand behind draws as an ordinary refusal

Added 2027-01-02 by Story 8.7's own acceptance pass, promoting Task 8.7.4's
residue 2 out of a task file — which is where this repository's own rule says a
standing unguarded claim must not live.

`security-anomaly-history-store.ts` re-mints every row from its own stored
answers and **drops** any whose stored score, maximum or band does not reproduce,
counting them into `SecurityAnomalyHistory.disagreed`. The backend logs a `warn`
and the count ships on the wire. `grep -rn disagreed apps/frontend/src` returns
**only test fixtures** — no renderer reads it.

The drop is what makes it matter. A dropped session still has its **pass row**,
so the strip draws it as a **descender** — byte-identical to _the pass ran and
this security got no score_. The one state meaning _we hold a figure we will not
stand behind_ is therefore drawn as an ordinary, innocent refusal, which is the
same conflation AC 1 exists to prevent, arriving by a door AC 1 does not cover.

It is **zero on every store that exists**, which is why no task met it: the value
would have to be made wrong by hand or by a rollback of the scoring bundle (see
ADR 0052's corrected reversal trigger 1, which is the realistic producer).

**Owner: the first non-zero `disagreed` on any store.** A sentence squeezed into
a band already measured full at 390 is not the repair to reach for first; the
cheap version is that the count already reaches the browser, so a reader can be
added without a wire change.

Re-measure: `grep -rn disagreed apps/frontend/src` — a non-fixture hit means this
entry is discharged.
