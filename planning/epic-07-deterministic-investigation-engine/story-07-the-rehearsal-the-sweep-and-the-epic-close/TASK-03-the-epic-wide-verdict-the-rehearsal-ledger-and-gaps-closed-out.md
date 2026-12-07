# Task 7.7.3 — The epic-wide verdict, the rehearsal ledger, and `docs/GAPS.md` closed out

**Status:** In progress — 2026-12-07
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** nothing (independent of 7.7.1/7.7.2, though citing 7.7.2's
corrections where relevant)

## Objective

Only one of this epic's six stories (7.6) published a real per-AC verdict
table; the rest are narrative, split across task files and PR bodies, and
two claimed Gate 2 reports don't exist as artefacts in the repository at
all. This task compiles the evidence into one table, resolves the handful
of criteria that genuinely need a fresh verdict rather than a citation,
registers this epic in the mechanical gate that would otherwise never know
it exists, and closes out this epic's own share of `docs/GAPS.md`.

## What the user can see when this lands

Nothing — the record.

## Work

- **The epic-wide verdict table (AC 1)**, against the corrected **56
  criteria / 57 verdict rows** (Gate 1's own correction), citing each
  story's own closing evidence rather than re-measuring it — Epic 6's own
  Task 6.9.3 format (`AC | Verdict | Instrument | Kind | Store`). Five
  criteria need a fresh verdict rather than a citation, because the
  existing records disagree with each other or with the shipped code:
  - **7.1 AC 6**: the task record says the `Investigate` control ships as
    a row at the top of the region's own body; `CLAUDE.md`'s Current State
    says it was "fixed by moving the control into `Panel`'s `meta` slot."
    Read the actual component, verdict the AC, and correct whichever of
    the two live claims is wrong.
  - **7.1 AC 10**: the browser-level half (a dead stream renders "Connection
    lost") is clearly evidenced; the AC's own explicit process-level half
    ("asserted at the process level, a spawned-child restart") has no
    citation anywhere — `pnpm test:process`'s three new tests in Task
    7.1.3 cover the SSE route's shutdown, not this sentence specifically.
    Find the real test or state honestly that it needs a fresh one.
  - **7.2 AC 2**: Story 7.2's own `STORY.md` says a reader "meets no
    visible difference" between `ok`/`refused`/`inapplicable`; Task
    7.3.4's sweep marked the corresponding `docs/GAPS.md` entry
    discharged. What actually ships: identical glyph across all three,
    distinct sentence/mark presence. Verdict as **Met with a named
    limitation** (distinct in text, identical in silhouette, condition
    owned by Epic 8's evidence panel) — defensible on the AC's own words
    and the more honest of the three readings considered at shaping.
  - **7.4 AC 5**: the AC as corrected says "no `set_graph_encoding` tool is
    built"; that same story's own Gate 1 record, ~100 lines below, says it
    "ships as a narrow wrapper around this story's one highlight." Phase 3
    confirmed no such tool exists in the codebase. Verdict the AC and give
    the Gate 1 bullet a dated strike rather than leaving both readings
    standing in one file.
  - **7.4 AC 6**: three of four pipeline stages (validate → permission
    → execute) are invariant-held; the fourth (record) is real and tested
    but has no `pnpm invariants` entry of its own. It's a one-grep claim
    (every `WORKSPACE_COMMAND` outcome reaches a reader only through
    `store.appendEvent`) — write it, with a break, under this story's own
    AC 6 rather than leaving it open by name.
  - Separately confirm **7.3 AC 5b** stays verdicted **Not Met**, owned by
    Epic 8, and say so plainly in the compiled table rather than let
    "twelve of thirteen" round up to all-met.
- **Register Epic 7 in `REHEARSAL_LEDGER_EPICS`** (`scripts/check-invariants.mjs`).
  The row floor must be chosen consciously: **4**, once the new row from
  the bullet below is added (3 existing + 1 new) — not a number carried
  over from reading the file before the new row exists. Follow Epic 6's
  own precedent for a floor raised in the same change that adds the row
  it's counting.
- **Write the fourth rehearsal row** (Gate 1's decision), for Stories
  7.1–7.3's own `Investigate` pipeline against the deployed backend —
  draft already produced at shaping, matching rows 7.4/7.5/7.6's own
  density: what no machine has ever produced (six steps completing
  anywhere), what a sitting would check (whether a ~32ms completion reads
  as a workflow executing or an instant answer wearing a progress UI;
  which steps actually answer against a store with real bars and a live
  trailing window; the correlation tool's two database reads timed inside
  a request a reader is watching, never timed on the deploy tier; whether
  a refused step reads as distinguishable from an answered one to someone
  who hasn't read the story). Leave it unwatched — whether it gets taken
  or waived is Task 7.7.4's Gate 2 question, not this task's to answer.
  **Do not mark Epic 7's close complete in this task** — registering the
  ledger with an unwatched row below its own floor is expected to print a
  waiver-shaped warning or refuse until Task 7.7.4 either takes the
  sitting or waives it explicitly; confirm which, and record the real
  `pnpm invariants` output rather than assuming.
- **`docs/GAPS.md` closed out (AC 6).** ~25 entries belong to this epic's
  own stories; confirm the count. One is already discharged in-epic
  (7.3.4/7.3.5's inapplicability sentence). Mechanise the strong candidate
  found at shaping: the literal NUL byte in `packages/shared/src/topology.ts`
  (and check `return-correlation-selection.ts` for the same byte), which
  makes every plain `grep` over this product's own graph model silently
  find nothing — a `readFileSync(path, "utf8")` scan (never a shell `grep`,
  which **is** the bug) proving the byte's absence, with its own `pnpm
break`. Leave the store-shaped, screen-reader, and reader-judgement
  entries as prose with owners — they are correctly not mechanisable.

## Done when

1. All 56/57 criteria carry a stated verdict with evidence in one table,
   the five contested ones resolved rather than cited ambiguously.
2. Epic 7 is registered in `REHEARSAL_LEDGER_EPICS` with a consciously
   chosen row floor, and the real `pnpm invariants` output after
   registering it is recorded, not assumed.
3. The fourth rehearsal row exists in `LIVE-REHEARSAL.md`, unwatched, with
   the sitting/waiver decision explicitly deferred to Task 7.7.4.
4. The `topology.ts` NUL-byte check is mechanised with its own break.
5. `pnpm verify` and `pnpm invariants` green (or honestly red on the
   rehearsal gate, with the reason stated, if registering the ledger
   surfaces it before Task 7.7.4 resolves the sitting/waiver question).

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
