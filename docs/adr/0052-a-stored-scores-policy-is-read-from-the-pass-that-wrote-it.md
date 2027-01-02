# 0052 — A stored score's policy is read from the pass that wrote it, and a history states its breaks rather than stamping a version

**Status:** Accepted
**Date:** 2026-12-31
**Story:** [8.7 Anomaly History](../../planning/epic-08-evidence-investigation-workspace/story-07-anomaly-history/STORY.md)

## Context

`Anomaly history` is the first surface in this product that draws **more than
one session's composite scores at once** — sixty slots of strip, four named
rows, one printed `0`–`100` scale. Every figure in it comes from
`session_composite_scores`, and `0017` §1 says what that table is in as many
words: **a stored composite is a cache of a POLICY**, not a record of an
observation. Dropping every row loses nothing that cannot be rebuilt from
`market_bars`.

A column of such figures therefore invites a comparison that is only sound while
the yardstick held still. Two scores minted under different weights are two
different quantities with the same name; two minted under different band floors
carry two different words for the same figure. Neither is visible in the figure
itself — both are well-formed integers in range with a band that agrees with the
floors that produced it.

**Story 8.7's own `STORY.md` was written on the premise that `0017` records no
policy identity, and that premise is false.** Gate 1 measured it:
`session_composite_score_passes` stores, per session, `price_weight 40 ·
excess_weight 35 · volume_weight 25 · elevated_floor 32 · high_floor 63 ·
extreme_floor 73`, check-constrained so the weights sum to 100 and the floors
ascend, and the migration says _"it is where the POLICY lives"_. What is absent
is a **version label**, which is a strictly weaker absence: a label would say
two rows differ; the parameters say **how**.

Three decisions follow, and they are one ADR rather than three for ADR 0038's
recorded reason — each is a consequence of the others.

## Decision

### 1. The policy identity is DERIVED from the pass row, never stamped

A history read joins the pass rows as its session list and carries **each
session's own six figures**. A session whose six differ from the newest carried
pass's is flagged on the wire
(`AnomalyHistorySessionPayload.policyBreak`, `true` or **absent** — agreement is
the absence, and a `false` is refused by the wire predicate, because a producer
spelling _they agree_ explicitly would give agreement two spellings).

All six are compared rather than a subset: a weight change moves what a score
**is** and a floor change moves what its **word** is, and a reader comparing two
columns is reading both.

**No new column and no migration.** The identity is already written down, once
per session, by the pass that applied it.

**Alternative refused — stamp a policy version going forward.** It would have
discarded ~40 real single-policy sessions on the day it shipped, and its cited
precedent does not transfer; see the consequences.

**Alternative refused — recompute on read.** Re-minting every drawn session
under _today's_ weights and floors from the stored factor answers is technically
possible — the answers are all there — and it is wrong for `0017` §5's own
stated reason. The minted `score`, `band` and `max` are stored **as well as**
the answers specifically so that a producer/reader disagreement is
**detectable**: a rollback that puts the runner and a later bundle two weight
sets apart shows up as a stored figure the reader's own mint does not reproduce,
and the store drops that row and counts it
(`SecurityAnomalyHistory.disagreed`). Recomputing on read deletes the only
signal that the meaning changed, and it would redraw a past session's score as
a figure no pass ever wrote — a number with no producer, on a surface whose
whole subject is what we actually computed. Somebody will propose it; this
paragraph is the answer.

### 2. The region states "weights and band floors" and NEVER "policy", because one of the three policy dimensions is recorded nowhere

There are **three** dimensions along which two stored scores can be
incomparable. Two are written down. The third is the one that has actually
changed in this product's history.

| #   | Dimension                                                                                                                | Where it is recorded                                                           | Detectable?                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------- |
| 1   | **The combination policy** — three weights and three band floors                                                         | `session_composite_score_passes`, per session, check-constrained               | **Yes**, by comparing the six figures                |
| 2   | **The factor set** — which factors produced a figure                                                                     | `session_composite_scores.max`, per row (`Σ w` over that row's ranked factors) | **Yes**, and it is ADR 0046 decision 2's cohort rule |
| 3   | **A factor's own derivation** — what quantity the unit value is a percentile _of_, over what span, against what baseline | **Nowhere at all**                                                             | **No**, by nothing                                   |

Dimension 3 is not hypothetical and is not rare. Epic 5's excess-span defect
ranked a **session-to-date** move against a **five-minute** distribution; 485
persisted rows carried a figure computed the wrong way, 58.8% of the universe
sat at its own 99th percentile, and the error grew through each session. **It
moved no column anywhere**: `price_rank = 97` under the old definition and the
new one is the same byte, the weights were untouched, the floors were untouched,
and `max` was untouched. A version label would not have caught it either —
nobody bumps a version for a bug fix they have not noticed is a semantic change.

So the drawn clause vouches for **exactly what is recorded** — ADR 0029's
partial-provenance rule, which is the same rule that makes each clause of a
provenance record render only when its own data is present. Saying _policy_
would claim a guarantee dimension 3 has no mechanism behind.

Two grammars, both measured against the region's own rendered footer rather than
argued into it:

- **`Weights and band floors unchanged.`** — every carried session's pass
  applied the same six figures. The state of every store that exists.
- **`Weights or band floors changed.`** — at least one did not. Never drawn
  anywhere.

The clause is **withheld where nothing is scored**, which is every gated machine
and every one of the fifteen landmarks: a comparability claim over no scores is
ADR 0029's false impression in one sentence.

### 3. The cohort rule is a NECESSARY but INSUFFICIENT proxy, and it is cross-sectional where this is longitudinal

ADR 0046 decision 2 — _two scores are comparable iff computed over the same
factor set_ — is **sound in the direction it is used**: a differing factor set
does mean not comparable, and `a-ranked-score-list-is-one-cohort` holds a ranked
surface to partitioning on it. It is **blind to dimension 3 by construction**,
because a factor's derivation changing leaves the factor set identical, and it
says nothing whatever about dimension 1.

It is also **cross-sectional**: it compares securities at one instant, where the
policy axis is trivially constant, because **one pass applies one policy to
every row it writes**. A history is **longitudinal** — one security across
sessions — which is where dimension 1 first becomes live at all. That is why
this ADR extends ADR 0044's pass-row convention and ADR 0046's cohort rule onto
an axis neither considered, rather than restating either.

ADR 0046's own guarantee ends exactly where this one begins: it says what a
score **is**, and this says over what **span** two of them may be read against
each other.

## Consequences

**ADR 0042's precedent does not transfer, and that is the whole reason version
stamping was refused.** `security_memberships` begins the day somebody writes it
**because membership is irrecoverable**: the data to answer _which securities
were tracked on that date_ does not exist and cannot be reconstructed, so the
cost of deferring is history that is never recoverable. `0017` §1 says the
opposite about these rows — dropping either table _"loses nothing that cannot be
rebuilt from `market_bars`"_, and the recompute command is `pnpm baselines`.
Stamping a version here would pay 0042's price (a record that starts today and
says nothing about any earlier session) without buying its protection (a fact
that cannot otherwise be recovered), and it would discard the ~40 single-policy
sessions already stored on the day it shipped.

**Measured, and the arithmetic is the reassuring part.** The weights and floors
were set 2026-10-22 (`composite-score.ts`); the excess-span defect was repaired
2026-10-26; `0017` was added 2026-10-28. **The table postdates the repair by two
days, so no row computed under the broken excess policy has ever existed in
it.** One policy tuple has ever been written: measured on this developer's store
on 2026-12-31, `8,235` score rows over `17` passes (2026-08-14 → 2026-09-11) and
**exactly one** `(40, 35, 25, 32, 63, 73)` group. `policyBreak` is therefore
absent on every row this product has ever written, here and on the deployment.

**The break state has been drawn by no store, and producing it is a rollback
rather than a fault.** `writePass` reads `FACTOR_WEIGHTS` and
`ANOMALY_BAND_FLOORS` out of the bundle and takes no policy argument — correct,
and it means no shipped writer can produce a second tuple. The state is proved
by a seeded pass row in `pnpm test:database` (the whole path: each pass's own
six figures off the read, the route's own derivation turning the difference into
the flag) and by a Storybook story, not by any route on any machine.

**A reader learns THAT the figures changed inside the drawn record, not
WHERE.** Band 4 reserves three lines and its two existing clauses take all three
at 768 px and 390 px — measured, in line boxes, against the widest producible
footer — so the budget for this clause is about 39 characters and every wording
naming the session the parameters changed at ran to a fourth line and 64 px,
which would make the region two heights and step the lower page the one time it
matters. `docs/GAPS.md` carries it with a condition.

**What is guarded mechanically.** `a-history-of-scores-reads-the-policy-that-
minted-them` puts every shipped file that reads `session_composite_scores` under
an obligation to read the pass table and its six columns — keyed on the **join**
rather than on a type name, because the join is what a re-implementer cannot
avoid. `a-broken-session-is-counted-never-dropped` refuses a filter on the flag:
a disagreeing session is **stated**, never removed, because a shortened record
is one that looks complete and is not. Both carry `pnpm break` entries, and
`a-ranked-score-list-is-one-cohort` now asserts the first one's existence rather
than merely pointing at it in prose.

**What none of it proves.** That a drawn figure is right. The six figures say
what the combination was; dimension 3 remains invisible to the database, to the
wire, to the screen and to every check in this repository, and the only thing
that has ever caught it is a later story going to use the figure and finding it
implausible.

## Reversal triggers, as conditions

1. **The first session whose recorded weights or band floors differ from the
   reading bundle's.** **Corrected 2027-01-02 at Story 8.7's own acceptance
   pass: this names a comparison the shipped flag does not make.** Decision 1
   and the code compare each carried session against the **newest carried
   pass**, never against the bundle the reading process holds — which is the
   right comparison for a claim about comparability _within the drawn record_,
   and is what §1 records. The two come apart on a **bundle rollback**: every
   stored row then disagrees with the bundle while agreeing with each other, so
   `policyBreak` draws nothing and the rows are instead dropped one at a time by
   the store's own re-mint check into `disagreed`. Read the trigger as **the
   first session whose recorded weights or band floors differ from the newest
   carried pass's**, and note that the rollback case is a second, different
   condition with no drawn surface at all. At that point one policy tuple stops
   being the whole
   history, the break arm is drawn for the first time, and the question this ADR
   deferred — _where did it change_ — becomes a real reader's question with a
   measured answer owed rather than a hypothetical one.
2. **The first change to a factor's derivation that leaves every factor state
   unchanged.** That is dimension 3 firing again, and it is the condition under
   which the refusal to stamp a version must be re-argued rather than inherited:
   a derivation identifier — a hash of the factor modules, a recorded span, a
   named derivation version on the pass row — is the only thing that could make
   it detectable, and it was not bought here because the one instance to date
   was caught by a human reading a figure and because the table can be rebuilt.
