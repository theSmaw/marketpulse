# Task 8.4.3 — The probe and the browser pass

**Status:** Not started
**Story:** [8.4 The Timeline & the Keyboard Model](STORY.md)
**Depends on:** 8.4.1, 8.4.2

## Objective

The focus-ring clearance, the tab-stop coverage, and a real status
transition under a focused reader are all layout and timing claims
nothing below a browser can prove. This task runs the whole assembled
keyboard model for real and holds the same holistic-check discipline
Story 8.1's and Story 8.2's own closes proved load-bearing.

## What the user can see when this lands

Nothing new — this task verifies Tasks 8.4.1 and 8.4.2's work in the
integrated application. If it finds a real defect, the fix lands here.

## Work

- `pnpm probe /investigations/<a real id>` at all four widths, with a
  row focused and with a row's evidence open, photographed at 8× per
  the Design-work note (measure, don't compute): the row's own inset
  ring against the row pitch and both neighbours' glyphs; the row ring
  against the chevron's own ring inside the fourth grid column; the
  evidence wrapper's own ring against the sticky-footer clearance at
  `1440x680` and `1440x500`.
- Re-run `expectEveryRegionIsATabStop(page, { atLeast: 1 })` for
  `/investigations/:id` and confirm the timeline's own stop is reached
  in the same single named region Story 8.1 already established — no
  new region, no change to the asserted count.
- A real `document.activeElement` check through a live
  `queued`→`running`→`completed` transition on a focused row, seeded
  against a real investigation on the populated local store (per Story
  8.2's and 8.3's own close — the database just needs `pnpm db`
  running), proving AC 4 for real rather than only at the unit level.
- New e2e coverage: the whole keyboard path end to end (`Tab` to the
  region, `Down`/`Down` to a step, `Enter` into its evidence, `Escape`
  twice back out, `Up` to the previous step) on a real investigation,
  seeded on a symbol confirmed unused elsewhere in the suite.
- Run the whole assembled feature once more by hand against both
  `/investigations/:id` and `/securities/:symbol`, specifically
  checking that the security page's own checklist is byte-identical
  (no `timeline` prop passed, chevron still in the sequential tab
  order there) — the one regression risk two individually-correct
  tasks could produce together without either seeing it.

## Done when

1. Every `pnpm probe` invocation above is quoted verbatim in this
   task's record, with the measured ring clearances stated as figures.
2. The real `document.activeElement` transition check is quoted
   verbatim, pass or fail.
3. The new e2e spec passes.
4. `pnpm verify` passes.
5. Any defect found by this task's own holistic pass is recorded with
   what combination of prior tasks produced it.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
