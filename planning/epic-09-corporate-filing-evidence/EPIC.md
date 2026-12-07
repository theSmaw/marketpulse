# Epic 9 — Corporate Filing Evidence

**Status:** Not started
**Sequence:** 9 of 15 — follows Epic 8 (Evidence & Investigation Workspace)
**Spec references:** PRODUCT_SPEC.md §7.2 (SEC EDGAR), §16 (evidence)

## Goal

Add primary-source company information to investigations.

## Outcome

MarketPulse can identify whether relevant SEC filings occurred near a market event.

## Scope

- SEC EDGAR integration
- CIK/security mapping
- Recent-filing retrieval
- Filing metadata
- Filing timeline events
- Selected filing types
- Filing viewer/linking
- Filing evidence records
- Investigation filing-check tool
- Filing-source provenance

## Exit criteria

An investigation can reliably state either:

> A new 8-K was published at 10:31 ET.

or:

> No recent SEC filing was found.

with inspectable primary-source evidence.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2), this epic's FIRST Epic-7 hand-off: a filing tool joining `TOOL_NAMES` forces five things at once, and you are the only producer of `CONFIRMED`

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** Epic 7 built the deterministic investigation
pipeline and explicitly declined `get_recent_filings`, `get_filing_metadata`,
`search_filing` and `extract_filing_fact` to this epic by name
(`PRODUCT_SPEC.md` §17, and Epic 7's own `EPIC.md`). Before this date **nothing
in this file said what adding one of them actually costs** — it is not a new
module beside six existing ones, it is five coupled changes, four of which fail
the build if you forget them and one of which does not.

**1. `TOOL_NAMES` is a closed vocabulary and a seventh member forces a
`FINDING_TYPE_FOR_TOOL` entry.** `packages/shared/src/finding.ts` declares that
map `satisfies Record<ToolName, FindingType>`, so a tool with no declared claim
kind is a **compile error naming itself**. And `finding.test.ts` checks
**totality in both directions** — every `ToolName` has an entry, and every
`FindingType` is reached by one — so you cannot satisfy it by inventing a
`FindingType` nothing mints either. Decide what **question** your filing step
asks before you name the tool: the six existing types are named for the question
asked rather than for the tool that answers it, deliberately, because Epic 10's
model-driven orchestration can ask one question with two tools.

**2. A seventh tool is a seventh checklist row, and the count crosses the
wire.** `INVESTIGATION_STEP_COUNT`
(`apps/frontend/src/investigations/investigation-checklist-state.ts`) is
asserted equal to the number of `toRunnableTool(` calls in
`apps/backend/src/index.ts`' `investigationTools`, by
`pnpm invariants`' `the-checklist-seeds-one-row-per-tool`. The checklist paints
that many rows **in the same frame as the press**, before any response, so a
backend at seven with the frontend at six draws a checklist that grows a row
mid-run. **Related: that panel does not fit its region at 390 or 768 already** —
603 px before any press against a 613 px scroll-padding box at 390×780, with the
Product Owner having withdrawn the fit budget as a target. A seventh row makes
that measurably worse and `docs/GAPS.md` carries the figures.

**3. A refusal or inapplicability word must be spelled exactly as the owning
module spells it, never synonymised.** `TOOL_REFUSALS` and
`TOOL_INAPPLICABILITIES` are two **disjoint** closed vocabularies — _we will not
answer yet_ against _the question does not arise_ — and the disjointness is a
type-level assertion. Each existing member was taken verbatim from the module
that owns the fact (`PERCENTILE_REFUSALS`, `EXCESS_FACTOR_REFUSALS`,
`CORRELATION_REFUSALS`, `FACTOR_ANSWER_STATES`), with a
`X extends ToolRefusal ? true : never` assertion so widening the owning
vocabulary without widening the tool one fails `tsc -b`. **Follow that pattern
for EDGAR's own words**: _no CIK mapping for this security_ and _no filing in
the window_ are different facts with different repairs and must not share one
word, and _this security has no filings because it is an ETF_ is an
**inapplicability** rather than a refusal — no amount of waiting gives a sector
SPDR an 8-K.

**4. Registry membership is what makes it a step at all.**
`the-analytical-tool-registry-is-one-class` asserts that every
`): AnalyticalTool<` factory under `apps/backend/src` is wired into
`investigationTools` through `toRunnableTool(` — so _an `AnalyticalTool` **is** a
pipeline step_, full stop. If what you are building answers a question for the
**orchestrator** rather than painting a row, build it the way
`get_related_securities` is built: not an `AnalyticalTool`, not in `TOOL_NAMES`,
no `FindingType`, no row. That module's own header states the three consequences.

**5. You are the ONLY producer of `CONFIRMED`, and nothing has ever produced
one.** `CONFIDENCE_LEVELS` is `["CONFIRMED", "SUPPORTED", "POSSIBLE",
"UNKNOWN"]`, ordered strongest first. The other three are a **stated function of
a reading's own counted evidence** (`refused` → `UNKNOWN`; `ok` below the tool's
sufficiency floor → `POSSIBLE`; above it → `SUPPORTED`), never a per-tool
judgement. `CONFIRMED` was shipped in the vocabulary with **no producer
anywhere**, reserved by name for _a finding corroborated against a primary
source_ — which is this epic's whole subject. Two things follow: the word was
shipped early precisely so you widen no union, and **`ConfidenceMark` already
draws it** (`.confirmed`, a double-weight solid rule) so you add no treatment
either. What you owe is the **rule** — what corroboration by a filing actually
means, stated as a function of counted evidence like the other three, rather
than as a tool's opinion. An `inapplicable` outcome produces **no finding at
all**, so do not reach for a fourth word for _no filing found_: `No recent SEC
filing was found.` is this epic's own exit criterion and it is a `SUPPORTED`
claim about an absence, not an absent claim.

## Handed here by Story 5.6's close — 2026-10-29: ADR 0045's test was restated, and it is the one you apply to a filing-day move

**ADR 0045 names this epic as meeting its test**, and the test's wording changed
on 2026-10-21 — so take it from the amendment rather than the original decision.

**The original wording refused a figure this product ships everywhere.** It
offered _a ratio **within** one tape_ (permitted) against _a level **across**
tapes_ (refused), and named _a percentage change_ as the first. But
`changeFromClose` has an **`iex` numerator and a `sip` denominator** (ADR 0038
decision 4), so it is a **ratio across tapes** — in neither category, and
literally refused by a rule nobody intended to refuse it.

**The restated test is EXTENSIVE versus INTENSIVE**: does the quantity scale with
how much of the market the tape saw? **Extensive** — a volume, a share count, a
trade count, a traded value — is refused across tapes, because the share **is**
the quantity. **Intensive** — a price, a return, a percentage change, a rank —
is permitted, because no venue-share factor multiplies it.

**For this epic that means a filing-day RETURN is permitted** — it is intensive,
and ADR 0045 says so by name. **A filing-day VOLUME is not**, and the measured
reason is that IEX's share runs **3.54% to 15.19%** across six securities,
**inversely with liquidity**, so a cross-tape volume comparison is wrong by a
factor between **12 and 45** depending on which security a reader opened. There
is no single multiplier to apply, which is why the ADR refuses rather than
corrects.

## Handed here by Task 5.7.5 — 2026-10-29, at Epic 5's close: the band below the baseline is YOURS, Epic 5's anomaly lane was moved OUT of it, and here is why

**Written here rather than linked, because the two documents that carry this
decision are not documents this epic reads.** They are
`planning/epic-01-application-foundation/story-04-ui-component-library-and-styling-conventions/VISUAL-LANGUAGE.md`
(_Room reserved for what arrives later_, and its 2026-10-13 amendment) and Epic
5's Story 5.6 `STORY.md`. Nothing about either story's close crosses into this
file, and before 2026-10-29 `grep -n "lane"` on it returned nothing at all.

**1. The 14 px band below the plot's baseline and above the time-axis labels is
yours, and it is already a token.** `--chart-filing-lane: 14px` is declared in
`apps/frontend/src/styles/tokens.css:776` and spent today as `margin-top` on the
axis-label row of **both** plots —
`apps/frontend/src/components/PriceChart/PriceChart.module.css:149` and
`VolumeChart.module.css:173`. The labels themselves need about 6 px; the extra
is reserved for your markers. It was made a token on 2026-09-12 for a reason
that still binds: **the volume chart inherits the price chart's axis, and two
plots that disagree about where their labels start cannot be stacked.** Each
plot keeps its own copy of the lane, so a marker can appear under either, and
the token is what stops them diverging.

**2. Epic 5's anomaly lane is NOT in your band. It is a 16 px lane inside the
plot's TOP padding**, at the bar's x, carrying the score as a **number** —
because the amber ramp is a fill behind a _written_ band name and no band name
fits at a bar's width.

**3. It was drawn in your band first, and the correction is the part worth
knowing.** Story 5.1's canvas page put the anomaly lane **below** the plot,
outside it — i.e. in the 14 px you already occupy. That was wrong twice over,
and both reasons are reasons this epic should hold onto: **the space is let**,
and **the plot's top padding is already paid for**, so a lane inside it
**displaces nothing** while anything below the baseline displaces something.
The canvas was corrected to the reserved placement. **So the first filing marker
this epic draws will not land on top of an anomaly mark — but only because that
collision was caught on a canvas rather than on a screen.** If a later story
proposes moving the anomaly lane back down, this is the argument against it.

**4. The one thing that is NOT reserved mechanically, which is a trap with your
name on it.** The anomaly lane is **reserved by prose only**:
`--chart-filing-lane` is a token and **there is no `--chart-anomaly-lane`**
(verified 2026-10-29 — `grep` finds the filing token in `tokens.css` and
`tokens.ts`, and no anomaly-lane token anywhere). The first component that draws
the anomaly lane owes `--chart-anomaly-lane: 16px` in the same change. Until
that lands, **the only record that 16 px of your plot's top padding is spoken
for is a sentence in a document** — and this repository's own lesson is that
reserved space existing only as a number inside one component's stylesheet is
reserved by nobody, and space reserved only in a document is reserved by less.
**If you draw first, do not take the top padding.**

**5. Three constraints travel with Epic 5's lane, and the second is one you
share.** It is derived from the **bars** rather than from the window, so it
**stops at the coverage edge**; its count is bounded by **occasions** rather
than by bars, which is the only reason it is drawable at all at the 9,750-bar
cap, and a mark per bar is refused in advance; and the lane and the security
page's rail share one vocabulary — same four band words, same score out of 100.
**The occasions bound applies to filings for the same reason it applies to
anomalies**: one element per bar at the cap is 9,790 plot elements and
main-thread tasks of 137–254 ms (ADR 0027), and a filing lane that scales with
bars rather than with filings would hit it the same way.
