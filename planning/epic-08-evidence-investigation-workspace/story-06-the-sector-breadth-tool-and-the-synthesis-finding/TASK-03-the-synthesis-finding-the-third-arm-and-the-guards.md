# Task 8.6.3 — The synthesis finding: the third arm, the orchestrator, the guards

**Status:** Complete — 2026-12-27 — the arm, the wire, the reducer and three
guards ship; and the one thing worth knowing is that **a failed source composes
nothing**, which is a deliberate, four-reason divergence from AC 3's literal
_answered, refused, or failed_.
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

## What was done

**The third arm.** `SynthesisFinding` in `packages/shared/src/finding.ts`,
carrying `sourceFindingIds: readonly [FindingId, ...FindingId[]]`, a real
`Confidence`, and **no `stepId`, no `type`, no `Evidence`** — three absences
rather than three blanked fields. `FindingFacts` is now `id` and `claim` alone;
`stepId` and `type` moved onto a new `StepFindingFacts` the two step-bound arms
extend, and `FindingFacts.stepId`'s docblock carries a dated correction saying
that _the one home_ is still exact while _both arms_ is not.

**No eighth `FINDING_TYPES` member was minted, and that is a decision.** A
`FindingType` is _one per step_ by that vocabulary's own first sentence, so a
claim no step produced has no step-kind — and an eighth member would have put a
dead entry in each of the three total records keyed on it (`FINDING_SUBJECTS`,
`COMPARISON_NO_CHART_REASONS`, `COMPARATOR_STROKES`), which is ADR 0029's own
subject. Gate 1's decision 5 anticipated _"both new types"_ needing a
non-`undefined` chart reason; only one new `FindingType` exists, and the second
turned out not to be one.

**`composed: true` is the discriminant, read with `in`.** Widening `evidenced`
to a third value would have made `!finding.evidenced` — shipped at four reading
sites, one of them a browser spec — silently answer _this one is evidenced_ for
a finding carrying no evidence at all.

**A third mint, `createSynthesisFinding`**, taking a stamp narrowed to
`Pick<FindingStamp, "findingId">`. `SYNTHESIS_CONFIDENCE` sits beside the type
as a `satisfies Record<Confidence, Record<Confidence, Confidence>>` — sixteen
cells, symmetric, with `synthesisConfidence` a lookup rather than a branch —
and its docblock carries AC 4's four reasons and the tie-break.

**`StepFinding = EvidencedFinding | UnevidencedFinding`**, and every tool's own
`toFinding` plus `ToolRun.mintFinding` now answer it rather than `Finding`. That
is the analytical-tool half of `the-synthesiser-is-not-a-tool` — a tool
structurally cannot mint a composed claim — and it is also what kept sixty-odd
existing test lines compiling unchanged.

**The producer** is `apps/backend/src/finding-synthesiser.ts`
(`createIndustryMoveSynthesiser`), a seam on `WorkspaceCommandProducer`'s shape,
wired in `index.ts` with the same curated membership map the industry-breadth
step counts over. The orchestrator asks it **once, after the pipeline, before
either terminal event**, inside its own local `try`/`catch`, with a
`findings: Finding[]` list pushed in the same block that appends each
`FINDING_CREATED` so the list and the log cannot disagree.

**The wire and the reducer.** `toWireFinding` gained a third branch (checked
first, since `evidenced` does not exist on that arm); the decoder gained
`WireSynthesisFinding` and a `readSourceFindingIds` that refuses an empty or
unreadable list on the read. `ChecklistState` gained
`synthesis: SynthesisView | undefined` **beside** `steps`, written by a branch
that returns before `updateStep` is reached at all, carried forward `stale` by
`resetForNewRun`.

**Three guards, each with a `scripts/breaks.mjs` entry**, plus two new clauses
on `two-mint-sites-for-a-finding` (the three mints asserted **by name**, and the
brand counted only where it is _minted_ rather than _declared_) and
`SynthesisFinding`/`StepFinding` added to its `BRANDED` list. `pnpm invariants`
now holds **110**.

**The claim.** `Semiconductors & Semiconductor Equipment — the price move set
against its breadth`, built in a new `packages/shared/src/synthesis-claim.ts`
that imports nothing and holds no digit. It names the industry and the direction
the comparison runs, one clause, no terminal stop, no figure, no verdict
adjective. **Longest producible claim: 87 characters**, enumerated over the real
curated file (25 labels; `Pharmaceuticals, Biotechnology & Life Sciences` is the
binding one) against `CLAIM_CEILING = 104` — seventeen inside it, and the margin
is not decoration: that ceiling was measured against a line drawn in a
**checklist row** at 390 and this sentence is drawn in a block nobody has probed.

## What was found

**1. A failed source composes nothing — recorded, with four reasons, as a
divergence from AC 3's own wording.** A `STEP_FAILED` step emits no
`FINDING_CREATED` and an `inapplicable` one mints nothing, so both reach the
synthesiser as an _absent source_ and both answer `undefined`. The reasons, in
the module's own header: a claim about two claims cannot be made where one does
not exist; there is no refusal word to carry and inventing a `TOOL_REFUSALS`
member for a non-tool is forbidden by this task; Story 7.5's run-level sentence
already states the failure once; and **this function cannot see a step at all**
— it receives findings, by guard 3's own clause, so _failed_ and _inapplicable_
are one input here by construction. AC 3's _settled_ is therefore read as _both
steps have reached a terminal state_, which is when the synthesis runs, and what
it composes is the findings in hand. A **refused** source is still composed —
that is AC 4's `POSSIBLE`/`UNKNOWN` case, and the one every gated machine is in
permanently.

**2. AC 4's two sentences are not identical at one cell, and the enumeration
governs.** _Both `SUPPORTED` → `SUPPORTED`; one settled with a figure →
`POSSIBLE`; both refused → `UNKNOWN`_ makes `(SUPPORTED, UNKNOWN)` answer
`POSSIBLE`, which is **one rung above the weaker input** and therefore not
literally _never stronger than its weakest input_. Implemented as enumerated,
with the tension stated rather than smoothed over in `SYNTHESIS_CONFIDENCE`'s
own docblock: a refused source is an **absence**, not a contradicting
measurement, and `UNKNOWN` there would claim we know nothing about a comparison
we know half of. The principle holds on the rung it is about, and that is what
the named test asserts — nothing reaches `CONFIRMED`, and `SUPPORTED` requires
**both** sources at `SUPPORTED` or better.

**3. `createSynthesisFinding`'s narrowed stamp is not a wall, and the first
draft of this task's own docblock said it was.** A `stepId` spelled in the stamp
**literal** is an excess-property error, which is the defect written the obvious
way — but a whole `FindingStamp` held in a **variable** is structurally
assignable to `Pick<FindingStamp, "findingId">`, because the excess-property
check fires only on a fresh literal. Found by `tsc` reporting
`error TS2578: Unused '@ts-expect-error' directive` on the test asserting the
stronger claim. What the narrowing actually buys is that the mint's own body
**cannot read** a `stepId`, so it cannot write one onto the finding whatever a
caller passes; guard 1's second clause (one `StepId` mint in the whole shipped
backend) is what closes the route the first clause leaves open. Both the
docblock and the test now say the precise thing.

**4. `the-synthesiser-is-not-a-tool`'s second clause PASSED WRONGLY on its own
planted defect, and the transcript is below.** The first draft scanned the whole
of `finding-synthesiser.ts` for `findings: readonly Finding[]`; that module's
private `claimOfKind` helper takes exactly that, so a plant changing the
**seam's** own parameter to a `ReadonlyMap` left the run green with the channel
gone. Re-anchored on the `FindingSynthesiser` interface's own `compose`
signature.

**5. Two live claims from Task 8.6.2 — the task immediately before this one —
were false on the day they were written, in opposite directions.**
`finding-claim.ts`'s `industryBreadthClaim` said the worst producible claim is
**105 characters** "enumerated in `tool-industry-breadth.test.ts`", where that
suite asserts `longest.length === 104` and `CLAIM_CEILING`'s own amendment
records 105 as the **refuted hand arithmetic**; and
`tool-industry-breadth.ts`'s own `toFinding` docblock said both **105** and
"a `CLAIM_CEILING` this task moved to **112**", where it shipped at **104**.
Neither is a measurement that moved — both are stale quotations of a superseded
draft. Corrected in place with a dated note, per _recording a correction and
propagating it are two obligations_.

**6. A browser spec had to change, and would have failed on CI otherwise.**
`e2e/specs/investigation-evidence.spec.ts` reads the real event stream and
filters `!finding.evidenced` as _refused_ — which is `true` for a frame with no
such key at all. **The composed finding reaches CI's wire**: the universe is
loaded there, so `NVDA` has an industry group, and both sources mint findings
(the price step refuses on zero bars, the industry-breadth step answers an
honest all-zero `ok`). Unfixed, that spec would have asserted
`TOOL_REFUSALS).toContain(undefined)`. The composed arm is now declared in its
own wire type and dropped **once**, at the reader, so `!finding.evidenced` keeps
meaning _refused_ at every call site below. Found by reading the spec rather
than by running it — `pnpm e2e` was not run here, by instruction.

**7. The deploy window is named rather than discovered.** `deploy.yml` rolls the
backend before the frontend, so for the length of one deploy a bundle that
predates this arm meets a frame with no `evidenced` key and answers
`unreadable`. That is the honest degradation of the two available: sending
`evidenced: false` instead would have had an older bundle draw a composed claim
as a **refusal**, which is a lie rather than an absence. Recorded in
`toWireFinding`'s and the decoder's own docblocks.

### The break transcripts

**Every clause was confirmed red on a planted defect, and the plant was reverted
each time** (`pnpm invariants` read `110 invariants hold.` after each revert).

| Plant                                                                                                                                                 | Verdict                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A **fourth** mint inside `finding.ts` (`createMacroFinding`, writing the brand) — **with this task's two new clauses disabled**                       | **`110 invariants hold.`**, exit 0, with an undeclared mint site on disk. This is the defect the task names, and the 2026-11 clauses are green on it: the `[brand]:` count is only an anchor and the assertion sweep skips the home. |
| the same plant, clauses restored                                                                                                                      | ✗ `two-mint-sites-for-a-finding` — _"mints the brand on 4 line(s) and this check expects 3, one per named mint"_                                                                                                                     |
| `createSynthesisFinding`'s stamp widened to `FindingStamp`                                                                                            | ✗ `a-finding-names-a-step-that-was-started`, **clause A** — _"no longer takes a stamp narrowed to `Pick<FindingStamp, "findingId">`"_                                                                                                |
| a second `toStepId(` in the backend (`stepId: toStepId(randomUUID())` appended beside the found line)                                                 | ✗ same guard, **clause B** — _"mints a `StepId` on 2 line(s)"_, both lines printed                                                                                                                                                   |
| the reducer's composed branch disabled and the test moved below `updateStep`                                                                          | ✗ same guard, **clause C** — _"reaches `updateStep` before it tests `\"composed\" in finding`"_                                                                                                                                      |
| a literal figure in the claim module (`"over 5 min"`)                                                                                                 | ✗ `the-synthesis-claim-states-no-figure`, **digit clause**                                                                                                                                                                           |
| `import { formatCount } from "./price-format.js"`                                                                                                     | ✗ same guard, **import clause**                                                                                                                                                                                                      |
| a second parameter and `${String(counts.advancing)}` — **no digit, no import**                                                                        | ✗ same guard, **arity clause ALONE**. This is why three clauses ship: a check with only the first two would have been green on the defect that actually puts a figure in the sentence.                                               |
| `"synthesize_finding"` added to `TOOL_NAMES`                                                                                                          | ✗ `the-synthesiser-is-not-a-tool`, **registration clause**, printing the whole vocabulary                                                                                                                                            |
| the seam's `findings` parameter changed to `ReadonlyMap<string, Finding>` — **first draft**                                                           | **`110 invariants hold.`**, exit 0. Satisfied by the module's own private `claimOfKind` helper.                                                                                                                                      |
| the same plant, clause re-anchored on `FindingSynthesiser.compose`                                                                                    | ✗ same guard, **channel clause**                                                                                                                                                                                                     |
| **(added at review)** a figure appended **at the call site** — `` claim: `${synthesisClaim(…)} · ${String(1)}` ``, with the call-site clause disabled | **`110 invariants hold.`**, exit 0. The review's item C reproduced: no digit in the claim module, no import into it, no parameter of it changed.                                                                                     |
| the same plant, call-site clause restored                                                                                                             | ✗ `the-synthesis-claim-states-no-figure`, **call-site clause** — _"builds a composed claim from more than the builder"_                                                                                                              |
| **(added at review)** a second channel — `steps: readonly Step[]` beside `findings`                                                                   | ✗ `the-synthesiser-is-not-a-tool`, **negative clause** — _"admits 4 parameter(s)"_, all four printed                                                                                                                                 |
| the same, as a benign-looking fourth — `outcomes: ReadonlyMap<string, unknown>`                                                                       | ✗ same clause. A type-name blocklist would have been green on this one; the clause admits an exact list instead.                                                                                                                     |
| **(added at review)** a FIFTH arm exported from the home (`MacroFinding`), absent from `BRANDED`                                                      | ✗ `two-mint-sites-for-a-finding`, **generic clause** — _"exports MacroFinding, which this check's `BRANDED` list does not name"_                                                                                                     |
| a VALUE import into the claim module (`formatCount`)                                                                                                  | ✗ `the-synthesis-claim-states-no-figure`, **import clause** (now _no value import_, since the module takes an `import type`)                                                                                                         |
| a digit in the claim module's code                                                                                                                    | ✗ same guard, **digit clause**                                                                                                                                                                                                       |

And the reducer's own Done-when-4 test was confirmed to fail if the routing
changes: with the composed branch disabled, `pnpm --filter
@marketpulse/frontend test investigation-checklist-state` reported
`Tests  3 failed | 46 passed (49)`.

`scripts/breaks.mjs` gained `a-synthesis-with-a-borrowed-step-id`,
`a-figure-in-the-composed-claim`, `a-synthesiser-registered-as-a-tool` and —
at review — `a-second-channel-into-the-synthesiser`, and all were run against
the committed tree (`pnpm break` refuses a dirty
target, so they run after the commit rather than before it):

```
✓ packages/shared/src/finding.ts broken → red → restored byte-identical.
  matched: a-finding-names-a-step-that-was-started

✓ packages/shared/src/synthesis-claim.ts broken → red → restored byte-identical.
  matched: the-synthesis-claim-states-no-figure

✓ packages/shared/src/investigation.ts broken → red → restored byte-identical.
  matched: the-synthesiser-is-not-a-tool
```

Each break edits the file its check was written around, which is **weaker
evidence than the planted defects above** — that is why both are recorded, and
why the table rather than this block is the real proof.

## Gates

Verbatim, on Node v24.20.0 (`/opt/homebrew/opt/node@24/bin` first on `PATH` —
the shell's default `node` is v23.2.0, under which pnpm cannot bootstrap).

```
$ pnpm typecheck
$ tsc -b
   (no output, exit 0)

$ pnpm build
└  Storybook build completed successfully

$ pnpm lint
$ eslint . --max-warnings 0
   (no output, exit 0)

$ pnpm format:check
All matched files use Prettier code style!

$ pnpm stories
54 components, 54 stories files.

$ pnpm env:check
16 backend variables documented, frontend example clean.

$ pnpm links
728 documents, 2153 cross-file links, 39 anchor links, 0 broken.

$ pnpm invariants
110 invariants hold.

$ pnpm coverage:check
backfill coverage: this system stores 1m, 1d; the scheduled run fills 1d, 1m.

$ pnpm test
packages/shared test:  Test Files  43 passed (43)
packages/shared test:       Tests  863 passed (863)
apps/backend test:  Test Files  87 passed (87)
apps/backend test:       Tests  1631 passed (1631)
apps/frontend test:  Test Files  124 passed (124)
apps/frontend test:       Tests  2489 passed (2489)

$ pnpm test:process
apps/backend test:process:  Test Files  3 passed (3)
apps/backend test:process:       Tests  64 passed (64)

$ pnpm test:scripts
ℹ fail 0
```

**No `Unhandled Errors` block in any run** — grepped for, not inferred from the
exit code.

**`pnpm test:database` is NOT owed and was not run.** This change touches no
migration, no query, no row mapper and no schema: the synthesiser performs zero
reads of any kind, and its only input beyond the findings is the curated
membership map already resolved in process memory.

**`pnpm e2e` was not run, by instruction** — but one spec was changed as a
consequence of the wire gaining an arm (finding 6), and that change is unproven
by any machine here.

## For a stakeholder

Nothing is visible. The product now **produces** the sentence this epic exists
for — one claim composed from two others, carrying how well evidenced it is and
which two findings it rests on — and sends it to the browser, which holds it.
**Task 8.6.4 is what draws it**, and it is the next task.

## Amended by this task's own review — 2026-12-27: the claim asserts a direction, and seven prose defects

An independent review of `44bd85a0` reproduced every figure above and landed
all three breaks. It returned one Product-Owner decision that **changes the
feature** and seven defects, all prose or stated reasoning rather than
behaviour. Everything above this line is the record as it stood at that commit
and is left standing; what follows is what changed.

### The claim was a LABEL and is now a claim

**The verdict, accepted by the Product Owner.**
`… — the price move set against its breadth` **asserted nothing about the
world.** It named an operation that was performed — which the block's own
existence already told a reader — and _set against_ carried no direction at
all: reverse the two nouns and nothing in the sentence detects it. What this
task's own report called _direction_ was only **which noun is printed first**,
which is the antecedent-before-pronoun rule, correct for its own reason and not
a direction of inference. Three docblocks and AC 3's own wording described a
property the string did not have.

**The path out is free, and it is that a SIGN NEEDS NO BASELINE.** AC 3's chain
is _no figure_ (one fact, one home) → _no verdict adjective_ (nothing here
derives a threshold for _broad_ or _concentrated_). That chain is sound for a
**graded** claim. Whether more of the industry's measured members advanced than
declined, and whether the subject moved the same way, needs **no threshold, no
percentage, no digit and no adjective** — it survives every one of AC 3's
prohibitions and yields a real claim.

**The claim now reads, in four forms:**

| relation     | claim (longest label)                                                         | chars  |
| ------------ | ----------------------------------------------------------------------------- | ------ |
| `with`       | `Pharmaceuticals, Biotechnology & Life Sciences — the price move ran with it` | 74     |
| `against`    | `… — the price move ran against it`                                           | 77     |
| `neither`    | `… — the price move ran neither with nor against it`                          | **95** |
| `unmeasured` | `… — the price move was not measured against it`                              | 91     |

**95 against `CLAIM_CEILING = 104`**, enumerated over the real curated file
(25 labels × 4 relations = 100 strings) and asserted as `toBe(95)` rather than
as an inequality, which is `tool-industry-breadth.test.ts`' own idiom. `it`
rather than `its industry` is a **measured** choice: spelled out, the `neither`
clause reaches exactly **104** — the ceiling, with no margin at all, on a figure
measured against a line drawn in a **checklist row** at 390 while this sentence
is drawn in a block nobody has probed.

### The seam was NOT widened, and that is the substantive finding

The review expected this to widen the synthesiser's input beyond findings, and
said so plainly; this task's own earlier report said the same. **Both were
wrong, and the better answer was already in the tree.** `Finding.comparedWith`
(Task 8.5.1) is _"a typed home for a ticker that until now existed only inside
`claim` prose and inside an `Evidence.rawData` reference"_. A **sign** is
exactly that shape one field over, so what shipped is
`Finding.direction?: PriceDirection` — the machine-readable half of a direction
each source's own claim already prints.

**What the seam now admits: nothing new.** `compose(subjectSymbols, findings,
stamp)`, unchanged, three parameters. The synthesiser reads two closed words off
the two findings it already receives. No step list, no outcome, no event, no
`market_bars` read, no clock.

**`PriceDirection`, never a fourth spelling.** `price-direction.ts` already
holds `positive | negative | unchanged` with `directionOf`, and its own founding
note is that _the next author writes `percent > 0 ? … : …` and that second rule
is the one that drifts_. Reusing it buys two things for free: the classification
is keyed on the **displayed** figure, so a claim saying _ran with it_ cannot
contradict a `−0.00%` printed beside it; and a non-finite figure is **absent**
rather than bucketed.

**Two producers, both on the evidenced arm.**
`calculate_return_percentile` sets the sign of its own five-minute return
through `directionOf`. `get_industry_breadth` sets whether more of the group's
**measured** members advanced than declined — exact integer counts, no rounding,
no threshold — and sets **nothing at `measured === 0`**, which is CI's and every
fresh store's permanent state: a lean over a group nobody was heard from is a
fully-formed claim about nothing, and `0 up, 0 down` would otherwise bucket as
`unchanged`, which says _we measured it and it pointed no way_. That is this
file's own `nothing-observed`-against-`no-aggregate-yet` distinction, one field
over. A **refusal** sets none and cannot — `createUnevidencedFinding` takes no
`direction`, for `comparedWith`'s own stated reason.

**It is deliberately not on the wire.** Nothing in a browser reads a direction;
its only consumer is the synthesiser, in this process. A declared wire field
with no reader is ADR 0029's own subject, and the condition for putting it there
is _the first surface that draws a direction it cannot already derive from a
figure it is drawing_.

### The tie, and the fourth relation

**`SYNTHESIS_RELATION_FOR` is a 4×4 total record** over
`PriceDirection | "unmeasured"`, symmetric, with a named test that no pair
answers `with`/`against` unless **both** sides have a measured direction.

- **A tie says `neither`** — `the price move ran neither with nor against it`.
  Reachable on both sides for real: an industry whose measured advancers and
  decliners are exactly equal, and a subject whose move rounds to `0.00%`
  (`price-direction.ts`' own rounding rule, which is why that bucket exists).
  It is a claim about the **comparison**, not about the market: _did not move_
  would be the second thing and is not licensed by two signs.
- **An absent direction says `unmeasured`, never `neither`** — `the price move
was not measured against it`. _We measured it and it pointed no way_ and _we
  could not measure it_ are different facts and must not collapse onto one
  word. **This is the claim every gated machine draws, permanently.**

### The seven defects

- **(A)** `finding.ts` still said _two mint sites_ in three live places, with
  lines 880 and 922 contradicting each other 42 lines apart — verbatim the
  defect this task was commissioned to close, landing inside it. All three
  corrected; the _second and last_ line carries a dated note saying so, because
  nothing mechanical reads prose.
- **(B)** The deploy-window argument was **struck**, not reworded, from
  `toWireFinding`'s docblock, the decoder's comment and `finding.test.ts`. Both
  halves were false: `44bd85a0^`'s decoder refuses on
  `!isNonEmptyString(stepId)` twenty-five lines before `evidenced` is read, so
  an older bundle drops the frame over the **missing `stepId`**; and the
  `evidenced: false` alternative it imagined needs a `because` the design
  forbids minting. The real justification — four shipped `!finding.evidenced`
  reading sites — is independent and stands alone.
- **(C)** `the-synthesis-claim-states-no-figure` overclaimed. There was a
  **third door**: the call site. Confirmed green on
  `` claim: `${synthesisClaim(…)} · ${String(1)}` ``, then closed with a fourth
  clause asserting the one producer assigns `claim:` from the builder and
  nothing else. The comment now names three doors rather than two.
- **(D)** `a-synthesis-with-a-borrowed-step-id`'s `proves` text claimed the
  plant _keeps the found line_ while its substitution deletes it, quoting the
  2026-10-16 rule and then breaking it. Corrected to a **stated exception** with
  its reason: the defect _is_ the type being different, so no version of that
  plant keeps the narrowed stamp.
- **(E)** `synthesis-claim.ts`'s docblock described a different module
  (_"spells its own small quantities as words"_ — it spells none). Gone in the
  rewrite; the sentence a later author would have cited to justify _"two of
  twenty"_ no longer exists.
- **(F)** Reason 4 for _a failed source composes nothing_ was false as stated.
  The producer **can** see one inapplicability — `industryOf(subject)`, read
  before a single finding is, which is exactly `get_industry_breadth`'s
  `inapplicable` arm. Narrowed to what is true and all the reason ever needed: a
  **step's own failure** is not visible on a `Finding`. The decision is
  unchanged.
- **(G)** The channel guard did not hold shut. Negative clause added — `compose`
  admits exactly the subject, the findings and a narrowed stamp — with a fourth
  break. The positive clause is kept beside it.

**And the `BRANDED` residue is discharged structurally rather than noted.** A
generic clause now asserts every exported `…Finding` type in the home appears in
that list, so a **fifth** arm cannot be added without the check learning its
name. Confirmed red on `MacroFinding`.

**One defect of the review's own clauses, found by running them.** The negative
channel clause split `compose`'s parameter list on commas, and the stamp's type
carries one inside its angle brackets — so it reported four parameters and went
red on correct code on its first run. Split on newlines.

### Gates, after the amendment

Load average read **before** each run, never during: **3.87 / 3.98** (1-minute),
on a machine with nothing else in flight.

```
$ pnpm lint
$ eslint . --max-warnings 0
   (no output, exit 0)

$ pnpm format:check
All matched files use Prettier code style!

$ pnpm invariants
110 invariants hold.

$ pnpm --filter @marketpulse/shared test      → exit=0
 Test Files  43 passed (43)
      Tests  866 passed (866)

$ pnpm --filter @marketpulse/backend test     → exit=0
 Test Files  87 passed (87)
      Tests  1634 passed (1634)

$ pnpm --filter @marketpulse/frontend test    → exit=0
 Test Files  124 passed (124)
      Tests  2489 passed (2489)
```

Exit codes captured with `echo "exit=$?"` on the command itself rather than read
through a pipe. **No `Unhandled Errors` block in any run** — grepped for.
`pnpm build` (including `tsc -b` and Storybook) ran clean. `pnpm verify` whole
and `pnpm e2e` were not run, by instruction; `pnpm test:database` is still not
owed — this amendment touches no migration, no query and no row mapper.

All four `scripts/breaks.mjs` entries ran clean against the amended, committed
tree:

```
✓ packages/shared/src/finding.ts broken → red → restored byte-identical.
  matched: a-finding-names-a-step-that-was-started
✓ packages/shared/src/synthesis-claim.ts broken → red → restored byte-identical.
  matched: the-synthesis-claim-states-no-figure
✓ packages/shared/src/investigation.ts broken → red → restored byte-identical.
  matched: the-synthesiser-is-not-a-tool
✓ apps/backend/src/finding-synthesiser.ts broken → red → restored byte-identical.
  matched: the-synthesiser-is-not-a-tool
```
