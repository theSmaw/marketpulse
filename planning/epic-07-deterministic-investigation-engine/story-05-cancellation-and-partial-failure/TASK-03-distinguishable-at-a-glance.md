# Task 7.5.3 — Distinguishable at a glance

**Status:** In progress — 2026-11-30. Reassessed against what Tasks 7.5.1
and 7.5.2 actually shipped: (a) 7.5.2 found a cancellation with zero
steps started is structurally unreachable (the orchestrator always
starts step 1 before any `await`) — this task's own two cancelled
shapes (line 33, 66) already assume at least one step ran, so no
amendment is needed there. (b) 7.5.2's review flagged, but did not fix,
that the transient `Stopping…` control state has no visual treatment
beyond its own label — **decided: stays out of this task's scope**,
since this task's own `pnpm probe` sweep and "Done when" list are
scoped to terminal shapes (completed/cancelled/failed), not the
in-flight control state. Left as its own flagged, undecided item in
Task 7.5.2's own record.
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

## What was built — 2026-11-30

**New module, one home for one sentence**:
`apps/frontend/src/investigations/run-outcome.ts` —
`describeRunOutcome(state)`, `tallyRunSteps(steps)`, `stepNeverRan(state,
step)`, exported through the module's own barrel. Drawn by
`InvestigationChecklist` and spoken by `use-investigation.ts`'s
`liveRegionText`: one string, two renderings.

The sentence, by terminal shape — `undefined` (nothing drawn, nothing new
spoken) for a run where every step completed; `5 of 6 steps completed, 1
failed.`; `None of the 6 steps could answer.`; `Stopped after 3 of 6 steps.`;
`Stopped after 4 of 6 steps, 1 failed.`; `The investigation failed after 4 of 6
steps.` Both of this task's two cancelled shapes land in the same arm and
differ only in the count, which is the point.

**`not run` went in, and the fallback `—` was not needed.** Measured before
committing to it, `pnpm probe --story … --all` at all four widths:
`duration.notRun` is **49 × 18**, identical to an ordinary `12 ms` cell, at
1440, 1024, 768 and 390. One line, no wrap, zero new layout — the column has
been `8ch` of reserved room since Task 7.1.4.

**The live region's terminal branch gained two arms**, leading with the outcome
and following with the finding count; `confidenceCountSummary`'s zero-findings
fallback was split into `findingCountClause` so an all-failed run does not say
_no findings produced_ after _None of the 6 steps could answer._ The
plain-completed arm is unchanged.

**`docs/GAPS.md` gained the fourteenth screen-reader entry**, stating plainly
that the mechanism is unchanged and the strings are new, and what the honest
re-measure reaches. **Corrected at review, 2026-11-30**: the draft said the
other three sentences _cannot be produced on any machine this product has_,
which is true of a **store** and false of a **machine** — see the review note
at the foot of this file.

**`INVESTIGATIONS.md` §17** carries the fuller account.

### Done-when, one by one

1. **Probe sweep — done, and it IS this task's acceptance evidence for AC 8,
   not a green suite.** Six states photographed together, in colour and in
   `grayscale(1)`, from two new grid stories
   (`investigations-investigationchecklist--terminal-shapes` and
   `…--terminal-shapes-in-greyscale`), read at 1440 and at 390: completed with
   nothing failed (no sentence at all), completed with one step failed,
   completed with every step failed, stopped with three never run, stopped with
   the running step finishing anyway, and the orchestrator-failed arm. Each
   differs from the others by a **word, a numeral or a glyph silhouette** —
   there is no hue anywhere in any of them. The four single-state stories were
   probed individually at all four widths for the layout figures, because the
   workshop grid is not responsive and its 390 reading is meaningless.
2. **The run-level sentence is asserted per terminal shape** —
   `run-outcome.test.ts` (24 tests) and a new block in
   `InvestigationChecklist.test.tsx`, including `1 failed`/`2 failed`, `1
step`/`2 steps`, and a sweep over every shape at denominators 1–6 refusing
   `1 steps` and `n step`.
3. **The live region's new arms are asserted by text content, not a DOM
   snapshot** — nine new tests in `use-investigation.test.ts`, each driving the
   real hook through the real stream to a real terminal event.
4. **The `docs/GAPS.md` entry exists**, with its reason stated.
5. **`overview-investigation-highlight.spec.ts` was extended** rather than a
   parallel spec written: a ninth test drives a real run to its terminal event,
   asserts six `completed` rows with **no** outcome sentence and **no** `not
run` (the ordinary path's own regression guard), then issues a real cancel
   against the settled run and asserts every row's status and text is identical
   to before it. **What it does not claim, and cannot**: a cancellation that
   stopped a step, or a step that threw — neither is producible on any store
   this product has (Task 7.5.2's measurement, and every tool refusing rather
   than throwing on a zero-bar store).
6. **`pnpm verify` exit 0**, `102 invariants hold.`, `packages/shared` 791
   tests, `apps/backend` 1,587, `apps/frontend` **2,220**, `test:scripts` 21,
   `test:process` 63, and **no `Unhandled Errors` block anywhere in the run**.
   `pnpm e2e overview-investigation-highlight.spec.ts` — **9 passed**;
   `pnpm e2e security-investigate.spec.ts` — **4 passed**.

### What AC 8 is honestly owed

**"Distinguishable at a glance" is verified by a person looking at the probe
sweep and by nothing below it.** `pnpm e2e` cannot force a tool to throw and
cannot land a cancel inside this pipeline's own 32 ms, so the two pictures this
task exists for are unreachable from a browser — and the probe grids are
Storybook rather than the real route. Stated here rather than implied by a green
suite, the same shape as Story 7.2's own AC 2.

### Two smaller findings

- **`InvestigationChecklist`'s `NBSP` constant is `U+0020`**, not a no-break
  space — found by a test failing against ` `. The name is wrong rather
  than the behaviour; left alone rather than renamed inside a shipped constant,
  and noted in the test that found it. `NOT_RUN_WORD` beside it **is** a real
  `U+00A0`.
- **The workshop's permutation grid places each checklist's siblings in
  separate cells.** This component renders a fragment — a live region, the list,
  and now the outcome sentence — and `stories.module.css`' grid treats each as
  its own item, so the first probe of the new grid photographed a label sitting
  beside the previous state's sentence. The two new grids wrap each checklist in
  a `<div>`; the pre-existing `AllPermutations`/`InGreyscale` grids have the
  same shape with two items rather than three and were left alone.

### No check was added, so none is owed a break

This task added no `pnpm invariants` entry. The one candidate — _the run-level
sentence has one home_ — is left as a reviewer's call rather than taken
unilaterally: the builder is imported by both readers today, a second copy would
be caught by nothing, and the clause a re-implementer could not avoid writing is
not obvious enough to write at the end of a task whose scope is the rendering.

## Review, 2026-11-30 — two findings and one decision

**The invariant was WARRANTED and is now added.**
`one-home-for-the-run-outcome-sentence` asserts that each of
`Stopped after `, `completed,`, `could answer.` and
`The investigation failed ` is written in exactly one source file under
`apps/frontend/src` — `investigations/run-outcome.ts` — with comments stripped
and tests and stories excluded. **The clause a re-implementer cannot avoid
writing is the words themselves**: a second producer of this sentence has to
spell its own vocabulary, so a copy that calls its helper `runSummary` is
caught identically to one that calls it `describeRunOutcome`. The precedent is
`one-home-for-the-coverage-phrase`, which exists for exactly this arrangement —
a drawn sentence and a spoken sentence about one fact, where nothing renders
both at once and two copies that disagree are **two green suites**. Anchored on
literals that must be FOUND rather than absent, so a rewording goes red and
names its new home. `pnpm invariants` now holds **103**.

The break is registered as `run-outcome-sentence-twice` — the live region's
author rewording their copy for the ear, keeping the found line and appending
beside it. **`pnpm break` could not run it** (the harness refuses a dirty
target and every file in this change is uncommitted), so it was performed by
hand: the plant went red as `1 of 103 invariants failed`, on
`one-home-for-the-run-outcome-sentence` and on the `"Stopped after "` clause —
the right check, the right clause, and the only failure — and the file was
restored and checksum-compared (`be30b387…` before and after). **Run
`pnpm break run-outcome-sentence-twice` once this is committed.**

**A claim in the record was too strong, and the correction is a measurement.**
The record above, `INVESTIGATIONS.md` §17.4 and `docs/GAPS.md`' fourteenth
entry each said the non-ordinary sentences cannot be produced on any **machine**
this product has. True of a **store** — a zero-bar store makes every tool
_refuse_, which is an outcome — and false of a machine:
`calculate_rolling_correlation` is the one step that reads a database and its
`await tool.run(…)` sits inside `scripted-agent-provider.ts`' per-step `try`,
so an unreachable database **rejects**. Measured at review, against the real
shipped build: `PORT=3099 DATABASE_PORT=5499 node apps/backend/dist/index.js`,
one `POST /investigations` for `NVDA`, and the stream answered **6
`STEP_STARTED`, 5 `STEP_COMPLETED`, 1 `STEP_FAILED`,
`INVESTIGATION_COMPLETED`** — `5 of 6 steps completed, 1 failed.` exactly,
against 6 and 6 on the same build with the database up. So one of the four new
sentences is **listenable today**, which is what the `docs/GAPS.md` entry now
names as its re-measure instead of declaring it impossible. The e2e spec's own
wording was already correct (it says _store_) and is unchanged.

**The two smaller findings above were checked and both stand.** `NBSP` is
`U+0020` on `HEAD` (`git show HEAD:…` — commit `ba65f4c3`, Task 7.1.4), so it
is genuinely pre-existing; `AbnormalMove.tsx`'s own `NBSP` is **the same
defect**, which is where this one was copied from, so renaming or repairing it
is a two-site change in a shipped constant and correctly out of this task's
scope. Its one observable consequence is visible in the probe: a held cell
collapses to zero height (`description 1335×0` on the never-run rows) rather
than reserving a line — harmless here, because the `duration` cell beside it
sets the row's 18 px track either way. And the permutation-grid wrapping fix
was confirmed to touch only the two new grids; `AllPermutations` and
`InGreyscale` are byte-unchanged in the diff.

**The two headline figures were re-taken independently rather than accepted.**
`duration.notRun` is **49 × 18** at 1440, 1024, 768 and 390, identical to an
ordinary `12 ms` cell at the same widths, and the outcome sentence is **one
line (16 px) at 390 in every one of the six shapes** — probed per story with
`--all`, which is the flag the original figures needed and which a reader
repeating them without it will not see.
