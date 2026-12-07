# Task 7.7.4 — Full verification, §28's re-take, the exit criterion, and the close

**Status:** Complete — 2026-12-07: a real six-step investigation figure exists for the first time, on both a local store and the real deployed backend (all 24/24 presses reached `allCompleted` on each), full verification is green, the rehearsal row is a dated waiver, and the exit criterion is verdicted with three named divergences, pending Gate 2 acceptance.
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** 7.7.1, 7.7.2, 7.7.3

## Objective

A collection of completed tasks is not automatically a completed story,
and a collection of completed stories is not automatically a completed
epic. This task runs every gate once on the final tree, takes a real
investigation-performance figure rather than citing a throwaway one,
resolves the rehearsal-row sitting/waiver question, verdicts the epic's
own exit criterion clause by clause, and performs both closes — this
story's, and Epic 7's.

## What the user can see when this lands

Nothing new — the verification and the close.

## Work

- **Build a real investigation-performance instrument (AC 2).** Both of
  this epic's own §28 figures so far (Story 7.1's and Story 7.2's) came
  from a throwaway script, which is now gone — the exact cost
  `CLAUDE.md`'s own rule about throwaway instruments warns of. Build
  `scripts/investigation-instrument.mjs`, modeled on
  `scripts/topology-instrument.mjs`'s route-level, paint-anchored
  approach rather than the frame-cost method, driving real presses on
  `/securities/NVDA` against a pair you start. Every channel proved by a
  plant, per `scripts/prove-instrument.mjs`'s own rule.
- **Re-take §28's target on the final, assembled six-story tree.** A
  populated local store exists with real history (confirmed at Gate 1
  shaping: 676 sessions for `NVDA`), so the correlation tool can actually
  complete — take the real **six-step** figure rather than another
  five-step floor. Report press→first-paint, press→all-rows-seeded, and
  press→all-six-complete, each as a distribution with its own n (≥24 per
  this repository's own rule for a rate; a sub-ceiling latency distribution
  may reasonably use fewer, per §28's own existing amendment — state which
  you used and why). If the sixth step still cannot complete for a reason
  this task did not anticipate, publish the five-step figure and say so in
  the same sentence, same as Story 7.2's own precedent — never silently.
  Fold in, while the instrument exists: a deployed or real-network re-take
  if reachable (`docs/GAPS.md` names this as owed); Story 7.4's own
  per-live-batch cost on the topology route, which shipped with no
  performance figure anywhere.
- **Full verification (AC 8).** `pnpm verify`, `pnpm test:database`,
  `pnpm e2e` on the final tree, load read **before** each run (never
  during — the suite is its own plant). Two known pre-existing flakes to
  expect and handle per the documented protocol, not by re-running blind:
  `overview-market-topology-burst-absorption.spec.ts` (five prior
  occurrences, all on documentation-only PRs — check whether this PR
  touches `apps/`/`packages/`/`scripts/` code before treating a red here
  as news) and `overview-market-topology-live-mark.spec.ts` (~1-in-5 on
  `main`, independently). Run this epic's own touched specs together at
  default workers, then at `--workers=1` as the control (the method that
  has twice found a real cross-spec race in this epic already — expect it
  might find a third). `pnpm test:database` is in scope and not optional —
  this epic added `rolling-correlation.database.test.ts`; if no reachable
  PostgreSQL exists on the machine this task runs on, say so honestly
  rather than report a green that wasn't taken. Read the `Unhandled
Errors` block of `pnpm verify`, not only its exit code. Do not add any
  assertion anywhere that assumes the investigations store is empty or at
  an exact count against the real backend — it is shared, process-global
  state across every spec file in the run.
- **Resolve the rehearsal-row question.** Task 7.7.3 wrote the fourth row,
  unwatched. At this task's own Gate 2, ask the Product Owner whether they
  want to take the sitting themselves (one evening against the deployed
  product fills three of the four rows at once — the new one, 7.4, and
  7.6, which needs no market at all) before accepting the story, or
  whether to waive it as a dated, owned decision following Epic 6's own
  row-6.7 precedent. Either answer is acceptable; what closes the loop is
  that the ledger ends this task in a state `pnpm invariants` is honestly
  green or honestly red about, never silently green.
- **Verdict the exit criterion, clause by clause, for Gate 2** — present
  rather than pre-decide:
  1. "Selecting `Investigate NVDA`" — mechanical, met.
  2. "runs a structured workflow such as [the five named steps]" —
     mechanical as to structure (invariant-held pipeline order), a
     judgement as to identity: the shipped workflow is **six** steps, not
     five (the snapshot tool is row 1); "compare peers" ships as "Compare
     against sector benchmark," a decided divergence from Story 7.2's own
     Gate 1; "measure volume anomaly" is a permanent structural refusal on
     every store that exists. The criterion's own "such as" is the hedge
     that makes this a judgement rather than a failure — present the three
     divergences plainly and let the Product Owner's acceptance at Gate 2
     be the verdict.
  3. "and streams the results into the UI" — the streaming mechanism is
     proved; the word "results" carries a half nothing mechanical
     reaches, discharged in part if this task's own §28 re-take gets a
     real six-step figure, open otherwise (no machine or person has ever
     watched all six steps answer with real figures against a deployed
     backend).
  4. "No LLM is involved yet" — mechanical, Task 7.7.1's own two-clause
     check, met (currently vacuous, honestly stated as such).
- **The Gate 2 report and the close.** Everything shipping open carries an
  owner and a condition, never an epic number with no further text. PR
  links for all four tasks plus the Gate-1 decomposition. On acceptance,
  make the close commit for both this story and Epic 7 itself (update
  `EPIC.md`'s own `**Status:**` line, and `CLAUDE.md`'s Current State with
  Epic 7's own closing paragraph).

## Done when

1. `scripts/investigation-instrument.mjs` exists, proved by a plant on
   every channel, and reports a real figure against the final tree.
2. `pnpm verify`, `pnpm test:database` and `pnpm e2e` are reported with
   their real numbers and the load read before each run; any known flake
   is named and handled per protocol, not silently re-run.
3. The rehearsal-row sitting/waiver question is answered explicitly by the
   Product Owner, and the ledger's own state (green or a named, dated
   waiver) reflects that answer.
4. The exit criterion carries a clause-by-clause verdict in the Gate 2
   report, with the three named divergences presented rather than hidden.
5. The Product Owner has accepted the story at Gate 2, and the close
   commit — for this story and for Epic 7 — is made only after that
   acceptance.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

---

## What was done — 2026-12-07

### The instrument and the figure (AC 2)

`scripts/investigation-instrument.mjs` is a kept file, modeled on
`scripts/topology-instrument.mjs`'s route-level, paint-anchored method
rather than the frame-cost one. It builds and serves the production
artefact, drives 24 real presses of `Investigate` on `/securities/NVDA`
against a pair it starts itself, and reads five paint-anchored
milestones off the checklist's own `data-step` attributes through one
continuous `requestAnimationFrame` loop: `firstRow`, `allRowsPainted`,
`firstComplete`, `allTerminal` and `allCompleted` — kept as two separate
figures on purpose, because a run whose sixth step throws reaches the
first and never the second, which is exactly how a five-step floor got
published as a six-step figure in §7. A calibrator runs in its own loop
(the in-loop contamination this epic's own rule now warns of, found and
fixed during the build: 17/20 discarded samples before the fix, 3/20
after). Every channel is proved by a plant before the real presses run:

```
plants: rows {"firstRow":184.5,"allRowsPainted":184.5,"firstComplete":335.3,
             "allTerminal":335.3} (allCompleted null: true)
        block 120 ms — LoAF [133.4] longtask [120] rAF-gap [116.7]
        PROVED true
```

24 presses on a local store (`marketpulse`, 676 sessions of `NVDA`
history confirmed present) and 24 more against the real deployed
backend (`https://red-smoke-029583a0f.5.azurestaticapps.net`) both
reached `allCompleted` 24/24 — **all six steps complete on every press
on both arms, superseding §7's five-step floor**:

```
local     firstRow {n:24 p50:29.3 p95:30.4 max:30.5 min:27.5}
          allCompleted {n:24 p50:96.1 p95:112.1 max:145.0 min:79.8}
deployed  firstRow {n:24 p50:29.5 p95:30.2 max:44.0 min:28.3}
          firstComplete {n:24 p50:662.9 p95:1112.3 max:1163.4 min:362.6}
          allCompleted {n:24 p50:1329.6 p95:1696.7 max:5943.5 min:961.8}
```

`calculate_rolling_correlation` answered with a real figure for the
first time on any machine — `local 66 ms SUPPORTED`, `deployed 1054 ms
SUPPORTED`, each the one sample (`n = 1`) read from the 24th press, not
the `n = 24` the headline quantiles carry; that same press's own
`allCompleted` was 1,680 ms, so the correlation step is ~63% of it on
this one sample, corrected from an earlier miscalculation (~80%) caught
by re-reading the capture JSON directly rather than trusting the
arithmetic done from memory. Frame health: zero local frames over
50 ms across 24 presses; one of 24 deployed presses (the first, 5,943.5
ms) saw a frame over 50 ms, worst gap 83.3 ms. Full findings, the three
precision defects an independent review caught and I fixed (the
container-uptime claim, the single-sample-as-distribution claim, the
"four of six" step list naming only three), and the visitor-visible
production-write disclosure are all in `INVESTIGATIONS.md` §20, which
is the account of record — this section does not repeat the figures a
second time.

### Full verification (AC 8)

Load read before each run, never during:

```
pnpm verify        load 2.70 7.09 12.78 before → VERIFY_EXIT=0
pnpm test:database load (same window)          → 15 files, 420 tests passed
pnpm e2e            load 2.82 6.26 11.21 before → E2E_EXIT=0, 352 passed, 16 skipped, 0 failed (5.7m)
```

The full `pnpm e2e` run earlier in this task hit both of this epic's
own two known pre-existing flakes under elevated contention (three
heavy jobs run back to back pushed load to 22.54) — handled per the
documented protocol rather than by blind re-running: confirmed
structural unrelatedness via `gh pr diff --name-only`, checked
`docs/GAPS.md` for the existing pattern, then re-ran the three affected
specs alone on a settled machine (load ~5.8–6.0), where all three
passed cleanly, including the identical tests — contention, not a
regression, per this repository's own "run the control" discipline.
The run quoted above is the clean, final one, taken after that
machine settled.

This epic's own touched specs were additionally run scoped, at default
workers and then at `--workers=1` as the control this repository's own
method has twice used to find a real cross-spec race already in this
epic:

```
overview-market-topology-*.spec.ts, security-investigate.spec.ts, etc.
  parallel   71 passed, 0 failed — EPIC_PARALLEL_EXIT=0 (2.6m)
  serial     71 passed, 0 failed — EPIC_SERIAL_EXIT=0 (4.6m)
```

No third race found this time. `pnpm test:process` (64 tests) and the
backend's own script-level test suites are included in the `pnpm
verify` run above and are green. `pnpm test:database` found a real,
reachable PostgreSQL server on this machine, so it is a genuine green
rather than an honestly-skipped one.

### The rehearsal-row question

Put to the Product Owner directly: take the sitting now, or waive it
as a dated, owned decision following Epic 6's own row-6.7 precedent.
**Answer: waive.** `LIVE-REHEARSAL.md` row 7.1 now reads
`**WAIVED 2026-12-07**`, narrowed to its real residue — two of the
row's original four only-a-sitting-returns items are now
machine-measured by this task's own instrument (which steps answer vs.
refuse against the real deployed store; the correlation tool's
deploy-tier database cost), leaving two genuine residues: whether the
pipeline's measured speed reads as a real workflow or as theatre to an
untrained reader, and whether a refused step reads as distinguishable
from an answered one. `pnpm invariants`' rehearsal-ledger gate
(`the-epic-close-cannot-outrun-the-rehearsal-ledger`) was independently
proven by a reviewer during Task 7.7.3 to refuse correctly when an
epic's close status is set with an unwatched, unwaived row, and to pass
with a dated/owned waiver in place — so this task relies on a mechanism
already proved rather than asserting it afresh.

### The exit criterion, clause by clause

1. **"Selecting `Investigate NVDA`"** — mechanical, met. The control is a
   single press, held by `security-investigate.spec.ts` and the
   instrument's own plant.
2. **"runs a structured workflow such as [the five named steps]"** —
   mechanical as to structure (the six-step order is invariant-held, and
   this task's own instrument confirms it on the real deployed product
   24/24 times); a judgement as to identity, with three named
   divergences presented rather than hidden: the shipped workflow is
   **six** steps, not five (the snapshot tool is row 1); "compare peers"
   shipped as "Compare against sector benchmark," a decided divergence
   from Story 7.2's own Gate 1; "measure volume anomaly" is a permanent
   structural refusal on every store that exists, because `0015` stores
   a median and a dispersion rather than a distribution. The criterion's
   own "such as" is the hedge that makes this a judgement.
3. **"and streams the results into the UI"** — the streaming mechanism
   is proved (SSE, six typed event kinds, a client-optimistic
   checklist, since Story 7.1). The word "results" is now discharged in
   large part rather than left fully open: this task's own figure is
   the first time all six steps have been watched reaching a settled,
   drawn outcome — four refusing honestly (snapshot, price-anomaly,
   volume, sector-comparison) and two answering with real figures
   (breadth, correlation) — on both a local store and the real deployed
   backend. What remains open is that nobody has watched it happen
   (the rehearsal row, waived above) and that no store on any machine
   this product runs on has ever produced a `high` or `extreme` finding
   through this path — a store question, not a pipeline one.
4. **"No LLM is involved yet"** — mechanical, Task 7.7.1's own
   `no-model-sdk-inside-the-investigation-seam` invariant, met and
   currently vacuous (no model SDK anywhere in the workspace), honestly
   stated as such.

### Gates

Gate 1 (decomposition, 2026-12-05): 4 questions, all resolved by the
Product Owner choosing the recommended option (PR #733). Gate 2: this
record and the report below, presented for acceptance.

## For a stakeholder — a status report, 2026-12-07

This task closed out Epic 7. It built a real, kept instrument for the
investigation pipeline's own speed — the two earlier figures this epic
published came from scripts that no longer exist, which this one fixes
for good. Run against both a local store and the real deployed
product, all six investigation steps completed on every single press,
24 out of 24 times on each — the first time anyone has seen the whole
pipeline work end to end, including the one step (comparing a stock's
move against the broader market) that had never actually finished
before. A reader sees a result painted in well under a tenth of a
second; on the deployed product the full answer settles in a bit over
a second typically, because the slowest step waits on a database read
that this product's hosting tier is genuinely slow at — a real,
measured cost rather than a guess.

Full verification passed clean, after one genuine bout of machine
contention was correctly told apart from a real problem by re-running
the affected tests alone on a quiet machine. The Product Owner chose to
waive the one remaining "somebody needs to actually watch this" item
rather than schedule a sitting, which is a dated, recorded decision
rather than a silent gap. The epic's own stated goal — pressing
Investigate runs a structured, multi-step workflow and streams it into
the UI with no model involved — is met, with three honest, named
differences from the original wording presented for acceptance rather
than smoothed over.
