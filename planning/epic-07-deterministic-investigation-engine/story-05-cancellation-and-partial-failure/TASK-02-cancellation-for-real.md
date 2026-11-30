# Task 7.5.2 — Cancellation, for real

**Status:** Complete — 2026-11-30. Reassessed against Task 7.5.1's
actual shipped shape (which added a second, outer `try`/`catch` around
`runSteps()` beyond what this task file originally anticipated): the
loop this task's cancel check reads from sits entirely inside that
outer `try`, so there is no structural conflict and no amendment is
needed.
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

## What was done — 2026-11-30

Every item on the Work list, literally. The subject document
([`INVESTIGATIONS.md`](../INVESTIGATIONS.md) §16) carries the fuller account;
this is the ledger.

**Backend.**

- `investigation-store.ts`: `requestCancel(id)` / `isCancelRequested(id)`, a
  `Set` beside `logs`/`emitters` and cleaned up in the same
  `evictOldestSettled` branch. `requestCancel` ignores an id the store does not
  hold.
- `scripted-agent-provider.ts`: `cancel(id)` is `store.requestCancel(id)`; one
  check at the top of each `runSteps()` iteration, before the `RunningStep` is
  minted and before `STEP_STARTED`; a second terminal branch emitting
  `INVESTIGATION_CANCELLED` with the three counts read off the investigation's
  own steps.
- `routes/investigations.ts`: `POST /investigations/:id/cancel` — 404 unknown,
  202 running (re-reading the store after `cancel()` rather than echoing the
  pre-cancel snapshot), 200 already-terminal with no flag recorded and no event
  appended. `POST /investigations`' idempotency predicate gained
  `!store.isCancelRequested(investigation.id)`.
- `packages/shared/src/investigation.ts`: `INVESTIGATION_CANCELLED` as the
  twelfth event name, the **third** member of `TERMINAL_EVENT_TYPES`, a union
  member, a `WireFields` map and a serialiser case.

**Frontend.**

- `investigation-event.ts`: the eleventh known type, its wire member and its
  decoder case, in the same change as the serialiser case.
- `investigation-checklist-state.ts`: `terminal: boolean` →
  `runState: ChecklistRunState` (`running | completed | cancelled | failed`)
  with `isTerminalRun` kept as a derivation; a reducer arm for the new event
  that sets `runState` and touches no row; `INVESTIGATION_FAILED`'s arm now
  writes `"failed"`.
- `investigation-stream.ts`: `cancelInvestigation(id)`, answering `true` only
  on a success the server reported.
- `use-investigation.ts`: `stop()`, a `stopRequested` flag reset by every
  `start()`, and a derived `control: "investigate" | "stop" | "stopping"`.
- `SecurityExplorer.tsx`: one `Button` with a totality-checked label map,
  `aria-disabled` (never `disabled`) in the transient state, a real no-op
  handler, and `data-investigation-control` as the stable handle a browser spec
  locates it by.

**Two decisions this task made beyond the Work list, both forced.**

- **`runSteps()` answers a boolean rather than writing a `stoppedEarly` local
  the caller reads.** The first draft did the latter and `pnpm lint` was red:
  `Unnecessary conditional, value is always falsy` — a `let` assigned only
  inside a nested function is invisible to control-flow analysis at the read,
  so the whole terminal branch typechecked as dead code. A return value is
  honest to the compiler and the smaller shape.
- **`security-investigate.spec.ts`'s rapid-press test was retargeted, and its
  subject changed.** It located the control by the accessible name
  `Investigate` and pressed it three times; the label now cycles on one
  element, so that locator would resolve to a different thing in each state.
  It now locates `[data-investigation-control]`, and the comment says plainly
  that the client-side second-press guard it was written for is no longer
  reachable from the UI at all (`start()` is wired to the control only while
  the run is not in flight), while the shape it holds — one checklist, six
  rows, never a second seeded set — still holds under every ordering.

## What was found that the task file did not anticipate

**1. A cancellation with NO step started is structurally unreachable, and the
task's own planned test asserted it.** Found by that test failing, not by
reading. `runInvestigation` is an `async` function whose body runs
synchronously up to its first `await` — and that `await` is `tool.run(...)` for
step **one**, two frames down inside `runSteps` — so by the time control returns
to any caller that could press `Stop`, step 1 has already been minted,
announced and entered. The only earlier instant is before the investigation
exists, and `requestCancel` deliberately ignores an id the store does not hold.
So `notRunStepCount === tools.length` has no producer anywhere. The test now
asserts the earliest **reachable** press — step 1 completes, the rest stay
`queued` — and names the unreachable one in its own title.

**2. Cancellation is unreachable through the HTTP route on this store, with a
figure.** Measured against the running local pair: `POST /investigations`
returned at **24.9 ms**, the cancel for that id was answered at **28.3 ms**,
and by then all six steps had started. Over five consecutive symbols
(`NVDA`, `AMD`, `AAPL`, `MSFT`, `TSLA`): **5 of 5** answered `202 · running`
and **5 of 5** reached `INVESTIGATION_COMPLETED`, six `STEP_STARTED` frames
each, no `INVESTIGATION_CANCELLED` anywhere. The shape is Story 7.2's own
record — `calculate_rolling_correlation` is the only step that reads
`market_bars`, so steps 1–5 finish inside the POST's own round trip and the
cancel lands during step 6, where there is no next iteration. This is Gate 1's
recorded observability gap arriving with a number; `docs/GAPS.md` carries it
with **Epic 10** as owner (the first runs long enough for a reader to stop).

**3. The e2e assertion for AC 6 can only be the half a browser can see, and it
says so.** The journey this spec runs navigates after the fourth step's own
duration has painted, so the run has finished before any cancel request can be
sent — the route's 200 no-op path. What the new test proves is that a stop
request never disturbs a highlight already in force and that the holder two
routes away still holds it; the terminal-event half is held by
`workspace-highlight.test.ts` (over every member of `TERMINAL_EVENT_TYPES`,
plus one named assertion) and by `use-investigation.test.ts` (the real hook
with a cancellation as the stream's last word).

**4. `SecurityExplorer.test.tsx`'s own local `stubFetch` calls its handler with
NO argument.** It routes `/market-data/bars` itself and hands the rest a
zero-arity `respond`, so reading `call.url` off a handler passed to it throws
inside the `fetch` mock — which surfaces as a dropped connection and a control
back on `Investigate`. Produced rather than reasoned about, while writing the
control test; the new tests use `stubEveryRequest` directly and the comment
records why.

## The control, measured rather than argued

`94×28` (`Investigate`) / `48×28` (`Stop`) / `85×28` (`Stopping…`), **identical
at 1440 and at 390**, read off the live element. Only the width moves, inside a
flex `meta` row, so the panel's height is unchanged in every state — which
matters because this panel is already 603 px before any press (Story 7.2's own
layout finding). The region's own height goes 603 → 904 at 1440 on a press,
which is the checklist appearing and is pre-existing.

## What was run, and what it said

- **`pnpm verify` — exit 0.** `102 invariants hold.` `packages/shared` **791**
  tests, `apps/backend` **1,587** in 85 files, `apps/frontend` **2,170** in 112
  files, `test:scripts` **21**, `test:process` **63**. No `Unhandled Errors`
  block in any run.
- **`pnpm e2e overview-investigation-highlight.spec.ts` — 8 passed** (6 before
  this task, 2 new).
- **`pnpm e2e security-investigate.spec.ts` — 4 passed**, including the
  retargeted rapid-press test.
- Scoped runs during iteration: `investigation-store.test.ts` 9,
  `scripted-agent-provider.test.ts` 41, `routes/investigations.test.ts` 21,
  `investigation-event` 34, `investigation-checklist-state` 34,
  `use-investigation` 22, `SecurityExplorer` 32, `workspace-highlight` 9.
- `pnpm links` — `687 documents, 2089 cross-file links, 39 anchor links, 0
broken.`

## What was proved red, on the real omission rather than on a plant alone

Four checks were confirmed to catch the defect they exist for, each by removing
the shipped code and reading **which** assertion failed:

- **`every-serialised-event-type-has-a-decoder-case`** with the decoder case
  and the known-type entry removed:
  `✗ every-serialised-event-type-has-a-decoder-case`,
  `1 of 102 invariants failed.` Restored → `102 invariants hold.`
- **The cancel check itself**, replaced with `if (false as boolean)`:
  `Tests 6 failed | 35 passed (41)` in `scripted-agent-provider.test.ts`, the
  six being exactly the new cancellation tests.
- **The `aria-disabled` spread**, replaced with `disabled: true`:
  `Tests 1 failed | 31 passed (32)` — the one being
  `reads 'Stopping…' with aria-disabled and NEVER the native attribute`.
- **The idempotency clause**, with `!store.isCancelRequested(...)` deleted:
  `Tests 1 failed | 20 passed (21)` — the one being
  `starts a FRESH investigation after a cancel`. Restored → `21 passed`.

## What is OWED rather than done

- **Four `pnpm break` entries name files this task edited** —
  `an-event-type-the-decoder-never-learnt` and
  `a-fourth-tool-outcome-kind-the-decoder-ignores`
  (`packages/shared/src/investigation.ts`),
  `a-second-reader-for-the-investigation-stream`
  (`use-investigation.ts`) and the four on `SecurityExplorer.tsx`. **The
  harness refuses on a dirty target file**, so they must be run after the
  commit, exactly as Task 7.5.1's own record states. `every-break-can-still-
land` is green, which is the half that rots (the `find` text still matches);
  the substitutions themselves are unproven on this tree.
- **No new `pnpm invariants` entry was added**, so no new break is owed: the
  four checks the task file named in scope are the existing ones, and the
  event-type/decoder-parity one was proved red on this task's own real
  omission above.
- **No person has pressed `Stop`.** `LIVE-REHEARSAL.md` carries no row for this
  epic at all, owed by Story 7.7, and the measurement in finding 2 above says a
  person could not reach the window on this store even if they tried.
- **The `Stopping…` state has no visual treatment beyond its own label.**
  Found on review: `Button.module.css` styles `:disabled` only, and this
  control is deliberately never natively disabled (`aria-disabled` instead,
  per the Work list), so `Stopping…` renders at full ink and border strength
  — indistinguishable at a glance from an active, pressable control, with
  the state carried entirely in the word. This may be the right default
  (the alternative is reaching for `--ink-disabled`, which this product's
  own rule says an `aria-disabled` control does not get to do), but nobody
  has looked at it on a screen, and it is measurably unobservable against
  today's real pipeline (finding 2 above) besides. Flagged rather than
  fixed or decided; Task 7.5.3's own `pnpm probe` sweep is the next point
  this could be looked at, if the Product Owner wants it.
