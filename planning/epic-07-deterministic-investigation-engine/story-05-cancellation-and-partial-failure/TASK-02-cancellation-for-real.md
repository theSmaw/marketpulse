# Task 7.5.2 — Cancellation, for real

**Status:** Not started
**Story:** [7.5 Cancellation & Partial Failure](STORY.md)
**Depends on:** 7.5.1 (the per-tool catch boundary this task's cancel
check sits beside)

## Objective

`AgentProvider.cancel()` is a documented no-op since Story 7.1. This task
gives it a real effect: a reader's `Stop` press halts the orchestrator
before its next queued step starts, without touching a step already
running.

## What the user can see when this lands

A real `Stop` control, reachable by keyboard, replacing `Investigate` for
the duration of a run. Pressing it leaves whatever has already completed
exactly as it was, lets the running step finish or fail on its own, and
never starts the steps still queued. Once the investigation is no longer
running, the same control becomes `Investigate` again.

## Work

- **The cancel-request flag is store-owned**, not a field on
  `Investigation` (that type is the wire type; a _request_ is not a
  _state_, and a field there would be a second, premature home for one
  fact) and not a closure-local `Set` in the provider (eviction at the
  store's 200-entry cap would never clear it, leaking on a long-lived
  process). Add `requestCancel(id)` / `isCancelRequested(id)` to
  `InvestigationStore`, cleaned up in the same place `logs`/`emitters`
  already are.
- **One check, at the top of each `runSteps()` loop iteration**, before
  minting the `RunningStep` or emitting `STEP_STARTED`. No second check
  after the awaited `tool.run()` returns — AC 1 explicitly allows a
  running step to finish or fail on its own, and a post-await check
  would have nothing correct to do with a finding already in hand
  (discarding it would contradict AC 6).
- **Queued steps that never start stay `QueuedStep`.** `CancelledStep`
  requires both `startedAt` and `completedAt` — a step that never ran has
  neither, so it is structurally untypeable as cancelled under
  `exactOptionalPropertyTypes`. Confirmed at Gate 1 shaping: this is the
  type system telling the truth, not a gap. `CancelledStep` and a
  `STEP_CANCELLED` wire event are **refused** this task — no producer,
  deliberately, with a reversal trigger: _the first tool whose own call
  can be meaningfully aborted mid-flight_ (today, none can be — AC 1
  forbids it outright).
- **`INVESTIGATION_CANCELLED` ships as a new terminal wire event** — a
  12th name in `PRODUCT_SPEC.md` §33 (dated amendment, same day), and a
  **third member of `TERMINAL_EVENT_TYPES`**. This is not optional:
  `streamEvents` only returns on a terminal event, so a cancelled run
  with no terminal event of its own leaves the SSE response open forever,
  the store never evicts it, and `POST /investigations`' second-press
  idempotency hands the dead run back — the exact stuck state Task
  7.2.1 closed once already for a thrown tool. Payload: `status:
"cancelled"`, `cancelledAt`, and counts (`completedStepCount`,
  `failedStepCount`, `notRunStepCount`) so the frontend's local
  derivation of "never ran" rows has something server-side to check
  against rather than a pure pass-through (`CLAUDE.md`'s own rule: a
  pass-through proves fidelity, never correctness).
- **`POST /investigations/:id/cancel`** — new route. 202 with
  `toWireInvestigation(current)` on a running investigation (the flag is
  recorded, not yet necessarily acted on). An unknown id is a 404. An
  already-terminal investigation (completed, failed, or already
  cancelled) answers its current state unchanged, as a no-op — never a
  409, because a `Stop` press races the run's own completion by
  construction (Story 7.2's measured p50 32.0 ms) and 409 would make the
  _ordinary_ case an error a reader meets. Idempotent: two presses, one
  effect.
- **`POST /investigations`' second-press idempotency must exclude a
  cancel-requested-but-still-`running` investigation.** Today the
  predicate is `status === "running"`; a run whose cancellation has been
  requested but not yet noticed by the loop is still `running` by that
  check, so _Stop_ then _Investigate again_ would hand back the dying
  run instead of starting a new one.
- **`AgentProvider.cancel` returns `void`** — keep the interface as-is;
  the route reads the store for existence itself (it already does this
  for the events route) rather than widening what Epic 10's real
  provider must implement.
- **Frontend: `Stop` replaces `Investigate` in the same control**, not a
  second element beside it or a conditionally-mounted one — a control
  that unmounts while focused drops focus to `<body>` (`Region`'s known
  gap, Story 6.4), and a persistent element keeps exactly one tab stop in
  a region whose 390px budget is already tight. Cycle: `Investigate` →
  `Stop` → `Stopping…` → `Investigate`. The `Stopping…` interval (between
  the press and the running step's own natural end) uses `aria-disabled`
  plus a no-op handler, **never** native `disabled` — this product's
  documented, already-once-shipped defect: a natively disabled control is
  unfocusable, drops focus mid-press, and its ink/border still owe the
  WCAG 1.4.11/1.4.3 floor regardless.
- **Widen the run-level state from a boolean `terminal` to a real
  4-arm union** (`running | completed | cancelled | failed`), keeping
  `connectionLost` as the existing orthogonal flag. The boolean cannot
  say _which_ terminal state a run reached, and the live region's
  terminal branch needs to know (Task 7.5.3's problem, but the type
  change belongs here, beside the wire event it decodes).
- **Frontend decoder case and reducer arm for `INVESTIGATION_CANCELLED`,
  in the same change as the wire member.**
- **Confirm AC 6's free half**: `highlightOutlivesChannelEnd`
  (`workspace-highlight.ts`) reads `isTerminalEventType(lastEventType)`
  with no hand-maintained list of names — adding `INVESTIGATION_CANCELLED`
  to `TERMINAL_EVENT_TYPES` makes a cancelled run's topology highlight
  survive with no further change there, exactly as Story 7.4's own task
  file pre-committed. Extend `overview-investigation-highlight.spec.ts`
  to assert it rather than trusting the claim.

## Done when

1. A unit test with a controllable (promise-gated) fake tool proves: a
   `cancel()` call while step 2 of 3 is running lets step 2 finish to its
   own real outcome, step 3 never starts (stays `queued`), and the
   investigation reaches `cancelled` with exactly one terminal event.
2. A race test: `cancel()` called in the same microtask turn a step
   completes on its own — that step stays `completed`, never rewritten,
   and the run's cancellation takes effect at the next iteration.
3. A double-cancel test: two `cancel()` calls, one terminal event, no
   error.
4. `POST /investigations/:id/cancel` tested at `app.inject()` level:
   running → 202; unknown id → 404; already-terminal → 200/202 unchanged
   state, no new event.
5. `POST /investigations`' idempotency check excludes a cancel-requested
   run, proven by a test (press cancel, then POST again, assert a new
   investigation is created rather than the dying one returned).
6. `overview-investigation-highlight.spec.ts` asserts the highlight
   survives a cancellation.
7. `pnpm verify` green; the four `pnpm invariants` entries the tester
   named in scope (`the-checklist-seeds-one-row-per-tool`,
   `a-tool-takes-no-channel-to-another-step`, the tool-outcome and
   event-serialiser decoder checks) still pass, each with a `pnpm break`
   entry covering the new wire member.
