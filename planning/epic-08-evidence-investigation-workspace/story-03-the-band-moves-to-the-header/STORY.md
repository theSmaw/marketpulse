# Story 8.3 — The Band Moves to the Header

**Status:** Not started
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.1
**Epic scope covered:** Confidence/evidence-quality states; closes Story 7.3's AC 5b

## Description

**This story closes a gap that has been open since 2026-11-24.** Story
7.3's AC 5b asked whether a `ConfidenceMark` and an `AnomalyBadge` band
chip, sitting in one row, read as two different facts to a person in
greyscale — and it could not be measured, because no screen in this
product had ever put the two in one row. `/securities/:symbol` stacks
them as vertical siblings roughly 12 px apart; this workspace was named as
the first surface that would ever draw the collision for real.

**Gate 1 decided to dissolve the collision rather than draw it (Epic 8's
own Gate 1 record, decision 2).** The band says how unusual the subject
security is **today**; the confidence mark says how well evidenced **this
one claim** is. Those are facts about different things — the security and
the claim — and this story puts them at the levels of the page that
actually match: the band once, as a word, in the workspace's own subject
header (the same treatment `Unusual activity`'s own region heading
already uses since Task 5.6.7, and the same reasoning — a chip is a
property of the selection, a word in a heading is a property of the day),
and the confidence mark on each finding row, exactly as it already draws
on the security page's checklist.

**What is already mechanically held, and what it does not establish.**
`the-confidence-mark-spends-no-fill-and-no-colour` and
`confidence-and-band-never-share-a-component` guarantee the mark draws no
box, no border, no `min-width` and no colour, while every band state
draws a filled or bordered lozenge — a real guarantee about the two
components' shapes **in isolation**. It is not a confirmation that the
pair reads as two different facts to somebody looking at one screen.
Photographing this story's own header, with both present, in
`grayscale(1)` at all four widths is what actually answers AC 5b.

## What the user can see when this story lands

The workspace's subject header states the security's current anomaly band
(`elevated` / `high` / `extreme`, or nothing where the security has no
score) as a plain word beside the subject's ticker and name — spending
none of the amber ramp, which already resolves four other meanings to one
hue. Each finding row below it keeps its own confidence mark, unchanged.
Nowhere on the page does a band chip and a confidence mark sit in one row.

## Acceptance criteria

1. The workspace header states the subject's current anomaly band as a
   word, never a filled chip, and never spends `--anomaly-high` /
   `--anomaly-extreme` or any part of the amber ramp.
2. Where the subject has no score (no composite generation has ever run,
   CI's and a fresh store's permanent state), the header states that
   plainly rather than a placeholder or a default band.
3. No element on `/investigations/:id` renders an `AnomalyBadge` and a
   `ConfidenceMark` in the same row.
4. The header's band word and each finding's confidence mark are
   photographed together at 1440/1024/768/390 in `grayscale(1)`, and the
   two read as distinguishable facts rather than one compound scale —
   recorded with the photographs, not asserted from argument.
5. `docs/GAPS.md`'s entry for Story 7.3's AC 5b is closed, with this
   story's own resolution recorded as the closing event (closed by design
   rather than by coexistence).
6. `confidence-and-band-never-share-a-component` and
   `the-confidence-mark-spends-no-fill-and-no-colour` both still hold —
   this story proves a design decision around them, it does not touch the
   invariants themselves.

## Design work

The header word's typographic treatment should read as a fact about the
day (matching `Unusual activity`'s own region-heading idiom) rather than
as a diminished chip — same weight class as the rest of the header, not a
smaller or greyed-out echo of `AnomalyBadge`. Confirm against the canvas
before drawing: this is the first place a band appears as text in a
subject-identity context rather than in a ranked-list heading.

## Out of scope

- Any change to `AnomalyBadge` or `ConfidenceMark` themselves.
- The security page's own existing stacked layout (`/securities/:symbol`)
  — unchanged by this story.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
