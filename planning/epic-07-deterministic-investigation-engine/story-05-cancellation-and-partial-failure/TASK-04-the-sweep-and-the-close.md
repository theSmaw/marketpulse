# Task 7.5.4 — The sweep and the close

**Status:** Not started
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
