# Task 8.1.2 — The Replay Hook & the Six Claims

**Status:** Complete — 2026-12-10: a real investigation's six claims draw
live and survive a reload at `/investigations/:id`, by a sibling hook that
absorbed the prior task's own scaffolding whole. Independent review found
one real, reproduced defect (the live region could speak on a slow
replay's own arrival) and one real documentation error (Task 8.1.1's own
amendment had claimed an invariant covers a risk it does not) — both
fixed, the second with a new `docs/GAPS.md` entry rather than a silent
correction. AC 9's literal wording ("the `<h1>` names the subject
ticker") is not met by the shipped shape; the ticker is a separate
anchor, a deliberate choice inherited from Task 8.1.1, recorded here for
Story 8.1's own Gate 2 rather than assumed satisfied.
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

## Amended by Task 8.1.1 — 2026-12-09: the real names this task builds against, and one invariant it must not break

Task 8.1.1 shipped more scaffolding than a bare route, and this task's own
"Work" section above should be read against what is actually there rather
than the generic description it was written with:

- **The route component is `apps/frontend/src/routes/InvestigationRun.tsx`**,
  not a to-be-named shell. It reads `useParams<"id">()`, calls
  `useInvestigationAttachment(investigationId)`, and draws three states —
  `attaching` (nothing for ~160 ms, then a cover), `failed` (the
  `AttachmentFailed` sub-component — sentence, a conditional retry button,
  a conditional request-id reference, already correct and reusable as-is),
  and `attached` (currently a bare `RegionPlaceholder` naming the condition
  _"the first surface that reads this run's own event log rather than only
  whether this service holds it"_). **This task is that surface** — replace
  the `attached` arm's placeholder with the real six-claim rendering, the
  ticker link, and the live region this task's own Work section already
  specifies.
- **`useInvestigationAttachment` and `use-investigation-attachment.ts` must
  be absorbed, not kept beside the new hook** — this conclusion is
  unchanged, but the reason stated below it was wrong and is corrected
  here rather than silently fixed, per this repository's own rule that a
  falsified claim is swept the same day it is found. `useInvestigationReplay`
  must still be the page's **only** caller of `streamInvestigationEvents`,
  which still means it owns the `attaching`/`failed` states too, not only
  the `attached` one this task's original brief focused on, and the
  cleanest shape is still folding `attachmentCauseOf`/`investigationAttachmentFailure`
  (`investigation-attachment.ts`, pure, keep) and the retry-without-
  unmounting fix (the `retrying` flag, already correct — Task 8.1.1's own
  independent review caught and fixed the focus-loss defect in it) directly
  into the new hook's state machine, then deleting
  `use-investigation-attachment.ts` and its test once `InvestigationRun.tsx`
  is wired to the replacement.

  **Corrected 2026-12-10, by Task 8.1.2's own independent review, confirmed
  twice over (once by the implementer, once by the reviewer, both producing
  the identical verbatim invariant output): `one-home-for-the-investigation-stream`
  does NOT catch a second subscriber.** It greps two literal strings
  (`"/events?from="`, `".getReader()"`) and insists each appears in exactly
  one file — a guard against a second **transport implementation**, never
  against a second **caller** of the already-exported
  `streamInvestigationEvents`. `use-investigation.ts` is already a second
  caller of that function today and the check is green on it, which is the
  proof by construction. **The one-subscription-per-page property this
  task relies on is therefore covered by nothing mechanical** — only by a
  unit test asserting the new hook opens exactly one stream per id, which
  proves the hook's own discipline and nothing about a future second hook
  being added beside it. `docs/GAPS.md` should carry this as a named entry
  with an owner before this task closes; whether it also wants a widened
  invariant (and the break that would prove it) is a call for whoever
  writes that entry, not assumed here.

- **The `<h1>` stays exactly as Task 8.1.1 left it** ("Investigation," stable,
  general) — this task adds the ticker as a separate anchor, per the
  original Work section; do not touch `PageHeader`'s props.
- **The `Panel` title logic (`title: "Findings"` except when the page has no
  investigation at all) is already correct and should be extended, not
  redesigned** — Task 8.1.1's own probe found and fixed the case where a
  "Findings" header sat over a sentence denying any evidence exists; the new
  `attached`/live/terminal states this task adds all keep the `"Findings"`
  title, only the `failed` state omits it.

---

## What was done — 2026-12-10

**`apps/frontend/src/investigations/use-investigation-replay.ts`**
(new) absorbed Task 8.1.1's scaffolding hook whole, as its own amendment
directed: a three-arm `attaching`/`failed`/`attached` state, the 160ms
cover, the keyed-subscription derivation, and the retry-without-
unmounting fix, now the page's sole caller of `streamInvestigationEvents`.
`attached` is new: seeds `optimisticChecklist` off `INVESTIGATION_STARTED`'s
own subject symbol rather than a press, folds every event through the
existing `applyInvestigationEvent` reducer, deliberately `continue`s past
`WORKSPACE_COMMAND` events (documented: a `from=0` replay would otherwise
re-emit a permitted `highlightNodes` from merely opening a bookmark), and
owns one persistent live region speaking only `describeRunOutcome`'s
sentence or `CONNECTION_LOST_SENTENCE`.

`InvestigationRun.tsx` now renders the real, unmodified `InvestigationChecklist`
component in the `attached` arm (reused byte-for-byte — `git diff
--stat` against `apps/frontend/src/components/` is empty) plus a ticker
`<Link>` to `securityPath(subject)` in `Panel`'s `meta` slot, resolved at
render. `use-investigation-attachment.ts` and its test are deleted —
grep-confirmed nothing else referenced them — with its one unique test
(a guarded, non-retryable `retry()` is a no-op) ported rather than
dropped. `INVESTIGATION_STEP_COUNT` is now exported from the feature
module's own barrel, because the route's test needed it and a deep
import would have violated the module-boundary lint rule.

**One real, confirmed, reproduced defect found by independent review and
fixed:** the live region could speak on a slow replay's own arrival,
violating the hook's own documented promise. `pastCoverThreshold` was
gated on subscription **age** (a bare 160ms timer from when the fetch
opened), not run **state** — so a bookmark to an already-finished run,
opened over a connection slower than 160ms (ordinary on a real deployed
network; Story 7.1's own loopback p50 is 52.8ms), triggered an unwanted
announcement the instant the first frame decoded. Reproduced first
(`announcement: "None of the 6 steps could answer."` where `""` was
expected), then fixed by splitting the latch exactly as
`use-investigation.ts` already does: `pastCoverThreshold` stays
subscription-age (still gates the visual cover, correctly), and a new,
separate `pastRunningThreshold` arms only once the replay is genuinely
`attached`, non-terminal, non-connection-lost, and has a step actually
`running` — ported directly from that hook's own established effect. A
run already terminal when its first event decodes now never arms the
timer and stays silent for the page's whole life, exactly as the
docblock always claimed.

**One real documentation error, found by the same review, corrected
rather than silently fixed:** Task 8.1.1's own amendment to this file had
asserted that `one-home-for-the-investigation-stream` would catch a
second subscriber to the investigation stream — a claim nobody had
tested before writing it down. It is false: the check guards against a
second **transport implementation**, never a second **caller** of the
already-exported function (`use-investigation.ts` is already a second
caller today, and the check is green on it). Confirmed twice over — once
by this task's own implementer, once independently by the reviewer — with
identical verbatim invariant output both times. The amendment above is
corrected in place with a dated note, and `docs/GAPS.md` now carries the
gap with an owner: the first story that adds a second reader of this
stream (likely Story 8.4 or 8.5), since nothing mechanical stops one
today.

**AC 9's literal wording is not met, and that is recorded rather than
assumed.** Story 8.1's AC 9 says the route's `<h1>` "names the subject
ticker." The shipped `<h1>` is the constant `"Investigation"`
(unchanged since Task 8.1.1, deliberately — a self-rewriting heading
under a screen reader's cursor was judged worse); the ticker is a
separate anchor in `Panel`'s `meta` slot. Two different investigations
therefore share an identical heading. This is very likely the right
product call — the same reasoning Story 7.4's own AC 8 was struck for —
but it is a reinterpretation, not a satisfied criterion, and Task 8.1.4
(which owns the h1-distinctness test) and Story 8.1's own Gate 2 should
verdict it explicitly rather than inherit a quiet assumption.

**Left open, confirmed rather than newly found:** a `+4px`
`scrollHeight`/`clientHeight` discrepancy on the shared
`InvestigationChecklist` component, visible on this route too. The
earlier claim that this is "pre-existing on the security page" could not
be corroborated in `docs/GAPS.md` or that component's own tests — it
needs an actual `pnpm probe` reading on both routes once a pair is
running, not an assumption. Named for Task 8.1.4, which owns this
story's real layout verification.

### Gates

- `pnpm --filter @marketpulse/frontend test use-investigation-replay` —
  17 tests, all passed, including the regression test for the
  live-region defect (red on the unfixed code with the exact figure
  quoted above, green after the fix).
- `pnpm --filter @marketpulse/frontend test use-investigation` — unchanged,
  confirming the press-started hook's own suite is untouched.
- Full `pnpm verify`, load read before the run (4.31 one-minute average)
  — **exit 0**, `106 invariants hold` (unchanged by this task — the real
  gap found is recorded in `docs/GAPS.md`, not closed by a new check
  here). `packages/shared` 822 tests, `apps/backend` 1,597, `apps/frontend`
  2,336, `apps/backend` process suite 64 — all passed.
- `pnpm typecheck`, `pnpm lint` (`--max-warnings 0`), `pnpm format:check`
  — all clean.
- `pnpm e2e` was **not run** — this machine has no local PostgreSQL; Task
  8.1.4 owns the real browser pass.

## For a stakeholder — a status report, 2026-12-10

A real investigation's six claims — the same ones the security page's
checklist draws — now live on their own permanent, bookmarkable,
reloadable page. Reviewing this before it shipped caught a real
accessibility defect (a screen reader could be told about an old,
finished investigation's outcome the moment a slow page simply finished
loading, which would read as noise rather than news) and a real
documentation mistake this project's own house rules exist to catch —
someone (this orchestrator, in the prior task's own hand-off) asserted
a safety check existed where it does not, and the record now says so
plainly rather than papering over it. One product question is
deliberately left for the story's own close rather than decided
quietly: whether two different investigations sharing the exact same
page heading, with the actual security named only in a link below it,
is the right trade for not rewriting a heading under a reader's
cursor.
