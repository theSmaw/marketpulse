# Story 8.7 — Anomaly History

**Status:** Complete — 2027-01-02, in SIX tasks rather than five. The security
page's last placeholder region draws. **Six Gate-1 premises were false**, the
text was **rewritten three times** — every round prompted by looking at a
screenshot rather than by a failing test — and the displacement turned out to
be **+102 px** against a design budget implying ~308, because the placeholder
it replaced already held 263.

**Accepted at Gate 2 on 2027-01-02 with AC 1 Met in part.** The acceptance pass
found, and the database confirmed, that the strip is **ordinal-by-pass rather
than calendar-aligned**: a session nobody passed draws as nothing at all unless
it sits at the left edge, so three of AC 1's third state sit invisibly inside
the drawn span on the store every reviewer meets. Recorded as a stated limit
with an owner condition rather than repaired. The unlabelled dominant-factor
word was raised a third time and **left alone**, by decision. Both are in
`docs/GAPS.md`.
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** nothing
**Epic scope covered:** `Anomaly history` (added to this epic's scope 2026-10-30, at Epic 5's close)

## Description

**This story shares no data path with the rest of this epic.** It fills
`Anomaly history`, one of `PRODUCT_SPEC.md` §8.3's seven regions on
`/securities/:symbol` — a security's own past unusual days, against
today — and was handed to Epic 8 at Epic 5's close because this epic
already owns the two surfaces the band/confidence collision sits beside.
It is not workspace work: it reads a history of stored composite scores,
not an investigation's own findings.

**Its shape is already drawn.** Story 5.1's canvas, `The rail that says
how unusual.dc.html` §07, is the idiom to inherit rather than invent a
third one — the band word beside every entry, the rail's own anchoring.

**Three things this story inherits, and must not re-derive from
scratch.**

- **The read is a range scan nothing asks for yet.**
  `0017_session_composite_scores` keys one row per security per session,
  and the index such a read would want is **deliberately absent**, with
  its condition stated in the migration. Building the index
  (`pnpm index:prepare`, its own deploy step) is part of this story, per
  `apps/backend/migrations/README.md` §9's convention — never an inline
  migration on a table this size.
- **A refused security gets no row.** `0014` and `0017` are each paired
  with a **pass** table for exactly this reason; a history that joins only
  the row table will under-report and look correct, because the sessions a
  security was refused in are simply absent rather than marked. The read
  must join both.
- **A stored score is a cache of a policy, not a record of an
  observation.** Epic 5 proved this the expensive way — 485 persisted
  rows carrying a figure computed the wrong way after a factor's
  definition turned out to be wrong, discovered only because a later
  story went looking.

**The decision this story's own Gate 1 must settle before the read is
written**, left open here rather than pre-decided: **what does a history
row say when the scoring policy that produced it has changed?** `0017`
records no policy identity today. Three live alternatives, each with a
real cost: refuse rows whose policy is unknown; stamp a policy version
going forward and show history only from that date (`security_memberships`'
own precedent — a history that begins the day somebody starts writing it);
or draw history unqualified and accept that a reader may compare scores
computed two different ways without knowing it. This likely wants its own
ADR, not a sentence in a task file.

## Settled at Gate 1 — 2026-12-28

**Seven shaping passes ran against the shipped code and six of this story's
premises came back false.** The blocks above are left standing as the record
of what was believed; every correction below was verified against the code or
the database by the orchestrator rather than taken from a report.

**1. `0017` DOES record the policy — the premise above is false, and
correcting it is what decided AC 3.** `session_composite_score_passes` stores,
per session, `price_weight 40 · excess_weight 35 · volume_weight 25 ·
elevated_floor 32 · high_floor 63 · extreme_floor 73`, check-constrained so
the weights sum to 100 and the floors ascend, and the migration says in as
many words that **"it is where the POLICY lives"**. What is absent is a
**version label**, a strictly weaker absence: a label would say two rows
differ, whereas the parameters say **how**. So **the policy identity is
DERIVED from the pass row**, not stamped — the region draws every session
whose six figures match the reading bundle's and states a **break** where they
do not. No migration, no new column, nothing discarded. Two alternatives were
refused on their own evidence: stamping a version forward would discard ~40
real single-policy sessions on the day it shipped, and its cited precedent
does not transfer (`security_memberships` begins the day somebody writes it
**because membership is irrecoverable**; `0017` §1 says dropping either table
"loses nothing that cannot be rebuilt from `market_bars`"). **The region must
say "weights and band floors" and never "policy"**, because a factor's own
**derivation** is recorded nowhere — and that is the change that actually
fired in this product's history (Epic 5's excess-span defect moved no column).
Measured: **one** policy tuple has ever existed; the weights and floors were
set 2026-10-22, `0017` landed 2026-10-28, and the excess defect was repaired
2026-10-26 — so **no row computed under the broken policy has ever existed in
this table**. ADR **0052** records it.

**2. §07 draws no history, and this is not the reuse story it is billed as.**
`The rail that says how unusual.dc.html` §07 is _"**Reserved for 5.2 and
5.6** — the slot each takes, the one amber position, and the rail's ink rule.
**Stated, not detailed.**"_ Both stories shipped and took those slots. Nothing
on that canvas draws a per-session record at all — the rail draws one
security's magnitude **now** against two references. The region's **chrome,
band-by-band reservation and ink rules** are inherited; its **content form is
new**.

**3. The design canvas is unreachable from Claude Code.** Both prescribed
methods return `HTTP 403 permission_denied — "Claude Design now lives in
Claude, so tools like Claude Code can't reach standalone projects."` This is
**not** the `list_projects` trap `CLAUDE.md` warns about: the platform moved
and this project was not migrated (the account's Design System artifacts were
listed and it is not among them). ADR 0026's chain —
canvas → `VISUAL-LANGUAGE.md` → `tokens.css` → components — has lost its first
link from this tool. **Settled: build from `VISUAL-LANGUAGE.md`'s own rail
section and the shipped components, and sweep `CLAUDE.md`'s UI-bar section and
ADR 0026 with a dated amendment.**

**4. The fifteen landmarks have no rows and never will.** `0017` §7: the pass
scores **the 501 equities alone**, and _"the condition for widening it to all
516 is the first surface that needs a composite for a security the market is
shut on"_ — which is this region. **Settled: a landmark gets its own
sentence**, reusing `anomaly-score.ts`' `INAPPLICABLE_REASONS` verbatim
(`it is the benchmark` / `no sector to compare`), detected from the frame with
no hard-coded ticker list — Story 8.3's own precedent. Widening the pass was
refused: it would change what `tracked_count` means and make `Unusual
activity` and `Market proxies`/`Sector performance` non-independent, which is
the reason the exclusion exists.

**5. The region draws EVERY scored session, not only the unusual ones**, with
a fixed count of named rows and the bound stated. ~45% of scored sessions are
`normal`, so a filtered list would be variable-length **and** frequently empty
for an ordinary security. Fixed arity is how a variable account is reserved
(`AbnormalMove`'s ledger, `Movers`' held rows). **`RegionPlaceholder`'s
`filledBy` sentence is therefore DELETED rather than amended** — _"Every
earlier occasion this security behaved unusually"_ becomes false, and it
over-claimed anyway.

**6. The region makes NO arithmetic claim against today.** Today's score rides
the live socket at an intraday instant; every stored row is keyed on a
session's **close**. Comparing them is ADR 0045's own question — _what is each
figure a figure of_ — answered wrongly, and out of hours there is no live
score on any machine, the deployment included. _"Against today"_ is served by
**adjacency on one screen and a shared vocabulary**, the way `Relative
performance` and `Abnormal-move indicators` already sit together.

**7. The band is a plain word per row, never the chip and never the amber
ramp.** `AnomalyBadge`'s `min-width: 6rem` is **23% of the 419 px content
box**, four rows deep — `/`'s measured `Unusual activity` mistake (76 of
308 px) at a worse ratio. Story 8.3's precedent exactly. The hue redundancy
`AnomalyBadge` exists for is carried three times over without it: the word,
the strip column's height, and its position against the printed floor rule.
`AnomalyBadge`'s deleted `compact` modifier stays deleted and its reversal
condition stays unfired.

**8. The region's own subject matter is unreachable on every machine here, and
this story buys the fix rather than naming the limit.** Measured by the
orchestrator: CI and `marketpulse_bare` hold **0 rows, permanently**; this
developer's store holds **1 pass, 485 score rows, 1 session (2026-09-11)**;
the deployment holds **≤40**, unverified. `pnpm baselines` **takes no
arguments**, scores only `bar_coverage`'s last completed session and upserts,
so **no command in this repository can score a past session** — which also
makes `0017` §1's stated "delete and re-run" procedure **unexecutable at
history scale**, and makes a missed nightly run a permanently unrecoverable
hole. **Settled: Task 8.7.1 adds a `--session` arm**, firing
`compute-baselines.ts`' own stated reversal trigger.

**And one correction to a shaping report rather than to this story**, recorded
because the conclusion was nearly taken: the `baselines` job's **failures on
2026-12-25 and 2026-12-27 were each followed by a same-day success**, so a
hole in the deployed series is **possible in principle and not
demonstrated**. `gh run list` was read rather than inferred from.

**The region keeps the name `Anomaly history`** — the Product Owner's call
against a recommendation to rename it, taken knowing that `history` already
carries **three** distinct reader-facing senses on this same screen (stored
bars, IEX listening depth, the 60-session baseline sample). **The mitigation
is binding: this region's own absence sentences must never contain the word
`history`**, or a reader meets two sentences 500 px apart using it for two
different things.

## What the user can see when this story lands

The security page's last placeholder region fills: a reader sees a
security's own past unusual days — when, how unusual, and in which
direction — ~~against today's own figure,~~ **beside today's own figure in the
region above it (Gate 1 decision 6: no arithmetic against today)**, with the
band word drawn the same way `Unusual activity`'s ranked rows already draw it.

## Acceptance criteria

**Corrected at Gate 1 on 2026-12-28.** The original wording of each changed
criterion is struck rather than deleted, because what it assumed is why the
correction was needed.

1. `Anomaly history` draws real rows from `0017_session_composite_scores`,
   joined with its pass table so **three** session states are distinguishable
   — **scored**, **the pass ran and this security got no score**, and
   **no pass ran at all** — none of them silently absent. ~~so a refused
   session is distinguishable from one that was never scored~~ — **narrowed:
   the pass table has no `security_id`, so _why_ a security was refused is
   unrecoverable from any table in this schema. A refused session may say only
   that it was not scored.** A **fourth**, structurally different sentence
   covers the fifteen landmarks, which are **out of population rather than
   refused** (Gate 1 decision 4).
2. The region states its own population and reach — how many sessions of
   history it holds for this security, and through when — following this
   product's own "state the denominator" idiom. **Four clauses, and the
   denominator is a fact about US rather than about the security or the
   market**: the depth **counted, never a constant**; the reach read off the
   **pass** rows (a security refused in the newest session must not make the
   region claim it is behind the market); the **floor date**, because a
   product running since 2026-09 under a region called `Anomaly history`
   looks like it holds the year and holds eight weeks; and the maximum,
   stated **once where every drawn row shares one** and on the rows where
   they differ. The region must distinguish **"this security has fewer
   sessions than the product does"** from **"the product has only N"** — one
   count collapses two different reader repairs.
3. The policy-change question is answered explicitly by this story's own
   Gate 1 (see Description) and the region's own sentence reflects
   whichever answer is chosen, rather than silently assuming one.
   **Answered: the identity is DERIVED from the pass row's own six policy
   figures, never stamped; the region says "weights and band floors" and
   never "policy". ADR 0052.**
4. ~~The deliberately-absent index on `0017` is built via
   `pnpm index:prepare` before this story ships a range-scanning read
   against it on the deployed tier, with the real cost measured rather
   than assumed.~~ — **STRUCK at Gate 1, premise measured false.** The absent
   index is **`(observed_at)`-leading** and serves the _session_ read, whose
   stated condition is "a reader that issues the session read at a cadence";
   this story's read is **one security, many sessions**, a prefix of the
   existing unique btree `(security_id, observed_at)`, measured at
   `Index Scan Backward … Buffers: shared hit=6`, **1.08 ms**. The table is
   **184 kB** against `market_bars`' **8,442 MB**, so `README.md` §9's 120 s
   deploy arithmetic is not engaged — which `0017` §3 already states.
   Honouring this literally would have generalised `prepare-indexes.ts` to
   build an index no query needs and then guarded it for ever.
   **Replaced by:** the read's real plan is recorded in the task file from
   `EXPLAIN (ANALYZE, BUFFERS)` against a populated store, and `0017` §7's
   condition is left **unfired** with a reversal trigger — _the first reader
   that issues the session-leading read at a cadence_.
5. `RegionPlaceholder`'s call site for `Anomaly history` is removed,
   **leaving two deferred regions on this route** (`Connected securities`,
   `Relevant filings`). ~~and `Region`'s `reserved` hatch has no reachable
   call site left on `/securities/:symbol` once this story and nothing else
   is missing.~~ — **STRUCK as vacuous and false.** Vacuous: the hatch keys
   on `children === undefined` and all three deferred regions on this route
   pass `<RegionPlaceholder />` **as children**, so it has been unreachable
   here since the grid was built. False: two regions survive this story, one
   of them a whole epic away. `RegionPlaceholder`'s docblock claim that this
   region is the "first and so far only" one whose `filledBy` names a
   **condition** becomes a historical claim and is **dated rather than
   deleted**.
6. A security with no scoring history at all (CI's and every fresh
   store's permanent state) draws an honest absence, not an empty list
   with no explanation. **And the ONE-ROW state is a required state beside
   the zero-row one** — it is what this developer's store holds and
   therefore what every reviewer meets. **Three distinct absences get three
   distinct sentences**, and none of them may contain the word `history`
   (Gate 1's binding mitigation on keeping the region's name).
7. **New.** The history read is bounded by `observed_at <= clock` **in the
   data layer**, with the bound an **argument** rather than a clock read
   inside the query — `readNewestSession(atOrBefore)`' own shape — so this
   region cannot leak a future session into a replayed past. `0017` §2 took
   `README.md` §2's reserved column name specifically so Epic 13's generic
   predicate covers it with no second code path. The read must **not** filter
   `securities.status`: this is a read of something we **stored**
   (`UNIVERSE.md` §12.2's second side), and the new store module builds its
   own Kysely handle and does not export it.
8. **New.** The region is **one height in every content state at each
   width**, measured with `pnpm probe` rather than argued, including at the
   two height pairs this screen is known to be sensitive at. The lower
   page's displacement is **stated and accepted** rather than discovered —
   `MARKET-OVERVIEW.md` §1.4's trigger firing a fourth time on this screen,
   as `Relative performance`'s own +74 px did.

## Design work

Follow the existing rail idiom from Story 5.1's canvas; this is a reuse
story, not a new visual language.

## Out of scope

- Anything about the investigation workspace — this story is fully
  independent of 8.1–8.6 and can ship before, during, or after them.
- A UI for choosing or comparing scoring policies — the policy decision
  this story makes is about what a row _says_, not a reader-facing
  control.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
