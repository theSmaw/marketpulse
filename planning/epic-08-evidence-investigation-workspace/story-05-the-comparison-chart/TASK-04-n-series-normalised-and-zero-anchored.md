# Task 8.5.4 — N series, normalised and zero-anchored, with the stroke channel

**Status:** Not started
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.1, 8.5.3

## Objective

This task builds the comparison case proper — two series on one
track, the subject solid and the comparator dashed or dotted, which is
the whole reason this story exists per its own exit criterion.

## What the user can see when this lands

Selecting a `RELATIVE_MOVE` finding draws the subject and its sector
benchmark on one normalised, zero-anchored track, the comparator
dashed; selecting a `RETURN_CORRELATION` finding draws the correlated
pair, the comparator dotted. A legend above the plot names each
series by ticker with a short specimen of its own stroke.

## Work

- Widen `comparisonFrame` (from 8.5.3) to accept N series (N ≤ 2 for
  this story — a typed ceiling, confirmed at Gate 1: the reserved spec
  names exactly two patterns, dashed and dotted, so a third series has
  nothing left to draw it with. Make a third comparator a compile
  error, not a silently-reused pattern.
- Fetch the comparator's own bars via a second `useBarSeries` call,
  keyed on `comparedWith` (from Task 8.5.1's wire widening).
- The two new dash rhythms, confirmed at Gate 1: `10 4` (dashed,
  `RELATIVE_MOVE`'s comparator) and `1 4` (dotted,
  `RETURN_CORRELATION`'s comparator), both at `--chart-series`'s own
  ink and the same stroke weight as the subject — distinct from the
  plot's three existing chrome rhythms (`3 3` seam, `2 4` reference,
  `6 3` coverage edge).
- The legend: each series named by its ticker in `--font-data`, with a
  short drawn specimen of its own stroke beside it — `ConfidenceMark`'s
  own drawn-stroke-plus-word idiom, reused rather than invented. Fixed
  order: subject first, then the comparator.
- AC 4 (already structurally present via 8.5.2's refusal sentence):
  confirm the chart itself asks the right question before drawing —
  the two series' own windows and coverage must agree per Story 5.1's
  rule, read off the returned `BarSeriesView`s rather than guessed; if
  they disagree, the region (from 8.5.2) shows the refusal sentence
  and no chart, not a chart drawn over mismatched data.
- The volume plot (if one exists on this route at all — confirm
  against `VISUAL-LANGUAGE.md`'s reserved spec whether this story
  draws a volume plot below the comparison, and if so) stays
  single-series always, the subject's own volume only, never the
  comparator's.
- AC 3's greyscale photograph: both dash rhythms, at all four widths,
  confirmed distinguishable in `grayscale(1)` — trivially true since
  there is no colour difference at all between subject and comparator,
  but confirm the DASH PATTERNS themselves remain legible at the
  plot's own point density (flagged at Gate 1 as the real risk: a `1 4`
  dotted rhythm on a steep segment can degenerate toward a solid line
  — probe this specifically, don't assume the pattern survives).
- The static, visually-hidden structural sentence (from Task 8.5.2)
  updated to name both series when two are drawn.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the N-series
   geometry, the legend, and the typed two-comparator ceiling (a third
   comparator must be a compile error, proven by a `@ts-expect-error`
   test mirroring this repo's own branded-type negative-test
   convention).
2. The greyscale photograph is quoted verbatim for both dash rhythms
   at all four widths, including a specific check of dot legibility at
   the plot's own real point density.
3. `pnpm typecheck` passes.
4. `pnpm invariants` is unchanged in count.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
