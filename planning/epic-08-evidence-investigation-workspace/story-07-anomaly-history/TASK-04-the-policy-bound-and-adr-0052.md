# Task 8.7.4 — The policy bound, and ADR 0052

**Status:** Complete — 2026-12-31
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** 8.7.3

## Objective

A stored score is a **cache of a policy**, not a record of an observation. A
column of scores from different nights invites a comparison that is only sound
while the yardstick held still. This task makes the region say over what span
its rows are comparable, and records the decision where a decision belongs.

**The story's own premise was false and correcting it is the whole design.**
`0017` records the policy — `price_weight 40 · excess_weight 35 ·
volume_weight 25 · elevated_floor 32 · high_floor 63 · extreme_floor 73`, per
session, check-constrained, with the migration saying _"it is where the POLICY
lives"_. Only a **version label** is absent, which is strictly weaker: a label
says two rows differ; the parameters say **how**.

## What the user can see when this lands

One clause in the region's footer: that every drawn row was scored under one
set of weights and band floors, and — when that stops being true — a stated
**break** in the series rather than a silent omission.

## Work

- Per session, compare the pass row's **six** policy figures against the
  reading bundle's `FACTOR_WEIGHTS` / `ANOMALY_BAND_FLOORS`. Draw every
  session that matches; **state a break** at any session that does not.
- **The clause says "weights and band floors" and never "policy."** This is
  not pedantry and it is the single most important sentence in this task: a
  factor's own **derivation** is recorded nowhere, and that is the change
  that actually fired in this product's history. Epic 5's excess-span defect —
  a session-to-date move ranked against a five-minute distribution, 485 rows
  wrong, `58.8%` of the universe at its own 99th percentile — **moved no
  column**. `price_rank = 97` under the old definition and the new one is the
  same byte. Vouching for exactly what is recorded is ADR 0029's
  partial-provenance rule.
- **Write ADR 0052** (confirmed next free: `0051` is highest on disk and in
  `docs/adr/README.md`). Proposed title: **_A stored score's policy is read
  from the pass that wrote it, and a history states its breaks rather than
  stamping a version_.** It must carry:
  - the **three policy dimensions** and which are covered — (1) combination
    policy, stored and detectable; (2) factor set / cohort, stored and
    detectable, ADR 0046 decision 2; (3) **factor derivation, recorded
    nowhere and detectable by nothing**;
  - why the cohort rule is a **necessary but insufficient** proxy for policy —
    it is sound in the direction it is used (differing factor set ⇒ not
    comparable) and blind to dimension 3 by construction;
  - why **ADR 0042's precedent does not transfer**: `security_memberships`
    begins the day somebody writes it _because membership is irrecoverable_,
    whereas `0017` §1 says dropping either table "loses nothing that cannot be
    rebuilt from `market_bars`". Stamping a version pays 0042's price without
    buying its protection;
  - that this extends **ADR 0044's** pass-row convention and **ADR 0046's**
    cohort rule onto an axis neither considered — 0046's rule is
    **cross-sectional** (securities at one instant, where the policy axis is
    trivially constant because one pass applies one policy); a history is
    **longitudinal**, which is where it first becomes live;
  - the measured fact that **one** policy tuple has ever existed, and that no
    row computed under the broken excess policy has ever existed in this table
    (weights/floors set 2026-10-22, defect repaired 2026-10-26, `0017` landed
    2026-10-28 — the table postdates the repair by two days);
  - **two reversal conditions**, as conditions: _the first session whose
    recorded weights or band floors differ from the reading bundle's_, and
    _the first change to a factor's derivation that leaves every factor state
    unchanged_.

### The checks this owes, because a guard that is prose is not a guard

Two entries and two breaks, in the same change:

- **a history read that selects score rows without the pass row's policy
  columns is the defect** — key the clause on **the join**, not on a type
  name, because the join is what a re-implementer cannot avoid.
- **a dropped or broken session is counted, never silent** — the defect the
  next author writes is `rows.filter(agreed)` with the count thrown away,
  which draws a shortened history that looks complete.

**And a real gap in an existing guard, found at Gate 1 and to be closed here
rather than discovered later:** `a-ranked-score-list-is-one-cohort` keys its
corpus on files that **rank** composite scores. A history **orders by time**,
so the invariant's claim is right and **its corpus clause will not reach this
story's files**, while the comparability hazard is identical with the axis
turned. Either widen the corpus clause or add the sibling — but **do not
assume the existing check covers this surface**, and write the break as the
file the next author would write (`CLAUDE.md`'s own rule: confirm the check
passes **wrongly** first, keep that transcript, then fix, then confirm red).

## Boundaries

- **No new column and no migration.** The identity is derived.
- **No recompute-on-read** — re-minting a history under today's policy from
  the stored factor answers is technically possible and is wrong for `0017`
  §5's stated reason: it would hide a producer/reader disagreement that storing
  the minted figures exists to make **detectable**. Somebody will propose it;
  the counter-argument goes in the ADR.
- **No reader-facing control** for choosing or comparing policies.

## Done when

1. The footer clause renders, says "weights and band floors", and is proved
   over a seeded store holding two differing policy tuples — the state no real
   store has ever been in.
2. ADR 0052 exists with the content above, and `docs/adr/README.md` is updated.
3. Both new `pnpm invariants` entries exist with `pnpm break` entries, each
   break confirmed **red for the right reason** — an assertion failure with
   other checks still collecting, and on a multi-clause guard, **which
   clause**.
4. The cohort check's corpus gap is closed or explicitly widened, with its own
   break.
5. `0017` §5's and `composite-score.ts`' reversal triggers are evaluated in
   writing — fired or unfired, with the date.

## What was built — 2026-12-31

### The clause, and the budget that decided its wording

`spanClause` in `apps/frontend/src/market/scored-sessions.ts` counts
`policyBreak` over **every carried session** and appends one of two strings to
band 4:

- **`Weights and band floors unchanged.`** (34 characters) — the state of every
  store that exists.
- **`Weights or band floors changed.`** (31) — never drawn on any route, on any
  machine.

Withheld entirely where nothing is scored, which is every gated machine and
every one of the fifteen landmarks: `maximumClause`'s own rule, and ADR 0029's
false impression in one sentence.

**The brief said band 4 had "roughly a line of headroom at 390" and that is
false** — measured first, before any wording was chosen, by setting the real
element's `textContent` and counting line boxes (`getClientRects()` over a
`Range`, distinct `top` values):

```
=== 390 × 780   footer h=48/48  lines=3
=== 768 × 800   footer h=48/48  lines=3
=== 1024 × 900  footer h=48/48  lines=2
=== 1440 × 900  footer h=48/48  lines=2
    "Our nightly pass has not run before 2026-08-14. Scored out of 75, not 100
     — one of the three factors had no data."
```

Band 4's two existing clauses take **all three** reserved lines at 768 and 390.
So the budget for a third clause is **about 39 characters**, and the binding
widths are 390 and 768 rather than 1440. Candidates, appended to the **widest
producible** head (`Scored out of 40 to 75, not 100 — a factor with no data is
left out.`) rather than to today's:

| Clause                                       | ch  | 390   | 768   |
| -------------------------------------------- | --- | ----- | ----- |
| `Weights and band floors unchanged.`         | 34  | **3** | **3** |
| `Weights or band floors changed.`            | 31  | **3** | **3** |
| `One set of weights and band floors.`        | 35  | **3** | **3** |
| `Earlier weights or band floors differ.`     | 38  | **3** | **3** |
| `Weights or band floors changed once.`       | 36  | 4     | 3     |
| `Comparable back to 2026-08-20 only.`        | 35  | 4     | 3     |
| `Not one set of weights and band floors.`    | 39  | 4     | 4     |
| `Weights and band floors unchanged here.`    | 38  | 4     | 4     |
| `All under one set of weights and floors.`   | 45  | 4     | 4     |
| `Weights or band floors changed 2026-08-20.` | 42  | 4     | 4     |

**Word-wrap decides, not the character count** — 38 fits where 35 does not —
which is why every figure above is a measurement rather than arithmetic.

**What the budget cost is the date.** Every wording that named the session the
figures changed at ran to a fourth line and **64 px**, and a break state one
line taller than the ordinary state would make the region two heights and step
the lower page **the one time it matters**. So a reader learns _that_ the
yardstick moved inside this record and not _where_. `docs/GAPS.md` carries that
as its own entry, with a re-measure and an owner, rather than it being smoothed
over.

**The break arm is deliberately the shorter of the two**, so a band that fits
the agreement arm cannot fail to fit the break arm. A unit test asserts that
ordering, because the real figure is the probe's and a cheap guard is what stops
an edit inverting it.

### Nothing else changed

**The backend is untouched by this task** — the route body is byte-identical,
because `toAnomalyHistoryResponse` has derived `policyBreak` since Task 8.7.2
and only the browser was missing. No new column, no migration, no
recompute-on-read, no reader-facing control.

### The three dimensions, and the one sentence that matters

The clause says **"weights and band floors"** and never **"policy"**, asserted
by a unit test rather than left to review. ADR 0052 carries the table: the
combination policy (stored, detectable), the factor set (stored, detectable —
ADR 0046 decision 2), and **a factor's own derivation (recorded nowhere,
detectable by nothing)**. Epic 5's excess-span defect was the third and it
**moved no column** — `price_rank = 97` under the old definition and the new one
is the same byte — so the clause must not imply it vouches for the derivation.

## Measured facts, re-taken rather than cited

Read off this developer's own store on 2026-12-31, read-only, two `select`s:

```
score rows     [{"n":8235}]
policy tuples  [{"price_weight":40,"excess_weight":35,"volume_weight":25,
                 "elevated_floor":32,"high_floor":63,"extreme_floor":73,
                 "passes":17,"oldest":"2026-08-14T20:00:00.000Z",
                 "newest":"2026-09-11T20:00:00.000Z"}]
```

**Exactly one policy tuple over 17 passes and 8,235 rows**, so `policyBreak` is
absent on every row this product has ever written.

The three dates, from `git log` rather than from the brief:

| Date       | What                                                        |
| ---------- | ----------------------------------------------------------- |
| 2026-10-22 | the weights and the floors set (`composite-score.ts`, #612) |
| 2026-10-26 | the excess-span defect repaired (#615)                      |
| 2026-10-28 | `0017` added (#616)                                         |

**The table postdates the repair by two days**, so no row computed under the
broken excess policy has ever existed in it.

## What it looks like on the real route

`pnpm probe /securities/NVDA --within "Anomaly history" --all`, and a second
pass reading the rendered text and its line boxes:

```
=== 1440 × 900   region 419×268   population 419×32   footer 419×48   lines=3
=== 1024 × 900   region 446×268   population 446×32   footer 446×48   lines=2
===  768 × 800   region 318×268   population 318×32   footer 318×48   lines=3
===  390 × 780   region 308×268   population 308×32   footer 308×48   lines=3
=== 1440 × 680   region 419×268   population 419×32   footer 419×48   lines=3
=== 1440 × 500   region 419×268   population 419×32   footer 419×48   lines=3

band4: "Our nightly pass has not run before 2026-08-14. Scored out of 75, not
        100 — one of the three factors had no data. Weights and band floors
        unchanged."
```

**268 px at all six pairs, unchanged**, and `document scrollHeight` is
**20719 / 24058 / 30898 / 32370** — byte-identical to the figures Task 8.7.3
recorded before this clause existed, so the lower page moved by nothing.
`/securities/SPY` (the landmark state, where the clause is withheld) is
**419×268 / 446×268 / 318×268 / 308×268** as well.

The break arm, in Storybook (`Market/AnomalyHistory →
WeightsOrFloorsChanged`), which is the only place either machine can draw it:

```
=== 1440 × 900  rows=4 footer 48 lines=3
  "… Scored out of 35 to 75, not 100 — a factor with no data is left out.
   Weights or band floors changed."
===  390 × 780  rows=4 footer 48 lines=3   (identical string)
```

**Four rows in both arms** — the record is drawn whole — and note the head here
is the _two-maxima_ grammar, which is longer than today's route clause, so the
fit holds against a wider head than the route can currently produce.

## The checks, and the four breaks

`pnpm invariants` holds **115** (113 before).

**`a-history-of-scores-reads-the-policy-that-minted-them`** — every shipped file
that issues `selectFrom("session_composite_scores")` also names
`session_composite_score_passes` and its six policy columns. Keyed on **the
join**, never on a type name, because the join is what a re-implementer cannot
avoid; it does **not** require a SQL `join`, because both shipped readers use two
statements deliberately. Anchored against vacuity on there being a reader at all.
Today's corpus is two files, both green.

**`a-broken-session-is-counted-never-dropped`** — two clauses for two authors.
No shipped `.filter(` may mention `policyBreak` or `disagreed` (the drop); and
the one reader must still read the flag and must never compare it to `false`
(agreement **is** the absence, and the wire predicate refuses a `false`).

**The cohort gap is widened explicitly rather than assumed away.**
`a-ranked-score-list-is-one-cohort`'s corpus is files that **rank**, which is
cross-sectional — and on that axis the policy is trivially constant, because one
pass applies one policy to every row it writes. `Anomaly history` orders by time
and ranks by nothing, so not one of its files reaches `selectByScore` or
`compareByScore`. Widening `ORDERS` to admit a time order was **rejected**: every
surface that draws a series orders by time, so the corpus would become _every
chart_ and the required partition would be meaningless on most of it. What
shipped instead is a third clause in that check asserting the **existence of the
longitudinal sibling by id** — because a comment saying _the other half is over
there_ is a claim about a mechanism, and this repository's own rule is that such
a claim owes something mechanical in the same change.

### The breaks, performed by hand, each red for the right reason

`pnpm break` **refuses on a dirty target** and three of the four targets are
this task's own edits, with no commit permitted here — so each was performed by
the same mechanism by hand (read, checksum, substitute, run
`check-invariants.mjs`, restore, re-checksum). **`restored: sha matches` on all
four.**

| Break                                                | Result                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| `a-history-reader-that-skips-the-pass-policy`        | `1 of 115` — `a-history-of-scores-reads-the-policy-that-minted-them`           |
| `a-broken-session-filtered-out-of-the-record`        | `1 of 115` — the **filter** clause, named in the message                       |
| `a-policy-break-compared-to-false`                   | `1 of 115` — the **`=== false`** clause, a different message in the same guard |
| `a-ranked-cohort-check-with-no-longitudinal-sibling` | `1 of 115` — `a-ranked-score-list-is-one-cohort`                               |

Every one is an assertion failure with the other 114 checks still collecting and
**green on the planted defect**, which is the _passes wrongly first_ half: the
defect is invisible to everything else in the repository.

**Two of the four were wrong on the first run, and the runs are why.**

1. **The first plant went red twice.** `a-stored-composite-is-minted-from-its-answers`
   already puts every file querying that table in its corpus and requires a
   `scoreAnomaly(` call in it, so a bare query tripped both guards — and two reds
   establish nothing about which guard was needed. It would have been fair to
   read that transcript as _the new check is redundant_. The plant now **mints**:
   it is the author who read `0017` §5's minting rule and not its policy rule,
   which is the only uncovered defect of this shape.
2. **The fourth plant went red twice for a structural reason** —
   `every-break-can-still-land` reads the raw file _while the break is applied_,
   and this is the first break in the registry whose target is
   `check-invariants.mjs` itself. The defect is the **absence** of an id, so an
   append cannot express it. The replacement now puts the found line back
   **inside a comment**, which restores the occurrence count to one and is inert
   to the clause itself, since that clause reads `INVARIANTS` at runtime. One red.

## The seeded two-policy store

The drawn break state needs a store holding two differing tuples, which **no
shipped writer can produce**: `writePass` reads `FACTOR_WEIGHTS` and
`ANOMALY_BAND_FLOORS` out of the bundle and takes no policy argument. The real
cause is a rollback.

It is proved at three levels, and **not** by a route on any machine:

- **`pnpm test:database`** — a new case updates one real pass row to
  `(50, 30, 20, 30, 60, 70)` and asserts the whole path: `readHistory` carries
  **each pass's own** six figures, `toAnomalyHistoryResponse` flags
  `[undefined, undefined, true]`, the envelope still states the **newest** pass's
  figures, and `body.sessions` is still **3** — the record is whole. Restored
  from the bundle's own constants in a `finally`, never from six literals.
  `✓ readHistory > carries two differing policy tuples and flags the older
sessions 3ms`.
- **A Storybook story** for the drawn picture, measured above.
- **Unit and component tests** for both grammars, the conservative count, the
  silence where nothing is scored, the `policy`-free wording, and that the drawn
  row count is **identical** in both arms.

**This developer's `marketpulse` store was not seeded and not written to**, per
the task's own instruction: it holds the only real composite rows on this machine
and nothing could tell a seeded row from a generated one. The two `select`s above
are the only queries it saw.

## Reversal triggers evaluated — 2026-12-31

| Trigger                                                                                                                                 | Verdict                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FACTOR_WEIGHTS` — _the first measurement of the relative discriminating power of two factors over the same securities_                 | **Unfired.** No such measurement exists anywhere; this task measured no factor and changed no weight.                                                               |
| `ANOMALY_BAND_FLOORS` trigger 1 — _the first score computed over a factor set this derivation did not measure_                          | **Unfired.** `0015` still stores a median and a dispersion rather than a distribution, so the volume factor contributes nowhere and every stored `max` is 75 or 35. |
| `ANOMALY_BAND_FLOORS` trigger 2 — _the first session whose median instant draws `extreme` for more than a fifth of the scored universe_ | **Unfired, and unmeasured by this task** — it needs a distribution over a session rather than a sentence over one security.                                         |
| `FactorAnswer.no-distribution` — _the first nightly pass that stores a distribution of a factor's own quantity_                         | **Unfired.** The same mechanism as the row above; by their own wording the two fire in the same commit.                                                             |
| ADR 0046 part 1 — _the first factor whose unit cannot be expressed as a percentile of its own history_                                  | **Unfired.** All three factor arms are percentiles or absences.                                                                                                     |
| `0017` §5's own pair (which is the two `ANOMALY_BAND_FLOORS`/`FACTOR_WEIGHTS` conditions)                                               | **Unfired.** What changed is that §5's claim — a stored score is _a cache of two policies that can move_ — is now **read** rather than only written down.           |

ADR 0052 adds two of its own, as conditions: _the first session whose recorded
weights or band floors differ from the reading bundle's_, and _the first change
to a factor's derivation that leaves every factor state unchanged_.

## Gates

| Gate                     | Exit | Note                                                        |
| ------------------------ | ---- | ----------------------------------------------------------- |
| `pnpm build`             | 0    |                                                             |
| `pnpm typecheck`         | 0    |                                                             |
| `pnpm lint`              | 0    |                                                             |
| `pnpm format:check`      | 0    |                                                             |
| `pnpm stories`           | 0    |                                                             |
| `pnpm env:check`         | 0    |                                                             |
| `pnpm links`             | 0    | 734 documents, 2,163 cross-file links, 39 anchors, 0 broken |
| `pnpm invariants`        | 0    | `115 invariants hold.`                                      |
| `pnpm coverage:check`    | 0    |                                                             |
| `pnpm test`              | 0    | 887 + 1,663 + 2,579; **no `Unhandled Errors` block**        |
| `pnpm test:scripts`      | 0    |                                                             |
| `pnpm test:process`      | 0    | see below — one contended run first                         |
| `pnpm test:database`     | 0    | 432 tests, 16 files                                         |
| `pnpm verify`/`pnpm e2e` | —    | **not run** — the orchestrator's, by request                |

Every exit code was read from its own command. Where output was piped for
reading, the exit code was taken from a separate unpiped run — a gate piped
through `tail` reports `tail`'s status.

**`pnpm test:process` failed once and it was contention, told apart by the
documented protocol rather than asserted.** Two failures —
`index.process.test.ts > says goodbye to a browser BEFORE closing its socket`
(`expected 19 to be greater than 24`) and `market-gateway.process.test.ts >
leaves a HEALTHY client on the same process untouched` (`expected +0 to be 1`) —
both in files **this change does not touch**, on a machine at **load 23.09**
immediately after a full `pnpm test` and a Storybook build, which is
`CLAUDE.md`'s own _the suite is its own plant_. Re-run individually on a settling
machine: **21/21 and 41/41, both exit 0**. Re-run whole at **load 5.98**: exit
**0**, 64 tests, 3 files.

## Open, and routed rather than decided

**1. A reader learns THAT the figures changed and never WHERE.** Measured, not
judged — see the clause table above. `docs/GAPS.md` owns it under ADR 0052's
first reversal trigger. If the Product Owner wants the date, the honest options
are a **fourth reserved line** (region 268 → 284 px, the lower page steps, six
measured pairs move) or **dropping the floor-date clause in the break arm
only** — which makes the region say less exactly when something unusual has
happened. Neither was taken without being asked.

**2. `disagreed` still reaches no sentence.** Task 8.7.3 named `policyBreak` and
`disagreed` together; this task was scoped to the first. A row whose stored
figures do not re-mint is dropped from the score map and drawn as _the pass ran
and this security got no score_ — honest at the column level, but it conflates
_refused_ with _we hold a row we will not stand behind_, and nothing on screen
distinguishes them. The **count** is now held mechanically (the new guard
forbids filtering on it), so what is missing is a sentence, in a band with no
room for one.

**3. The `withheld` member now carries four clauses and three of them are
qualifications rather than absences**, which was already true of the maximum
before this task. A rename was declined deliberately — it would touch the
component, its stories and its tests to move a reader-invisible word, and the
band's own name in the stylesheet (_what the record does not hold_) would then
disagree with it. Recorded in the type's docblock.

**4. `CLAUDE.md`'s `ANOMALY.md` row lists ADRs 0043–0047 and does not list
0052**, which is the row a reader of the anomaly surfaces starts from. Left to
the story close rather than swept here, because this file's own rule is that a
close sweeps the documents its story wrote and `CLAUDE.md`'s table is the
orchestrator's.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
