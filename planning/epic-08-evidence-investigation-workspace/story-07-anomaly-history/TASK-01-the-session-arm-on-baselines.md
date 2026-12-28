# Task 8.7.1 — The `--session` arm on `pnpm baselines`

**Status:** Not started
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** nothing

## Objective

**Without this task, the rest of this story cannot be seen by anybody.**

Measured at Gate 1, by querying the stores rather than inferring:

| Store                   | `session_composite_scores` | passes | distinct sessions    |
| ----------------------- | -------------------------- | ------ | -------------------- |
| CI / `marketpulse_bare` | **0**                      | 0      | **0**, permanently   |
| this developer's store  | 485                        | 1      | **1** — `2026-09-11` |
| the deployment          | ~20,000                    | ~40    | **≤40**, unverified  |

`pnpm baselines` **takes no arguments**. Its window comes from
`bar_coverage` — the last session the backfill has **completed** — and it
scores exactly `window.sessions[window.sessions.length - 1]`, upserting on
`(security_id, observed_at)`. So running it sixty times writes **one session
sixty times**. There is no loop over sessions and no catch-up path.

Three consequences, all load-bearing:

1. **A history of more than one row is unreachable on every machine a
   developer or a gate can touch.** The region's entire subject matter is
   undrawable where it is built and reviewed.
2. **`0017` §1's stated procedure is unexecutable.** It says a weight, floor,
   unit-mapping or factor-set change is _"a **delete and a re-run**, never a
   backfill"_. That was written when the table held one session. Today the
   real procedure is: delete ~40 sessions and draw one row until forty more
   nights have passed. **A governing document asserting an unavailable
   mechanism is this repository's named defect class.**
3. **A missed nightly run is a permanently unrecoverable hole.** The next run
   writes the _new_ session; the skipped one is never revisited.

`compute-baselines.ts`' own docblock pre-committed to this: its stated
reversal trigger is **_"the first reader that must score a session the nightly
runner has not yet written"_**, and this story is it.

## What the user can see when this lands

**Nothing on screen.** This is the one enabling task in the story and it is
justified by the table above rather than by convenience. It is paid off by
**Task 8.7.2**, which is the first commit that draws a row, and by **Task
8.7.5**, which is the first time more than one row is rendered anywhere.

## Work

- Add a **`--session <YYYY-MM-DD>`** argument to `pnpm baselines` /
  `compute-baselines.ts`, scoring that session instead of
  `bar_coverage`'s newest. **The no-argument behaviour is unchanged** — the
  nightly job in `backfill.yml` must keep working byte-identically, and
  `scripts/compute-baselines.mjs`' own docblock explains why the window is
  read from coverage rather than a flag (coverage and the bell disagree
  between them, and the disagreement is invisible in the stored row). That
  argument is about the **default**, not about forbidding an explicit
  override, and the distinction goes in the docblock.
- **Refuse rather than guess** on a session that is not a trading day, is
  outside `market-calendar.ts`' checked-in 2024–2028 table, or has no
  completed bar coverage. A refusal here is cheap; a silently wrong
  `observed_at` writes a row claiming a session that never closed — which is
  exactly the live production defect of 2026-10-15 (the tape-blind ledger
  stamping a generation for a session that had not opened) arriving by a
  second door.
- Keep the upsert semantics: re-running a session **replaces** its rows rather
  than appending, so the command is idempotent per session.
- Unit tests for the argument parsing, the refusals, and that the default path
  is unchanged. `pnpm test:scripts` covers the wrapper; the mechanism's tests
  live beside it in `src`.

## Boundaries

- **No change to what a score IS** — the weights, the floors, the factor set
  and `scoreAnomaly` are untouched. This task changes **which session** is
  scored and nothing about **how**.
- **No loop and no catch-up mode.** One session per invocation, named
  explicitly. A range arm invites someone to point it at a year and discover
  the ~12 s/session cost at scale; if that is wanted it is its own task with
  its own measurement.
- **Never pointed at the deployed store from a developer machine.**
  _Production only tells the truth._ The deployed history is written by the
  nightly job alone.

## Done when

1. `pnpm baselines --session 2026-09-10` writes a pass row and score rows for
   that session, on a populated local store, and the figure is quoted
   verbatim in this file.
2. `pnpm baselines` with no arguments behaves exactly as before — proved by a
   test, not by inspection.
3. A non-trading day, an out-of-calendar date and a session with no completed
   coverage are each **refused with a named reason**, not scored.
4. Re-running the same session twice leaves the same row count (idempotent).
5. The local store holds **more than one distinct `observed_at`** in
   `session_composite_scores` — the first time any machine here has.
6. `compute-baselines.ts`' reversal trigger is marked **fired**, with the date
   and this task's number, rather than left reading as pending.
7. `0017` §1's "delete and re-run" sentence gets a **dated amendment** saying
   the mechanism now exists and what it costs per session.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
