# Task 7.6.2 — Live sync, and the casualties filling this region causes

**Status:** In progress — 2026-12-02
**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** 7.6.1

## Amended by Task 7.6.1 — 2026-12-02: the degraded-topology spec's positive control was already resolved there

The **first** of the three regression casualties below — the
`overview-market-topology-degraded.spec.ts` positive control — is **done**, and
not by this task. `pnpm e2e` is a required CI check, so the moment Task 7.6.1
filled this region that spec went red at all four widths and could not be left
for a later task; the decision this bullet asks for was pulled forward and taken
there, in the first of the two forms it names. The `reserved`-state assertion
(`dashed hatched` and the text `"Epic 7"`) is retired, the surviving assertions
are the degraded region's own treatment in absolute terms, and `docs/GAPS.md`
carries the retired half under _`Panel`'s `reserved` state is no longer
reachable on any real route_, owned by the condition **the next region deferred
on this screen**.

**So this task's remaining regression-casualty work is the other two bullets
only**: the `scripts/breaks.mjs` `a-region-stops-being-a-tab-stop` repoint (with
`every-break-can-still-land` confirming it), and the
`overview-degraded-grid.spec.ts` sibling-spec work for a region that varies with
its own poll rather than with the overview aggregate.

## Objective

Task 7.6.1 draws a correct snapshot on mount. This task makes it true
after mount — a self-terminating poll so a security page's investigation
reaching a terminal state is reflected here without a reload (AC 8's
one remaining direction) — and repairs the real, foreseen damage that
filling this region does to existing test infrastructure that used its
reserved state as a positive control.

## What the user can see when this lands

Leave `/` open, start an investigation on a security page in another
tab, let it finish: the row on `/` updates to the terminal status
without a page reload. The region also owns its own fetch failure
honestly (a sentence, `Try again`, a correlation id) rather than
drawing stale or silently empty.

## Work

- **The self-terminating poll.** While the fetched list holds at least
  one `running` row, poll `GET /investigations` on a short, derived
  interval (follow the precedent of deriving rather than picking — this
  codebase already derives `KEEPALIVE_INTERVAL_MS` and the SSE
  keepalive from a related ceiling divided by three; find or state the
  equivalent reasoning here). Stop polling the moment no row is
  `running` — an all-terminal list has nothing left to wait on.
  Deliberately **not** tied to the market-feed's own batch cadence
  (Gate 1's decision — see `STORY.md`'s struck paragraph).
- **Failure ownership.** This region independently fetches its own data
  (unlike every sibling region, which reads the already-arrived
  overview frame) — the same shape as `Market topology`'s own
  independent `GET /securities` read. Match that precedent: a failed
  fetch draws a sentence, a `Try again` where retrying is worth
  offering, and a correlation id — never silent, never the generic
  `Connection lost` sentence another surface owns.
- **The regression casualties, found at Gate 1 shaping — fix in this
  same change, not discovered later:**
  - `e2e/specs/overview-market-topology-degraded.spec.ts` ("a degraded
    topology and a deferred region are two different pictures") uses
    `Current investigations` drawing `dashed hatched` and the text
    `"Epic 7"` as its own **positive control** for distinguishing a
    degraded region from a deferred one (Task 4.7.11's own routed
    finding). Filling this region makes `Panel`'s `reserved` state
    **unreachable anywhere in the shipped product**. Decide and
    record: either retire the `reserved`-state assertion and the
    control together, with a `docs/GAPS.md` entry naming that the
    distinction is no longer provable from a real route (Task 4.7.11's
    finding is then undischargeable until a new region is deferred, if
    one ever is), or hold the control at Storybook level instead of
    e2e. Do not let the e2e spec simply go red and get patched without
    this decision being made explicitly.
  - `scripts/breaks.mjs`'s `overview-no-element-per-security` plant and
    its `a-region-stops-being-a-tab-stop` entry both target this
    region's own reserved-state text or its `scrollable={children !==
undefined}` condition. With zero reserved regions left on `/`, a
    break keyed on "the only surface that draws a `reserved` region"
    would pass **wrongly** — repoint both to whatever this product's
    next reserved region is, or to a furnished fixture if none exists,
    in the same change. Confirm with `every-break-can-still-land`.
  - `e2e/specs/overview-degraded-grid.spec.ts`'s `aggregateOnlyIds`
    check needs a clause for this region, which varies with its own
    poll rather than with the overview aggregate — the same shape
    Story 6.8 met for `Market topology` and answered with a **sibling
    spec** rather than widening the existing one. Follow that
    precedent.

## Done when

1. A component/hook test proves: a list with one `running` row polls;
   the same list with all-terminal rows does not; a terminal state
   arriving via a re-fetch stops the poll.
2. An e2e spec (building on `overview-investigation-highlight.spec.ts`'s
   own established pattern) proves the one buildable direction of AC 8:
   with `/` already open, `POST` a new investigation via `page.request`
   (reserve a symbol no other spec investigates, e.g. `COST`) and
   assert the row appears **without a navigation**.
3. A furnished-failure component test proves the region's own `Try
again` + correlation-id treatment, matching `Market topology`'s
   established shape.
4. The `overview-market-topology-degraded.spec.ts` decision is made and
   recorded, not silently patched.
5. Both named `pnpm break` entries are repointed and re-verified; the
   degraded-grid sibling spec exists.
6. `pnpm verify` and the touched `pnpm e2e` specs are green.

## What was done — 2026-12-02

### The poll

`apps/frontend/src/use-investigations-list.ts` now holds a source
(`{ view, retry }`, `useSecurities`' shape) rather than a bare view, and polls
`GET /investigations` while the answer it is holding contains a `running` row.

**The interval is derived and both bounds are asserted.**
`INVESTIGATIONS_POLL_INTERVAL_MS = HEALTH_POLL_INTERVAL_MS / 3` = **10,000 ms**:

- `API_TIMEOUT_MS` (5,000) is the **floor**, named in that constant's own
  docblock — _it has to sit strictly below the poll interval, or a hung request
  is still outstanding when the next poll starts and the two overlap forever_,
  with `use-backend-health.ts` recorded as inheriting the obligation. This is
  the second inheritor.
- `HEALTH_POLL_INTERVAL_MS` (30,000) is the **ceiling**: the only other poll
  this application runs, about a fact that moves less often than an
  investigation's status.
- The form `ceiling / 3` is `KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3`
  and `SSE_KEEPALIVE_INTERVAL_MS = INGRESS_IDLE_TIMEOUT_MS / 3` at a third
  transport.

Both bounds have tests (`sits strictly above the request deadline`, `sits below
the slowest poll this application already runs, and is derived from it`). The
market feed's cadence is **not** in the derivation — Gate 1 rejected it by name.

**The effect depends on a boolean, not on the view.** `somethingIsRunning(view)`
reads each row's own `status`; a re-fetch that comes back still-running does not
re-arm the timer, so the cadence keeps its phase rather than becoming _the
interval plus one round trip_. A failure and an all-terminal list are both on
the not-polling side, the first because `use-securities.ts` refuses an automatic
retry by name.

### The failure

`InvestigationsListView` gained a third member, `failed`, carrying
`failure`/`requestId`/`retryable`/`retrying` as flags on one state
(`SecuritiesView`'s decision). `currentInvestigations` returns a `failure`
record; `CurrentInvestigations` draws `MarketTopology`'s three-element treatment
— sentence, control where retrying is worth offering, correlation id where one
arrived — over the held geometry, in the reservation's two-box shape. `onRetry`
is **required**. The three sentences are this region's own nouns, and a test
asserts they do not contain the topology's _no market to draw_.

### Measured, by looking rather than by a green suite

`pnpm probe --story market-currentinvestigations--<state>` over all seven
states at 1440 and 390: **342 × 259 at every one of them**, which is Task
7.6.1's own ledger figure unchanged — the failure state holds the region's
height rather than resizing the lower page. The screenshot at 390 reads
sentence / `TRY AGAIN` / `Reference 0199c0de-…`, all inside the reserved room.

### The three regression casualties

1. **`overview-market-topology-degraded.spec.ts`** — already resolved by Task
   7.6.1 (this task's own amendment says so). Re-run here as a regression check:
   **12 passed**.
2. **`scripts/breaks.mjs`' `a-region-stops-being-a-tab-stop` — NO repoint
   needed, established by running it rather than by reading it.** The task
   file's concern was that it targets this region's reserved-state text or a
   `scrollable={children !== undefined}` condition. It targets neither:
   `Region.tsx` passes `scrollable` **unconditionally** and the substitution
   removes that prop, so the break is keyed on every region on both routes that
   draw them and is indifferent to how many are `reserved`. Verbatim:

   ```
   ✓ apps/frontend/src/components/Region/Region.tsx broken → red → restored byte-identical.
     matched: tabIndex -1
   ```

   **What DID need a repoint is the entry the task file said was already
   fine**: `a-row-per-security-on-the-landing-page` (the task file calls it
   `overview-no-element-per-security`, which is the spec's name rather than the
   break's) plants its `<ul>` beside **this region's own call site in
   `MarketOverview.tsx`**, and that call site gained an `onRetry` prop in this
   change. Re-pointed, plant unchanged in substance. `pnpm break` refuses a
   dirty target and this task cannot commit, so the substitution was performed
   by hand from the registry's own `find`/`replace`: the spec went red on an
   **assertion** (`elementsAtFullUniverse` 1223 received against 732 expected,
   in _the landing route's document does not grow with the tracked universe_ —
   corrected 2026-12-02 by this task's own independent review, which
   re-performed the break and found the figures above transposed with a
   different pair, `securitiesServedUntrimmed`/`securitiesServedTrimmed`, from
   the same diffed object), the file
   was restored byte-identically, and `pnpm invariants` — which carries
   `every-break-can-still-land` — is green at **103**, which is the half that
   checks the `find` still matches.

3. **`overview-degraded-grid.spec.ts`** — an `ENUMERATED_AND_NOT_PRODUCED`
   entry rather than a seventh surface, following Story 6.8's precedent for
   `Market topology` exactly, plus a new sibling spec
   `overview-current-investigations-degraded.spec.ts` (7 states × 4 widths, one
   declared collision class, the `solid plain` treatment per row, and a
   separate `Try again` test). The grid itself: **4 passed**.

### What was run

| command                                                           | result                                                                                       |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `pnpm verify`                                                     | green — **103 invariants hold**, 822 + 1,594 + 2,270 + 63 tests, no `Unhandled Errors` block |
| `pnpm break a-region-stops-being-a-tab-stop`                      | red then restored, `matched: tabIndex -1`                                                    |
| the hand-performed `a-row-per-security-on-the-landing-page` break | red on its own assertion, restored byte-identically                                          |
| `pnpm e2e overview-investigations-live.spec.ts`                   | 2 passed (34.4s)                                                                             |
| `pnpm e2e overview-current-investigations-degraded.spec.ts`       | 8 passed (42.9s)                                                                             |
| `pnpm e2e overview-market-topology-degraded.spec.ts`              | 12 passed (43.7s)                                                                            |
| `pnpm e2e overview-degraded-grid.spec.ts`                         | 4 passed (1.9m)                                                                              |
| `pnpm e2e` ×6 neighbouring landing specs                          | 23 passed (16.2s)                                                                            |

### Two things found by running rather than by reading

**`StrictMode` makes a mount cost two list requests in the development pair**,
the first aborted immediately and answered `aborted` — which the hook drops by
design. The first draft of the poll spec asserted `served === 1` after the
mount and went red on it; it now measures growth from whatever the mount cost,
with the reason recorded beside the assertion.

**Two runs of one security both show, and a spec asserting `toHaveCount(1)`
contradicts Gate 1.** The second execution of the live spec against a backend
that had not restarted drew **two** `COST` rows — the product working. The
assertion is now _at least one_, plus a ground-truth read of
`GET /investigations` through `page.request` proving **this run's id** is in the
five rows the route answers and that the region drew that answer's tickers in
the route's own order — grounded outside the page, which is this suite's own
rule about pass-through specs.

### What is open, recorded rather than fixed

`docs/GAPS.md` gained one entry: **a run started after this list settled
all-terminal does not appear on `/` until the next page load.** That is the
stated cost of Gate 1's self-termination rule rather than a defect in it — AC
8's own direction is the other one and is built — and it is owned by _the first
producer of an investigation that is not a press on the surface currently on
screen_ (Epic 10's agent), which is Gate 1's own recorded reversal trigger for
this transport.

`INVESTIGATIONS.md` §18 carries the fuller account.
