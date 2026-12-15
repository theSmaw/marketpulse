# Task 8.2.2 — The decoder and reducer widening

**Status:** Not started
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
