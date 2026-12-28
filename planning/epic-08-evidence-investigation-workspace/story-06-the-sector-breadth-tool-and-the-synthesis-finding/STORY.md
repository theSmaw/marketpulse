# Story 8.6 — The Industry-Breadth Tool & the Synthesis Finding

**Status:** Complete — 2026-12-28, six tasks
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.2, and in fact also **8.4 and 8.5** — see the Gate-1 record
**Epic scope covered:** the exit criterion itself

> **The exit criterion is met AS A JUDGEMENT, not in substance.** Both
> mechanisms shipped and a real claim is built from them, but the claim
> asserts **direction** rather than breadth, and _"concentrated within
> semiconductors"_ — a contrast between the industry and the wider market —
> **is never composed at all**. Twelve premises were falsified across the
> story, six of them the orchestrator's own. See _The close_ at the foot of
> this file.

> **The directory is still named `story-06-the-sector-breadth-tool-…` and
> that is deliberate.** A directory name is an address: `EPIC.md`,
> `CLAUDE.md` and this epic's own cross-references all resolve through it,
> and this repository's own rule is that renaming means remapping every
> reference in the same change. The **title**, the **tool** and the
> **acceptance criteria** say `industry`; the path stays as it is.

## Description

**This is the epic's own exit criterion, built rather than approximated.**
"The move is broader than NVDA but concentrated within semiconductors"
needs two things nothing in this product computes today:

1. **Breadth within the subject's own sector** — `get_market_breadth`
   counts over all 501 equities; nothing counts over the ~20–40 members of
   one sector. §20's own `semiconductorBreadth: 82%` is this figure.
2. **A claim built from other claims** — "concentrated within
   semiconductors" is a comparative judgement across the price finding and
   the sector-breadth finding, not a figure any single tool produces.
   `Evidence.rawData` is a reference to one read; there is no
   finding-to-finding edge in the domain model today.

**This story is sequenced after the lighter workspace stories on
purpose.** It is the heaviest single slice in this epic — a new
analytical tool that joins the **six-step pipeline on the security page
too**, not only this epic's own workspace, plus a genuinely new kind of
`Finding`. Building it after 8.1–8.2 have already exercised the route and
the evidence model means the synthesis finding's own shape only has to be
invented once, against a real evidence model rather than a guessed one.

**Two decisions this story's own Gate 1 must settle, deliberately left
open here rather than pre-decided at the epic's decomposition:**

- **Where does the seventh tool's breadth read come from?** A nightly
  aggregate (ADR 0044's shape, keyed by the session it is for, matching
  the rest of this product's derived statistics) versus a live read over
  the sector's current members. The nightly shape is cheaper and
  consistent with every other derived aggregate this product has; a live
  read would be the first investigation tool reading more than the
  subject's own history.
- **What does the synthesis finding's evidence actually point at?** A
  `Finding`'s evidence today is always a read; this is the first claim
  whose "evidence" is one or more other `Finding`s. Does `finding.ts`
  gain a new evidence kind that references a `stepId` rather than a raw
  read, or does the synthesis finding simply carry the two source
  findings' own claims restated? The first is more honest about
  provenance; the second needs no domain-model change at all. This
  decision has a real cost either way and should not be made without the
  Technical Analyst and the Product Owner in the room.

## Settled at Gate 1 — 2026-12-23

**The two decisions above are answered, and a third nobody had asked is
answered with them.** Seven shaping passes ran against the shipped code;
four of them independently falsified a premise this story is written on.
The block above is left standing as the record of what was open.

**1. The population is the GICS INDUSTRY GROUP, not a sector — because
there is no `semiconductors` sector in this product.** Counted from the
built universe: eleven sectors, smallest **21** (energy), NVDA's is
`technology` at **73**; twenty-five industry groups, smallest **2** (Real
Estate Management & Development), NVDA's is
`Semiconductors & Semiconductor Equipment` at **20**, and **5 of 25** are
under eleven. `apps/backend/src/universe.ts`' own header already records
that the curated universe was shaped to make §11's semiconductor claim
reachable **at the industry level**, and `packages/shared/src/security.ts`'
own docblock already calls it an industry-level claim. A sector-scoped
tool cannot produce this epic's exit criterion in its own words; it would
ship "concentrated within technology".

**2. The breadth read is a LAZY ACCESSOR over the retained overview
pass**, mirroring `figureOf(symbol)` exactly — not a nightly aggregate and
not a read of its own. All four technical passes converged on this
independently. `one-producer-of-the-overview-aggregate` forbids a second
**call site of `buildMarketOverview`** and says nothing about reading the
pass; `overviewPassOf` already closes over `movers: EligibleMoves`, and
`MeasuredMove.entry` carries `symbol`. So: no second join, no second
`asOf`, no second eligibility predicate, **zero `market_bars` reads**, no
migration — and the industry figure is provably a subset of the figure
`/`'s own `Market breadth` is drawing at that instant, which is what makes
the two surfaces structurally unable to contradict each other.
**The accessor hands out a TALLY, never entries** — `MarketOverviewEntry`
carries a `BarSource` the pass's own docblock keeps behind the module's
door, and a tool that cannot see an entry is a tool that structurally
cannot grade a security, the same way `MarketBreadthReading` declares no
symbol. **The nightly shape was refused on invariant 4**: it would need
point-in-time _industry_ membership, which `security_memberships` does not
record (it carries `status` only), which cannot be reconstructed, and
which would put two temporal columns with two different meanings and two
different plugin treatments in one table.

**3. The synthesis is a THIRD ARM on the `Finding` union, and the question
the story asked was downstream of a bigger one it did not ask.**
`FindingFacts.stepId` is **required on both arms**, and the frontend
reducer's `updateStep` falls back to `step.id === undefined` — _the
earliest row still holding room_ — so a synthesis carrying a minted or
borrowed `stepId` would silently paint its claim onto an unrelated queued
step, with nothing on screen saying so and CI structurally unable to
produce the collision. And `a-tool-takes-no-channel-to-another-step`
**already mechanically refuses** a tool that receives another step's
outcome. So _who composes it_ was never open — the orchestrator, on
`get_related_securities`' precedent, which `PRODUCT_SPEC.md` §17's own
amendment 3 states as a rule. What ships: a `SynthesisFinding` arm
carrying `sourceFindingIds` as a **non-empty tuple**, **no `stepId`**, no
`Evidence`, and a real `Confidence` derived as a stated total function of
its sources' own levels. `stepId` moves onto the two step-bound arms.
**No new `EVIDENCE_KINDS` member** — a composition has no honest `source`
(invariant 6 names a _feed_) and no honest `rawData`.

**4. The synthesis block draws on the WORKSPACE only**, behind a
`showSynthesis` flag defaulting to `false`. Not a preference: the source
controls focus `li[data-step-key]`, and that attribute renders only when
`tabIndex !== undefined`, i.e. only on the timeline — so on
`/securities/:symbol` AC 5 is **structurally unreachable**, and the block
would cost a predicted ~940–975 px panel at 390×780 against 781 px today.
Reversal condition: _the first time the security page's own panel is given
room it does not have today._

**5. This story depends on 8.4 and 8.5, not only on 8.2.**
`COMPARISON_NO_CHART_REASONS` is `satisfies Record<FindingType, string |
undefined>`, so each new `FindingType` is a `tsc -b` failure there until
this story writes its entry — and **writing it as `undefined` compiles**,
after which `isSingleSeriesFindingType` answers `true` and Story 8.5's
region draws the subject's own price line captioned as a claim about an
industry. Both new types need a **non-`undefined`** reason. AC 5's
interaction is built on Story 8.4's `useStepStop` and `onFocusedStep`.

## Amended 2026-12-23 by Task 8.6.1's shaping pass — a FIFTH false premise, and it is Gate 1's own

**Gate-1 decision 2 above puts a tally in `market-overview.ts`, and
`pnpm invariants` refuses one there by name.**
`breadth-is-counted-over-the-equities-alone`
(`scripts/check-invariants.mjs`) matches
`/\b(?:eligibleMoves|marketBreadth)\s*\(/gu` across every shipped backend
`.ts` and permits exactly two homes — `market-breadth.ts` (the
definitions) and `index.ts` (the one producer) — with its own comment
saying, verbatim: _"`market-overview.ts` is deliberately **NOT** exempt —
it declares the entry type the count is taken over and must not acquire a
count of its own."_ The Gate-1 record named and verified the two
invariants that **do** permit a reader, and missed the third, which is the
one this change actually trips. There is already a live break for it,
`a-breadth-count-in-a-tool-file`.

**The resolution, and it strengthens rather than weakens:** the arithmetic
is a new `industryBreadth` export in **`market-breadth.ts`**, which is
already a permitted home and is the right owner of breadth arithmetic;
`overviewPassOf` delegates to it in one line, so `market-overview.ts`
contains neither forbidden token. **But a new name is an unguarded name**,
which is this repository's own recurring defect shape — so the check gains
a **per-name home map** (`industryBreadth` → the two existing homes **plus
`market-overview.ts`**), with its own break. Admitting `market-overview.ts`
to the shared allowlist was **refused**: it would contradict that check's
own stated reasoning and silently reopen the market-wide count to a second
site.

**Three smaller corrections from the same pass, each measured:**

- **`tracked` must NOT be inherited from the eligibility pass.**
  `EligibleMoves.tracked` is the 501 equities, so a spread would publish
  `0 of 501 measured` for a twenty-member group — counts correct, the
  denominator a lie, everything well-formed and nothing failing. The
  denominator is the industry's own membership.
- **There is a SIXTH compile site the Gate-1 record does not list:**
  `COMPARATOR_STROKES` in `InvestigationRun.tsx`, `satisfies
Record<FindingType, ComparatorStroke | undefined>` — the sibling of the
  `COMPARISON_NO_CHART_REASONS` trap, and the one case where `undefined`
  is the **right** answer (a group fact has no comparator).
- **`e2e/specs-deployed/` holds NO copies of the step count.** The task
  file's warning is true as general advice and **false as a statement about
  this change** — grepping `e2e/` rather than `e2e/specs/` remains right,
  but that directory is not where work is hiding here.

### The four acceptance criteria corrected here, and why

Recorded rather than quietly rewritten. The originals are below each.

- **AC 2 was vacuous and its second half unsatisfiable.** No sector has
  fewer than 21 members, so a sector-thinness refusal had **no producer on
  any machine, permanently** — and no word in `TOOL_REFUSALS`' fourteen
  covers membership thinness, so "following this product's existing
  refusal taxonomy rather than inventing one" could not be done. At the
  industry level the refusal is real (2-, 4- and 4-member groups). It also
  described the wrong state: the answer a reader actually meets is a
  **zero-count `ok`**, which `get_market_breadth` already grades
  `POSSIBLE` on its own derived `measured > 0` floor.
- **AC 3's "the exact shape of §15's example claim" is struck.** §15's
  example needs a `semiconductorMedian` **no tool in this product
  produces** and whose quantity Story 5.6's own Gate 1 refused by name;
  its `semiconductorBreadth: 82%` is a **percentage**, which §9's
  2026-10-07 amendment refuses; and the claim itself is **74 characters
  against `CLAIM_CEILING = 72`**, measured. AC 3 also omitted a third
  settled-ness this product ships — `STEP_FAILED`.
- **AC 4 was unsatisfiable with today's types.**
  `UnevidencedFinding.confidence` is the **string literal** `"UNKNOWN"`
  and `EvidencedFinding.evidence` is a non-empty tuple, so a
  `POSSIBLE` synthesis was neither arm. Decision 3 above is what makes it
  satisfiable; the derivation is now named in the criterion.
- **AC 6 was two measurements wearing one criterion.** Its own wording
  prices "a new nightly or per-request read on `market_bars`", and the
  shipped read touches `market_bars` **zero times**. Split into the
  press-path figure and the per-batch producer figure, the second stated
  as a **comparison rather than an absolute**, on Story 7.6's AC 7's
  precedent.

## What the user can see when this story lands

A seventh row appears on the security page's `Investigate` checklist —
breadth within the subject's own **industry group**, so for `NVDA` a count
over the twenty securities in `Semiconductors & Semiconductor Equipment`
rather than over technology's seventy-three — and, on the workspace, an
eighth claim synthesizing the other seven into this product's own stated
exit criterion: a sentence naming how broad the move is and where it is
concentrated, with the two findings it rests on one keypress away.

**What a reader still cannot do, and it is worth stating before the work
starts:** see that sentence on any machine a gate runs on. CI has zero
bars, so the price step refuses for ever; this developer's store is 71
sessions behind with no provider, so it lands in the identical state.
**`SUPPORTED` on the synthesis is structurally unreachable on every gated
machine, permanently** — only the deployment or a freshly-backfilled local
store can draw the composed claim.

## Acceptance criteria

**Corrected at Gate 1 on 2026-12-23** — four of the seven. The original
wording of each corrected one is quoted in the Gate-1 record above, with
the measurement that falsified it.

1. A new analytical tool, **`get_industry_breadth`**, measures breadth
   within the subject's own **GICS industry group** and reaches the wire
   as a seventh step on both `/securities/:symbol`'s checklist and
   `/investigations/:id`. `get_` because it reads what the one producer
   already computed, on `get_market_breadth`'s own stated rule.
2. **(corrected)** The tool answers honestly in every state and never
   fabricates a figure:
   - ~~an industry with **too few members to count honestly** is a
     `refused` outcome — reachable for real at this grain (2-, 4- and
     4-member groups), with the floor **derived rather than chosen**~~ —
     **STRUCK 2026-12-27 at Task 8.6.2's own Gate, and this is the EIGHTH
     falsified premise in this story — the second in a criterion I had
     already corrected once.** There is nothing to derive a floor from:
     **breadth is a complete count of a group, not a sample estimate**, so
     no standard error grows as the group shrinks. `1 up, 1 down, 0 flat
of 2 measured` is exactly as true as the same sentence over two
     hundred, and the **denominator is stated**, which is precisely why
     §9's own amendment ships counts rather than percentages — a
     percentage hides its denominator and a count cannot. Story 5.3's
     `n ≥ 2500` and the volume baseline's relative-standard-error floor
     are both floors on **estimators**; this is a census. A chosen integer
     here would have been the one unargued threshold in the epic;
   - a subject with **no industry at all — FIFTEEN securities, not four,
     and the word `no-sector` is wrong for eleven of them** — is
     `inapplicable`, not a refusal: _the question does not arise_ is a
     permanent fact and must not collapse onto _not enough evidence_.
     **Corrected 2026-12-23 by Task 8.6.1's shaping pass**, which counted
     it rather than reading this criterion: `industry` is `null` for the
     eleven **sector SPDRs** as well as the four index ETFs, and `XLK`
     carries `sector: "technology"` while carrying `industry: null`. So
     the arm is keyed on `industryOf.get(symbol) === undefined` — never on
     a proxy list, which would send `XLK` down the _too-few-members_ path
     over a group of zero — and it needs a **new word**: `no-sector` would
     claim a security has no sector when it demonstrably has one, which is
     Task 3.4.9's _two true halves, one contradiction_ met again. See the
     amendment below;
   - an industry **nothing was heard from** inside the observation window
     is an `ok` whose counts are all zero over a **stated denominator**,
     graded `POSSIBLE` on `get_market_breadth`'s own derived
     `measured > 0` floor — never a refusal. **This is the answer every
     gated machine meets, permanently.**
3. **(corrected TWICE — see the note below)** A synthesis finding appears
   once the price finding and the industry-breadth finding have both
   **settled — answered, refused, or failed** — stating **the relation
   between them and no figure at all**: it names what was compared and in
   which direction, carries **no digit**, **no verdict adjective** and no
   percentage, and stays well inside `CLAIM_CEILING`. §15's example is
   reconciled to what ships under AC 7 rather than matched; the clause
   requiring its exact shape is **struck**, because that example cites a
   figure no tool here produces and is itself 74 characters against the
   then-ceiling of 72.

   > **Corrected a second time on 2026-12-27, and the first correction was
   > mine.** At Gate 1 I replaced this criterion's unproducible clause with
   > _"counts with a stated population"_ — carrying `breadthClaim`'s own
   > register across without asking whether a **claim about claims** should
   > carry figures at all. In the same session I wrote a guard into Task
   > 8.6.3 requiring the minted claim to **contain no digit**. Both are
   > mine and they cannot both hold.
   >
   > **Settled: no figure.** `PRODUCT_SPEC.md` §15's own claim line is
   > already figure-free — _"The decline is broader than NVDA but
   > concentrated in semiconductor stocks"_ carries no numbers, and its
   > three figures sit in the `evidence:` list beneath it. Restating the
   > subject's move, the breadth counts and the market's move would put
   > all three a **second** time on a screen that already draws them a
   > hundred pixels below, where two copies read at different instants can
   > disagree — ADR 0029's _one fact has one home_, and this repository's
   > most-repeated defect class. A reader reaches the figures by AC 5's
   > navigation, which is what that criterion is for.
   >
   > **And no verdict word either.** The exit criterion's own _broader_ and
   > _concentrated_ are verdict adjectives `finding-claim.ts`' register
   > forbids, and **neither has a derived threshold** — §9's amendment and
   > Story 5.6's own refusals mean this product cannot say how broad is
   > broad. Deriving one is a nightly baseline pass of its own, and Gate 1
   > already refused the nightly shape on invariant 4. So the claim states
   > **what was compared and in which direction**, and this epic's exit
   > criterion is met **in substance while diverging from its own two
   > adjectives** — to be presented plainly at Gate 2, as Epic 7's close
   > did for its three divergences, rather than smoothed over.

4. **(corrected)** The synthesis finding carries a real `ConfidenceMark`
   derived as a **stated total function** of its sources' own levels,
   written down beside the type and never a judgement: both `SUPPORTED` →
   `SUPPORTED`; one settled with a figure → `POSSIBLE`; both refused →
   `UNKNOWN`. It is **never stronger than its weakest input** — a
   conjunction is no better evidenced than its weakest conjunct, and
   `CONFIRMED` has no producer until Epic 9. The card is drawn in every
   one of those states, per §5.3's rule that "not enough evidence" is a
   first-class, successful outcome. **Suppression remains correct for
   `inapplicable` alone**, where `toFinding` returns `undefined` and no
   `FINDING_CREATED` is emitted.
5. The synthesis finding's source findings are reachable **by pointer and
   by keyboard** from the block itself — navigable, not merely stated in
   prose — built on Story 8.4's existing roving model rather than a new
   affordance.
6. **(split)** **6a** — the seven-step press path is measured with the
   kept instrument, per-step `durationMs` read **on every press** rather
   than once from the final rows, on a local store and against the
   deployed tier, every channel proved by its own plant. **6b** — the
   per-batch cost at the one producer is stated as a **comparison rather
   than an absolute** (the same arm with and without the accessor,
   interleaved, one calibrator in its own loop), and Epic 14's `/` backend
   clause is evaluated **in writing** whether or not it fires. Neither
   figure is a `market_bars` read: the shipped accessor performs none.
7. `PRODUCT_SPEC.md` §17's tool list and §15's own example are reconciled
   with what actually ships, in the same change — **and §20 and §11 with
   them**, both of which carry the percentage §9's own 2026-10-07
   amendment refused and to which that correction was never propagated.

## Design work

**The canvas is unreachable and that is established rather than a
conclusion to reach** — `DesignSync get_project` returns HTTP 403
(_"Claude Design now lives in Claude, so tools like Claude Code can't reach
standalone projects"_), re-verified on 2026-12-23. ADR 0026's 2026-12-18
amendment records it, and the Product Owner's own call at Story 8.4's Gate
1 was not to block on migrating it. The chain's effective head is
`VISUAL-LANGUAGE.md` → `tokens.css` → the shipped components.

**Settled at Gate 1 — the treatment is the one idiom this design language
holds in reserve.** `tokens.css` says of `--rule-strong` that it marks
_structure_: "the edge under the application chrome, the underline beneath
a table's head, the 2px bar under the current tab, **the left edge of a
callout**" — and that it "is the idiom that most says 'instrument' rather
than 'admin panel'". Verified by grep across the whole frontend: the token
is spent eight ways, every one of them an underline or a control edge, and
**`border-left` with `--rule-strong` has no consumer anywhere in this
product.** That is the synthesis block: a 2px structural left edge, zero
hue, pre-sanctioned by the token's own comment.

**Placement: first in the `Findings` panel body, above the `<ul>`** — on
`AbnormalMove`'s own shipped precedent, whose header states the rule
("the FIRST band of the region, above the three it summarises, so the
region reads summary-then-evidence"). It is **a block, not a row**: it
sits outside the roving group, which is what lets it be first without
reopening Story 8.4's keyboard model, Story 8.5's chart pairing or Story
8.3's header. Not its own `Panel` and not a `Region` — ADR 0039 would make
it a third tab stop, and a summary and its parts in two boxes is the
relationship undrawn.

**Fixed arity is how the room is reserved**, on `.ledgerRoom`'s mechanism:
three slots held in every state whether or not any of them draws, because
this block is the first thing in the panel and everything below it —
including seven rows a reader is watching fill — moves when it changes
height. The hierarchy is four legible steps of **weight, size and ink**
and no colour at all: no ground (`.running` animates through
`--surface-sunken`, so a running row would momentarily match it), no
border box, no amber, no crimson, no icon, no motion.

## Out of scope

- Any filing-based or macro evidence (§16's remaining undeclared `kind`
  members) — Epic 9's and later.
- Widening the synthesis pattern to any finding pair beyond price/breadth
  — this story ships the one sentence the exit criterion names, not a
  general synthesis framework.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

---

## The close — 2026-12-28

Accepted by the Product Owner. Six tasks, seven PRs (#780, #782, #783, #784,
#785, #786, #787) plus the Gate-1 record (#779).

### The verdict table

| AC  | Verdict                | What settles it                                                                                                                       |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Met**                | `get_industry_breadth` at position 5; **7** `toRunnableTool(` sites; both surfaces proved in a real browser; zero `market_bars` reads |
| 2   | **Met**                | Three refusal arms, each with a producer and each reachable                                                                           |
| 3   | **Met in part**        | Every mechanical clause holds and is break-verified; `"or failed"` not built, recorded with four reasons                              |
| 4   | **Met as a judgement** | The 4×4 total record matches the enumeration cell for cell; the criterion's own two halves disagree at `(SUPPORTED, UNKNOWN)`         |
| 5   | **Met**                | Two real buttons; focus asserted onto the `<li>`; URL unchanged; the roving stop genuinely moved                                      |
| 6a  | **Met in part**        | Four arms, 72/72 presses; only press 1 of the cold arm is genuinely cold                                                              |
| 6b  | **Met**                | A comparison taken twice with nothing subtracted; Epic 14's clause evaluated and unfired, in writing                                  |
| 7   | **Met**                | Four dated amendments, and the reconciliation made **mechanical** beyond what the criterion asked                                     |

### The exit criterion, stated as it actually landed

`EPIC.md` asks for _"The move is broader than NVDA but concentrated within
semiconductors."_ What shipped is **both mechanisms the criterion needed** — a
sub-sector breadth figure and a finding composed from findings — **and a real
claim built from them**. Three divergences, and the third is the one nobody
named until the acceptance pass:

1. _broader_ and _concentrated_ are **verdict words with no derived
   threshold**, and this story deliberately ships no verdict word (AC 3).
2. _"broader than NVDA"_ is **implicit**: the claim names the industry group
   and the subject's own move, and leaves the comparison to the reader.
3. **_"concentrated within semiconductors"_ is never composed at all.**
   That half is a contrast between **the industry and the wider market**, and
   `MARKET_BREADTH` is **not a source** of the synthesis finding. The shipped
   sentence cannot distinguish _the whole market rose and semis with it_ from
   _semis rose while the market did not_ — a reader must infer it from two
   adjacent rows.

**Owner of (3):** the first story that composes a claim from more than two
findings. Recorded in `docs/GAPS.md` rather than repaired here, because
widening the source set is a change to `SYNTHESIS_CONFIDENCE`'s arity and to
the composed claim's own ceiling, not a copy change.

### What no machine and no person has seen

`with`, `against` and `neither` are **structurally unreachable on every gated
machine, permanently** — only `unmeasured` ever draws, because the price step
needs a live feed CI does not have. Nobody has seen any of this on a
deployment, or at 1× on a real screen: `LIVE-REHEARSAL.md` row 8.6 is
unwatched. The composed block's own paint cost is unmeasured.
