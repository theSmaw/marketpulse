# Task 8.7.4 — The policy bound, and ADR 0052

**Status:** Not started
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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
