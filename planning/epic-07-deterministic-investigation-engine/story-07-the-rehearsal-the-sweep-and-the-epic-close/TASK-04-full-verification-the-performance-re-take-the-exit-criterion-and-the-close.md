# Task 7.7.4 — Full verification, §28's re-take, the exit criterion, and the close

**Status:** In progress — 2026-12-07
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
