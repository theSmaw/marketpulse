# Task 8.2.3 — `EvidenceLedger`, the disclosure, and the row wiring

**Status:** Complete — 2026-12-15
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** 8.2.2 (the decoded `ChecklistStepView.evidence` field this
task draws)

**The finding, in one line:** the ledger draws against a **real backend rather
than Storybook** — a real run on this storeless machine disclosed its one
evidenced finding (`market-overview-pass:breadth`, three real absences) and its
refusals — and the thing worth remembering is that `pnpm invariants` went red on
a fixture's `as Finding["stepId"]` and was **right to**, because
`two-mint-sites-for-a-finding` cannot tell an asserted id from an asserted
finding and refuses both.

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

## Amended by Task 8.2.1 — 2026-12-15: the real-run transcript changes what

this task's fixtures should be built from, and in both directions from what
Phase 1's shaping predicted.

A real run on this developer's own machine (no database) produces **five**
`FINDING_CREATED` frames, not six, and **one of the five is evidenced** —
`MARKET_BREADTH`, source `market-overview-pass`, with **three real absences
in one item** (no `observedAt`, no `method`, no `security`) and `rawData`
`"market-overview-pass:breadth"`. The other four are refusals with **four
distinct words** (`nothing-observed` ×2, `no-distribution`, `no-subject-move`).
The sixth step (`calculate_rolling_correlation`, the only one reading
`market_bars`) throws with no database and produces **no finding at all** —
`STEP_FAILED`, already a shipped Story 7.5 wire event this component does not
need a new case for.

Use Task 8.2.1's own verbatim transcript as the real source for AC 3, 4, 5
and 6's fixtures — run the real facts through `createEvidencedFinding`/
`createUnevidencedFinding` → `toWireFinding` as Task 8.2.1's Done-when #4
already requires, rather than inventing field combinations. The breadth
item is the strongest real case for AC 3 (three absent fields in one item)
and AC 5 (no `security` row) available on any machine. The four refusal
words cover AC 4 directly. Only `market-overview-pass` is live on a
storeless machine — `alpaca:iex`/`alpaca:sip`/`trailing-window`/
`${provider}:${feed}` remain fixture-or-unit-test-only here, which is a
fact about this machine's store, not a gap in `describeEvidenceSource`
(Task 8.2.1 already unit-tests all five families against the real mapper).

One thing to confirm while building the row wiring: a `STEP_FAILED` row
carries no `Evidence` and no `because` — it must not grow a chevron toggle
at all, since there is nothing for it to disclose. This is an absence to
preserve, not a case to add.

## Amended by Task 8.2.2 — 2026-12-15: `WireEvidence` and `StepEvidenceView`

exist (`ChecklistStepView.evidence: StepEvidenceView | undefined`, with
`items` on the evidenced arm so a reader writes `step.evidence.items`) but
are **not** re-exported from `apps/frontend/src/investigations/index.ts` —
that module's header comment says wire types stay private. This task is
the first real consumer, so it owns the one-line export plus the header
comment's own amendment, rather than that being scaffolded ahead of need
in Task 8.2.2. Also: the three stale-clearing sites are now four
(`resetForNewRun`'s carry-forward, `STEP_COMPLETED`, `STEP_FAILED`, and
`TOOL_CALL_COMPLETED`'s `inapplicable` branch) — this task does not need
to touch any of them, but should know a carried-forward dimmed row keeps
its evidence rather than dropping it, so the ledger's dimmed-state styling
needs to render real (dimmed) evidence content, not an empty one.

## What was done — 2026-12-15

### `EvidenceLedger`, a new component rather than growth of a ~660-line one

`apps/frontend/src/components/EvidenceLedger/` — `.tsx`, `.module.css`,
`.stories.tsx`, `.test.tsx`. It takes a `StepEvidenceView` and a `label` (the
step's own description, verbatim) and draws **one `<dl>` per item** for the
evidenced arm: the `kind` as a micro label (`OBSERVED`/`CALCULATED`, a total
`satisfies Record<EvidenceKind, string>`, never a label/value pair of its own),
then `Security`, `Source` (through `describeEvidenceSource`), `Method`,
`Observed`, `Retrieved`, and `Reference` last and full width. **An absent field
draws nothing at all** — no cell, no dash — and the test asserts the absence of
`—` and `–` anywhere in the card, because *a dash where a figure would go
asserts a zero* is a defect this product has already paid for once in the
composite ledger.

Three smaller decisions worth knowing before changing it:

- **The caption sits OUTSIDE the `<dl>`.** A `<dl>` admits `<dt>`, `<dd>`,
  `<div>` and script-supporting elements only, so the visually-hidden `<p>`
  naming each item (`Evidence 1 of 2 for Measure price anomaly`) is a sibling
  with an id and the `<dl>` carries `aria-labelledby`. Invalid markup there is
  something `pnpm verify` cannot see and a browser silently reparents.
- **A label/value pair is a `<div>` with `display: contents`**, so `<dt>` and
  `<dd>` land directly in the two-column grid. `subgrid` expresses the same
  thing more tidily and was declined: it makes the alignment a property of a
  feature with a browser floor, and the element removed from the box tree here
  is a plain `<div>` with no semantics and no border.
- **Instants go through `formatMarketInstant`**, imported from
  `BarSeriesPanel/series-facts.ts` rather than re-spelled. This is its **second**
  consumer from outside that directory and the extraction condition its sibling
  `price-format.ts` names is the **third**, so the import is the one-home choice
  and nothing moved. An unparseable string renders verbatim —
  `describeEvidenceSource`'s own fallback, one field over.

### `rawData`'s mono treatment, spelled rather than composed

`--font-data`, `0.92em` and `--ink-primary` are declared directly in
`EvidenceLedger.module.css`, which is `CurrentInvestigations.module.css`'
`.command` recipe for the documented reason:
`a-compose-never-carries-an-override` refuses a `composes:` whose composing rule
re-declares a property its target declares, because `composes` concatenates
class names and **stylesheet order** decides the winner. Plus
`overflow-wrap: anywhere` (a space-free reference is the classic 390
horizontal-scroll cause) and **no `text-overflow` anywhere** — an elided
reference cannot be read back, which is the only thing a reference is for.

### The refusal mapper: a SECOND grammar, never a second home

`packages/shared/src/evidence-absence.ts`, beside `evidence-source.ts`.
`EVIDENCE_ABSENCE_READS` is a total `satisfies Record<ToolRefusal, string>` —
a fifteenth refusal word is a compile error naming the missing member — and
`describeEvidenceAbsence` composes `${the read that did not happen}, so this
step recorded no evidence.` An unrecognised word renders the slug verbatim,
`describeEvidenceSource`'s own fallback and its own argument.

**It deliberately does not reuse `TOOL_REFUSAL_CLAIMS`.** The claim drawn on the
line directly above says *what question went unanswered* (`Volume rate — no
stored distribution to rank against`); this says *therefore nothing was
gathered* (`No stored distribution was read, so this step recorded no
evidence.`). One fact with two homes on one row is exactly the defect
`STEP_FAILED_SENTENCE` already paid for by composing itself from the row's own
description — so there is a test, over **every** word in the vocabulary,
asserting the sentence does not contain the claim's clause.

### The disclosure: a fourth grid area, not a button around three

`.rowDisclosable` re-declares `grid-template-columns`/`-areas` as
`"glyph description duration toggle"` / `". claim claim claim"` /
`". evidence evidence evidence"`, **and it is applied only where `showEvidence`
is on**. That conditionality is load-bearing rather than tidy: grid gaps exist
between tracks whether or not a track holds anything, so an unconditional fourth
column would have moved every duration cell 8px on the security page — a surface
this task is not allowed to change. `.row`'s own three areas are byte-identical.

- A bare `<button type="button">` with `aria-expanded`, `aria-controls`, an
  `aria-label` of `Show evidence for ${description}`, and a chevron rotated 90°
  on open with no animation beyond `--motion-duration-quick` on the transform.
  `UniverseTable`'s twelve-band disclosure recipe reused.
- The name does **not** flip to `Hide evidence`: a name that changes under a
  listener already on the control is not reliably re-read by anything, which is
  `UniverseTable`'s own measured finding about `Collapse all`.
- **The controlled panel stays in the DOM while shut, hidden by the `hidden`
  attribute**, so `aria-controls` never dangles — and `.evidence` declares **no
  `display`**, because a class that did would beat the UA's own
  `[hidden] { display: none }` and leave a shut row drawing its card. Its
  *content* is mounted only while open.
- **A `STEP_FAILED` row grows no toggle at all** (Task 8.2.1's amendment, an
  absence to preserve): it mints no finding, so `step.evidence` is `undefined` —
  the same single condition that covers a queued row, a running row and an
  `inapplicable` one. It gets a `ToggleReserve` instead, `.duration`'s own `8ch`
  idiom one column over, because each `<li>` is its own grid and without a
  reserve the failed row's duration sits a chevron's width right of its
  neighbours'.
- **One `useState` per row.** Multiple rows open independently; there is no
  selection model in this product until Story 8.4 and one invented here is what
  that story would have to unpick.

### The prop, and the one caller that opts in

`showEvidence?: boolean`, defaulting to `false`, `suppressWorkspaceLink`'s exact
shape (optional-with-a-default is safe for a question a caller can only get
wrong by being the wrong surface). `InvestigationRun.tsx` passes the bare flag;
`SecurityExplorer`'s call site, the forty-odd fixtures and every story are
untouched and draw exactly what Story 7.5 shipped.

### Fixtures: built through the real chain, from the real run (Done-when 4)

`apps/frontend/src/investigations/evidence-fixtures.ts` runs
`createEvidencedFinding`/`createUnevidencedFinding` → `toWireFinding` →
`JSON.parse(JSON.stringify(…))` → **the real decoder** → **the real reducer** →
`steps[0].evidence`, and throws at module load if any stage refuses. It lives
inside the investigations module because two of those stages are that module's
own business and `eslint.config.mjs`' feature-module boundary refuses a deep
import from outside; its products are exported through the module's index.

**Which real answers were used, plainly.** Every fact in `BREADTH_EVIDENCE` and
`REFUSAL_EVIDENCE` is Task 8.2.1's own transcript, verbatim: the breadth item
(`kind: market_observation`, `source: market-overview-pass`, `retrievedAt:
2026-12-15T06:39:08.174Z`, `rawData: market-overview-pass:breadth`, and **no**
`observedAt`, `method` or `security`), and the refusal words `nothing-observed`,
`no-distribution` and `no-subject-move` with their own claims. `FULL_EVIDENCE`
is the one fixture that is **not** a recording and says so in its own docblock:
it is the real *shape* `calculate_return_percentile` writes, and no machine in
this repository can produce it without stored bars.

The **ids** are the single reconstruction: the recorded run predates Task
8.2.1's `evidenceId` mint, so its frames carry none and today's decoder would
refuse them — the fixtures mint through the real derivation instead.

### What a reader sees, watched rather than asserted

A real `POST /investigations {"symbol":"NVDA"}` against the running backend
(`e6fc8ca3-…`, database `ECONNREFUSED` exactly as Task 8.2.1 measured) and
`/investigations/e6fc8ca3-…` opened at 1440×900 and 390×780, with two rows
expanded by a throwaway Playwright press:

- Five chevrons, one per row with a finding; **none** on `Compare against the
  broad market`, the `STEP_FAILED` row.
- `Calculate market breadth` opens to `OBSERVED`, `SOURCE  The market-wide pass
  over every tracked security`, `RETRIEVED  2026-12-15 03:11:47 EST`,
  `REFERENCE` / `market-overview-pass:breadth` in the data face, on a hairline
  left spine. No `SECURITY`, no `METHOD`, no `OBSERVED` instant — the three real
  absences, drawn as absences.
- `Measure volume anomaly` opens to one sentence: `No stored distribution was
  read, so this step recorded no evidence.`
- `pnpm probe` reports `grid 13 206 49 16` on every `.rowDisclosable` at 390 —
  the fourth track is the toggle at 16px — and `.checklist`'s known
  `⚠ scrolls 409/413 (+4)`, which is Task 8.1.4's documented `--space-4` bleed
  and is unchanged.

**The design canvas was unreachable this session** (`DesignSync` needs a login
this session did not have), so the treatment is deliberately the in-repo
`UniverseTable`-disclosure vocabulary re-used rather than a new visual language
invented with nothing to reconcile against. Stated as a fact about the session
rather than presented as a choice; the module's own header carries it too.

### Story 7.3's AC 7 test, narrowed rather than deleted

`InvestigationChecklist.test.tsx`'s *adds ZERO focusable elements and ZERO click
handlers to a row* keeps its list-level clause — true, and still asserted, with
`showEvidence` off, which is every call site but one — and now carries a note
saying the clause holds **because** the default is off. The clause that now
carries the weight is the **claim-cell** one: a `<p>` with no `tabindex`, no
`role` and nothing focusable inside it, which is what AC 7 was written to
prevent (a next author reaching for *click the mark to see the evidence*). A new
sibling test asserts the same claim-cell emptiness with `showEvidence` **on**.
The toggle is a deliberate, scoped exception taken at this story's own Gate 1,
not a regression — written here rather than only in a commit message.

## Gates

Verbatim, from this machine:

```
$ pnpm --filter @marketpulse/frontend typecheck
$ tsc -b
(no output, exit 0)

$ pnpm --filter @marketpulse/frontend test EvidenceLedger
 Test Files  1 passed (1)
      Tests  8 passed (8)

$ pnpm --filter @marketpulse/frontend test InvestigationChecklist
 Test Files  1 passed (1)
      Tests  67 passed (67)

$ pnpm --filter @marketpulse/frontend test        (the whole package)
 Test Files  122 passed (122)
      Tests  2377 passed (2377)

$ pnpm stories
53 components, 53 stories files.

$ pnpm invariants
106 invariants hold.
```

`pnpm invariants` **went red once and was right to**: the fixtures' first draft
reached `StepId` with `as Finding["stepId"]`, and
`two-mint-sites-for-a-finding` refuses any shipped line asserting its way into a
branded finding type — it cannot tell an asserted id from an asserted finding,
which is the conservative direction. Repaired with `toStepId`, the opaque id's
own one-line mint, and the file's own docblock records it so the next author does
not reintroduce the cast.

**No new `pnpm invariants` entry and therefore no new break is owed**, and that
is a judgement rather than an omission: nothing this task shipped is a claim a
grep could hold that the type system does not already hold better — the kind
label and the refusal phrase are both total records over closed unions (a
compile error), the two arms are a discriminated union (a compile error), and
the one thing a check *could* hold — *the toggle is the only focusable in a row*
— is asserted structurally in a component test that runs on every `pnpm verify`.

## For a stakeholder

Open an investigation's own page and every finding now has a chevron. Press it
and you see where that number came from: what was read, from which source, when
it was observed, when we read it, and the exact reference it traces to — or, for
a step that found nothing, one plain sentence saying so rather than an empty box.
A step that failed outright has no chevron at all, because there is nothing
behind it to show. The security page's own checklist is unchanged.
