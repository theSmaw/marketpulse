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

**No `session named explicitly` line**, and the frontier chosen from coverage
(`2026-09-11`).

**The corroboration, stated precisely, because the first draft of this
paragraph got it wrong.** `82.4%` is the same-sector share `CLAUDE.md` records
for **this developer's store** — _"82.4% on the one developer store measured
first"_ — so what the no-argument run reproduces is **this laptop's own figure,
two months later, from the same store**. That is real reproducibility of the
default path and is worth stating; it is **not** agreement with the deployment
and must not be read as such.

Three corrections to what the draft claimed, each checked with
`grep -n "82.4\|83.6\|1,853\|1,860\|1,865" CLAUDE.md`, which returns exactly two
lines:

- `82.4%` is **the developer store's**, not the deployment's. The deployed
  figures beside it are **83.6%** and **1,853 edges**.
- **`1,860` appears nowhere in `CLAUDE.md` at all.** Only the same-sector
  percentage matched anything; the retained count was never a published figure
  to agree with.
- So this is **not** "byte-for-byte the deployed generation" and **not**
  "stronger corroboration than the test". It is one store reproducing itself,
  which the test does not cover and which is therefore worth having — and
  nothing more than that.

This is `measure rather than cite` landing on a **citation**: the figure was
read off this repository's own summary rather than off the line that produced
it, and the summary names two stores one line apart.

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
- **[ADR 0044](../../../docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md)**,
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

**The wrapper itself is tested by nothing, and this task's own brief was wrong
about that.** The Work section above says _"`pnpm test:scripts` covers the
wrapper"_; it does not and never did. `ls scripts/*.test.mjs` is **one file**,
`check-deployed.test.mjs`, and nothing in it greps `baselines` — so
`scripts/compute-baselines.mjs` had no test before this change and has none
after it. The brief's sentence is left standing above as the record of what was
asked; this is the correction.

**No wrapper test was added to make the sentence true**, deliberately. After
this change the wrapper is a build-exists check and
`computeBaselines(process.argv.slice(2))` — three lines of forwarding with no
branch, no vocabulary and no decision in it, because every one of those moved
into `baseline-session-argument.ts` specifically so vitest could reach them. A
test over the remaining three lines would have to `import()` `dist/` and spawn a
process to assert that forwarding forwards; what it would protect is the one
shape in this file that a reader can check by looking at it. **What is actually
untested is therefore the argument `process.argv.slice(2)`** — and the four
refusal transcripts in this record are a person having exercised exactly that,
through the real wrapper, against the real build.

`the-baseline-window-ends-on-the-ledger-again` named the exact line
`    const frontier = await store.tapeCoveredEnd();`, which this change turns
into one arm of a ternary — so the plant would have landed inside an unfinished
expression and gone red for the wrong reason, which reads exactly like proof.
Re-anchored **one statement down**, to `const window =
baselineWindowEndingAt(frontier.coveredEnd);` — the window build, which is what
the check is actually about — with the found line still kept and the defect
still appended beside it. Re-run and confirmed red; transcript in the
orchestrator's report.

### A FIFTH refusal, found by review — the window, not only the date

**The taxonomy above was wrong about its own coverage** and the review caught
it. _A date outside the calendar is refused_ was true of a **date** and never of
a **window**: `2024-01-02` through `2024-03-26` — **59 real trading days** —
passed all four refusals and then **threw** inside `baselineWindowEndingAt`,
because `lastMarketSessions(60, …)` walks off the start of the calendar.
Verified rather than reasoned about:

```
2024-01-02 THROW MarketCalendarRangeError : 2023-12-31 is outside the trading calendar, which covers 2024-01-01 to 2028-12-31. Extend MARKET_CALENDAR in packages/sh…
2024-03-26 THROW MarketCalendarRangeError : 2023-12-31 is outside the trading calendar, which covers 2024-01-01 to 2028-12-31. Extend MARKET_CALENDAR in packages/sh…
2024-03-27 OK first= 2024-01-02
2024-03-28 OK first= 2024-01-03
```

Two things made the throw worse than a refusal: it names **`2023-12-31`**, a
date the operator never typed and cannot connect to what they asked for, and it
recommends **extending `MARKET_CALENDAR`**, which repairs a different problem —
the calendar is not what is short, the history is, and no store here holds bars
in 2023 either.

**It was unreachable in practice only by coincidence of data**: `sessionIsTapeCovered`
runs first and no store here has bars that far back. That is a property of the
stores, not of the code, and it is exactly the shape this repository treats as a
defect — a stated taxonomy claiming a case it does not cover.

`window-reaches-before-the-calendar` is now its own refusal word, asked **last**
because it is the only one here about the baseline's own **depth** rather than
about the calendar. **The boundary is derived, never spelled**:
`earliestScorableSession()` walks the calendar's own first session forward
`BASELINE_LOOKBACK_SESSIONS - 1` times, so `2024-03-27` appears nowhere in the
module and moves on its own if either the lookback or
`MARKET_CALENDAR_RANGE.firstDate` changes.

Through the real wrapper, both sides of the boundary:

```
$ pnpm baselines --session 2024-03-26
2024-03-26 is a real trading day, and a 60-session window ending on it reaches
back before 2024-01-01, where the trading calendar stops. The baseline
would be computed over fewer sessions than it claims, or not at all.

The earliest session this product can score is **2024-03-27**. Name that or later.
Extending `MARKET_CALENDAR` backwards would also work and is almost certainly not
what you want: the store holds no bars that far back either.

$ pnpm baselines --session 2024-03-27
2024-03-27 is a real trading session and this store holds no `1m` `sip` bar for
any tracked security in it, so there is no completed coverage to score it against.
…
```

**The boundary hands off cleanly**: `2024-03-26` is refused by the window
clause, and `2024-03-27` passes it and falls through to the **next** refusal in
the chain rather than to a throw. Two tests assert it from both sides, the
second also asserting that at the boundary the window really does build — 60
sessions, reaching exactly to `2024-01-02` and no further — asked of the same
function that used to throw.

### The nightly job's "never add `--session`" is now a mechanism

The first version of this change wrote that rule into `backfill.yml` as a
**comment**. That is this repository's most-recorded defect class — _a claim
about a mechanism reads identically whether the mechanism is there or not_ — and
it was sitting in the same change that created the hazard.

`pnpm invariants` now holds **112**, the new entry being
`the-nightly-baseline-names-no-session`: no workflow invokes `pnpm baselines`
with an argument. The corpus is **every workflow** rather than `backfill.yml` by
name, because whoever schedules this pass has to invoke the command — which also
closes the dodge of adding a second workflow rather than editing the one the
comment is in. A comment that merely _mentions_ the flag is skipped, so the
paragraph forbidding it is not itself the thing that fails. Zero invocations is
a failure, because a grep whose anchor has moved reads exactly like a pass.

**The naive draft was confirmed green on the defect first**, which is the half
of the procedure that is easy to skip. The check the comment itself invites is
_does the workflow still state the rule_ — and against a nightly job carrying
`pnpm baselines --session "$(date -u +%F)"`:

```
naive draft — rule is stated in the workflow: true
naive draft verdict: PASS
```

Green, with the paragraph forbidding the flag sitting **directly above the line
using it**. Guarding the prose guards the one thing that cannot go wrong.

The real check, against the same planted file, red **for the offender clause**
with the other 111 still collecting:

```
  ✗ the-nightly-baseline-names-no-session
    1 scheduled invocation(s) of `pnpm baselines` carry an argument:
      backfill.yml: pnpm baselines --session "$(date -u +%F)"
    …
1 of 112 invariants failed.
```

`pnpm break the-nightly-baseline-names-a-session` is registered in the same
change and verified: `✓ .github/workflows/backfill.yml broken → red → restored
byte-identical. matched: the-nightly-baseline-names-no-session`. Its plant
**appends a second invocation** rather than editing the real one, so the
registry's own `find` survives its own break — and that is also the likelier
defect of the two, a "catch-up" step added beside the nightly run.

### What this task deliberately did not do

- **No change to what a score IS.** `scoreAnomaly`, `FACTOR_WEIGHTS`,
  `ANOMALY_BAND_FLOORS` and the factor set are untouched; the only thing that
  moved is **which session** is scored.
- **No loop, no range, no catch-up mode.** One session per invocation.
- **Nothing pointed at the deployed store.** Every figure above is this
  developer's local store.
