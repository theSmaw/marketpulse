# Story 8.4 — The Timeline & the Keyboard Model

**Status:** **Complete — 2026-12-21, accepted by the Product Owner at
Gate 2.** All three tasks shipped (8.4.1–8.4.3, PRs #765–#767), plus
the Phase 3 sweep (#768). 7 of 7
acceptance criteria met — AC 2 met with a deliberate divergence (the
roving group is keyed on queue position rather than literal `stepId`,
which a queued row doesn't have); AC 5 and AC 6 corrected at Gate 1
before any code was written (AC 5's per-step announcement reversed a
decision already recorded by name in shipped code; AC 6's "header and
evidence bands" named regions this route doesn't have). A real,
three-story-old latent focus defect (`Row`'s own `key={step.id ??
index}` changing identity at `queued → running`) was found and fixed,
proved by a real browser transition showing the key fix and its own
recovery backstop are each independently sufficient.
[`WORKSPACE.md`](../WORKSPACE.md) §8 is this story's own account.
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.2
**Epic scope covered:** Investigation timeline, Investigation-step status

## Description

**The event log already guarantees everything an ordered list needs** —
`seq` is 1-based, monotonic per investigation, append-only. What it does
not guarantee is a **time axis**: most event kinds carry no instant of
their own (`InvestigationEventBase` is `{seq, investigationId}` only);
instants exist only on `STEP_STARTED.startedAt`,
`STEP_COMPLETED`/`STEP_FAILED.durationMs`,
`INVESTIGATION_COMPLETED.completedAt`,
`INVESTIGATION_CANCELLED.cancelledAt`, and `Evidence.retrievedAt`. This
story's timeline is **ordered by `startedAt`, not by a time axis** — the
cheaper, sufficient shape for what a reader needs (when did each step
actually run, relative to the others), deferring a wire-format change
across every event kind until a story genuinely needs to plot time rather
than order.

**The checklist's own conventions do not extend here, because it has
nothing to reach.** It is a `<ul>` of `<li>` with one `role="status"` and
zero interactive elements. This is the first investigation surface with
real interactive content inside it, so the keyboard model is new: a
**roving list keyed on `stepId`**, never on index or on `status` (which
changes under a running reader's hands), clamped rather than wrapped — the
same shape ranked rows and the topology's own tree walk already use.
`Up`/`Down` move between steps; `Enter` on a step moves focus into its
evidence card (Story 8.2's); `Escape` returns to the step.

**A running investigation mutates rows under a reader, which `Region`'s
existing dropped-focus backstop does not reliably catch.** Story 6.4 found
that backstop fires only when `Region` itself re-renders, not when
component-owned state removes the focused element — a `queued` row
becoming `running` is exactly that shape. This story's own recovery keeps
focus on the step the reader was on, by `stepId`, through every status
transition.

**The live region has exactly one owner.** The checklist already owns a
`role="status"`; a second one on this page would be two speakers for one
fact. This story's timeline is that one owner, announcing step completion
and the run's terminal summary (reusing `describeRunOutcome` unchanged);
the evidence band stays silent and is read by navigating to it, never
announced on selection.

## What the user can see when this story lands

The six steps on `/investigations/:id` draw in the order they actually
ran rather than their fixed queue position, each with its own duration,
outcome glyph and claim. A reader can move between steps with the arrow
keys, press Enter to reach a step's evidence, and press Escape to return
— and a step changing status under their hands never drops them to the
page body.

## Acceptance criteria

1. Steps render ordered by `startedAt`; a step that started later than
   queue position would suggest draws later, and `queued` steps (which
   have no `startedAt`) draw in their original queue order after every
   started step.
2. The timeline is one `Region`-held roving list; `Up`/`Down` move
   between steps, clamped at the first and last, keyed on `stepId`.
3. `Enter` on a focused step moves focus into that step's own evidence
   card when it has one; `Escape` returns focus to the step.
4. A step's own status transition (e.g. `running` → `completed`) while a
   reader has it focused does not drop focus to `<body>` — verified by
   reading `document.activeElement` through a live transition, the same
   method Story 6.4 used to prove its own recovery.
5. The timeline is the sole owner of this page's live region; selecting a
   finding or expanding its evidence never speaks.
6. `expectEveryRegionIsATabStop(page, { atLeast: n })` covers this region
   alongside the header and evidence bands from Story 8.1.
7. A cancelled or partially-failed run's steps draw `not run` for
   never-started steps and the run-level sentence Story 7.5 already
   builds, reused rather than re-derived.

## Design work

The timeline's visual rhythm should read as a grown version of the
checklist's own row geometry (glyph, description, duration) rather than a
new vocabulary — the two surfaces describe the same steps and should look
like it. A focus ring on a disclosure control needs the same measured
clearance this product's history keeps finding missing on a first pass
(photograph at 8×, don't compute).

## Out of scope

- A time-axis rendering of the timeline — deferred until a story actually
  needs one; `occurredAt` on `InvestigationEventBase` is the wire-format
  change that would unlock it, and is not built here.
- The evidence card's own content (Story 8.2's).

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
