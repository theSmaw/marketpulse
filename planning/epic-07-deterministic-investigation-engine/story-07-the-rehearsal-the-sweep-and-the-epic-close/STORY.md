# Story 7.7 — The Rehearsal, the Sweep, & Epic 7's Close

**Status:** Not started
**Epic:** [Epic 7 — Deterministic Investigation Engine](../EPIC.md)
**Depends on:** 7.1, 7.2, 7.3, 7.4, 7.5, 7.6
**Epic scope covered:** the close

## Description

**Three epics have now closed this way, and each found something the one
before it missed.** Epic 4 shipped with no subject document and wrote one
only at its own close; Epic 5 did exactly the same thing and opened its
own subject document by recording that it was the second consecutive
epic caught at the same point; Epic 6 broke the pattern by writing
`TOPOLOGY.md` from Story 6.1, and closed having compiled all 63 of its
own acceptance criteria into one table rather than leaving a third of
them unverdicted the way Epic 5 did for 33 of its 59. `INVESTIGATIONS.md`
should already exist by the time this story opens, amended by each of
Stories 7.1–7.6 as they land — if it does not, that is this story's own
first finding, not a surprise.

~~**This epic's six real stories carry 50 acceptance criteria between them
(10+8+8+8+8+8)**~~ — **corrected at Gate 1, 2026-12-05**: counted off each
story's own `STORY.md`, the real figures are **11+8+13+8+8+8 = 56 criteria,
57 verdict rows** (Story 7.3's AC 5 splits into 5a/5b). Compile every one into
a verdict table, citing each story's own closing evidence rather than
re-measuring it, the same discipline Epic 6's own Task 6.9.3 used — against
**56/57**, not 50, so the table does not silently cover six fewer criteria
than exist, which is exactly the shape of gap Epic 5 left standing.

**This epic's own exit criterion is more checkable than Epic 6's was, and
less checkable than it looks.** "Selecting `Investigate NVDA` runs a
structured workflow... and streams the results into the UI. No LLM is
involved yet" has no half that needs a person's judgement the way
"visually obvious" did — every clause is mechanically verifiable: the
workflow runs, the steps are the five named, the results stream, no LLM
is imported anywhere in this epic's own backend tool modules. **Confirm
that last clause with a real check** — an invariant walking this epic's
own source tree for any LLM/model-SDK import, mirroring
`no-renderer-type-in-the-graph-model`'s own corpus-walk shape, rather than
taking "no LLM is involved" on faith.

**`PRODUCT_SPEC.md` §28's investigation performance target —
sub-500-ms-to-visible-start, incremental streaming — was taken fresh at
Stories 7.1 and 7.2's own closes. Re-take it once more here, on the final
tree, with the full six-story feature set assembled**, the same reason
Epic 6's own Task 6.9.4 re-ran every gate once on its final tree rather
than trusting each task's own in-flight figure.

**Register this epic in the rehearsal ledger from this story, not after
discovering the gate cannot see it — a lesson Epic 6 learned the hard
way.** `scripts/check-invariants.mjs`'s `REHEARSAL_LEDGER_EPICS` will not
know Epic 7 exists until this story adds it; do that in the same change
that writes this epic's own `LIVE-REHEARSAL.md` rows, not as an
afterthought found by a future epic's own close.

**And whether a person needs to watch this epic work is a genuinely open
question, not a default yes.** Every other epic's own rehearsal row
exists because some part of its own claim — "feels alive," "visually
obvious," "reads as careful rather than broken" — had no instrument.
This epic's own exit criterion, as argued above, may have no such half.
**Decide at this story's own Gate 1 whether a rehearsal row is owed at
all**, rather than writing one by reflex because every prior epic had
one — and if the answer is no, record that decision with its own
reasoning, because a reader of this file five epics later should be able
to tell "decided unnecessary" apart from "forgotten."

## What the user can see when this story lands

Nothing new — the record this epic leaves behind, and (if genuinely
owed) a verdict on whether a real investigation ran against real,
measured figures rather than a demonstration.

## Acceptance criteria

1. Every acceptance criterion in Stories 7.1–7.6 has a verdict with an
   instrument named, split between re-takes and dated readings, and
   which store/environment each was taken against.
2. `PRODUCT_SPEC.md` §28's investigation target is measured and
   published against the final, assembled six-story feature set.
3. A mechanical check confirms no LLM or model-SDK import exists
   anywhere in this epic's own backend tool/orchestration modules, with
   its own `pnpm break`.
4. The upward sweep: grep `PRODUCT_SPEC.md` for every claim this epic's
   own stories measured or falsified (starting with the tool-name
   reconciliation this epic's own `EPIC.md` already performed at
   decomposition) and correct what is stale, leaving historical records
   standing.
5. The sideways hand-off run and its count recorded — continuing the
   sequence `1, 6, 3, 6, 2, 8, 10, 1` with this epic's own ninth data
   point. Known recipients, named at this epic's own decomposition and
   confirmed or corrected here: Epic 8 (findings/evidence become a real
   UI on top of this epic's domain objects), Epic 9 (the filing tools
   this epic explicitly declined), Epic 10 (the real `AgentProvider`
   replaces this epic's scripted one, against the same contract), Epic
   12 (persistence and branching, where this epic's in-memory-only
   investigations currently end).
6. `docs/GAPS.md` updated, with anything mechanisable made mechanical
   and a `pnpm break` for every check added.
7. Whether a rehearsal row is owed is decided explicitly, with reasoning
   recorded either way; if owed, it is taken (or, failing that, waived
   as a dated, owned decision following Epic 6's own precedent) before
   this story closes.
8. `pnpm verify`, `pnpm test:database` and `pnpm e2e` green with their
   real numbers, taken once on the final tree, with the load read before
   each run.
9. Epic 7 closed, its exit criterion verdicted clause by clause, and
   everything shipping open carrying an owner and a condition rather
   than an epic number.

## Design work

Confirm the canvas → `VISUAL-LANGUAGE.md` → `tokens.css` → components
chain holds for every token this epic introduced (the checklist's own
status glyphs, the confidence chip, any new control) — the same walk
Epic 6's own Task 6.9.2 performed, not a re-audit of the whole design
system.

## Out of scope

Epic 8's evidence panel and finding cards. Epic 9's filing tools. Epic
10's real, model-backed `AgentProvider`. Epic 12's persistence and
branching. Suppressing Story 7.4's 390 peer-highlight de-emphasis (a visual
change, declined for a documentation-dominated close — see "Resolved at
Gate 1"). Building the volume distribution itself (re-owned rather than
built — see "Resolved at Gate 1").

## Resolved at Gate 1 — 2026-12-05

Three parallel shaping passes (business-analyst, technical-analyst,
tester), followed by four Product-Owner decisions, batched and answered
together.

**A fourth rehearsal row is owed.** None of the three existing Epic-7 rows
(7.4, 7.5, 7.6) cover the epic's own exit-criterion surface — Stories
7.1–7.3's `Investigate` pipeline itself. No machine or person has ever seen
all six steps complete (the correlation tool has never finished anywhere
any story in this epic was built), and every published sub-500ms figure is
a loopback reading taken on a box with no database reachable. The
repository has already named Story 7.7 as this row's owner three separate
times in `docs/GAPS.md`. Task 7.7.3 writes the row; whether it is taken by
an actual sitting or waived (following Epic 6's own row-6.7 precedent) is
a Gate 2 question, not a Gate 1 one.

**The volume-distribution scope item is re-owned, not withdrawn and not
built here.** Epic 5's close added "store a volume distribution" to this
epic's scope by name, with two non-optional travelling constraints
(`ANOMALY_BAND_FLOORS` must move in the same commit; the selecting
inequality must be re-derived, not re-applied) — but no story in this
epic's seven-story decomposition ever built it, and `EPIC.md`'s own Scope
section separately says the volume tool "ships as a structural refusal …
until a later nightly pass stores one." Task 7.7.2 re-owns it to a named
later epic (Epic 14's performance work or Epic 9's nightly passes are both
plausible homes — the receiving task decides which, with the two
constraints written into that epic's own `EPIC.md` in words it can act
on), rather than declaring it withdrawn with no successor (which would
lose the expensive-to-rediscover part) or holding this epic open for it
(most buckets are not measurable from any store that exists today — the
best case, `NVDA`, sits at 10.65% relative error against a 5% target).

**The hung-tool risk gets a cheap fix now, not a full deferral.**
`calculate_rolling_correlation` reads `market_bars` with no query timeout
anywhere in the backend, and `docs/GAPS.md`'s own hung-tool entry's
reversal trigger ("the first tool whose own read has no timeout of its
own") may already be met. A stuck read pins an investigation `running`
forever — un-evictable, and `POST /investigations`' second-press
idempotency hands the same stuck run back, so `Investigate` is
permanently dead for that symbol until a backend restart. Task 7.7.1 adds
an orchestrator-level deadline that converts an unreachable stuck state
into the honest `STEP_FAILED` sentence the product already draws, reusing
existing vocabulary; the reversal trigger is reworded since a trigger
whose condition has already happened will never fire again. The rest of
the gap (no general per-query timeout anywhere in the backend) is accepted
as a named, owned standing risk rather than fixed in full here.

**Story 7.4's peer-highlight readability gap is ratified as a measured
limitation, not fixed or re-litigated.** Its own "what shipped open"
already recorded that the complement de-emphasis does not read as "these
are the peers" at any width and is illegible at 390 (undimmable anomaly
rings on ~3px discs), and that the Gate-1 premise behind the
no-announcement decision is confirmed false (the peer-comparison claim
names only the sector benchmark, never a peer). Ratified at this close with
its existing reversal trigger (discharged if a later story suppresses the
de-emphasis below the label fit-scale threshold); Task 7.7.2 names an
owner for giving the peer set a textual home (`Connected securities`, the
existing unowned placeholder, is the candidate). Explicitly not fixed by
suppressing the 390 treatment here — a visual change is a different kind
of risk than a documentation-dominated close should take.
