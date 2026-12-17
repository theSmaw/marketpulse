# Task 8.3.3 — The greyscale photograph and the GAPS.md closure

**Status:** Not started
**Story:** [8.3 The Band Moves to the Header](STORY.md)
**Depends on:** 8.3.1, 8.3.2

## Objective

AC 4 is the one claim in this story nothing but a looked-at screen can
prove: that the header's band word and a finding row's `ConfidenceMark`
read as two distinguishable facts in `grayscale(1)`, at all four
widths, with both drawn for real. This is also the closing event for
`docs/GAPS.md`'s own Story 7.3 AC 5b entry, open since 2026-11-24 and
twice recorded as unmeasurable on a machine with no database.

**This machine's database is real and populated** (Task 8.2.4 found it
— the Docker daemon was stopped, not absent; 516 securities, ~48M
bars). Attempt the real photograph before considering any waiver.

## What the user can see when this lands

Nothing new — this task is verification and a documentation closure.

## Work

- Start the local database if it is not already running (`pnpm db`,
  then confirm with `pnpm ready`). Find or produce a real security
  with a non-`normal` composite band — `ANOMALY.md` §0 is the place to
  check what this store's own composite generation needs (stored daily
  closes are enough for the excess factor alone, per Epic 5's own
  close). Press `Investigate` on that security, let it reach a
  completed step with a real `ConfidenceMark`, and open
  `/investigations/:id`.
- Photograph the page at 1440/1024/768/390 in `grayscale(1)`, with the
  header's band word and at least one row's `ConfidenceMark` both
  visible in the same screenshot. State plainly, by looking rather
  than arguing, whether the two read as distinguishable facts or as
  one ambiguous scale — this is the actual check AC 4 asks for, not a
  reading of two stylesheets.
- If no non-`normal` band is reachable on this store within reasonable
  effort, say so with the real figures (how many securities were
  checked, what bands were found) and record the honest result —
  including a dated, owned waiver if the photograph genuinely cannot
  be taken — rather than closing AC 4 on the strength of the design
  decision alone.
- Close `docs/GAPS.md`'s Story 7.3 AC 5b entry: mark it discharged,
  with this story's own resolution (the collision dissolved
  structurally, and the photograph confirming the dissolution reads
  correctly) as the closing event. Leave the entry's own history
  standing rather than deleting it.
- Sweep `CLAUDE.md`'s Epic 5 close paragraph and any other live
  reference to AC 5b being owned by "Epic 8" in the abstract — correct
  it to name this story by number now that it is closed.

## Done when

1. The photographs exist (saved under `.probe/` or wherever this
   repo's own convention puts them) and the task record quotes the
   plain-looked-at verdict for each of the four widths.
2. `docs/GAPS.md`'s AC 5b entry reads discharged, with this story
   named as the closing event.
3. `pnpm links` passes (no broken cross-reference from the GAPS.md
   edit).
4. `pnpm invariants` holds, unchanged in count.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
