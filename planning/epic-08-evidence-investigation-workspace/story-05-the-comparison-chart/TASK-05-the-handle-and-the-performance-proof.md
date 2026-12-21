# Task 8.5.5 — The handle and the performance proof

**Status:** Not started
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.4

## Objective

This task closes the story: the imperative handle this story's own
selection-wiring actually needs, and the measured proof that N series
on a held arrow key doesn't breach this product's main-thread budget.

## What the user can see when this lands

Nothing new visually — this task wires the existing selection-to-chart
behaviour through a named, typed, imperative handle rather than a
direct prop, and proves the whole route's performance for real.

## Work

- Define `ComparisonChartHandle` (mirroring `MarketTopologyHandle`'s
  own discipline: void methods, each a documented no-op while nothing
  is mounted) with a `setSubject(subject: ComparisonSubject | null)`
  method — one nullable argument, `MarketTopologyHandle.setHighlight`'s
  own precedent, because clearing is the path that gets forgotten if
  it's a separate method.
- `ComparisonSubject` is a typed value derived from a finding (its
  kind, the subject ticker, the optional comparator) — never a
  `WireFinding`, never a finding id. A handle taking an id would have
  to reach into the route's own event log to resolve it, which is
  exactly the component-internals reach Gate 1 decision 5 exists to
  prevent.
- Wire this story's own selection effect (the route translating "which
  step is focused" into "what the chart draws," built across Tasks
  8.5.2–8.5.4) through this handle's own setter — confirming, in the
  task record, that this is the handle's real, present caller, not a
  hypothetical one. Document that a later, deterministic producer
  (Epic 10's) inherits the same stable call for free.
- The performance proof (AC 7): extend `scripts/investigation-instrument.mjs`
  (this epic's own kept instrument, per Task 8.3.2's/8.4.3's own
  precedent of extending rather than writing a sixth) with an arm that
  holds an arrow key for a real duration (platform auto-repeat,
  roughly six subject changes across the timeline) while a two-series
  comparison is selected and a live batch arrives. Three channels,
  each proved by a plant: `long-animation-frame`, an rAF-gap recorder,
  a script clock — `longtask` alone is known to report nothing on a
  real-but-under-channel frame.
- Measure at the default window AND at the 9,750-bar cap with both
  comparator series drawn at full length — the cap regime is the one
  this story's own Gate 1 correction flagged as genuinely unmeasured
  by any existing figure in this repository.
- Read the load average before the run, never during; single worker;
  state plainly if the figure breaches and, if so, name the real lever
  (fewer series, a bound on comparator window length) as a Gate-1-style
  question for the Product Owner rather than deciding it unilaterally.
- Run the whole assembled feature once more by hand against both
  `/investigations/:id` and `/securities/:symbol`, confirming the
  security page's own chart and `ChartAxisProvider` are untouched —
  the one regression risk a chain of individually-correct tasks could
  produce together.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the handle
   and its no-op-while-unmounted guarantee.
2. The performance instrument's figures are quoted verbatim for both
   the default window and the 9,750-bar cap, under a held arrow key.
3. `pnpm verify` passes.
4. `pnpm invariants` is unchanged in count, or gains exactly the entry
   named in Task 8.5.3 if that task's own check landed here instead.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
