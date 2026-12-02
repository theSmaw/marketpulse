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
