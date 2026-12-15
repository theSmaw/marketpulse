# Task 8.2.3 — `EvidenceLedger`, the disclosure, and the row wiring

**Status:** Not started
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** 8.2.2 (the decoded `ChecklistStepView.evidence` field this
task draws)

## Objective

This is the first task with anything to draw. It builds the evidence
disclosure itself — a new component rather than growth of the already
~660-line `InvestigationChecklist` — and wires it into `Row`, on by
default only where `showEvidence` is passed, which per Gate 1 is the
workspace route alone.

## What the user can see when this lands

On `/investigations/:id`, each completed finding's row grows a chevron
toggle. Pressing it reveals the evidence gathered for that claim — one
item at a time, each as a label/value field grid — or, for a finding that
gathered nothing, one sentence saying so in the claim's own register. The
security page's own checklist is visually unchanged.

## Work

- New `EvidenceLedger` component under
  `apps/frontend/src/components/EvidenceLedger/` (`.tsx` + `.module.css` +
  `.stories.tsx`). Renders one `<dl>` per `Evidence` item: `kind` as a
  micro label (`OBSERVED`/`CALCULATED`, the `AbnormalMove.label` idiom,
  never a label/value pair itself), then `security` (if present),
  `source` (through `describeEvidenceSource`), `method` (if present), the
  observed and retrieved instants, and `rawData` last, full width. Absent
  fields are omitted entirely — no empty cell, no dash (the "a dash
  asserts a zero" defect this product has paid for before). Each `<dl>`
  carries a visually-hidden caption/heading so a screen reader has an
  accessible name for it, `AbnormalMove`'s `<caption>` precedent.
- `rawData`'s mono treatment **spells** `--font-data`, `0.92em` and
  `--ink-primary` rather than `composes:` them across the module boundary
  — `a-compose-never-carries-an-override` forbids composing across files
  for exactly this reason, and `CurrentInvestigations` already spells
  `MarketTopology`'s recipe for the same reason. Add
  `overflow-wrap: anywhere` (a space-free reference is the classic 390
  horizontal-scroll cause); never `text-overflow: ellipsis` — an elided
  reference can't be read back, which is its only purpose.
- The unevidenced case (`because`): one sentence, micro register,
  `--ink-secondary`, through a shared refusal-word mapper beside
  `describeEvidenceSource`. It must not restate the claim above it — the
  claim says what refused, the sentence says therefore nothing was
  gathered. Never an empty `<dl>`, never "0 items".
- The toggle: a chevron-only icon button (Gate 1's decision), rotated 90°
  on open, `aria-expanded`, `aria-controls`, an explicit `aria-label`
  built from the step's own description ("Show evidence for _Compare
  against sector benchmark_"). Add a fourth named grid area to `.row`
  (`"glyph description duration toggle"` / `". evidence evidence evidence"`)
  rather than wrapping the existing three areas in a button — the three
  shipped areas' geometry stays byte-identical.
- Wire `showEvidence?: boolean` (default `false`) onto
  `InvestigationChecklist`'s own props, following `suppressWorkspaceLink`'s
  precedent exactly. `InvestigationRun.tsx` passes `showEvidence` on; the
  security page's own call site is unchanged and therefore defaults off.
- Multiple rows may be expanded independently; no persisted selection
  model (there is none until Story 8.4). No animation on expand/collapse.
- Update Story 7.3's existing "zero focusable elements and zero click
  handlers in the claim line" test — note in the amendment section of
  that story's own task file that this story's toggle button is a
  deliberate, scoped exception, not a regression, and narrow the
  assertion's boundary to the claim cell rather than the whole row.

## Done when

1. `pnpm --filter @marketpulse/frontend test EvidenceLedger` passes: every
   field present in a full item, every field absent in a sparse item,
   the unevidenced sentence, and the caption's accessible name.
2. `pnpm --filter @marketpulse/frontend test InvestigationChecklist` passes
   with `showEvidence` both on and off, proving the security page's call
   site draws nothing new.
3. `pnpm stories` passes with the new component's stories file in place.
4. The component-level fixtures are built by running real facts through
   `createEvidencedFinding`/`createUnevidencedFinding` → `toWireFinding` →
   the real decoder (per this repo's own "collapse through the real
   transition" convention), not hand-typed wire objects — stated plainly
   in the record which real tool answers (from Task 8.2.1's transcript, if
   any) were used as the source facts.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
