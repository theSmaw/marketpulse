# Story 7.7 — The Rehearsal, the Sweep, & Epic 7's Close

**Status:** **Complete — 2026-12-08.** Accepted by the Product Owner at
Gate 2. A real six-step investigation figure exists for the first time
(24/24 presses complete on both a local store and the real deployed
backend), the LLM-import invariant and an orchestrator-level step deadline
are real, 56 criteria across Stories 7.1–7.6 are verdicted with evidence
(53 Met, 2 Not applicable by design, 1 Met in part, 1 Not Met), the
rehearsal row is a dated, owned waiver, and Epic 7 is closed with it.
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

---

## The epic-wide AC verdict — 56 criteria, 57 rows, Stories 7.1–7.6

Compiled by Task 7.7.3 — 2026-12-07. Format is Epic 6's own Task 6.9.3
format: `AC | Verdict | Instrument | Kind | Store`. **Kind** splits into
**re-take** (a runnable command from a clean clone) and **dated reading**
(measured once, unreproducible later). **Store** names what the verdict was
taken against, because on this epic's machines "verified" routinely means
"verified in the refusal arm": CI's store has 516 securities and **zero
bars**, so four of the six tools answer their refusal path there for ever,
and no machine any of Stories 7.1–7.3 was built on had a database reachable
at all.

**This is a compilation, not a re-verification** — each row cites the
story's own closing evidence. Five criteria needed a **fresh** verdict
because the existing records disagreed with each other or with the shipped
code, and all five are resolved rather than flagged; they are marked
**(fresh)** below and the resolutions are written up after the tables.
**Only Story 7.6 published a per-AC table of its own** (its own Gate 2
report, `STORY.md`); the other five are compiled from their narrative
closing sections and task files, and two claimed Gate 2 reports (Stories
7.4 and 7.5) exist as PR bodies rather than as artefacts in this
repository.

### Story 7.1 — The Investigation Shell, & One Tool Running End to End (11 ACs)

| AC  | Verdict                                                   | Instrument                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Kind                                        | Store                                                               |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Met                                                       | `packages/shared/src/investigation.ts` — `Investigation` and `Step` as two separate status vocabularies, `queued` only on a Step and `awaiting user` only on an Investigation; Task 7.1.1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Re-take (`pnpm test`)                       | N/A (code-level)                                                    |
| 2   | Met                                                       | `apps/backend/src/analytical-tool.ts`'s `ToolOutcome<T>` closed union; `the-analytical-tool-registry-is-one-class` holds the registry                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Re-take (`pnpm invariants` / `pnpm test`)   | N/A (code-level)                                                    |
| 3   | Met                                                       | `tool-security-snapshot.ts` wraps `current-market-state.ts`'s own `read(symbol)`, carries `source`/`ageMs`, reports no `change`, and names `nothing-observed` apart from `not-tracked`; Task 7.1.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Re-take (`pnpm test`)                       | CI-reachable — the refusal arm is its permanent state there         |
| 4   | Met                                                       | `scripted-agent-provider.ts` — `runInvestigation`/`streamEvents(id, fromSeq)`/`cancel(id)`, no model; `cancel()` a documented no-op in this story (given a body by Story 7.5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Re-take (`pnpm test`)                       | N/A (code-level)                                                    |
| 5   | Met                                                       | `app.inject()` asserts the whole six-event sequence in one call; `?from=`/`Last-Event-ID` replay; the decoder drops an unknown type rather than throwing; Task 7.1.3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Re-take (`pnpm test`)                       | N/A (in-memory store)                                               |
| 6   | **Met (fresh)**                                           | Read off `apps/frontend/src/routes/SecurityExplorer.tsx` on 2026-12-07: the control is `<Region meta={<Button …>}>` — `Panel`'s `meta` slot, which **is** the region's own header. No new route; the checklist mounts beneath on press                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Re-take (code read / `pnpm probe`)          | N/A                                                                 |
| 7   | Met                                                       | `InvestigationChecklist.tsx` draws the step's own human `description`, its glyph and its real `durationMs`, with the duration column's width reserved from first paint; Task 7.1.4                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Re-take (`pnpm test` / `pnpm e2e`)          | CI-reachable (`security-investigate.spec.ts`)                       |
| 8   | Met                                                       | A paint-anchored, rAF-polled browser instrument, 20 presses after a reload: press→first paint **p50 8.6 ms**, press→`INVESTIGATION_STARTED` rendered **p50 52.8 ms**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Dated reading                               | One laptop, **loopback**, dev backend with no database              |
| 9   | Met                                                       | `investigation-store.ts` — a 200-entry map evicting the oldest **completed** entry and never one still running; nothing written to a database, Epic 12 named as the owner of persistence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Re-take (`pnpm test`)                       | N/A (process memory by definition)                                  |
| 10  | **Met (fresh), with the browser half at component level** | Process half **written by this task, and its first version was vacuous** (`?from=999` on an already-completed run asserted an **empty string** carried no terminal event; found by this task's own review before commit). As shipped: `index.process.test.ts` holds the pipeline open with a database that **accepts and never answers**, attaches with `?from=0`, reads until the run's own `INVESTIGATION_STARTED` is in hand, asserts that real content arrived **and** that no terminal event has, `SIGKILL`s the child mid-run, drains the rest and asserts none of `TERMINAL_EVENT_TYPES` was ever sent — then restarts on the same port and asserts the id **404s**. Negative-proved twice: remove the kill and it fails on `event: INVESTIGATION_COMPLETED` arriving (10.4 s); restore `?from=999` and it fails on `event: INVESTIGATION_STARTED` never arriving. Browser half: `use-investigation.test.ts` and `InvestigationChecklist.test.tsx` assert `Connection lost — investigation state unknown` — jsdom, not real Chromium; no e2e covers it | Re-take (`pnpm test:process` / `pnpm test`) | Spawned child, no database reachable (the state this test produces) |
| 11  | Met                                                       | The snapshot result type is constructible only from a `CurrentObservation` with no literal-number path, and the wire payload is serialised from the tool's own return value — a type **and** a test; Task 7.1.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Re-take (`pnpm test`)                       | N/A (code-level)                                                    |

### Story 7.2 — The Five-Step Pipeline (8 ACs)

| AC  | Verdict                                             | Instrument                                                                                                                                                                                                                                                                                                                                                                                                                  | Kind                                      | Store                                                                            |
| --- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| 1   | Met                                                 | Five new tools, each an `AnalyticalTool<>` wrapping `returnPercentileOf`, `volumeFactorAnswer()`, `excessMoveFactor`, `marketBreadth` and the on-demand `SPY` correlation; Tasks 7.2.2–7.2.6                                                                                                                                                                                                                                | Re-take (`pnpm test`)                     | Mixed — four of six answer their refusal arm on CI's zero-bar store              |
| 2   | **Met with a named limitation (fresh)**             | The outcome reaches the wire and the decoder keeps the word (`tool-outcome` branches on every kind, invariant-held) and since Task 7.3.5 a `refused` row draws a claim with `UNKNOWN` while an `inapplicable` row draws its own sentence with no confidence mark — but `STEP_GLYPH_STATE` is keyed on `ChecklistStepStatus`, so all three draw the **same completed silhouette**. Distinct in text, identical in silhouette | Re-take (`pnpm test`)                     | CI-reachable (the refusal arm is CI's permanent state)                           |
| 3   | Met                                                 | Gate 1's own code-level reuse decision, recorded in `STORY.md` and `TASK-06`: six functions reused unchanged, `selectStrongestCorrelations`/`accumulateCorrelationInput` named as actively wrong for one pair                                                                                                                                                                                                               | Dated reading (code audit)                | N/A                                                                              |
| 4   | Met (reworded at Gate 1)                            | Sequential orchestration kept; `a-tool-takes-no-channel-to-another-step` holds that no tool's `run` signature carries a prior step's outcome, so independence is structural                                                                                                                                                                                                                                                 | Re-take (`pnpm invariants`)               | N/A (code-level)                                                                 |
| 5   | Met                                                 | `MarketBreadthReading`-shaped result type with no per-security field at all, so a per-security verdict is a compile error; `breadth-is-counted-over-the-equities-alone` widened to reach the new tool file                                                                                                                                                                                                                  | Re-take (`pnpm invariants` / `pnpm test`) | CI-reachable (its own honest refusal when no pass has been computed)             |
| 6   | Met                                                 | `security-investigate.spec.ts` — all six rows painted on press, each with its tool, status and duration, per `PRODUCT_SPEC.md` §14's example shape                                                                                                                                                                                                                                                                          | Re-take (`pnpm e2e`)                      | CI-reachable                                                                     |
| 7   | **Met in part, honestly open — a FIVE-step figure** | Task 7.2.7's paint-anchored re-take, n=20: press→six rows seeded **p50 13.5 ms**, press→first duration **p50 32.0 ms**, and rows 1–5 complete at the same instant to the frame. `calculate_rolling_correlation` **threw** on every press (no PostgreSQL on the machine), so the sixth step's cost is unmeasured anywhere                                                                                                    | Dated reading                             | One laptop, loopback, **no database** — strictly weaker than CI's zero-bar store |
| 8   | Met                                                 | Each tool unit-tested against the real function it wraps, with no test depending on another tool's output; Tasks 7.2.2–7.2.6                                                                                                                                                                                                                                                                                                | Re-take (`pnpm test`)                     | N/A                                                                              |

### Story 7.3 — Findings, Evidence, & Confidence (13 ACs, AC 5 split)

| AC  | Verdict                                              | Instrument                                                                                                                                                                                                                                                                                | Kind                                                 | Store                                                   |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| 1   | Met                                                  | `packages/shared/src/finding.ts` — `Evidence`'s event timestamp **absent** rather than `undefined` for a refusal; only `market_observation` and `calculated_metric` minted, the other six §16 kinds undeclared with their conditions in the docblock                                      | Re-take (`pnpm test`)                                | N/A (code-level)                                        |
| 2   | Met                                                  | A two-arm union — `EvidencedFinding` (non-empty tuple) and `UnevidencedFinding` (no `evidence` member at all) — with a real `Symbol` brand and `two-mint-sites-for-a-finding` holding the mint count                                                                                      | Re-take (`pnpm invariants` / `pnpm test`)            | N/A (code-level)                                        |
| 3   | Met — **by Task 7.3.5, after four tasks had closed** | Phase 3's own end-to-end check found this had never been built, despite Task 7.3.1's record asserting it: `TOOL_INAPPLICABILITY_CLAIMS` now draws `Sector comparison — it is the sector benchmark itself` with zero confidence mark                                                       | Re-take (`pnpm test`)                                | CI-reachable (`XLK`'s own benchmark case needs no bars) |
| 4   | Met                                                  | `FINDING_CREATED` carries its evidence inline, after `TOOL_CALL_COMPLETED` and before `STEP_COMPLETED`; `EVIDENCE_ADDED` has no producer, with §33's dated amendment recording the deviation                                                                                              | Re-take (`pnpm test`)                                | N/A                                                     |
| 5a  | Met                                                  | Two `pnpm invariants` entries with their own breaks: no file imports both the confidence mark and `AnomalyBadge`, and `ConfidenceMark`'s stylesheet declares no colour literal and reads no anomaly-ramp token                                                                            | Re-take (`pnpm invariants`)                          | N/A (code-level)                                        |
| 5b  | **Not Met — owned by Epic 8**                        | Could not be taken at all: no database on any machine this story was built on, **and** no screen in this product yet draws a confidence mark and a band chip in one row. `docs/GAPS.md` carries it with the re-measure condition — Epic 8's evidence panel is the first surface that will | Not taken                                            | None — the measurement has no store that can produce it |
| 6   | Met, with the ceiling's own scope stated             | `CLAIM_CEILING` fixed at the mint, taken against a zero-bar store at all four widths (refusal claims are the longest sentences this product draws). `docs/GAPS.md` records that the figure measures the **producers** rather than being the probe reading AC 6's own words ask for        | Dated reading (`pnpm probe`) + re-take (`pnpm test`) | Zero-bar store (deliberately the worst case)            |
| 7   | Met                                                  | A component-level assertion that the finding rendering adds **zero** focusable elements and zero click handlers to a row — not only a sentence in the record                                                                                                                              | Re-take (`pnpm test`)                                | N/A                                                     |
| 8   | Met                                                  | The breadth `Finding` carries no `security` field at the type level, so a per-security verdict is a compile error; its claim opens with the tracked population                                                                                                                            | Re-take (`pnpm test`)                                | N/A (code-level)                                        |
| 9   | Met                                                  | A refusal's or inapplicability's `Evidence`/sentence names the read that refused and carries nothing it did not read — no fabricated timestamp, reference or figure                                                                                                                       | Re-take (`pnpm test`)                                | CI-reachable (every gated run is in the refusal arm)    |
| 10  | Met                                                  | Each tool's claim-minting function tested across every `ToolOutcome` arm it can reach, asserting the claims and confidence levels are **pairwise distinct**                                                                                                                               | Re-take (`pnpm test`)                                | N/A (furnished outcomes, by design)                     |
| 11  | Met                                                  | `resetForNewRun` carries a prior run's claims forward dimmed rather than blanking six real findings; asserted in `security-investigate.spec.ts`'s own second-press test                                                                                                                   | Re-take (`pnpm e2e`)                                 | CI-reachable                                            |
| 12  | Met, unheard                                         | The terminal live region is a confidence-count summary and the rows are a `<ul>`/`<li>`; both reasoned from structure — `docs/GAPS.md`'s **twelfth** screen-reader entry records that no listener has heard either                                                                        | Re-take (`pnpm test`)                                | N/A                                                     |
| 13  | Met                                                  | A new invariant asserting every event type the backend serialiser gives a payload to has a matching frontend decoder case, with its own break — and it found a real pre-existing bug (`INVESTIGATION_FAILED` undecoded since Task 7.2.1)                                                  | Re-take (`pnpm invariants`)                          | N/A (code-level)                                        |

### Story 7.4 — The Graph Lights Up (8 ACs)

| AC  | Verdict                                                                      | Instrument                                                                                                                                                                                                                                                                                                                                                                                                             | Kind                                                      | Store                                                        |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------ |
| 1   | Met                                                                          | `get_related_securities` answers from `TopologyGraph` plus the stored correlation generation, one typed relation per row; an untracked subject and a zero-relation subject are named outcomes, never an empty payload                                                                                                                                                                                                  | Re-take (`pnpm test`)                                     | CI-reachable for membership; correlation needs a real store  |
| 2   | Met, with the `TOPOLOGY_NODE_FOOTPRINT` clause **vacuous by correct design** | Reads `TopologyLayout.placements`; no coordinate crosses the wire. `the-server-places-a-node-only-through-the-shared-layout` makes a server-side distance test structurally unbuildable, so the proximity clause has nothing to ask                                                                                                                                                                                    | Re-take (`pnpm invariants`)                               | N/A (code-level)                                             |
| 3   | Met                                                                          | The orchestrator (never the tool) proposes after `STEP_COMPLETED`, including on an `inapplicable` or refused outcome — derived from the subject and curated sector, so it is reachable on a zero-bar store                                                                                                                                                                                                             | Re-take (`pnpm test` / `pnpm e2e`)                        | CI-reachable **by design**                                   |
| 4   | Met                                                                          | The layout stays filter-blind (ADR 0048 Decision 3) while Story 6.8's draw-time mask still hides an excluded peer; the population note states how many are hidden and offers `Show all`                                                                                                                                                                                                                                | Re-take (`pnpm e2e`)                                      | CI-reachable (universe-only)                                 |
| 5   | **Met (fresh) — no such tool was built**                                     | `WORKSPACE_COMMAND_TYPES` has exactly one member; an unsupported type is refused at `readWorkspaceCommand` and again at `type-not-permitted`, never a runtime branch. Grepped 2026-12-07 across `apps`, `packages`, `e2e`, `scripts`: `set_graph_encoding` occurs in **two comments** and no declaration, registry or call site. The contradicting bullet in Story 7.4's own Gate 1 record is struck with a dated note | Re-take (`pnpm test` / grep)                              | N/A (code-level)                                             |
| 6   | **Met (fresh) — all four stages now invariant-held**                         | Validate (`readWorkspaceCommand`), permission (`a-permitted-command-is-minted-only-by-the-permission-stage`), execute (`a-highlight-command-is-minted-only-where-the-wire-is-decoded`) — and **record**, closed by this task's `a-workspace-command-is-recorded-only-through-the-event-log`, two conjuncts, with its own break                                                                                         | Re-take (`pnpm invariants`)                               | N/A (code-level)                                             |
| 7   | Met, with Gate 1's own bounds stated                                         | The highlight arrives on the peer-comparison step's completion and persists for the session that started the run; a second tab receives nothing and a command arriving after navigation is lost — accepted, currently-vacuous bounds at the measured latency                                                                                                                                                           | Re-take (`pnpm e2e`)                                      | Developer's own populated store for the ink; CI for the path |
| 8   | Met, **clause struck by the Product Owner at Gate 2, 2026-11-28**            | `Escape`, empty canvas, channel death and supersession all clear it; `highlightOutlivesChannelEnd` deliberately keeps it through a terminal event, because at Story 7.2's p50 32.0 ms with the command emitted after step 4 of 6 the AC's literal reading is unobservable on every machine                                                                                                                             | Re-take (`pnpm e2e`) + dated reading (the latency figure) | Developer's own store                                        |

### Story 7.5 — Cancellation & Partial Failure (8 ACs)

| AC  | Verdict                                                        | Instrument                                                                                                                                                                                                                                                                                                        | Kind                               | Store                                        |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | -------------------------------------------- |
| 1   | Met                                                            | `AgentProvider.cancel()` sets a flag the orchestrator checks **between** steps; a step already running finishes or fails on its own. Verified at the unit level with a controllable fake tool, no synthetic production delay added                                                                                | Re-take (`pnpm test`)              | N/A (fake tool, by decision)                 |
| 2   | Met (corrected at Gate 1)                                      | `cancelled` on a successful stop; a run with one or more failed steps still transitions to `completed`, never `failed`                                                                                                                                                                                            | Re-take (`pnpm test`)              | N/A                                          |
| 3   | Met                                                            | `STEP_FAILED`, a new wire event: a thrown tool marks its own row with an honest sentence while every other step keeps running, up to and including all six failing                                                                                                                                                | Re-take (`pnpm test`)              | CI-reachable (a throw is furnishable)        |
| 4   | Met as corrected — **no producer, stated plainly**             | `INVESTIGATION_FAILED` ships with no producer from a tool's throw and no synthetic business-rule trigger; an untracked subject still runs six steps and completes. One narrow safety net restored around the whole run for orchestrator-level failure, keeping Task 7.2.1's never-stuck guarantee                 | Re-take (`pnpm test`)              | N/A                                          |
| 5   | **Not applicable — struck entirely at Gate 1**                 | Four independent shaping passes found the same structural blocker: the SSE stream closes at the first terminal event and a six-step run completes at p50 32.0 ms, so neither "retry while running" nor "retry after terminal" fits without a dedicated wire/stream story. `docs/GAPS.md` carries it with an owner | N/A                                | N/A                                          |
| 6   | Met                                                            | Already-rendered findings and Story 7.4's highlight survive a cancellation or a partial failure untouched — nothing drawn disappears or is marked invalid                                                                                                                                                         | Re-take (`pnpm test` / `pnpm e2e`) | Developer's own store for the highlight half |
| 7   | Met                                                            | One control, three labels, on the **same** element and the same tab stop (`Investigate` → `Stop` → `Stopping…` → `Investigate`); `Stopping…` is `aria-disabled`, never `disabled`, so it keeps one role and one tab stop                                                                                          | Re-take (`pnpm e2e`)               | CI-reachable                                 |
| 8   | Met — **by a person's own look, verified by nothing below it** | A run-level sentence (`5 of 6 steps completed, 1 failed.`, `Stopped after 3 of 6 steps.`) and a `not run` word in the already-reserved duration column; read off `pnpm probe`, greyscale included, exactly as Story 7.2's AC 2 shipped                                                                            | Dated reading (`pnpm probe`)       | Developer's own store                        |

### Story 7.6 — The Landing Page's Last Reserved Region (8 ACs)

**Cited verbatim from this story's own Gate 2 report** (`STORY.md`,
"Gate 2 report — 2026-12-02"), which is the only per-AC table any story in
this epic published. Not re-derived.

| AC  | Verdict                                          | Instrument                                                                                                                                                                                                                          | Kind                         | Store                                                     |
| --- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------- |
| 1   | Met                                              | Real children passed to `Region name="Current investigations"`; filling it made the sibling degraded spec's **positive control** go red at all four widths. `overview-current-investigations-degraded.spec.ts`, 7 states × 4 widths | Re-take (`pnpm e2e`)         | CI-reachable                                              |
| 2   | Met, confirmed by planting the defect            | Zero `navigate()` calls in either directory; a planted `navigate()` in each made `one-home-for-imperative-navigation` go red naming both, and deleting them returned `103 invariants hold.`                                         | Re-take (`pnpm invariants`)  | N/A (code-level)                                          |
| 3   | Met, in the hard state as well as the easy one   | `expectEveryRegionIsATabStop` unmodified on both routes, plus two new tests at 768 and 390 seeding six symbols and asserting `{ atLeast: 7 }` with the region full                                                                  | Re-take (`pnpm e2e`)         | A restarted backend seeded through `POST /investigations` |
| 4   | **Not applicable — struck at Gate 1 as vacuous** | `Investigation.subjectSymbols` narrowed to exactly `readonly [Ticker]`, so no row can exist with nothing behind it; the constraint was written into Epic 8's own `EPIC.md` rather than left as a dangling name                      | Re-take (`pnpm test`)        | N/A                                                       |
| 5   | Met with a named limitation                      | **259 px** across four content states × five viewports (twenty of twenty), and 259 px again at 1440×680 in two of four states; `document scrollHeight` 1,919 at 1440 in every state                                                 | Dated reading (`pnpm probe`) | A seeded running backend                                  |
| 6   | Met                                              | `one-caller-of-the-market-clock` and `one-home-for-the-feed-words` both pass unmodified; the region reads **no clock at all**                                                                                                       | Re-take (`pnpm invariants`)  | N/A                                                       |
| 7   | Met with a named limitation                      | Per-batch cost **zero as a difference** (`[2,2,2,2]` vs `[2,2,2,2]`, then `[3,3,3,3]` vs `[3,3,3,3]`); the poll is **5.94 requests / 4,065 B a minute** while a running row is held and exactly nothing when one is not             | Dated reading                | One laptop, furnished cadence, loopback                   |
| 8   | Met in the one direction Gate 1 left standing    | `overview-investigations-live.spec.ts`, two tests, both grounded **outside** the page via a `page.request` read of `GET /investigations`; the reverse direction has no producer                                                     | Re-take (`pnpm e2e`)         | CI-reachable                                              |

### The count, and the one that is not Met

**57 of 57 rows verdicted** — 56 criteria, with Story 7.3's AC 5 split into
5a and 5b. **53 Met** (several of them "Met with a named limitation"), **two
Not applicable by correct design** (Story 7.5 AC 5 and Story 7.6 AC 4, both
struck at their own Gate 1), **one Met in part and honestly open** (Story
7.2 AC 7, a five-step figure where six were asked for), and **one Not Met**.
Story 7.4 AC 2's `TOPOLOGY_NODE_FOOTPRINT` clause is verdicted vacuous
rather than ticked, inside its own Met row rather than as a third
not-applicable — the same shape as Story 6.9's node-size refusal.

**The one Not Met is Story 7.3's AC 5b, and it stays Not Met.** The
confidence mark photographed beside a real anomaly-band chip under
`grayscale(1)` has never been taken, on two compounding grounds: no
database on any machine that story was built on, **and** no screen in this
product draws the two in one row at all. Twelve of Story 7.3's thirteen
criteria are met; that is twelve of thirteen and not "basically all," and
the owner is **Epic 8**, whose evidence panel is the first surface that
will put them together. It is not a documentation gap — it is a
measurement with no store that can produce it.

### The five fresh verdicts, and what each found

**7.1 AC 6 — the two records already agree, and the task file's expected
disagreement does not exist.** Read off the component: the control is
`<Region meta={<Button …>}>` in `SecurityExplorer.tsx`, i.e. `Panel`'s
`meta` slot, which is the region's own header — so AC 6's own wording
("appears in `Abnormal-move indicators`'s own header") is satisfied
literally. `CLAUDE.md`'s Current State is right, and **so is Task 7.1.4's
record**, whose status line has said `Panel`'s own `meta` slot since the
day it closed ("reversed from the body-row fallback this file first
shipped with"). Grepped every live claim in the tree for the body-row
reading: the only four hits are `InvestigationChecklist.tsx`'s and
`SecurityExplorer.tsx`'s own comments and `INVESTIGATIONS.md` §224, and
all four describe the body row as the **rejected** alternative with its
measured cost (6 px against 40 px; 601 px against 637 px at 390 where only
605 px is available). **No correction was needed and none was made** — the
disagreement this task was sent to resolve had already been resolved at
Task 7.1.4's own close.

**7.1 AC 10 — the process-level half genuinely did not exist, and this
task wrote it.** The three tests Task 7.1.3's record names cover the SSE
route's shutdown ordering (that `registerInvestigationStreamCloser` runs
ahead of the HTTP drain), which is a different claim from AC 10's. The one
`index.process.test.ts` test under "the investigation SSE stream (Task
7.1.3)" asserts exactly that ordering and nothing about a dropped stream's
reader. A new sibling test now drives the AC's own sentence from a real
spawned child.

**Its first version was vacuous, and that is the more useful half of this
row.** It attached with `?from=999` — past every seq a run ever emits — to
an investigation that had **already completed**, so the stream had nothing
to replay and nothing left to send, `frames` ended up the **empty
string**, and `expect("").not.toContain("event: INVESTIGATION_COMPLETED")`
passed trivially. It would have passed identically had the attach failed
outright or the route not existed. Found by this task's own independent
review, before the branch was committed, and repaired the same day.

**As shipped, two things make the absence falsifiable.** `?from=0`, so the
run's own events are replayed and there is real content for the absence to
be an absence _within_; and the run is **genuinely mid-flight** when the
process dies. Racing it was measured and is hopeless: with no database the
whole six-step pipeline completes in **under 4.5 ms**, inside the `POST
/investigations` round trip itself — all 30 events, terminal included, were
already buffered before the attach's own 1.6 ms fetch returned, on 5 of 5
symbols tried. So the pipeline is held open instead, by a **database that
accepts and never answers** (a local listener, not an unroutable address,
which would make the test a claim about somebody's router) — the same shape
`database.ts`'s own comment above `CONNECT_TIMEOUT_MS` records as the
measurement that bought that setting. The run then emits 17 events in its
first 14 ms, stalls 5 s on the first step that reads the store, stalls
again, and reaches `INVESTIGATION_COMPLETED` at **~10 s**; the kill lands
~20 ms in, two orders of magnitude of slack against a 5 s window, and the
margin is itself asserted rather than assumed. `SIGKILL` rather than
`SIGTERM`, because a process that _died_ is what the sentence describes and
because a stalled pool makes a graceful shutdown a measurement of
`SHUTDOWN_TIMEOUT_MS` (exit 0 at 4,706 ms into a 5,000 ms ceiling,
measured) rather than of anything AC 10 asks about. The body is read
**before** the kill, because a reset socket can discard data the kernel has
already received — which is how the empty-string reading becomes reachable
again.

**Negative-proved in both directions, not once.** Remove the kill and the
test fails with `expected 'id: 1\nevent: INVESTIGATION_STARTED\n…' not to
contain 'event: INVESTIGATION_COMPLETED'` at 10,385 ms. Restore `?from=999`
and it fails with `expected 'id: 18\nevent: STEP_STARTED\ndata: {"…' to
contain 'event: INVESTIGATION_STARTED'` — the stream skipped the run's own
start, and the positive assertion refuses it. Both are assertion failures
with the rest of the file still collecting, which is the only red that
proves anything. The restart half is unchanged and was negative-checked
when it was written: with the 404 assertion inverted to 200 the test fails
with `expected 404 to be 200`.

**7.2 AC 2 — Met with a named limitation, and the limitation is the
silhouette.** `STEP_GLYPH_STATE` is a total map over
`ChecklistStepStatus` (`queued`/`running`/`completed`/`failed`), never
over a tool's outcome kind — so `ok`, `refused` and `inapplicable` all
draw `completed`'s own check. What distinguishes them is text: a `refused`
row draws a claim with `confidence: UNKNOWN`, and since Task 7.3.5 an
`inapplicable` row draws its own explicit sentence with **no** confidence
mark. So the criterion's own words ("a distinct, named outcome … not a
blank, not an error, not a skipped row") hold, and the thing that does not
is a visible difference in shape. Condition and owner are already recorded
from Task 7.7.2's own sweep: **Epic 8's evidence panel**, the first
surface meant to draw a step's outcome rather than its status.

**7.4 AC 5 — Met, and the contradicting Gate 1 bullet is struck.** The AC
as corrected at Phase 3 says no `set_graph_encoding` tool is built; that
same file's Gate 1 record, about a hundred lines below, said it "ships as
a narrow wrapper around this story's one highlight." Confirmed by grep
across `apps`, `packages`, `e2e` and `scripts`: the name appears in
exactly two comments (`packages/shared/src/workspace-command.ts` and its
own test) and in no declaration, registry or call site — corroborating
Task 7.7.2's own finding. The Gate 1 bullet now carries a dated
strike-through rather than a rewrite, so a reader can see that one file
held two readings of one decision for twelve days. **Residual, reported
rather than changed**: those two source comments still repeat the "narrow
wrapper" phrasing, and correcting a source docblock is outside this task's
own scope.

**7.4 AC 6 — the fourth stage is now invariant-held.** Phase 3 had
corrected this AC to say the **record** stage was "real and tested but not
yet invariant-held," and nothing in `docs/GAPS.md` carried it, so it lived
only in that AC's own text.
`a-workspace-command-is-recorded-only-through-the-event-log` now asserts
two conjuncts: the literal `type: "WORKSPACE_COMMAND"` appears in exactly
one shipped file under `apps/backend/src`, **and** every occurrence in it
sits inside a `store.appendEvent(` call. The second conjunct is the
load-bearing one — the one-file clause alone is green on a second channel
written inside the same module, which is what a next author fixing a
dropped frame reaches for first. Break:
`a-workspace-command-told-to-a-reader-off-the-log`, verified red →
restored byte-identical. AC 6's own text above is amended with a dated
note rather than rewritten.

## Gate 2 report — 2026-12-07

Everything above this line was written by Tasks 7.7.1–7.7.3. This
section is Task 7.7.4's own close: the real investigation-performance
figure, full verification on the final tree, the rehearsal-row
decision, and the exit criterion verdicted clause by clause — presented
for the Product Owner's acceptance of both this story and Epic 7.

### What a user can see

Nothing new on screen. This story is entirely verification, measurement
and documentation — its own stated "what the user can see" from Gate 1.

### This task's own findings

**A real six-step investigation figure exists for the first time.**
`scripts/investigation-instrument.mjs` (kept, plant-proved on every
channel) drove 24 presses of `Investigate` on `/securities/NVDA`
against a local populated store and 24 more against the real deployed
backend. **All six steps reached `completed` on 24 of 24 presses on
both arms** — superseding §7's five-step floor and giving
`calculate_rolling_correlation` a real answer for the first time on any
machine. Local: first paint p50 29.3 ms, all six complete p50 96.1 ms.
Deployed: first paint p50 29.5 ms, all six complete p50 1,329.6 ms —
slower because the correlation step's own database read costs real
time on the hosting tier (1,054 ms on the one sample taken; `n = 1`,
stated as such rather than folded into the `n = 24` quantiles). Full
figures and four findings that matter more than the quantiles are in
`INVESTIGATIONS.md` §20 and this task's own completion record above.

**Full verification is green on the final tree.** `pnpm verify` (exit
0), `pnpm test:database` (420 tests, 15 files, real PostgreSQL reached),
and `pnpm e2e` (352 passed, 16 skipped, 0 failed) all ran with load read
before each, never during. One bout of genuine machine contention (three
heavy jobs back to back, load 22.54) produced three failures in this
epic's two known pre-existing flakes; re-running those three specs alone
on a settled machine (load ~6) passed cleanly — confirmed as contention
rather than a regression, per protocol, rather than re-run blind. This
epic's own touched specs additionally passed 71/71 at default workers
and again at `--workers=1` — no third cross-spec race found this time.

**The rehearsal-row question is answered: waived.** Put to you directly
at this task's own Gate 2 per the task file's own instruction.
`LIVE-REHEARSAL.md` row 7.1 now reads `**WAIVED 2026-12-07**`, narrowed
to its real residue — two of the row's original four items are now
machine-measured by this task's own instrument, leaving two genuine
residues only a sitting can answer (whether the measured speed reads as
a real workflow or as theatre; whether a refusal reads as distinguishable
from an answer to an untrained reader). `pnpm invariants`' rehearsal
gate was independently proven in Task 7.7.3 to refuse on an unwaived row
and pass on a dated, owned one — this task relies on that proof rather
than re-asserting it.

### The exit criterion, verdicted

> Selecting `Investigate NVDA` runs a structured workflow such as
> checking recent price action, comparing peers, and measuring volume
> anomaly, and streams the results into the UI. No LLM is involved yet.

1. **"Selecting `Investigate NVDA`"** — Met, mechanical.
2. **"runs a structured workflow such as [...]"** — Met as a judgement,
   with three named divergences: **six** steps ship, not five (the
   snapshot tool is row 1); "compare peers" shipped as "Compare against
   sector benchmark" (a decided Story 7.2 Gate-1 divergence); "measure
   volume anomaly" is a **permanent structural refusal** on every store
   that exists (`0015` stores a median and a dispersion, never a
   distribution). The criterion's own "such as" is the hedge that makes
   this a judgement rather than a failure.
3. **"and streams the results into the UI"** — the streaming mechanism
   is fully proved (six typed SSE events, a client-optimistic checklist,
   since Story 7.1). "Results" is now discharged in large part: this
   task is the first time all six steps have been watched reaching a
   settled outcome — four honest refusals, two real figures — on both a
   local store and the real deployed backend, 24/24 times each. What
   remains open: nobody has watched a human do this (the waived row
   above), and no store this product has ever run on has produced a
   `high`/`extreme` finding through this path — a store question, not a
   pipeline one.
4. **"No LLM is involved yet"** — Met, mechanical, Task 7.7.1's
   `no-model-sdk-inside-the-investigation-seam` invariant, currently
   vacuous and honestly stated as such.

### What ships open, with an owner and a condition

- **Story 7.4's per-live-batch cost on `/`'s topology with a highlight
  in force** — unmeasured. Owner: the first task that needs a per-batch
  figure for a highlighted topology (`docs/GAPS.md`).
- **The zero-peers taxonomy gap** (`SPY`/`QQQ`/`DIA`/`IWM` investigated,
  no highlight, no sentence explaining why) — re-owned, unbuilt. Owner:
  the first surface meant to explain an absent highlight (Epic 8,
  likely).
- **Story 7.3 AC 5b** — Not Met. A confidence mark beside a real
  anomaly-band chip in greyscale has never been drawn on any screen or
  any store. Owner: Epic 8's evidence panel.
- **The hung-tool risk beyond this task's own cheap mitigation** — a
  tool that never resolves at all (rather than throwing or timing out
  past the new 30 s deadline) is now caught at the orchestrator level,
  but `producer.propose`'s own absent timeout is a separately-owned
  residue. Owner: Epic 10, named at Gate 1.
- **The volume-distribution scope item** from Epic 5's close — re-owned
  to Epic 14 by name, with the constraint propagated to all three
  documents that referenced it.
- **Story 7.4's peer-highlight readability gap** — ratified as a
  measured, named limitation with a reversal trigger, per Gate 1's own
  decision, rather than fixed inside this documentation-dominated
  close.
- **The rehearsal-row residue** named above — waived, dated, owned,
  condition stated rather than a deadline.

### PR links

Gate 1 decomposition: #733. Task 7.7.1 (the LLM-import invariant, the
orchestrator-level timeout): #734, record #735. Task 7.7.2 (the upward
and sideways sweeps): #736, record #737. Task 7.7.3 (the epic-wide
verdict, the rehearsal ledger, GAPS closed out): #738. Task 7.7.4 (the
§28 re-take): #739; (the rehearsal waiver): #740.

### What was not verified, plainly

No person has watched the `Investigate` pipeline run against the
deployed product — the waived row. No store this product runs on has
ever produced a scored finding above the two factors `{price, excess}`
cohort through this pipeline specifically. The deployed re-take's
visitor-visible side effect (five real `NVDA` investigation rows on the
live landing page until the next container restart) is disclosed in
`INVESTIGATIONS.md` §20.5 rather than hidden.

**Do you accept Story 7.7 — and, with it, Epic 7 — as complete?**
