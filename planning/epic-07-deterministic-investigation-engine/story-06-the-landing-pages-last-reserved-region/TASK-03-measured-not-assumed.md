# Task 7.6.3 — Measured, not assumed

**Status:** In progress — 2026-12-02
**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** 7.6.1, 7.6.2

## Objective

AC 5 (height stability) and AC 7 (fetch-and-poll cost) are both
measurement claims, not suite claims. This task takes the real figures
this story owes, using the existing instrument rather than building a
new one, and closes out the remaining acceptance criteria's test
coverage.

## What the user can see when this lands

Nothing new — this is verification, not a feature. The region's
behaviour is unchanged; what changes is that its two measured claims
now have real numbers behind them.

## Work

- **AC 7's instrument**: `scripts/overview-instrument.mjs` (Epic 4's
  own `/`-specific tool — `assertProductionBuild()`, `LOAD_CEILING`,
  four channels including the commit-counter arm that produced "2
  renders per applied batch") already exists and already proves itself
  on `prove-instrument.mjs`. **Add one arm, do not write a new
  instrument**: `/` driven at feed cadence with (a) zero investigations
  held, (b) five held with one `running`. Report the **commit count per
  applied batch** as the headline figure (the one the arm load cannot
  corrupt), and the poll's own network cost as a **second, explicit
  axis** — a poll interval is a re-render source Epic 4's own figures
  never contained, and conflating the two would misattribute cost.
  Every absolute browser-side figure carries the ×1.00 caveat (not the
  Node tight-loop one) per this epic's own established distinction.
- **AC 5's instrument**: `pnpm probe /` at all four widths, **and** the
  `--viewports` height pairs this region's own row-3 content floor
  needs (1440×500 at minimum, matching the pairs `Market topology` and
  `Unusual activity` are already known to be sensitive at). States to
  probe: zero investigations, one, five, and the truncated
  ("Showing 5 of _N_") state.
- **AC 3's tab-stop coverage**: extend `overview-region-order.spec.ts`'s
  `expectEveryRegionIsATabStop` assertion to a seeded many-investigations
  state as well as the default zero state — the zero state is what CI
  reaches by default and is the easy case; seed via `page.request` to
  reach the harder one.
- **AC 2's coverage**: confirm this region's own source files are in
  `one-home-for-imperative-navigation`'s existing corpus walk (it
  covers every shipped source file in three trees, so a new region
  directory should already be covered mechanically — confirm rather
  than assume).
- **Test-isolation discipline, named explicitly for whoever writes these
  specs**: `investigation-store.ts` is one in-memory store per backend
  process, and `pnpm e2e` runs spec files in parallel against that one
  backend. Never assert a row **count**, a **first row**, or an
  **ordinal position** in any spec that isn't this story's own reserved
  symbol; always assert by a symbol no other spec investigates.
- **Regression re-measure**: cold-load `/` on a production build (the
  existing `overview-instrument.mjs` harness) and confirm the published
  Epic-4 baseline (447 DOM nodes, 0 of 10 loads over 50 ms, worst rAF
  gap 24.7/34.7 ms) is not breached by this region's own markup and
  poll.

## Done when

1. The new instrument arm's figures are quoted verbatim in this task's
   own completion record — commit count per batch, with and without a
   running investigation; the poll's own cost as a separate figure.
2. `pnpm probe` screenshots exist for all four content states at all
   four widths plus the 1440×500 height pair, with the measured height
   figure stated (not "unchanged" — a number).
3. `overview-region-order.spec.ts` passes with a seeded many-row state,
   not only the default zero-row one.
4. The cold-load regression re-measure is reported against the Epic 4
   baseline, in the same channel-proved-by-a-plant method `CLAUDE.md`
   requires.
5. `pnpm verify` and `pnpm e2e` (touched specs) green.
