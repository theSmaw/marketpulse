# Task 7.6.4 — The sweep and the close

**Status:** In progress — 2026-12-02
**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** 7.6.1, 7.6.2, 7.6.3

## Note: two of the three `docs/GAPS.md` entries already exist

Pulled forward during Tasks 7.6.1 and 7.6.2's own fix-up passes, for the same
reason the degraded-topology spec's positive control was pulled forward: a
route docblock made a claim about a `docs/GAPS.md` entry before this task
existed to write it. Already present: the no-auth visibility limitation
(`GET /investigations` is not scoped to a visitor...`) and the degraded-region
entry (`Panel`'s `reserved` state is no longer reachable on any real route...`).
This task's own remaining `docs/GAPS.md` work is the other two: AC 5's
person's-own-look entry, and the process-lifetime-store honesty question.

## Objective

A collection of completed tasks is not automatically a completed
story. This task verifies the integrated behaviour end to end, sweeps
every document this story's own measurements and decisions fall on,
and closes the story at Gate 2.

## What the user can see when this lands

Nothing new — this is the record, not the product, the same shape as
Stories 7.4 and 7.5's own documentation sweeps.

## Work

- **End-to-end verification**: all 8 corrected acceptance criteria
  checked against the shipped code with evidence; `pnpm verify`,
  `pnpm invariants`, `pnpm e2e` on every touched spec.
- **`docs/GAPS.md` entries** for: AC 5 (a person's-own-look claim,
  `pnpm probe` is the evidence, not a green suite); the "whose
  investigations" no-auth limitation named at Gate 1 (every visitor
  sees every other visitor's investigations; this product has no
  authentication in V1 scope, so this is accepted rather than decided
  differently); the process-lifetime-store honesty question (a deploy
  or restart empties the list, and the region's own zero-state
  sentence must not overclaim about what a restarted process can
  honestly assert — name the condition, Epic 12's persistence, that
  discharges it).
- **`ADR 0050`'s dated amendment**, recording the data-transport
  decision from Gate 1 (a new `GET /investigations` route and summary
  type; the self-terminating poll; the explicit rejection of tying this
  region to the market-feed cadence or to a new SSE stream) in the
  decision record that already owns "how investigation state reaches a
  browser."
- **`EPIC.md`'s own hand-off from Epic 4's close**, which this story
  was built against, gets a dated note confirming each of the four
  named constraints was honoured (or, if measurement found otherwise,
  corrected with the real figure) — the same discipline Story 7.5's own
  sweep applied to its Epic-10 hand-off, but checking INTO a hand-off
  this time rather than writing one out.
- **`CLAUDE.md`'s Current State** gains Story 7.6's own paragraph — what
  shipped (the last of `/`'s seven regions filled; "every region on `/`
  now holds something" as the headline fact this completes), what was
  corrected from the original ACs (AC 4 struck as vacuous, AC 8 struck
  to one direction, the cadence-coupling paragraph struck), what
  shipped open with owners (the no-auth visibility gap, the
  process-restart honesty question).
- **`LIVE-REHEARSAL.md`** gains a row for Story 7.6, unwatched, naming
  what a sitting would check (whether a reader notices a row update
  without a reload; whether the "every visitor sees every investigation"
  reality reads as surprising or broken to someone who has not read
  this story; whether five rows feels like enough or like a region
  that's hiding something behind "Showing 5 of 9").
- **Sideways check**: grep this story's own documents for every `Story
N.M`/`Epic N`/`Owner:` line written during Tasks 7.6.1–7.6.3 and
  confirm each lands in the sibling document it names — the same
  discipline Story 7.5's own close applied, which found a real miss
  that time. State the count checked, not assumed to be zero.

## Done when

1. Every one of the 8 (corrected) acceptance criteria has a stated
   verdict with evidence in the Gate 2 report.
2. `docs/GAPS.md` carries the three named entries, each with a
   condition rather than a story number where applicable.
3. ADR 0050's dated amendment, `CLAUDE.md` and `LIVE-REHEARSAL.md` are
   updated.
4. The sideways-hand-off count is stated, not assumed to be zero.
5. The Product Owner has accepted the story at Gate 2, and the close
   commit is made only after that acceptance.
