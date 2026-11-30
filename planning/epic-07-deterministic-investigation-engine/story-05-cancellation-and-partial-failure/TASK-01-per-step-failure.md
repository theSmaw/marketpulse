# Task 7.5.1 — Per-step failure: the step the reader meets it on

**Status:** Not started
**Story:** [7.5 Cancellation & Partial Failure](STORY.md)
**Depends on:** nothing (first task)

## Objective

Today, any tool throwing aborts the **whole** investigation — the single
`try`/`catch` in `apps/backend/src/scripted-agent-provider.ts` wraps the
entire `runSteps()` loop. AC 3 requires that one tool failing degrade only
its own step; every other step must continue independently, and the
investigation must complete normally regardless of how many steps fail,
up to and including all of them (AC 2, as corrected at Gate 1).

## What the user can see when this lands

Investigating a security where one tool throws (today unreachable outside
a test — see "Verification" below) shows that step's own honest,
specific sentence in its row, while every other step keeps running and
completes normally. Nothing else on the page changes.

## Work

- **Move the `try`/`catch` to wrap only `await tool.run(...)`, the
  finding mint, and `STEP_COMPLETED`'s emission — not the whole loop
  body.** The workspace-command producer loop (`for (const producer of
workspaceCommands)`) sits **after** this in the same iteration and must
  stay reachable even when the tool it follows throws — it is already
  gated to run "regardless of this step's own outcome" (Story 7.4's own
  AC 3), and a careless catch boundary would silently break the
  topology highlight whenever `compare_securities` (step 4 of 6) throws.
  Verify this explicitly with a test: a throwing tool at that position
  still reaches its producer and the highlight command still fires.
- **On catch:** skip `TOOL_CALL_COMPLETED` (there is no outcome to carry
  honestly), skip `mintFinding` entirely (the same treatment
  `inapplicable` already gets — no finding, no confidence mark), append
  the new `STEP_FAILED` event (see below), mark the step a `FailedStep`,
  and `continue` to the next tool. Do **not** increment `completedSteps`.
- **`STEP_FAILED` ships as a new wire event** — the 11th name in
  `PRODUCT_SPEC.md` §33's closed vocabulary (Gate 1 decided a new name
  over widening `STEP_COMPLETED`'s narrow `"completed"` status literal —
  the existing precedent in this codebase is a name per lifecycle
  transition, not a status discriminant doing real work, and widening
  would need the identical §33 amendment anyway). Payload: `stepId`,
  `durationMs`, `reason`. Add it to `INVESTIGATION_EVENT_TYPES`; it is
  **not** terminal (`TERMINAL_EVENT_TYPES` unchanged by this task).
  Amend §33 the same day (dated, append-only — the existing
  `EVIDENCE_ADDED` amendment is the precedent for how).
- **`FailedStep.reason` narrows from `string` to a closed vocabulary**
  (one member today: `"tool-threw"`). Never a thrown message — the same
  rule as "a 5xx never carries the thrown message." The reader-facing
  sentence (`Peer comparison failed.`, etc.) is composed in the browser
  from the step's own `description` (already on the wire since
  `STEP_STARTED`), not sent as prose from the backend — one home for the
  sentence, per ADR 0029.
- **Frontend decoder case and reducer arm, in the same change as the
  wire member** — not a follow-up. `investigation-event.ts`'s decoder
  gains the `STEP_FAILED` case; `use-investigation.ts`'s reducer marks
  the matching row `failed`. Confirm `pnpm invariants`' existing checks
  over "every serialised event type has a decoder case" and "the tool
  outcome decoder branches on every kind" catch an **omitted** case —
  this exact defect (a backend wire case with no frontend decoder) is
  what Task 7.3.1 found and fixed once already for `INVESTIGATION_FAILED`.
- **Widen `ChecklistStepStatus`** (currently `"queued" | "running" |
"completed"`) to add `"failed"`, and update every totality-checked
  presenter (the glyph/treatment map) accordingly.
- **Minimal row rendering**: a distinct glyph (reuse `Icon` `alert`,
  shape rather than hue — this product's standing rule that colour is
  never the sole encoding) and the composed sentence. **No `Retry?`
  control** — struck from this story's scope at Gate 1.
- **Rewrite, deliberately, the existing tests this change reverses** (do
  not delete and silently re-add): `scripted-agent-provider.test.ts`'s
  `"a thrown tool still reaches a terminal event, and the run rejects"`
  (asserts the old whole-run-fails behaviour), `"counts the steps that
DID complete before the throw"` (the second step's expected status
  changes from `"running"` to `"failed"`), and `"leaves the investigation
failed rather than running"` (a single-tool run that throws is now
  AC 2/AC 4's corrected case: the investigation completes).
- **A new, explicit regression test**: a throwing producer (Story 7.4's
  own existing test around line 846, `"survives a throwing producer,
emits no event, reports it, and finishes the run"`) must still leave
  its **step** `completed` — guarding against the per-tool catch and the
  producer's own existing catch nesting incorrectly and misattributing a
  producer failure to the tool's own step.

## Verification

A fake `RunnableTool` whose `run` throws (the existing `throwingTool()`
helper, `scripted-agent-provider.test.ts:173`), run through the real
orchestrator — this is the right level: the subject under test is the
loop, and a real tool's throw is a database read CI cannot reach anyway
(no provider, zero bars). No e2e coverage for the throw itself; record
this as a stated fact (the same shape as Story 7.2's unreachable sixth
step), not a gap to close.

## Done when

1. A thrown tool (via the fake tool) marks only that step `failed`;
   every other step in the same run completes to its own real outcome,
   proven for a throw at every position 1–6, including a run where every
   step throws (investigation still `completed`).
2. A throwing `compare_securities` step still reaches its workspace-command
   producer, and the producer's own command still fires — proven by a
   test, not assumed from reading the code.
3. `STEP_FAILED` has a frontend decoder case and reducer arm in the same
   commit; `pnpm invariants` is red without either (confirm by a `pnpm
break` entry for each).
4. `PRODUCT_SPEC.md` §33 carries the dated amendment.
5. The three identified existing tests are rewritten, not deleted or
   left asserting the old behaviour.
6. `pnpm verify` and the backend/frontend test suites touching this area
   are green.
