# Task 7.5.4 — The sweep and the close

**Status:** Complete — 2026-11-30, awaiting Gate 2 Product Owner acceptance.
**Story:** [7.5 Cancellation & Partial Failure](STORY.md)
**Depends on:** 7.5.1, 7.5.2, 7.5.3

## Objective

A collection of completed tasks is not automatically a completed story.
This task verifies the integrated behaviour end to end, sweeps every
document this story's own measurements fall on, and closes the story at
Gate 2.

## What the user can see when this lands

Nothing new — this is the record, not the product, the same shape as
Story 7.4's own documentation sweep.

## Work

- **End-to-end verification**: the tester re-runs the full regression
  sweep (`pnpm verify`, the backend/frontend suites touching
  investigations, `pnpm invariants`, `pnpm e2e` on the touched specs);
  the BA checks all 8 corrected acceptance criteria against the shipped
  code with evidence; UX/design look at the integrated states via
  `pnpm probe`; the technical analyst checks system coherence; the
  technical architect judges whether `STEP_FAILED`/`INVESTIGATION_CANCELLED`
  deserve anything beyond their already-written `PRODUCT_SPEC.md` §33
  amendment (expected answer: no new ADR — Task 7.5.1's own shaping
  found this is a vocabulary extension within ADR 0050's existing frame).
- **The hung-tool gap**, named at Gate 1 shaping but not fixed (AC 1
  scopes cancellation to "a reader's action, not a timeout"): a tool that
  never resolves leaves a run `running` forever, un-evictable, with
  `POST /investigations`' idempotency handing the stuck run back forever
  — the identical stuck state Task 7.2.1 closed once already for a
  thrown tool. Record in `docs/GAPS.md` with a reversal trigger: _the
  first tool whose own read has no timeout of its own_.
- **`docs/GAPS.md`'s existing zero-peers entry** (owned by this story per
  Story 7.4's hand-off) gets its re-owner recorded, per the Gate 1
  decision: "the first surface that is supposed to tell a reader why no
  highlight was placed" (Epic 8's evidence workspace, named as the likely
  home).
- **`CLAUDE.md`'s Current State** gains Story 7.5's own paragraph,
  following the established pattern for this epic — what shipped, what
  was found false or corrected from the original ACs (the AC 2
  contradiction, AC 4's unbuildable example, AC 5's structural retry
  blocker), what shipped open with owners (the hung-tool gap, the 14th
  screen-reader entry, `INVESTIGATION_FAILED`'s producerless state, the
  `Stop` control's practical unobservability against today's ~32 ms
  pipeline).
- **`LIVE-REHEARSAL.md`** gains a row for Story 7.5, unwatched, naming
  what a sitting would check (whether a reader notices a failed step's
  sentence; whether `Stop` is discoverable even though it may never be
  caught mid-press; whether the run-level summary reads as careful or as
  broken).
- **Sideways check**: grep this story's own documents for every `Story
N.M`/`Owner:` line written during Tasks 7.5.1–7.5.3 and confirm each
  lands in the sibling document it names, recording the count checked
  (per `CLAUDE.md`'s own standing rule that this step is skipped more
  often than it should be).

## Done when

1. Every one of the 8 (corrected) acceptance criteria has a stated
   verdict with evidence in the Gate 2 report.
2. `docs/GAPS.md` carries the hung-tool gap and the zero-peers re-owner,
   each with a condition rather than a story number.
3. `CLAUDE.md` and `LIVE-REHEARSAL.md` are updated.
4. The sideways-hand-off count is stated, not assumed to be zero.
5. The Product Owner has accepted the story at Gate 2, and the close
   commit is made only after that acceptance.

## What was done — 2026-11-30

**All four `Done when` document items complete; item 5 (Gate 2
acceptance) is what this PR waits on.**

- **`docs/GAPS.md`** gained the hung-tool/no-timeout entry (reversal
  trigger: _the first tool whose own read has no timeout of its own_)
  and the zero-peers entry's re-owner was updated to the condition Gate
  1 decided ("the first surface that is supposed to tell a reader why
  no highlight was placed", Epic 8 likely).
- **`CLAUDE.md`** gained Story 7.5's own paragraph in Current State,
  and one stale claim from Story 7.4's own paragraph (the zero-peers
  gap being "owned by Story 7.5") was corrected in the same change,
  since it would otherwise have gone false the moment this file was
  read again.
- **`LIVE-REHEARSAL.md`** gained an unwatched row for Story 7.5, naming
  three things only a sitting returns (whether a failed step's sentence
  reads as honest or as broken; whether `Stop` is discoverable at all
  given it may never be caught mid-press; whether the run-level
  summary reads as careful or as a fault).
- **Sideways check, counted rather than assumed.** `grep -o "Story
[0-9]\+\.[0-9]\+"` over this story's own `STORY.md` and four task
  files returns **35** occurrences — but that pattern cannot see an
  epic-level hand-off by construction, since Epic 10 and Epic 8 are not
  yet decomposed into stories. A second pass, `grep -o "Epic [0-9]\+"`,
  found the real candidates: **2** pre-existing `Epic 10` mentions (in
  `TASK-02-cancellation-for-real.md`, both already folded into
  `docs/GAPS.md`'s own entries) and **3** pre-existing `Epic 8`/`Epic
12` mentions in `STORY.md` (the zero-peers gap and two already-closed
  out-of-scope decisions, neither new). Of the 35 `Story N.M` hits,
  every one is a backward reference to an already-closed story (7.1,
  7.2, 6.4, 6.8, 6.9, 3.10, 7.7) or this story naming itself — none
  carries a forward obligation a sibling story's own file could act on.
  **The one genuine miss**: the two `Epic 10` mentions — the hung-tool
  gap and `Stop`'s measured observability figure, both explicitly
  scoped in this story's own prose to "Epic 10's model-driven runs" —
  had reached `docs/GAPS.md` but **not** Epic 10's own `EPIC.md`, which
  is exactly the gap this check exists to catch (its own precedent:
  Story 6.9's close found and fixed the identical miss one epic over).
  Added a new "Handed here by Story 7.5's close" section to
  `planning/epic-10-ai-assisted-investigations/EPIC.md`, in words that
  epic's own decomposition can act on rather than a link back here. The
  zero-peers gap's own re-owner is a condition rather than a firm
  epic assignment ("likely home: Epic 8"), so no corresponding write
  into Epic 8's `EPIC.md` was made — forcing one would overstate a
  decision Gate 1 deliberately left open.
- **`STORY.md`** gained a dated amendment to the Gate 1 record (`Stop`'s
  observability going from a prediction to a measurement) and its own
  status line updated to reflect all four tasks complete.

### Gates

`pnpm verify` and `pnpm links` both green on the documentation-only
diff; no source files touched by this task.

## For a stakeholder — a status report, 2026-11-30

This is the record, not the product — nothing changed on any screen.
Every acceptance criterion this story now has is verdicted with
evidence in the Gate 2 report presented alongside this PR. Two real
things were found doing the sweep rather than assumed clean: a stale
claim in `CLAUDE.md` (fixed in the same change) and a genuine missing
sideways hand-off to Epic 10 (fixed by writing it there). Gate 2
acceptance is the one thing this task does not do for itself.
