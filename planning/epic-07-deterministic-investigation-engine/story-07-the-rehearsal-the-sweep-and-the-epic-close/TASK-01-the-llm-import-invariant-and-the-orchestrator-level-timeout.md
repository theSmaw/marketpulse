# Task 7.7.1 — The LLM-import invariant, and the orchestrator-level timeout

**Status:** In progress — 2026-12-05
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** nothing (independent of 7.7.2/7.7.3)

## Objective

The epic's own exit criterion ends "No LLM is involved yet" — a claim this
product has never actually checked, only assumed. And one tool this epic
shipped (`calculate_rolling_correlation`) reads the database with no query
timeout anywhere in the backend, which `docs/GAPS.md`'s own hung-tool entry
already named as a reversal trigger that may have already fired. Both are
small, well-scoped, developer-level fixes with no product-judgement call
left open after Gate 1.

## What the user can see when this lands

Nothing visible under ordinary use. Under a genuinely stuck database read,
`Investigate` now degrades that one step with an honest sentence instead of
leaving the investigation `running` forever and the symbol permanently
un-investigable until a backend restart.

## Work

- **The LLM-import invariant (AC 3).** New `pnpm invariants` entry,
  mirroring `no-renderer-type-in-the-graph-model`'s corpus-walk shape
  (seeds + import-closure BFS, a missing-seed guard, a collapse anchor, and
  comment-blanking rather than removal so reported line numbers stay real) —
  **not its corpus**, which this epic's own `EPIC.md` amendment (2026-11-25,
  Task 7.4.1) already recorded cannot reach `apps/backend/src`. Two clauses,
  because an SDK import and a hand-rolled HTTP call are written by different
  authors:
  - **Import specifier**, across three corpus seeds: the six registered
    tools (anchor: `): AnalyticalTool<` in `apps/backend/src`, zero-match
    guarded) plus `get_related_securities` (anchor: its own stable
    `name: "get_related_securities"` string, since it is deliberately not an
    `AnalyticalTool`); the orchestration closure (seed
    `scripted-agent-provider.ts` + `routes/investigations.ts`, walked the
    same way the graph-model check walks `topology.ts` — **deliberately
    excluding `apps/backend/src/index.ts`**, which is where Epic 10's real
    provider will be constructed and is a legitimate site for a
    model-talking import); the shared domain model (seeds
    `packages/shared/src/investigation.ts` + `finding.ts`).
  - **Host literal**, same corpus: refuse `api.openai.com`,
    `api.anthropic.com`, `generativelanguage.googleapis.com`,
    `api.mistral.ai`, `*.openai.azure.com` — a raw `fetch`/`undici` call is
    the obvious way around an import ban.
  - Match on the specifier/host, never on a bare word (`model`, `prompt`,
    `llm` all appear constantly and innocently in this codebase's own
    vocabulary — domain model, graph model). Confirm first that this is
    currently vacuous (no SDK installed anywhere in the workspace — check
    `package.json`s and `pnpm-lock.yaml`) and say so in the check's own
    comment: zero offenders today, the anchors are the entire value of it.
  - **Two `pnpm break` entries**, one per clause, each appending beside a
    real import/call line rather than replacing it (`CLAUDE.md`'s
    2026-10-16 rule).
- **The orchestrator-level timeout.** A deadline around the one tool call
  this epic's own routine `AnalyticalTool.run` loop makes — scoped to
  `calculate_rolling_correlation`'s own database read, or at the
  orchestrator's per-step boundary generally (your call; the per-step
  boundary is more general and catches a future tool with the same gap) —
  that converts a hang into the existing `STEP_FAILED` event with an honest
  sentence, reusing `StepFailureReason`'s vocabulary rather than inventing a
  new reason unless the existing one (`"tool-threw"`) genuinely doesn't fit
  a timeout (it probably needs a second member — check whether
  `StepFailureReason`'s closed one-member vocabulary needs widening, and if
  so, treat that as this task's own small, structural decision rather than
  escalating it).
- **Reword `docs/GAPS.md`'s hung-tool entry's reversal trigger.** It currently
  reads "the first tool whose own read has no timeout of its own," which may
  already be true. State the real residual condition honestly (no general
  per-query timeout anywhere in the backend, accepted as a named standing
  risk per Gate 1) rather than leaving a trigger that cannot fire again.

## Done when

1. The new invariant has two clauses, each independently break-verified,
   and the check states plainly that it is currently vacuous and why that
   is still valuable.
2. `pnpm invariants` is green with the new entry counted (was 103).
3. A test proves a tool call that never resolves is eventually turned into
   a `STEP_FAILED` row with an honest sentence, rather than leaving the
   investigation `running` forever.
4. `docs/GAPS.md`'s hung-tool entry is corrected with a real, unfired
   reversal trigger.
5. `pnpm verify` green.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
