# Task 8.6.3 — The synthesis finding: the third arm, the orchestrator, the guards

**Status:** In progress — 2026-12-27
**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** 8.6.1, 8.6.2

## Objective

Give this product its first `Finding` that is **not produced by a tool** —
a claim composed from two claims already minted. Every `Finding` to date
is a pipeline step's own answer, and three things in the tree assume it:
`FindingFacts.stepId` is required on both arms, the frontend reducer
attaches findings **by step**, and `a-tool-takes-no-channel-to-another-step`
mechanically refuses a tool that could read another step's outcome.

## What the user can see when this lands

**Nothing.** The arm, the wire and the orchestration ship with no surface
reading them. **Task 8.6.4 is what draws it**, and it is the next task.

This is a deliberate split rather than a layer: the domain-model change
plus the wire plus the reducer is enough work that doing it inside the
same task as the visual treatment would mean inventing both at once
against a shape neither had settled.

## Work

**The third arm.**

- `SynthesisFinding` in `packages/shared/src/finding.ts`, carrying
  `sourceFindingIds: readonly [FindingId, ...FindingId[]]` — a **non-empty
  tuple**, so a synthesis with no sources is **untypeable** rather than
  merely untested, which is the branded convention's own rule 2.
- **No `stepId`.** It moves onto the two step-bound arms rather than
  staying shared. Read `FindingFacts.stepId`'s docblock first — it calls
  itself _"the one home for which step produced it"_, and that sentence
  needs a dated correction in the same change.
- **No `Evidence` and no new `EVIDENCE_KINDS` member.** A composition has
  no honest `source` (invariant 6 names a **feed**, and "an investigation"
  is not one), no honest `observedAt` and no honest `rawData`. §16's
  remaining undeclared members keep their conditions intact.
- A real `Confidence`, which is what `UnevidencedFinding`'s string-literal
  `"UNKNOWN"` cannot provide and is one of the two forces that chose this
  shape.
- **Mint it through `finding.ts`, not beside it.** A third mint **inside**
  the home is green under `two-mint-sites-for-a-finding` with no edit,
  because that check counts `[brand]:` lines only as an **anchor** and
  then asserts zero type assertions across the corpus. **That is itself
  the defect waiting to happen**: the check's own `claim` string and
  `finding.ts`'s header both say _exactly two_ mint sites, so a third
  makes the prose false while every check stays green — this repository's
  most-recorded failure mode, verbatim. The same change owes a clause
  asserting the **named** mints exist.
- **And widen the check's `BRANDED` list in the same change.** A cast to
  an arm name absent from that list escapes the guard **entirely**. If the
  list is not widened, the invariant goes quietly blind on the one new
  shape it most needs to see.

**The confidence derivation — a total record, never a judgement.**

Both `SUPPORTED` → `SUPPORTED`; exactly one settled with a figure →
`POSSIBLE`; both refused → `UNKNOWN`. **Never stronger than its weakest
input**, for four reasons worth writing into the docblock: it is a
**conjunction**, so it is no better evidenced than its weakest conjunct;
§5.3's ladder grades evidence **quality** and its one rung above
`SUPPORTED` is reserved by name for Epic 9's primary sources; ADR 0046's
governing rule is that a reduced account _"can only understate, never
overstate"_; and the mark sits a few centimetres from its sources' own
marks, one keyboard walk apart, so a `SUPPORTED` above two `POSSIBLE`s is
a visible contradiction on one screen.

A **tie-break the ACs do not mention**: when two sources refuse for
different reasons, the word that travels is **the earliest refusing step
in pipeline order** — the order the reader's eye runs down the checklist
and the order Story 8.4 made the keyboard walk.

**The producer.**

- The **orchestrator** composes it, after the pipeline, on
  `get_related_securities`' precedent — a deliberate non-tool the
  orchestrator calls, with its own local `try`/`catch` so a throw degrades
  one path rather than the run. `PRODUCT_SPEC.md` §17's amendment 3 states
  the rule in as many words.
- **A `STEP_FAILED` source is a third settled-ness**, not a refusal and
  not an answer — AC 3 names it and the original wording did not. A failed
  source mints no finding at all, so there is no refusal word to carry;
  decide between _the synthesis reports its own failure_ and _the
  synthesis is skipped and Story 7.5's run-level sentence carries it_, and
  record which. Do not invent a `TOOL_REFUSALS` member for a producer that
  is not a tool.
- **Suppress nothing except `inapplicable`.** AC 4 requires the card in
  every refused state; `inapplicable` alone returns `undefined` and emits
  no `FINDING_CREATED`, which is Task 7.3.5's shipped treatment.

**The wire and the reducer.**

- `toWireFinding` gains a third branch; the frontend decoder gains the
  arm. **Watch the deploy order**: `deploy.yml` rolls the backend before
  the frontend, and `isFindingType` **silently drops** an unknown `type`,
  so there is a real window in which a new claim kind reaches a bundle
  that does not know it. Name it rather than discover it.
- The reducer needs a home for a finding belonging to **no step** — and
  the reason this matters is the defect it prevents: `updateStep`'s
  fallback matches `step.id === undefined`, _the earliest row still
  holding room_, so a synthesis routed through the step path would paint
  its claim onto an unrelated queued row, invisibly, on a collision CI can
  never produce.

**The guards this task owes, each with the defect the next author writes.**

1. **`a-finding-names-a-step-that-was-started`** — the highest-value one.
   _Defect:_ the synthesis is emitted with a minted or borrowed `stepId`
   so it has somewhere to land. _Clause a re-implementer cannot avoid:_
   the `FINDING_CREATED` **emission site** — assert every backend append
   takes its finding's `stepId` from a `Step` in scope, paired with a
   frontend clause that the placeholder fallback is unreachable for a
   finding whose `stepId` matches no started step.
2. **`the-synthesis-claim-states-no-figure`** — _defect:_ the next author
   widens the claim to restate `-4.2%` and the counts "so the headline
   reads well", reinstating a second home for two facts drawn a hundred
   pixels below. Reads as an improvement in review. _Clause:_ the module
   **imports no number formatter**, plus a unit test that the minted claim
   does not match `/\d/`. `comparison-absence.ts`'s header is the
   precedent — _"There is no number anywhere in this file, which is a
   property a test asserts rather than a convention."_
3. **`the-synthesiser-is-not-a-tool`** — _defect:_ `synthesize_finding` is
   added to `TOOL_NAMES` so it paints a row. The existing channel check
   catches the channel, not the registration. _Clause:_ the synthesiser
   receives a **collection of findings**, which no `AnalyticalTool` may.
   Note in the record that half of this is **already covered** rather than
   claiming a new guard does all the work.

For every one: **write the file the next story would write, run the check,
keep the transcript of it passing wrongly, then fix, then confirm red, then
delete the file.** A break edits the file the check was written around, so
a red break is weaker evidence than a planted defect. And on a multi-clause
guard, check **which clause** failed.

## Boundaries

- **No visual treatment, no CSS, no component** — Task 8.6.4's, entirely.
- **No general synthesis framework.** One claim, from two named sources.
  The story's own _Out of scope_ says so.
- **No second `FINDING_CREATED`-shaped event.** The arm travels on the
  existing one.

## Done when

1. `SynthesisFinding` exists, carries a non-empty tuple of source ids and
   no `stepId`, and a sourceless synthesis is a **compile error**.
2. `stepId` lives on the two step-bound arms only, and
   `FindingFacts.stepId`'s own docblock carries a dated correction.
3. The confidence derivation is a **total record** over the input
   combination, so a fourth outcome is a compile error, with a named test
   for _never stronger than its weakest input_.
4. The synthesis reaches the wire and the reducer holds it **without**
   touching `updateStep`'s placeholder path, proved by a test that fails
   if it does.
5. `two-mint-sites-for-a-finding`'s `claim` text, its `BRANDED` list and
   `finding.ts`'s header all agree with the three mints that now exist.
6. The three new guards each have a `scripts/breaks.mjs` entry, and each
   was confirmed **passing wrongly** on a planted defect before being
   fixed — transcripts in this file's record.
7. `pnpm verify` green.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
