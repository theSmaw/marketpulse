# Task 8.7.1 — The `--session` arm on `pnpm baselines`

**Status:** Complete — 2026-12-29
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

## What was done — 2026-12-29

### The change, in five files plus two documents

- **`apps/backend/src/baseline-session-argument.ts` (new)** — the parse and the
  **three pure refusals**: `unknown-argument`, `missing-value`, `not-a-date`,
  `outside-the-calendar`, `not-a-trading-day`. It reads nothing, so it is where
  `--session`'s whole vocabulary and prose live and where vitest can reach them.
  `toMarketDate`, `marketSessionOn` and `MarketCalendarRangeError` are **asked**
  rather than copied — there is no second definition of _what is a market date_,
  _which days the market was shut_ or _what range the calendar covers_ anywhere
  in this change.
- **`apps/backend/src/baseline-frontier.ts`** — gained `sessionIsTapeCovered`,
  **the fourth refusal**, which delegates to the same `anySubjectHoldsTheTape`
  the default frontier walk uses. One definition of _has this session got
  completed coverage_ (`> 0` bars of `BASELINE_FEED` for at least one tracked
  security), so `--session X` can never accept a session the default walk would
  have refused as a frontier.
- **`apps/backend/src/return-baseline-store.ts`** — the port method, and a note
  saying the ledger is deliberately **not** consulted on this path: the ledger
  is the tape-blind thing `tapeCoveredEnd` narrows _away_ from, so asking it
  here would reintroduce the 2026-10-15 defect on the one path a person types
  by hand.
- **`apps/backend/src/compute-baselines.ts`** — `computeBaselines(argv = [])`,
  the parse before anything else runs, and **one ternary** replacing the
  frontier derivation and nothing else. `baselineTapeFrontier` already returns
  the chosen session's own **close**, so a named session's close is the same
  shape and flows through the **same** `baselineWindowEndingAt` call: there is
  no second window derivation and no second `observed_at` expression. The
  module docblock's reversal trigger is **marked fired**, dated, with the
  reasons it did _not_ move (all five are properties of the container) and the
  next condition named.
- **`scripts/compute-baselines.mjs`** — now forwards `process.argv.slice(2)`
  and validates nothing, per this repository's _a root script is a wrapper or a
  mechanism, never half of each_. Its docblock carries the distinction the task
  asked for in as many words: the coverage derivation is the **default's**
  argument and **not a prohibition on an explicit override** — the
  coverage/bell disagreement is dangerous precisely because nobody chose it,
  and a named session is one somebody did choose, which is what the refusals
  are for.
- **`.github/workflows/backfill.yml`** — its comment claiming _"the command
  takes no arguments"_ is a live claim that went false and is corrected in
  place, with an instruction never to add `--session` to the nightly job.
- **`apps/backend/src/schema.ts` and `docs/adr/0044`** — where `0017` §1's
  "delete and re-run" amendment actually went; see below.

### Verbatim: the real run on the populated local store

`pnpm baselines --session 2026-09-10`, 34.1 s wall clock, exit 0:

```
$ node scripts/compute-baselines.mjs --session 2026-09-10
session named explicitly — `--session 2026-09-10`, scoring that session rather than `bar_coverage`'s newest
return baselines for 2026-09-10 — 60 sessions, 516 tracked securities
window 2026-06-16T13:30:00.000Z … 2026-09-10T20:00:00.000Z
measured 511, refused 5, no samples 0 (no row written)
samples 2193406 total, 4292 mean n
closing ranking for 2026-09-10 — tracked 501, eligible 501, scored 485
volume baselines on iex for 2026-09-10 — measured 0, split-refused 0, no same-tape history 516 (no row written)
volume buckets — 0 drawable of 0 with samples, 0 too few sessions, 0 zero volume, 0 empty; 0 minute samples, target 5% relative SE
drawable volume buckets — none
excess-move baselines vs sector_etf for 2026-09-10 — measured 496, refused 5 own + 0 reference, inapplicable 15 (no reference at all), no pairs 0 (no row written)
session composites for 2026-09-10 — tracked 501, scored 485, unscored 16 (no row written)
composite sets — excess+price 485; bands — normal 146, elevated 213, high 114, extreme 12
excess samples — 2123587 total, 4281 mean n, 734 min, 4620 max, against a minimum of 2500
return correlations on sip for 2026-09-10 — tracked 501 equities, eligible 496, split-refused 5, no series 0 (no pair formed)
correlation pairs — 1865 retained of 122760 computed of 122760 candidate; 0 too few overlapping samples, 0 zero variance, 20697 below significance (a cut, not a refusal), at N = 5
retained correlations — |r| 0.090–0.990, n 463–4620 (mean 4001), 1530 of 1865 same-sector (82.0%)
```

### Verbatim: before and after, counted in the database

```
-- BEFORE
 score_rows | sessions
------------+----------
        485 |        1

      observed_at
------------------------
 2026-09-11 20:00:00+00

-- AFTER `--session 2026-09-10`
 score_rows | sessions
------------+----------
        970 |        2

      observed_at       | tracked_count | scored_count | unscored_count |          recorded_at
------------------------+---------------+--------------+----------------+-------------------------------
 2026-09-10 20:00:00+00 |           501 |          485 |             16 | 2026-12-29 06:57:21.581111+00
 2026-09-11 20:00:00+00 |           501 |          485 |             16 | 2026-11-06 09:45:56.842054+00
```

**"Done when" 5 is met and it is the first time on any machine here**: the
local store holds more than one distinct `observed_at` in
`session_composite_scores`.

### Verbatim: idempotency, and the default path

**Re-running the same session changed no count** (`--session 2026-09-10` a
second time): `970 | 2` again, and the two runs' stdout `diff`ed **identical**.
What did move is `recorded_at` — `06:57:21.581111+00` → `06:58:15.434942+00` —
which is exactly `0017` §2's claim that `recorded_at` is _"what makes a re-run
visible"_, now observed rather than asserted.

**And `pnpm baselines` with no argument is unchanged**, run for real afterwards:

```
$ node scripts/compute-baselines.mjs
return baselines for 2026-09-11 — 60 sessions, 516 tracked securities
window 2026-06-17T13:30:00.000Z … 2026-09-11T20:00:00.000Z
…
correlation pairs — 1860 retained of 122760 computed of 122760 candidate; 0 too few overlapping samples, 0 zero variance, 20752 below significance (a cut, not a refusal), at N = 5
retained correlations — |r| 0.090–0.990, n 466–4620 (mean 4004), 1532 of 1860 same-sector (82.4%)
```

**No `session named explicitly` line**, the frontier chosen from coverage
(`2026-09-11`), and `1,860 retained / 82.4% same-sector` — which is
**byte-for-byte the figure `CLAUDE.md` records from the deployed generation of
2026-11-07**. The default path reproducing a figure taken two months ago is a
stronger corroboration than the test is.

### Verbatim: all four refusals, each with its own reason

```
$ pnpm baselines --session 2026-09-12
2026-09-12 is not a trading day — a weekend or a full market closure.
There is no close for `observed_at` to be, so there is nothing to score.

$ pnpm baselines --session 2029-01-02
2029-01-02 is outside the trading calendar, which covers 2024-01-01 to 2028-12-31.
A baseline cannot be keyed on a session this product has no calendar for:
guessing which days the market was shut would stamp `observed_at` with a
session that never closed.

$ pnpm baselines --session 2026-02-30
"2026-02-30" is not a market date. Expected `YYYY-MM-DD` — for example `--session 2026-09-10`.

$ pnpm baselines --session 2024-01-02
2024-01-02 is a real trading session and this store holds no `1m` `sip` bar for
any tracked security in it, so there is no completed coverage to score it against.
Scoring it anyway would stamp `observed_at` with a session the consolidated tape
never reached — the 2026-10-15 production defect by a second door. Run
`pnpm backfill` for that session first; this is also the permanent state of CI's
store, which holds 516 securities and zero bars.
```

All four exit **1**. `2026-02-30` is the case worth naming: it matches the
shape a regular expression checks and is not a day, which is why the parse asks
`isMarketDate` rather than writing its own pattern.

### Four sessions of real history now exist, which Task 8.7.5 needs

Two more invocations, one session each:

```
 score_rows | sessions
------------+----------
       1940 |        4

      observed_at       | scored_count
------------------------+--------------
 2026-09-08 20:00:00+00 |          485
 2026-09-09 20:00:00+00 |          485
 2026-09-10 20:00:00+00 |          485
 2026-09-11 20:00:00+00 |          485
```

**~34 s of wall clock per session**, one laptop, one store, one run per
session. That is the whole pass rather than the composite's share of it — the
composite reads no bars and costs no I/O at all — so what the half-minute buys
is the three baselines it is computed from. **Linear in sessions**, which is
the figure the no-range-arm boundary rests on: 34 s × 251 is 2.4 hours against
`backfill.yml`'s 90-minute job budget, which is why a range arm is its own task
with its own measurement rather than a convenience added here.

### Where `0017` §1's amendment went, and why not into `0017`

**The migration cannot be touched.** `0017` is applied, and the checksum hashes
the whole file **including comments**, so editing even a comment makes the next
deploy refuse.

**`0017` §1 names its own answer.** It says the derived-and-recomputable claim
is _"said in three places — here, in `schema.ts`, and in the ADR"_. Two of those
three are ordinary source files. So the dated amendment went into **both**:

- **`apps/backend/src/schema.ts`**, on `SessionCompositeScoresTable`'s docblock,
  immediately under the sentence that carries the same claim — the nearest
  writable home for the identical text, so a reader who reaches the claim meets
  the amendment in the same paragraph.
- **[ADR 0044](../../../../docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md)**,
  as a dated amendment, because the procedure was unexecutable for the **whole
  family** of five nightly pairs rather than only for `0017`, and because the
  reversal trigger that fired is that ADR's own as much as the module's.

Both carry the measured per-session cost, which is the half the task asked for
and the half a "the mechanism now exists" sentence would have been worth
nothing without.

### Tests

- **`apps/backend/src/baseline-session-argument.test.ts` (new), 12 tests** —
  the default arm, all five refusal words (asserted on the **word**, not the
  prose), a shape-valid non-date, both ends of the calendar range, a weekend, a
  Sunday, a scheduled holiday, the 2025 National Day of Mourning, an early
  close whose `observed_at` is 13:00 rather than 16:00, and all three arms of
  `namedSessionFrontier` against a two-line fake — including one asserting the
  predicate is asked about **that session's own bounds** rather than a derived
  instant.
- **`apps/backend/src/return-baselines.database.test.ts`** gained one case in
  the existing _window's end is per TAPE_ block, which is the only place the
  fourth refusal's real hazard is reproducible: `sessionIsTapeCovered` is
  **false** for a session holding one `iex` bar with a `bar_coverage` row
  claiming it, and **true** for the session the frontier walk chose.

### A break that would have rotted, re-anchored and re-proved

`the-baseline-window-ends-on-the-ledger-again` named the exact line
`    const frontier = await store.tapeCoveredEnd();`, which this change turns
into one arm of a ternary — so the plant would have landed inside an unfinished
expression and gone red for the wrong reason, which reads exactly like proof.
Re-anchored **one statement down**, to `const window =
baselineWindowEndingAt(frontier.coveredEnd);` — the window build, which is what
the check is actually about — with the found line still kept and the defect
still appended beside it. Re-run and confirmed red; transcript in the
orchestrator's report.

### What this task deliberately did not do

- **No change to what a score IS.** `scoreAnomaly`, `FACTOR_WEIGHTS`,
  `ANOMALY_BAND_FLOORS` and the factor set are untouched; the only thing that
  moved is **which session** is scored.
- **No loop, no range, no catch-up mode.** One session per invocation.
- **Nothing pointed at the deployed store.** Every figure above is this
  developer's local store.
