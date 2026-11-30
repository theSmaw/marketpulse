# Task 7.5.1 — Per-step failure: the step the reader meets it on

**Status:** Complete — 2026-11-30, reviewed by a second developer pass, which
found and this record fixes a real regression (the whole-run safety net
against a stuck investigation was narrowed away along with the blast-radius
fix it was built to repair — restored as a second, narrower net).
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

## What was done — 2026-11-30

**The catch boundary moved, and nothing else about the loop did.**
`scripted-agent-provider.ts`'s single `try`/`catch` around `runSteps()` is
gone; the `try` now wraps **one tool's own call, its finding mint and its
`STEP_COMPLETED`**, inside the loop body. On catch the step becomes a
`FailedStep`, a `STEP_FAILED` event is appended, and the iteration **falls
through to the workspace-command producer loop** — there is deliberately no
`continue` statement, because `continue` is precisely the one-token version of
the defect this task was warned about.

- **`STEP_FAILED` is the eleventh name** in `INVESTIGATION_EVENT_TYPES` and the
  **tenth** member of the typed `InvestigationEvent` union, carrying `stepId`,
  `durationMs` and `reason`. Not in `TERMINAL_EVENT_TYPES`. `PRODUCT_SPEC.md`
  §33 carries the dated amendment — the first one that changes that section's
  own **list** rather than its order or its payload count.
- **`FailedStep.reason` is `StepFailureReason`**, a closed vocabulary with one
  member (`"tool-threw"`), exported from `packages/shared`. A thrown message
  reaches the wire nowhere; it goes to the `warn` seam as `err`.
- **`INVESTIGATION_FAILED` has no producer anywhere in this epic**, which is
  Gate 1's corrected AC 4 arriving in code. Its wire member, its serialiser
  case, its decoder case and its reducer arm all stay — the name is reserved,
  not removed.
- **The frontend decoder case and the reducer arm shipped in the same change**
  as the wire member, with `ChecklistStepStatus` widened to four.
- **The row's glyph presenter became a totality-checked `switch`**
  (`StepGlyph`) where it was two nested ternaries. A fifth `ChecklistStepStatus`
  is now a compile error naming the member. `failed` draws `Icon` `alert` — a
  fourth **shape**, no hue, no `Retry?`.
- **The sentence is written in the browser** rather than sent as prose —
  ~~an exported `failedStepSentence(description)`, `${description} — failed.`~~
  **changed on review, 2026-11-30: an exported constant,
  `STEP_FAILED_SENTENCE = "This step failed."`, naming no step.** See
  "Settled on review" below.

## What was found that the Work list did not predict

1. **Five existing tests encoded the old behaviour, not three.** Beyond the
   three the Work list names, `scripted-agent-provider.test.ts`'s `"stops the
stream: streamEvents returns on INVESTIGATION_FAILED"` and
   `routes/investigations.test.ts`'s `"a thrown tool ends the stream and leaves
Investigate pressable again"` both asserted `INVESTIGATION_FAILED` on the
   wire. Both were rewritten in the same spirit — the property each was written
   for (the generator returns; the second press is a new investigation) is kept
   and re-asserted, and the stream spec gained the complementary claim that
   `STEP_FAILED` passing through does **not** end it.
2. **`completedSteps` lost its only reader and was deleted.** It existed to
   feed `INVESTIGATION_FAILED.stepCount`. Keeping it would have been an
   assigned-never-read variable and a lint error;
   `INVESTIGATION_COMPLETED.stepCount` is left as `tools.length`, unchanged,
   because nothing in the Work list asked for that field's meaning to move and
   no reader exists for it on either side of the wire.
3. **A thrown tool would otherwise have left no diagnostic in the process at
   all.** The route's `run.catch(...)` logged it until today and no longer sees
   it, because the run resolves. One `warn(...)` call was added on the catch
   path — the same seam, the same signature and the same shape as the throwing
   producer's own report twenty lines below it. This is an addition beyond the
   literal Work list and is flagged as such.
4. **`STEP_FAILED` carries no `status: "failed"` literal**, unlike
   `STEP_COMPLETED`'s redundant `status: "completed"`. The Work list named three
   payload fields and three is what shipped; the asymmetry is recorded in the
   event's own docblock rather than mirrored.

## Verification

- `pnpm verify` — **exit 0**, `102 invariants hold.`, `Unhandled Errors`
  block absent (grep count 0). Backend 1,569 tests in 85 files; frontend 2,147
  in 112; shared, `test:scripts` (21) and `test:process` (63) all green.
- **The catch boundary was proved rather than read**, in both wrong forms, and
  only the new test went red each time:
  - a `continue;` at the end of the catch → `FAIL … a THROWING peer step still
reaches its workspace-command producer, and the command fires /
AssertionError: expected [] to have a length of 1 but got +0`,
    `Tests 1 failed | 32 passed (33)`;
  - the catch widened to the end of the loop iteration (the producer loop
    inside the `try`) → the identical single failure.
- **`every-serialised-event-type-has-a-decoder-case` is red without the decoder
  case**, demonstrated on the real omission rather than a plant:
  `✗ every-serialised-event-type-has-a-decoder-case … 1 serialised event
type(s) have no case in readInvestigationEvent: STEP_FAILED`.
  `pnpm break an-event-type-the-decoder-never-learnt` **could not be run** —
  the harness refuses on a dirty target file (`packages/shared/src/
investigation.ts has uncommitted changes.`) and must be run after the commit.
- **The reducer arm and the glyph presenter are each a compile error if
  omitted**, which is stronger than an invariant and is what `pnpm verify`
  catches at its `build` step:
  - reducer arm removed → `investigation-checklist-state.ts(424,13): error
TS2322: Type '… { readonly type: "STEP_FAILED"; … }' is not assignable to
type 'never'.`
  - `case "failed"` removed from `StepGlyph` → `InvestigationChecklist.tsx
(400,13): error TS2322: Type '"failed"' is not assignable to type 'never'.`
- `pnpm e2e security-investigate.spec.ts` — 4 passed; `pnpm e2e
overview-investigation-highlight.spec.ts` — 6 passed. Both against a local
  dev pair whose backend process **predates this change** (uptime 743 s at the
  time), so these runs certify the **frontend** half from source and confirm
  that no tool throws against a real local store; the backend half is covered
  at the `app.inject()` level by `routes/investigations.test.ts`, which builds
  the real server from current source.
- **A thrown tool has no e2e coverage and will not get any**, recorded here as
  a stated fact rather than a gap: no tool in the shipped pipeline throws on
  any store this product runs against, which the live check above confirms
  (all six steps completed, `WORKSPACE_COMMAND` after step 4, terminal
  `INVESTIGATION_COMPLETED`). The subject under test is the loop, and the fake
  `throwingTool()` through the real orchestrator is the level that can reach
  it — the same shape as Story 7.2's unreachable sixth step.

## Settled on review — 2026-11-30

**The failed row's sentence no longer repeats its own description**, which was
the one item left open below. `failedStepSentence(description)` is replaced by
the constant `STEP_FAILED_SENTENCE = "This step failed."`, so the row reads
`Compare against sector benchmark` over `This step failed.` rather than saying
the same six words twice. The argument that settled it is the `inapplicable`
precedent the Work list already points at: `inapplicableClaim` opens with the
finding's own **subject noun** (`Sector comparison — it is the sector benchmark
itself`) and does **not** restate the imperative description above it, so
§36's `Peer comparison failed.` is that same subject-noun grammar read as a
whole row rather than an instruction to compose this line from
`step.description`. The subject noun is not available here — `ChecklistStepView`
carries no `tool`, and widening it for one sentence is a second home for a fact
to get a word this row's first line already carries. Composed from nothing is
therefore the correct answer, and it removes a state as well as a duplication:
there is no longer a description-free fallback to get right.

Two test changes travel with it, in the same change: the identity assertion now
reads the constant, and a new test asserts the row contains
`Compare against sector benchmark` **exactly once** — which is the defect
itself, not a restatement of the fix. Probed at 1440 and 390 on
`investigations-investigationchecklist--one-step-failed` before and after.

Verified after the change: `pnpm verify` **exit 0**, `102 invariants hold.`

## ~~Open for the reviewer~~ — settled above, 2026-11-30

**The failed row's sentence repeats its own description.** Row line 1 is
`Compare against sector benchmark` and line 2 is `Compare against sector
benchmark — failed.` The Work list is explicit that the sentence is composed
from the step's `description`, and `PRODUCT_SPEC.md` §36's example (`Peer
comparison failed.`) is that composition — but §36 draws it as a whole row,
where this component already draws the description separately. The alternative
is a sentence that names no step (`This step could not be completed.`), which
removes the duplication at the cost of no longer being composed from anything.
Left as shipped, flagged rather than decided: it is a one-line change in
`failedStepSentence` either way, and the right instrument is `pnpm probe` plus
a person's look (AC 8).

## A second real defect, found on the same review — fixed, 2026-11-30

**Removing the whole-run `try`/`catch` to fix AC 3's blast radius silently
removed Task 7.2.1's own guarantee for a different case too.** The per-tool
net only wraps `await tool.run(...)`; anything else in `runInvestigation`'s
own machinery throwing — a store write, `withStep`, the injected clock, an
event append — would have propagated with **no terminal event at all**,
reopening the exact stuck-`running`-forever defect Task 7.2.1 closed (the
SSE response never ends, the store never evicts the entry, `POST
/investigations`' idempotency hands the dead run back forever). The
orchestrator's own docblock claimed this was "kept by construction," which
was no longer true the moment the net narrowed.

**Fixed**: a second, outer `try`/`catch` restored around `await runSteps()`
— not a duplicate of the per-tool one, since a tool's own throw can no
longer reach it (the inner net already owns every `tool.run()` call). On
catch: mark the investigation `failed`, emit `INVESTIGATION_FAILED` with a
`stepCount` counted from the investigation's own current steps
(`completed` or `failed`, read at the moment of catch — more accurate than
the deleted `completedSteps` counter, which never counted a failed step),
and re-throw. `INVESTIGATION_FAILED` therefore keeps exactly one producer —
a genuine orchestrator-level failure — never a tool's own throw and never a
synthetic business-rule trigger (Gate 1 declined the latter). `PRODUCT_SPEC.md`
§33's amendment and `STORY.md`'s AC 4 are corrected to say this rather than
"no producer at all."

No new test was practical for this path (nothing in this function's own
machinery can be made to throw without faking the store or the clock in a
way that would test the fake rather than the code), so this is a structural
restoration verified by reading and by the full suite staying green —
named here rather than silently assumed correct.

Verified after the fix: `pnpm verify` — exit 0, `102 invariants hold.`,
`apps/backend` **1,569** tests in 85 files (unchanged from the prior count —
no new test was added for this path; the existing all-tools-throw test still
asserts `completed`, since every path in that test is the per-tool net, not
this one), `apps/frontend` 2,148, `packages/shared` 789. `pnpm --filter
@marketpulse/backend test
src/scripted-agent-provider.test.ts src/routes/investigations.test.ts` —
green.
