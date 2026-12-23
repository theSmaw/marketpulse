# Task 8.6.1 — The industry-breadth tally and the seventh step

**Status:** In progress — 2026-12-23
**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** nothing

## Objective

Make the seventh step real, end to end, before anything is built on top of
it. The pipeline has counted breadth over all 501 equities since Story
7.2; nothing has ever counted over a group **inside** them, which is the
figure `PRODUCT_SPEC.md` §11 and §20 both sketch and neither has ever had
a producer for.

If this is skipped or deferred, the synthesis in Task 8.6.3 has only one
real input and the story's own exit criterion cannot be composed.

## What the user can see when this lands

**A seventh row on the checklist, on both surfaces** —
`Calculate industry breadth` — drawing a real count against a stated
denominator where the data exists, and an honest all-zero count over a
stated denominator where it does not. On `/securities/:symbol` it appears
on press; on `/investigations/:id` it appears in the replayed run.

Read the second half precisely: **on CI and on this developer's store the
count is all zeroes, for ever**, and that is the correct answer rather
than a shortfall. The only machine that can draw a non-zero count is the
deployment, in session.

## Work

**The accessor — a tally out, never entries.**

- `OverviewPass` (`apps/backend/src/market-overview.ts`) gains **one**
  accessor beside `figureOf`, computed **lazily** out of the entries the
  one join already produced — `overviewPassOf` already closes over
  `movers: EligibleMoves`, and `MeasuredMove.entry` carries `symbol`.
- **It takes a membership set and returns a `WireMarketBreadth`.** It does
  **not** expose `entries`: that docblock is explicit that entries stay
  behind the module's door because a `MarketOverviewEntry` carries a
  `BarSource` that must never reach the wire. A tool that cannot see an
  entry structurally cannot grade a security — the same guarantee
  `MarketBreadthReading` gets from declaring no symbol, and the reason
  Story 7.2's AC 5 is held by a shape rather than a convention.
- Memoised for the pass's own lifetime, as `figureOf` is, so two reads of
  one industry in one pass cannot disagree.
- **No second join, no second `asOf`, no second eligibility predicate, no
  `market_bars` read, no migration.** `one-producer-of-the-overview-aggregate`
  forbids a second **call site of `buildMarketOverview`** and says nothing
  about reading the retained pass; `one-writer-of-the-latest-overview-pass`
  counts `recordPass(` write sites and a reader adds none. Verify both
  before assuming it.

**The membership map.**

- `index.ts` gains `industryMembersOf`, built from `UNIVERSE`, mirroring
  `excessReferenceOf`'s shape and placement. `compute-baselines.ts`
  already builds the equivalent `sectorOf` map with the same stated
  reasoning — a curated fact, converged by `pnpm universe`, loaded by
  `deploy.yml` before either half of the code rolls.
- **Industry, not sector** — see the Gate-1 record. NVDA's is
  `Semiconductors & Semiconductor Equipment` (20 members), not
  `technology` (73).

**The tool.**

- `get_industry_breadth`, constructed `(latestOverviewPass.read,
industryMembersOf)` on `createMarketBreadthTool`'s exact shape.
- `get_` rather than `calculate_`, on `TOOL_NAMES`' own stated rule: it
  reads the answer the one producer already computed.
- Description: `Calculate industry breadth` (26 characters, against a
  joint-longest shipped 32). The verb need not match the prefix —
  `get_market_breadth` already draws `Calculate market breadth`.
- **`Input` carries the subject's ticker** — unlike `get_market_breadth`,
  which carries none, because the population here is scoped _by_ the
  subject. The output type must still declare no symbol, no score, no
  rank and no band, held by a `@ts-expect-error` the way
  `tool-market-breadth.test.ts` holds its own.

**The vocabularies — each of these is a compile error until written.**

- `TOOL_NAMES` gains the seventh name.
- `FINDING_TYPES` gains `INDUSTRY_BREADTH` — mirroring `MARKET_BREADTH`
  one word over, the same quantity over a narrower population.
- `FINDING_TYPE_FOR_TOOL` gains its entry (`satisfies Record<ToolName,
FindingType>` makes this mandatory).
- `FINDING_SUBJECTS` gains its noun.
- **`COMPARISON_NO_CHART_REASONS` gains a NON-`undefined` reason.** This
  is the trap: the record is `satisfies Record<FindingType, string |
undefined>`, so `undefined` **compiles**, after which
  `isSingleSeriesFindingType` answers `true` and Story 8.5's `Comparison`
  region draws **the subject's own price line captioned as a claim about
  an industry** — a false impression ADR 0029 forbids, with nothing
  failing. The honest reason is the same as `MARKET_BREADTH`'s: there is
  no subject security to draw.

**The regression sweep — in this task, not discovered in CI.**

`INVESTIGATION_STEP_COUNT` moves 6 → 7, and it has **three** copies, one
of which no invariant can see:

- `apps/frontend/src/investigations/investigation-checklist-state.ts` —
  the constant, the seeding loop, and a comment asserting the agreement.
- `scripts/investigation-instrument.mjs` — `const STEP_COUNT = 6`, a third
  copy `the-checklist-seeds-one-row-per-tool` does not reach.
- `scripts/check-invariants.mjs` — that invariant **will go red mid-change**,
  correctly, the moment the backend array grows before the frontend
  constant does.

Then: the unit and component sites (`investigation-checklist-state.test.ts`,
`use-investigation.test.ts`, `use-investigation-replay.test.ts`,
`InvestigationRun.test.tsx` — including the roving list's clamp at
`INVESTIGATION_STEP_COUNT - 1`); the four browser specs
(`security-investigate.spec.ts`'s `STEPS` array, asserted for **membership
and order**, which owes a seventh sentence; `investigation-workspace`,
`investigation-evidence` and `investigation-timeline-keyboard`, each with
their own `STEP_COUNT = 6`, and one of which asserts a **keyboard
position** rather than a count); and
`overview-investigation-highlight.spec.ts`'s **hard-coded `toHaveCount(6)`**,
which a grep for the constant misses entirely.

**Grep `e2e/`, never `e2e/specs/`** — `specs-deployed/` holds its own
copies and has gone red after a merge three times for exactly this.

Storybook's six-row stories and `InvestigationChecklist.module.css`'s
`six since Task 7.2.7` docblock also move; `pnpm stories` enforces that a
story file exists and nothing enforces that comment.

**The break this task consumes, and must re-point.**

`pnpm break a-seventh-tool-the-checklist-never-paints` exists for exactly
this defect. Adding a seventh tool **makes its plant the real state**, so
the check becomes unprovable unless the break is re-pointed to an
**eighth** in the same change. When performing it: **keep the found line
and append the defect beside it**, or `every-break-can-still-land` goes
red about the break while the guard goes red on a different clause of its
own — two reds and nothing whatever established.

## Boundaries

- **No claim wording and no refusal taxonomy** — Task 8.6.2's, in full.
  This task may ship the step drawing a claim built by the crudest honest
  means; 8.6.2 owns what it says in every state.
- **No synthesis of any kind** — Tasks 8.6.3 and 8.6.4.
- **No nightly table, no migration.** Refused at Gate 1 on invariant 4.
- **No cost measurement** — Task 8.6.5 owns both halves of AC 6.

## Done when

1. `get_industry_breadth` is a member of `TOOL_NAMES`, wired into
   `investigationTools`, and `the-analytical-tool-registry-is-one-class`
   is green.
2. A press on `/securities/:symbol` paints **seven** rows, and the
   seventh completes, with its outcome reaching the wire.
3. `/investigations/:id` replays a seven-step run and draws seven rows.
4. The accessor is proved to perform **zero** reads of `market_bars` and
   to add **zero** call sites of `buildMarketOverview` or `recordPass(`.
5. On a store with no provider the seventh step answers `ok` with every
   count zero over a stated denominator — never a refusal, never
   `nothing-observed`.
6. The industry count for a real subject is **provably a subset** of the
   same pass's market count, asserted on the producer rather than
   inferred from the wire.
7. `pnpm verify` is green, including `the-checklist-seeds-one-row-per-tool`
   at seven, and the re-pointed break goes red for the right reason — an
   assertion failure with other tests still collecting.
8. The four browser specs and the hard-coded `toHaveCount(6)` are updated
   and `pnpm e2e` is green against a **freshly restarted** backend.

## Settled by this task's own shaping pass — 2026-12-23

A read-only pass verified the Gate-1 mechanism against the code before any
of it was written and **falsified a fifth premise** — `STORY.md`'s own
amendment of today carries it, along with three smaller corrections. Five
decisions were routed back; all five are answered here.

**1. The accessor's home — the arithmetic goes in `market-breadth.ts`, and
the guard is WIDENED rather than relaxed.** `industryBreadth(eligible,
members)` is a new export beside `marketBreadth`, reusing that module's
private `tally` and the pass's own `qualifier`; `overviewPassOf` delegates
in one line. Then
`breadth-is-counted-over-the-equities-alone` gains a **per-name home map**
so `industryBreadth` is guarded too, with `market-overview.ts` permitted
for that name alone, plus its own break. **Admitting `market-overview.ts`
to the shared allowlist is refused** — it contradicts that check's own
stated reasoning and reopens the market-wide count to a second site. A new
name that no check can see is the defect shape this repository records
most often; strengthening a guard is cheap and reversible, weakening one
is neither.

**2. The memo is keyed on the industry NAME, not the `Set`'s identity.**
Identity-keying mirrors `figureOf` literally and is correct only while
every caller presents the same `Set` instance — a caller constructing one
inline would miss the memo silently, with a correct answer and no reuse.
The name is self-documenting and survives that. `industryBreadthOf` takes
the name and the set together.

**3. The denominator is `members.size`, not a third `tracked` argument.**
One fewer argument and it cannot disagree with the filter — and the
membership map is built through `equityTickers()`'s own positive
predicates (`kind === "equity"` **and** `status === "active"`), so the set
is already the right population rather than being narrowed afterwards.
**`EligibleMoves.tracked` is never spread** — it is the 501, and a spread
publishes `0 of 501 measured` for a twenty-member group.

**4. The seventh tool sits BESIDE `get_market_breadth`, not at the end —
and `investigation-timeline-keyboard.spec.ts` needs a real fix rather than
a constant bump.** Two populations of one quantity read as siblings when
they are adjacent, which is what tells a reader on a seven-row list what
the difference between the two rows is. The consequence: that spec's
`STEP_COUNT - 2` no longer points at the row that transitions **last** —
its own comment records that arithmetic as a planted defect it caught
once, and this edit re-introduces it. **Key the spec on the final array
member by construction** rather than on arithmetic over the count, so it
cannot drift again the next time a tool is inserted rather than appended.

**5. This task ships NO thinness refusal — and it does ship the
`inapplicable` arm, with one new word.** The thinness refusal needs a
`TOOL_REFUSALS` member that does not exist and Task 8.6.2 owns the
taxonomy in full; a group under any floor answers like any other here.
But the tool cannot ship without an `inapplicable` word, and **no existing
one is honest**: `TOOL_INAPPLICABILITIES` holds `no-sector`,
`is-benchmark` and `is-the-market-proxy`, and `XLK` carries
`sector: "technology"` **with** `industry: null`, so `no-sector` would
claim a security has no sector when it demonstrably has one. **This task
adds `no-industry`** — `no-sector`'s exact sibling, keyed on the null, one
detection rule covering all fifteen landmarks with no kind-based branch
and no ticker list. `ToolRefusalsAndInapplicabilitiesAreDisjoint` keeps
holding.

### Decision 4, sharpened by reading the spec — the arithmetic is ALREADY one row short

Positions confirmed from `investigationTools` on 2026-12-23: `0` snapshot,
`1` price percentile, `2` volume ratio, `3` compare-securities, `4` market
breadth, `5` rolling correlation.

`investigation-timeline-keyboard.spec.ts` presses `ArrowDown` `STEP_COUNT - 2`
times from row 0 — **4 presses, landing on position 4, market breadth** —
under a comment that says _"Stand on the row that will transition LAST."_
The row that transitions last is **position 5**, the correlation step: the
only one that reads a database, at a deployed p50 of 1,329.6 ms against
every other step's microseconds. So either that comment is loose or the
arithmetic is off by one, and **the implementer must establish which and
record it** rather than correct it silently — it is a pre-existing finding
either way, and this repository's rule is that a figure which has moved
looks exactly like one that was mis-recorded.

**What makes it this task's problem rather than a note:** inserting
industry breadth at position 5 makes `STEP_COUNT - 2` (now 5) land on
**the new step** — a `Map` lookup that completes almost instantly, so the
row has already transitioned by the time focus arrives and
`toHaveAttribute("data-step", "running")` is satisfied on arrival. That is
**exactly** the defect the comment records planting and catching. A
constant bump would re-introduce it, green.

The fix is to key on **the final array member by construction** — the row
that is last because it is last, not because of arithmetic over a count —
so the next author who inserts rather than appends cannot reopen it.

### Boundary amended

The `inapplicable` word and arm move **into** this task from 8.6.2, for
the reason above: a tool cannot ship an outcome it has no vocabulary for.
8.6.2 still owns the **thinness refusal**, the claim grammar and the
ceiling, in full.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
