# Task 8.1.1 — The Route, the Stated Absences, and the Unopened-Stream Arm

**Status:** Complete — 2026-12-09: the route, the two stated absences, and a
widened wire arm that genuinely distinguishes a dead id from a dropped
stream now exist, with the request id already reaching the browser — the
backend needed no change at all; the header was already set and exposed.
Independent review found two real defects before merge (a retry press
dropping focus to `<body>`, a documented no-op that was not one), both
fixed with red-then-green tests.
**Story:** [8.1 The Workspace Route & the Replay](STORY.md)
**Depends on:** nothing

## Objective

Every later task in this story needs an address to build against and a way
to tell a dead id apart from a dropped stream. Today neither exists:
`/investigations` is a bare `Placeholder`, there is no `/investigations/:id`
pattern, and `streamInvestigationEvents` collapses every non-ok response
(a 404 for an id the store never held, a 5xx, a network failure) into the
same `{kind: "unreadable", reason: "stream answered 404"}` shape a later
reader can only tell apart by parsing a log-grade string — which is also
why AC 4's own correlation id has no source today: a 404's body, carrying
`apiError`'s own `correlationId`, is never read.

This task closes that gap at the wire's edge, before any hook depends on
it, and gives the route somewhere real to point at — demonstrable on its
own, with no investigation needed at all.

## What the user can see when this lands

Visiting `/investigations` reads a real sentence — not a "Placeholder"
eyebrow — naming the security page as where an investigation starts, with
a working link. Visiting `/investigations/<any made-up id>` reads an
honest sentence saying this backend no longer holds (or never held) an
investigation with that id, names the 200-entry/process-lifetime fact
plainly, carries a correlation id, and offers no retry control.

## Work

- Add `ROUTE_PATTERNS.investigation = "/investigations/:id"` to
  `apps/frontend/src/routes/paths.ts`, and `investigationPath(id: string)`
  mirroring `securityPath`'s shape (an `encodeURIComponent`'d segment, no
  validation — the id's well-formedness is the backend's).
- Widen `DecodedInvestigationEvent` in `investigation-event.ts` with a
  fourth arm: `{ readonly kind: "unopened"; readonly status: number;
readonly requestId: string | null }`. Build it in
  `streamInvestigationEvents` (`investigation-stream.ts`) from
  `response.status` and `response.headers.get(<the request-id header
name>)` on the existing `!response.ok` branch, replacing the current
  `unreadable` yield there. Confirm the backend's managed-reply hook
  actually sets and exposes that header on a 404 from this route
  (`server.ts`'s correlation-id hook, `cors.ts`'s `exposedHeaders`) before
  assuming it reaches the browser.
- `use-investigation.ts`'s existing `if (decoded.kind !== "event")
continue` already ignores any arm it doesn't recognise — confirm this
  widening does not change that hook's behaviour (it must not; Task
  8.1.2's hook is the one new consumer of the `unopened` arm).
- Replace `InvestigationWorkspace.tsx`'s `<Placeholder>` body: a
  `PageHeader` with a real sentence and a `<Link to={PATHS.securities}>`
  for the bare route (AC 6), and a new route element at
  `ROUTE_PATTERNS.investigation` in `App.tsx` rendering a workspace shell
  that can draw exactly two states for now — _attaching_ (covered after
  160 ms, `usePendingPanel`'s existing convention) and _not held_ (the 404
  sentence above, reading the new `unopened` arm with `status === 404`
  directly, no string-matching on `reason`). A status other than 404 on
  that arm (5xx, a thrown fetch) draws a different sentence that **does**
  offer a retry — a 503 must never read as "this run was evicted."
- The `<h1>` on the parameterised route stays stable, general wording
  during _attaching_ (it has no ticker yet — `INVESTIGATION_STARTED`
  hasn't arrived) rather than rewriting itself once a ticker appears;
  Task 8.1.2 adds the ticker as a separate rendered anchor, not a second
  spelling of the heading.

## Done when

1. `/investigations` renders a real sentence and a working link to
   `PATHS.securities`, with no `Placeholder` eyebrow anywhere in its DOM.
2. `/investigations/<made-up-id>` renders the "no longer held" sentence,
   a correlation id read from the real response, and no retry control —
   verified against the real backend, not a stub.
3. A 5xx or unreachable-backend response on the same route draws a
   different, retry-offering sentence — these two must not share wording.
4. `DecodedInvestigationEvent`'s new `unopened` arm carries the real
   `status` and `requestId` the response actually sent, proven by a unit
   test against a controllable mock response.
5. `use-investigation.ts`'s own existing test suite still passes
   unchanged — the widening is additive and invisible to today's one
   consumer.
6. `pnpm --filter @marketpulse/frontend test`, `pnpm typecheck` and
   `pnpm lint` are clean.

<!-- Amendments from later tasks are appended here as:
## Amended by Task 8.1.K — YYYY-MM-DD: <what changed> -->

---

## What was done — 2026-12-09

**The backend needed no change at all — the gap was entirely a frontend
omission.** `apps/backend/src/server.ts`'s `onRequest` hook already sets
`x-request-id` on every managed reply, including a 404, before any route
code runs, and `cors.ts` already exposes it. Verified directly against the
running backend: `GET /investigations/made-up-id/events?from=0` → `404`,
`x-request-id` present, `access-control-expose-headers: x-request-id`. The
one thing missing was a reader on the frontend's side of that header.

**What shipped:**

- `paths.ts` gained `ROUTE_PATTERNS.investigation = "/investigations/:id"`
  and `investigationPath(id)`, mirroring `securityPath`'s shape exactly —
  a pattern, never admitted into `PATHS`, so `App.test.tsx`'s exhaustive
  distinct-`<h1>` walk stays correctly blind to it.
- `DecodedInvestigationEvent` gained a fourth arm, `unopened` (`status`,
  `requestId`), built in `investigation-stream.ts` from the real response
  — the existing `unreadable` arm (20 producers, untouched) still covers
  everything it always did.
- A new pure module, `investigation-attachment.ts`
  (`attachmentCauseOf`, two non-overlapping sentences,
  `investigationAttachmentFailure()`), mirroring `current-investigations.ts`'s
  own `CurrentInvestigationsFailure` shape rather than inventing a second
  one.
- A new hook, `use-investigation-attachment.ts`, explicitly marked in its
  own header as scaffolding Task 8.1.2 will absorb — it exists only to let
  this task's shell discover whether an id is held, not to be the final
  replay mechanism.
- `InvestigationWorkspace.tsx` (the bare route) now draws a real sentence
  and a working link to the security page, with no `Placeholder` eyebrow
  anywhere in its DOM.
- A new `InvestigationRun.tsx` + module CSS for the parameterised route,
  drawing exactly the two states this task owns — a 160ms-covered
  _attaching_ state and a _failure_ state that reads two genuinely
  different sentences for a 404 ("not held," no retry) against anything
  else ("service failure," retryable) — wired into `App.tsx`.

**Three real defects found and fixed before independent review, by the
implementer's own instruments:**

1. The first draft of the 404 sentence read "Investigations **live** in
   memory" — colliding with this product's one reserved feed word,
   sitting a few centimetres below in the status bar. Corrected to "are
   kept in memory," with a test asserting the sentence says nothing about
   the feed.
2. The React Compiler's `set-state-in-effect` rule fired on the hook's
   first draft, which reset state inside an effect on every id change.
   Repaired by keying both pieces of state on `` `${attempt}\0${investigationId}` ``
   and deriving rather than resetting — closing a narrower race the reset
   shape had: for one render after an id changed, the previous id's
   answer was still being returned.
3. `pnpm probe` — not any test — found the not-held panel's header
   reading "Findings" over a sentence denying any evidence exists at all.
   The panel now draws no header in that one state.

**Two further real defects found by independent review, confirmed against
the running code rather than assumed, and fixed before merge:**

1. **Pressing `Try again` dropped keyboard focus to `<body>`.** The
   original shape unmounted the failed state back into _attaching_ on
   every retry, taking the just-pressed button with it, and briefly
   re-showed the "Findings"-over-empty flash the probe had already caught
   once, now reachable by a press rather than only by URL. Fixed by
   following `CurrentInvestigations.tsx`'s own established precedent
   exactly: the failed state now carries a `retrying` flag and the SAME
   button stays mounted throughout a retry, cycling its own label
   (`Trying again…`) and its accessible name, never disabled (a disabled
   control loses focus in every browser — this product's own documented
   rule). Proven red first: a scratch assertion on the unfixed tree read
   `document.activeElement` as `BODY` immediately after the press; the
   shipped test asserts it is the same button, both immediately and after
   200ms.
2. **`retry()`'s own docblock claimed a guard that did not exist.** The
   comment said a non-retryable failure makes `retry` a no-op; the
   function unconditionally advanced `attempt` regardless. Unreachable
   today (nothing renders a retry control for the 404 case), but exactly
   the shape `CLAUDE.md` names explicitly: a claim about a mechanism that
   reads identically whether the mechanism is there or not. Fixed with a
   real `retryable` check; proven red first (`attempt` advancing, a
   second fetch firing) before the guard was added.

**A sixth real defect, found by CI rather than by any local gate: a
genuine test-suite regression, not a flake.** `e2e/specs/market-clock.spec.ts`'s
own "the clock is on every route" test clicks the masthead's four
destinations by their accessible names, unscoped — and the bare
`/investigations` route's new "Go to Security Explorer" link is a
substring match for "Security Explorer" under Playwright's default
name matching, so the moment that route carried a second matching link
the lookup became ambiguous and the test failed outright (confirmed on
PR #745's own CI run, not locally — this machine has no Docker and
cannot run `pnpm e2e`). The test's own subject has always been the
masthead's navigation rather than "any link with this name," so the fix
scopes its lookup to the banner landmark, matching the clock locator's
own existing scope — a correction this test was owed regardless of
which route first grew a second matching link, rather than a weakening
of the new link's own wording to dodge the collision.

**Left open, named, for the task it belongs to:** `investigation-stream.ts`'s
early `return` on a mid-stream break never calls `cancel()` on the
response body, so a mounted workspace page that leaves this hook's loop
holds an open, undrained SSE connection until unmount. Benign at one page;
named for Task 8.1.2, which absorbs `use-investigation-attachment.ts`
entirely and is the right place to close it.

### Gates

- `pnpm --filter @marketpulse/frontend test` — 121 files, 2,318 tests,
  all passed, no `Unhandled Errors` block.
- `pnpm typecheck`, `pnpm lint` (`--max-warnings 0`), `pnpm format:check`
  — all clean.
- `pnpm --filter @marketpulse/frontend test use-investigation` — 2 files,
  45 tests, unchanged, confirming the wire widening is genuinely invisible
  to today's one consumer (Done-when 5).
- Full `pnpm verify`, load read before the run (17.30 1-minute average) —
  **exit 0**, `106 invariants hold` (unchanged — this task added none).
- `pnpm e2e` was **not run** — this machine's local PostgreSQL container
  was not running, and starting it was out of scope for an unasked
  service start. The one existing spec that reaches `/investigations`
  (`backend-failure-states.spec.ts`) asserts the bare route's `<h1>`
  string, which this task deliberately preserved; Task 8.1.4 owns the
  real browser pass for everything this task shipped.
- One contention episode during the implementer's own run (two unrelated
  test files timed out at load 87.63); re-run alone on a settled machine,
  both passed cleanly (104 tests, 6.66s) — confirmed as contention per
  this repository's own protocol before the green `pnpm verify` above was
  taken.

## For a stakeholder — a status report, 2026-12-09

This task gave Epic 8's new investigation workspace its first two real
states: a security page's checklist can now be reached from a direct,
bookmarkable address once it's parameterised (the next task), and that
address already answers honestly when the id doesn't exist — naming the
possibility that the backend simply doesn't hold it anymore, with a
reference number, and no "try again" button that could never succeed.
The backend needed no change: the information was already there, nobody
on the frontend had been reading it. An independent review caught a real
accessibility defect (a retry press losing a keyboard reader's place)
before it ever shipped, following the same build-review-fix discipline
this project uses throughout. The deeper work — actually replaying a real
investigation's six findings on this page — is the next task.
