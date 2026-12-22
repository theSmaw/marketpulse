# Task 8.5.3 — One series, on this route's own `ChartAxisProvider`

**Status:** Complete — 2026-12-22

**The finding:** a comparison is normalised against each series' first
**close**, deliberately not against the first bar's `open` the price plot's own
reference rule takes — that datum exists so the picture agrees with a stated
figure, and this one exists so two lines **leave zero together**, which is the
only anchor a comparison has.
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.2

## Objective

The region built in 8.5.2 draws a chart for the first time — the
single-series case, which is both the simplest chart this story builds
and the one that proves the route's own `ChartAxisProvider` is real and
isolated before any N-series complexity arrives.

## What the user can see when this lands

Selecting a `PRICE_MOVE` or `PRICE_OBSERVATION` finding draws the
subject alone, normalised to percent change, zero-anchored, on this
route's own chart — the first real picture this region has ever shown.

## Work

- Render this route's own `<ChartAxis>` wrapper around the comparison
  region — confirmed at Gate 1 to be isolated by construction (a second
  React context instance, nothing module-level to collide with); this
  task proves that rather than re-deciding it.
- A new pure geometry function, `comparisonFrame(time, height, series[])`
  in `chart-geometry.ts` (or a sibling module if that file's size
  argues for one), reusing `timeFrame`/`placeBars`/the scale helpers
  `priceFrame` already uses, but never `DirectionalArea` — that is an
  explicitly single-series wash with no meaning for N series, per Gate
  1's own finding. For this task, N is 1.
- Fetch the subject's own bars via `useBarSeries`, normalised to
  percent change from the window's own first close (confirm the exact
  basis against `VISUAL-LANGUAGE.md`'s reserved spec).
- AC 5's mechanical guard: a `pnpm invariants` entry (with its own
  `pnpm break`) asserting this route's own component tree constructs
  its own `ChartAxis` and does not import any axis state from
  `/securities/:symbol`'s own chart modules — "scoped to this route"
  proved by a check rather than only a browser assertion.
- A real investigation on the dev pair, probed and photographed,
  confirming the single series draws correctly at all four widths.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the new
   geometry function and the region's single-series rendering.
2. The new `pnpm invariants` entry holds, and its `pnpm break` proves
   it red on the defect it exists to catch.
3. `pnpm probe` output is quoted verbatim for the real single-series
   case at all four widths.
4. `pnpm typecheck` passes.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
