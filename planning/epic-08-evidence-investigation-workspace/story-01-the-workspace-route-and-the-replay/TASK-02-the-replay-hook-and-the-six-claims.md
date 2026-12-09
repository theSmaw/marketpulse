# Task 8.1.2 — The Replay Hook & the Six Claims

**Status:** Not started
**Story:** [8.1 The Workspace Route & the Replay](STORY.md)
**Depends on:** 8.1.1

## Objective

This is the story's own subject: an investigation, addressed by id,
replayed from its event log, drawn on a page that survives a reload.
`useInvestigation` cannot be reused as-is — it is press-started and
subject-pinned in ways a read-only, id-addressed surface does not want —
so this task builds a real sibling that reuses the existing reducer
rather than re-deriving it, and gives this story its one live-region
owner before Story 8.4 has to inherit a decision made by accident.

## What the user can see when this lands

Press `Investigate` on a security page, open the new workspace by id: the
same six claims the checklist already drew, each with its confidence
mark, a run-outcome sentence when the run is terminal or its connection
is lost, and a link back to the subject's own security page. Reload the
page and the same six claims draw again, identically. A run still
`running` when the page opens continues drawing live, exactly as the
checklist does.

## Work

- New file, `apps/frontend/src/investigations/use-investigation-replay.ts`,
  exporting `useInvestigationReplay(investigationId: string)`. Reuses,
  unchanged: `streamInvestigationEvents(id, 0, signal)`,
  `applyInvestigationEvent`, `isTerminalRun`, `withConnectionLost`,
  `optimisticChecklist`, `describeRunOutcome`. Does **not** use
  `startInvestigation`, `cancelInvestigation`, `resetForNewRun`,
  `withInvestigationId`, the `investigate`/`stop`/`stopping` control
  triad, or `stopRequested` — none apply to a page that never presses
  anything.
- **Seed on the first event, not on a press.** `ChecklistState.symbol` is
  non-optional and the reducer's `INVESTIGATION_STARTED` arm writes only
  `investigationId` — read the subject symbol beside the reducer, off
  `event.investigation.subjectSymbols[0]`, on the first `INVESTIGATION_STARTED`,
  and seed `optimisticChecklist(thatSymbol)` at that point. Before it,
  `checklist` is `undefined` and the page draws nothing — never the six
  blank placeholder rows `optimisticChecklist` seeds for a press, which
  would be a claim about a run this page has not yet read.
- **Deliberately ignore `WORKSPACE_COMMAND` events.** A `from=0` replay
  re-emits a permitted `highlightNodes` command the reader never asked
  for; processing it here would place a highlight on `/` from merely
  opening a bookmark. Record this as a decision in the hook's own
  docblock, not a silent omission — Story 7.4's "a reading nobody pointed
  at" problem, arriving on a new surface.
- **No `Stop` control.** This page is a pure read surface; a run started
  elsewhere is cancelled from where it was started.
- **One persistent `role="status"` live region**, mounted once for the
  page's life, speaking exactly one sentence class: `describeRunOutcome`'s
  own sentence (or `CONNECTION_LOST_SENTENCE`) the moment the run becomes
  terminal or its connection is lost — never per-step, never on the
  replay's own arrival. This is deliberately the only sentence class this
  story speaks, so Story 8.4 inherits one owned, single-writer region
  rather than discovering it needs one after a second writer already
  exists.
- Draw the subject's ticker as a `<Link to={securityPath(symbol)}>` once
  the first event has named it — the `<h1>` itself stays the stable,
  general wording Task 8.1.1 already drew; this anchor is the "names the
  subject" half of AC 9, not a second spelling of the heading.
- Consume Task 8.1.1's `unopened` arm directly: `status === 404` → the
  "not held" sentence (already drawn by 8.1.1's shell for the id-not-found
  path; confirm this hook's own states compose with that shell rather than
  duplicating it); any other status → the retry-offering sentence.
- Reuse the `ANNOUNCE_RUNNING_AFTER_MS` convention if a mid-run attach
  needs a "this is taking a moment" cover before the first event lands —
  `usePendingPanel`'s existing shape, not a new one.

## Done when

1. A real investigation, pressed on `/securities/:symbol` and then opened
   by id on `/investigations/:id`, draws the same six claims (including
   any that completed before the page loaded) and the same confidence
   marks the checklist drew.
2. A step that completes _after_ the workspace page has loaded draws
   live, with no reload — verified at the unit level with a controllable
   stream (per Story 7.5's own precedent: no synthetic delay added to
   production code to manufacture this window).
3. Reloading a completed investigation's workspace page draws the
   identical six claims both times.
4. A stream that ends with no terminal event draws `CONNECTION_LOST_SENTENCE`,
   told apart from a 404 by construction (reading `unopened.status`, never
   parsing a reason string).
5. The subject's ticker links to its own security page, resolved at
   render from the decoded event, never an imperative navigation.
6. The page's live region speaks exactly once per terminal/connection-lost
   transition and never per step.
7. A `WORKSPACE_COMMAND` event replayed on this page produces no
   highlight anywhere — proven by a test that plants one in a controllable
   stream and asserts nothing reads it.
8. `pnpm --filter @marketpulse/frontend test`, `pnpm typecheck` and
   `pnpm lint` are clean; `Unhandled Errors` block read, not just the exit
   code, since this hook opens a real stream.

<!-- Amendments from later tasks are appended here as:
## Amended by Task 8.1.K — YYYY-MM-DD: <what changed> -->
