# Task 8.2.2 — The decoder and reducer widening

**Status:** Complete — 2026-12-15: the latent stale-clearing defect was real and
is closed at **three** sites rather than the two the task named — the
`inapplicable` branch of `TOOL_CALL_COMPLETED` writes this run's own claim over a
carried-forward row and would have left the previous run's evidence sitting
beside it, which is the same defect its own existing comment already records once
for `confidence`.
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** 8.2.1 (the wire shape `evidenceId` and the five-family
source vocabulary this task's decoder reads)

## Objective

`FINDING_CREATED` reaches the frontend today with every `Evidence` field
thrown away — only `stepId`, `claim` and `confidence` survive decoding.
This task widens the decoder to keep the evidence, and carries it through
the checklist's own reducer into `ChecklistStepView`, which both
`use-investigation` and `use-investigation-replay` read for free. It also
closes a real latent defect the technical-analyst's shaping pass found
before any code existed: the existing stale-clearing clauses in
`resetForNewRun` and the `STEP_COMPLETED`/`STEP_FAILED` handlers clear
`claim` and `confidence` but say nothing about a new `evidence` field,
which would otherwise let a previous run's evidence outlive the claim it
belonged to.

## What the user can see when this lands

Nothing new on screen — this is the wire and state layer only. AC 1 is
whole after this task (decoding), with nothing yet drawing it.

## Work

- Widen the `FINDING_CREATED` member of `investigation-event.ts`'s
  `DecodedInvestigationEvent` to two arms:
  `{ evidenced: true; evidence: readonly [WireEvidence, ...WireEvidence[]] }`
  and `{ evidenced: false; because: string }`, both alongside the existing
  `stepId`/`claim`/`confidence`. `WireEvidence` carries every field
  `evidenceToWire` sends, instants as `string`.
- Enforce the non-empty tuple **on the read**, mirroring
  `readWorkspaceCommandOutcome`'s own precedent: an empty `evidence: []`
  on the wire must make the arm undecodable rather than reaching a reader
  as "no evidence gathered" — that shape is reserved for the `because` arm
  by name.
- Keep optionals genuinely absent under `exactOptionalPropertyTypes` —
  never `null`, never `""` — and re-narrow `kind` against `EVIDENCE_KINDS`
  the way `isConfidence` reads `CONFIDENCE_LEVELS`. An unrecognised `kind`
  drops the `kind` field from that item, never the item itself, matching
  the shipped confidence rule.
- `because` needs nothing beyond a plain `string` (closed vocabulary
  server-side, per `STEP_FAILED.reason`'s own precedent). Leave `id` and
  `type` undeclared — no reader exists for either yet.
- Add `readonly evidence: StepEvidenceView | undefined` to
  `ChecklistStepView` in `investigation-checklist-state.ts`, as a two-arm
  union mirroring the domain shape (never a flat nullable array — a card
  renders the domain model's own two-arm shape, not a count of zero).
  Wire it through `PLACEHOLDER_STEP`, the `FINDING_CREATED` case, and
  **both** stale-clearing sites (`resetForNewRun`'s dimmed-carry-forward,
  and the `STEP_COMPLETED`/`STEP_FAILED` `stale` branches) so evidence
  never outlives the claim it was gathered for.
- Update `investigation-event.test.ts`'s existing "decodes only the three
  fields" test, which today asserts the evidence is dropped — that
  assertion is now wrong by design and needs rewriting, not deleting, into
  a full decode of an evidenced frame (every optional present, then a
  second case with all three optionals genuinely absent — assert
  `"observedAt" in item === false`, never `=== undefined`) and a
  `because`-only frame.

## Done when

1. `pnpm --filter @marketpulse/frontend test investigation-event` passes,
   including the rewritten decode tests and a rejected-empty-tuple case.
2. `pnpm --filter @marketpulse/frontend test investigation-checklist-state` (or its actual test file name) passes, including a case proving evidence is cleared by both stale-clearing sites.
3. `pnpm typecheck` passes across the frontend with the widened types.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## What was done — 2026-12-15

### The decoder: two arms, and an empty tuple is a malformed frame

`apps/frontend/src/investigations/investigation-event.ts`'s `FINDING_CREATED`
member now carries `WireFinding`, a two-arm union over the same
`stepId`/`claim`/`confidence?` facts it has always carried:

- `{ evidenced: true; evidence: readonly [WireEvidence, ...WireEvidence[]] }`
- `{ evidenced: false; because: string }`

`WireEvidence` carries every field `evidenceToWire` sends —
`evidenceId`, `kind?`, `source`, `observedAt?`, `retrievedAt`, `method?`,
`security?`, `rawData` — with instants as `string`, which is this module's own
header rule rather than a convenience. `id` and `type` stay undeclared, because
nothing in this bundle reads either and the partial-decoding precedent is
unchanged for the fields that genuinely have no reader.

Five decisions worth knowing, each with its reason rather than its mechanism:

- **The non-empty tuple is enforced on the READ**, in `readFindingEvidence`,
  `readWorkspaceCommandOutcome`'s own precedent one type over: an `evidence: []`
  would reach a reader as _this claim gathered no evidence_, a fully-formed claim
  about nothing (ADR 0029), and that sentence is reserved for the `because` arm
  by name. The tuple type comes from destructuring the decoded list, because
  `length` tells the compiler nothing.
- **A malformed ITEM takes the whole arm down; an unrecognised `kind` takes only
  the field.** The asymmetry is the shipped confidence rule applied twice in
  opposite directions, and both directions are argued in the code: an item with
  no `source`, `retrievedAt` or `rawData` is a provenance record with no
  provenance in it, while a kind a newer backend knows and this bundle does not
  is one missing label on a row whose figures are all real. Dropping the item
  instead would also have been the one route to an empty tuple the length check
  cannot see.
- **`isEvidenceKind` reads the shared `EVIDENCE_KINDS`**, exactly as
  `isConfidence` reads `CONFIDENCE_LEVELS`: an evidence kind is a closed domain
  vocabulary meaning the same thing on both sides of the wire, so a local copy
  would be a list to keep in step with nothing checking that it is.
- **Every optional is omitted rather than set to `undefined`**, which under
  `exactOptionalPropertyTypes` are different types — and the rewritten test
  asserts `"observedAt" in item === false`, never `=== undefined`, for exactly
  that reason.
- **The arm is not optional, and a frame with no `evidenced` discriminant is
  `unreadable`.** `toWireFinding` sends the discriminant on both arms precisely
  so a browser decoding part of the shape need not infer the arm from which field
  is present, so a frame without one is malformed from a server this product
  wrote. Inventing a third _we do not know whether this claim has evidence_ state
  would put a branch nobody has ever seen render into every surface downstream.
  **This was the one change with a blast radius**: four furnished-frame helpers
  across `use-investigation.test.ts`, `use-investigation-replay.test.ts` and this
  reducer's own suite omitted it, and twelve tests went red with their claims
  silently gone — which is the right failure and was fixed by furnishing the
  shape the server really sends rather than by relaxing the read.

### The reducer: `evidence` is `undefined` exactly where `claim` is

`ChecklistStepView` gained `readonly evidence: StepEvidenceView | undefined` — a
two-arm union (`{ evidenced: true; items }` / `{ evidenced: false; because }`),
never a flat nullable array, so _gathered nothing because there was nothing to
gather_ is a word rather than a count of zero and no surface can branch on
`items.length`. `items` rather than a second `evidence`, so a reader writes
`step.evidence.items`.

**The latent defect the task was written to close was real, and it has three
sites rather than two.**

- `STEP_COMPLETED`'s and `STEP_FAILED`'s `stale` branches now clear `evidence`
  in the same clause that clears `claim` and `confidence`.
- `TOOL_CALL_COMPLETED`'s `inapplicable` branch — **not named by the task** —
  writes this run's own inapplicability sentence over a carried-forward row and
  sets `confidence: undefined` explicitly, with a comment saying why. The new
  field needed the same line for the same reason, and its own existing comment
  is the record of this defect being paid for once already.
- `resetForNewRun` **carries the evidence forward WITH the claim**, explicitly
  rather than by letting `PLACEHOLDER_STEP`'s `undefined` decide. The rule is
  that evidence never outlives its claim, not that it is always dropped: here the
  claim itself survives, dimmed, and dropping its evidence would leave a stale
  claim whose card said it had gathered nothing — a false statement about the
  previous run rather than an absence.

### Tests

`investigation-event.test.ts`'s "decodes only the three fields the browser
reads" is **rewritten, not deleted** — its assertion that the evidence is thrown
away is now wrong by design, while what it was really holding (the finding's own
`stepId` is the one home for _which row_; `id`/`type` have no reader) is still
true and still asserted. Six tests where there was one:

1. a full decode of an evidenced frame with **every** optional present;
2. the **real breadth item from Task 8.2.1's own verbatim transcript** —
   `market-overview-pass`, three absent optionals — with `"observedAt" in item`
   / `"method" in` / `"security" in` all `false`;
3. a `because`-only frame (`nothing-observed`, one of the four refusal words
   that run really produces);
4. a **rejected empty tuple**, in an otherwise completely well-formed frame so
   the array is the only thing under test;
5. a rejected item with no provenance in it;
6. an unrecognised `kind` dropped with the item kept.

The armless-frame cases joined the existing `unreadable` test. Nine new tests in
`investigation-checklist-state.test.ts`'s own new `the row's own evidence (Task
8.2.2)` block, including one per stale-clearing site, each driven through the
real event sequence (`STEP_STARTED` → `FINDING_CREATED` → `STEP_COMPLETED` →
`INVESTIGATION_COMPLETED` → `resetForNewRun` → this run's `STEP_STARTED`) rather
than by hand-building a stale row.

One real thing the new tests caught about **existing** code: the `inapplicable`
test first furnished `because: "subject-is-the-benchmark"`, which is not a member
of `TOOL_INAPPLICABILITIES`, and the reducer's own defensive guard turned the
whole event into a no-op — working exactly as its comment says it should. The
test now furnishes `is-benchmark`.

### No new `pnpm invariants` entry is owed, and that is a decision

The count is unchanged at **106**. Nothing here is a claim about the tree that a
grep could hold: the two-arm shape is a compile error (a third arm does not
typecheck), the non-empty tuple is a type the decoder has to satisfy, and the
three stale-clearing sites are held by three named tests driven through the real
event sequence. A check whose subject is "this reducer clears a field" would be
asserting the test suite's own job. **The condition that would change that**: the
first surface that reads `evidence` without reading `claim`, at which point the
two can drift apart and the coupling becomes a claim about the tree rather than
about one reducer.

## Gates

- `pnpm --filter @marketpulse/frontend typecheck` → clean (`tsc -b`, no output).
- `pnpm --filter @marketpulse/frontend test investigation-event` →
  **`Test Files 1 passed (1)`, `Tests 39 passed (39)`**, no `Unhandled Errors`
  block.
- `pnpm --filter @marketpulse/frontend test investigation-checklist-state` →
  **`Test Files 1 passed (1)`, `Tests 39 passed (39)`**, no `Unhandled Errors`
  block.
- `pnpm --filter @marketpulse/frontend test` (the whole package, because the
  armless-frame refusal reaches two hook suites) → **`Test Files 121 passed
(121)`, `Tests 2362 passed (2362)`** — twelve of those were red before the
  furnished frames were corrected.
- `pnpm lint` → clean, `pnpm format` → every file unchanged.
- `pnpm invariants` → **`106 invariants hold.`**, exit 0 — unchanged in count,
  with the five standing rehearsal waivers printed as they are on `main`.
- `pnpm verify` → **exit 0**, whole chain green.
- `pnpm e2e` **not run, deliberately**: no component, no CSS module, no layout
  and no browser behaviour changed — nothing here draws anything. Task 8.2.3
  ships the ledger and Task 8.2.4 owns the probe and the browser pass.
- `pnpm test:database` **not run**: no data-layer file changed, and this machine
  has no PostgreSQL — the measurement at the top of Task 8.2.1's own record.
- `pnpm probe` **not run**: there is nothing on screen to look at. AC 8's
  measurement is Task 8.2.4's.

## For a stakeholder — a status report, 2026-12-15

Still nothing new on screen, and this is the last task in this story that can
say so. The backend has always sent the evidence behind every one of an
investigation's findings — where each figure came from, when it was read, and
the exact reference it traces to — and the browser has always thrown all of it
away at the door. It no longer does: the evidence now survives the journey and
sits on the same state the checklist already draws from, so the card that
displays it has something real to read on the day it is built.

Two things are worth naming. The first is a distinction the product cares about
and the code now enforces: a finding that gathered evidence and a finding that
gathered none are **different shapes**, not one shape with an empty list — so a
refusal can never be drawn as "0 pieces of evidence", which would be true and
useless, and a server that sent an empty list is treated as a fault rather than
as a claim.

The second is a defect that was found before it could ship. Pressing
`Investigate` a second time keeps the previous run's answers on screen, dimmed,
until the new run replaces them — and there are three places where that
carried-over answer is cleared. A new field is invisible to all three unless
somebody goes and looks, and had it been missed, a reader could have seen one
run's supporting evidence sitting underneath a different run's claim, with
nothing on screen saying so. All three are closed, each with a test that drives
the real sequence of events rather than a hand-built state, and the third of
them was not on this task's own list.
