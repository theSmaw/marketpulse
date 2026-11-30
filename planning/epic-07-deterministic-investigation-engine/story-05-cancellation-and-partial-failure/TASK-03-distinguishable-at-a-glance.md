# Task 7.5.3 — Distinguishable at a glance

**Status:** Not started
**Story:** [7.5 Cancellation & Partial Failure](STORY.md)
**Depends on:** 7.5.1, 7.5.2 (needs both the failed-step and
cancelled-run states to exist to be judged together)

## Objective

AC 8 requires that a cancelled or partially-failed investigation's final
state read with no ambiguity about which steps succeeded, failed, or
never ran. Tasks 7.5.1–7.5.2 produce the underlying states; this task is
what makes the combination legible — a run-level summary sentence, a
"never ran" word on the rows that never started, and the live region
saying all of it once, correctly.

## What the user can see when this lands

A sentence above or beside the checklist stating the outcome plainly —
`5 of 6 steps completed, 1 failed`, `Stopped after 3 of 6 steps`, `None
of the 6 steps could answer` — and every queued-but-never-run row reading
`not run` rather than looking identical to a row still waiting its turn.
A screen reader hears the same facts once, in the existing terminal
announcement.

## Work

- **A run-level summary sentence**, one home, in the register this
  region's existing `.untracked`/denominator sentences already use
  (`Movers`/`Market breadth` precedent: state the population and the
  cut). Covers every terminal shape this story adds: all-completed
  (unchanged), some-failed, all-failed, cancelled-with-some-never-run,
  cancelled-with-the-running-step-finishing-anyway.
- **`not run` in the checklist row's existing, already-reserved
  duration column** (`8ch`, currently a held `NBSP`) for a `QueuedStep`
  whose run reached a terminal `cancelled` or `failed` state — zero new
  layout cost if it fits; **probe first**
  (`pnpm probe /securities/NVDA --within "Abnormal-move indicators"` at
  all four widths, on a run forced into each new terminal shape) before
  committing to it over a plainer `—`.
- **The live region's terminal branch gains two arms** (cancelled,
  completed-with-failures) beside the existing confidence-count summary
  — one region, one write, matching Task 7.3.3's own "a count, not a
  transcript" decision. No per-step failure announcement (six steps
  failing independently inside one ~32 ms run would queue six polite
  writes no listener could parse). Counted-noun agreement (`1 failed`
  vs `2 failed`, `1 step` vs `2 steps`) written once and tested at
  n = 0/1/2 — this product has shipped the wrong-count defect once
  already (Story 6.8).
- **A new `docs/GAPS.md` entry — the 14th screen-reader item** — stating
  plainly that the mechanism is unchanged (same persistent region, same
  writer) but the strings are new, and that whether a polite update
  written ~30 ms after a reader's own keystroke queues behind or
  replaces the "running" sentence is the same unanswerable this list
  already carries eleven times over. State it; do not defend its
  absence.
- **Verify, do not assume, Story 7.4's survival (AC 6)** once a real
  cancelled/partially-failed run exists end-to-end: already-rendered
  findings and the graph highlight must still read exactly as before —
  extend the existing browser spec rather than writing a parallel one.

## Done when

1. `pnpm probe` screenshots at all four widths, in greyscale, for: some
   steps failed, all steps failed, cancelled with steps never run,
   cancelled with the running step finishing anyway — each visibly
   distinct from a normal completed run and from each other, by glyph or
   word, never by hue alone.
2. The run-level sentence is asserted by a component test for each
   terminal shape, including correct pluralisation at the boundary
   counts (1 vs 2).
3. The live region's new arms are asserted (text content, not a DOM
   snapshot) for each terminal shape.
4. The `docs/GAPS.md` 14th screen-reader entry exists, with its reason
   stated rather than implied.
5. `overview-investigation-highlight.spec.ts` (or its extension) passes
   against a real cancelled and a real partially-failed run.
6. `pnpm verify` and `pnpm e2e` (the touched specs) are green.

## Note on AC 8's own verification ceiling

"Distinguishable at a glance" is a visual claim; nothing below `pnpm e2e`
sees a layout, and `pnpm e2e` itself cannot force a real tool to throw
(CI has zero bars and no provider — every tool there refuses, never
throws). This task's own `pnpm probe` sweep is therefore the acceptance
evidence for AC 8, not a mechanical gate — record this plainly in the
task's own completion note rather than claiming a green suite proves it,
the same shape as Story 7.2's own AC 2.
