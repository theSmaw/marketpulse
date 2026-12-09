# Task 8.1.1 — The Route, the Stated Absences, and the Unopened-Stream Arm

**Status:** Not started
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
