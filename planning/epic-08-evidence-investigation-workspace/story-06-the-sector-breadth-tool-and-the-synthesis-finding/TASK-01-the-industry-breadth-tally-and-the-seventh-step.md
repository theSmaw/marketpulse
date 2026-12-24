# Task 8.6.1 — The industry-breadth tally and the seventh step

**Status:** Complete — 2026-12-24 — the seventh step is real on both
surfaces, and **three separate positions in this codebase turned out to be
arithmetic over a count that moved**: the timeline spec's `STEP_COUNT - 2`
(already one row short of its own comment before this task touched it), a
Storybook row labelled `index === 4`, and the review's own finding that
the first draft would have introduced the repository's **only** value-import
module cycle
and drew a real non-zero count (`18 up, 2 down, 0 flat of 20 measured` beside
the market-wide `334 up, 165 down, 2 flat of 501 measured`, same pass, same
session); `investigation-timeline-keyboard.spec.ts`'s `STEP_COUNT - 2` was
**already one row short of its own comment** and is now read off the DOM.

**Superseded header:** In progress — 2026-12-23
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

## What was done

**The arithmetic — `industryBreadth(eligible, members)` in
`apps/backend/src/market-breadth.ts`.** A new export beside `marketBreadth`,
reusing that module's private `tally` and the pass's own `MoveQualifier`,
filtering `eligible.moves` by the membership set. **The denominator is
`members.size`** — `EligibleMoves.tracked` is never spread.

**The accessor — `OverviewPass.industryBreadthOf(industry, members)`.**
`figureOf`'s sibling, computed lazily off `inputs.movers`, memoised on the
industry's **name** (a second `Set` instance with the same name returns the
identical object — asserted). `overviewPassOf` delegates in **one line**;
`market-overview.ts` names neither `marketBreadth(` nor `eligibleMoves(`.
The value import of `industryBreadth` creates a real ES-module cycle with
`market-breadth.ts`'s import of `lastCloseOf` — safe and documented in a
comment: both sides are hoisted `export function` declarations called lazily,
and nothing runs at module scope.

**The membership map — `industryMemberships()` in `universe.ts`.** Built
through `trackedSecurities()` + `kind === "equity"` (`equityTickers()`'s own
two positive predicates), skipping `industry === null`. A security's set is
**shared** with every other member of its group, which is what makes the pass's
name-keyed memo hit for two subjects in one industry. `index.ts` holds
`const industryMembersOf = industryMemberships();` beside `excessReferenceOf`,
reached through a lambda.

**The tool — `apps/backend/src/tool-industry-breadth.ts`.** `get_industry_breadth`,
description `Calculate industry breadth`, `Input` carries the subject's ticker
(the subject **scopes** the population) and the `Output` declares no symbol, no
score, no rank, no band — held by four `@ts-expect-error`s. Three answers:
`not-tracked` (through the one shared home), `inapplicable: no-industry`, and
`refused: no-aggregate-yet`; otherwise `ok`. **No thinness refusal** — 8.6.2's.
**Inserted at position 5**, beside `get_market_breadth`, correlation to 6.

**The vocabularies.** `TOOL_NAMES` + `get_industry_breadth`; `FINDING_TYPES` +
`INDUSTRY_BREADTH`; `FINDING_TYPE_FOR_TOOL`; `FINDING_SUBJECTS` +
`"Industry breadth"`; `TOOL_INAPPLICABILITIES` + `no-industry` with
`TOOL_INAPPLICABILITY_CLAIMS["no-industry"] = "no industry group to count
over"`; `COMPARISON_NO_CHART_REASONS` with a **non-`undefined`** reason; and
the sixth site the Gate-1 record did not list, `COMPARATOR_STROKES`, with
`undefined` — the one case where that is right.

**The guard, widened rather than relaxed.**
`breadth-is-counted-over-the-equities-alone`'s corpus clause now carries a
**per-name home map**: `eligibleMoves` and `marketBreadth` keep two homes,
`industryBreadth` gets three (`market-overview.ts` added **for that name
alone**). The alternation regex is built from the map's own keys, so a name
added to the map is a name the walk counts. `market-overview.ts` was **not**
admitted to the shared allowlist, and that is proved below rather than stated.

**The regression sweep.** `INVESTIGATION_STEP_COUNT` 6 → 7 and its docblock;
`scripts/investigation-instrument.mjs`'s third copy; four browser specs'
`STEP_COUNT`; `security-investigate.spec.ts`'s `STEPS` array (a seventh
sentence, in order); `overview-investigation-highlight.spec.ts`'s **two**
hard-coded literals; eleven unit/component expectations re-derived from the
constant rather than re-typed; the stories' seventh row; the CSS docblock.

## What was found

**1. `investigation-timeline-keyboard.spec.ts`'s arithmetic was ALREADY one
row short of its own comment — a pre-existing finding, not a consequence of
this change.** `scripted-agent-provider.ts` runs `investigationTools` strictly
in array order (`for (const [index, tool] of tools.entries())`, one `await` per
step), so in the furnished paced replay the row that transitions **last** is the
**final array member** — position 5 of six, not position 4. `STEP_COUNT - 2`
landed on **4**, the second-to-last, under a comment reading _"Stand on the row
that will transition LAST."_ The test still worked, because at
`FRAME_GAP_MS = 150` over ~33 frames a reader stands on either of the last two
rows for seconds; what was false was the stated reason, not the outcome.
**Recorded rather than silently corrected**, per the brief. The repair keys on
**the last `li[data-step-key]` read off the DOM** (`lastStepKey`) with a bounded
`arrowDownTo` walk, so an inserted tool cannot reopen it: in the timeline view
the queued group sorts after everything that has run and keeps queue order
(`orderRows`), so the last DOM row **is** the final array member whether or not
any step has started.

**2. A SEVENTH premise of this story is false, and it is this task file's
own.** The task file says _"Adding a seventh tool makes
[`a-seventh-tool-the-checklist-never-paints`'s] plant the real state, so the
check becomes unprovable unless the break is re-pointed to an eighth in the
same change."_ It does not. The plant **appends** a `toRunnableTool(` to
whatever the array holds, so with seven real tools it makes **eight against a
seeded seven** — still red, for exactly the same reason. Verified by running
it: `✓ apps/backend/src/index.ts broken → red → restored byte-identical.
matched: the-checklist-seeds-one-row-per-tool`. The break was **not** renamed
(a break name is an address `every-break-can-still-land` and three documents
resolve through); its `proves` text now records this so the next reader does
not repeat the prediction.

**3. A second hard-coded `6` that no scoped run would have reached.**
`overview-investigation-highlight.spec.ts` held `toHaveCount(6)` at line 605
_and_ `expect(rowsBefore).toHaveLength(6)` at line 594. The task file names the
first; the second was found only by the **full** `pnpm e2e`, and its error
message is where this task's best figure came from (finding 4). Both are now
`STEP_COUNT`, named once at the top of that file precisely because a literal is
what a grep for the constant misses.

**4. The best figure this task produced came out of a failing test.** On this
developer's populated store the two rows read:

```
Calculate market breadth    SUPPORTED  334 up, 165 down, 2 flat of 501 measured on 2026-09-11
Calculate industry breadth  SUPPORTED   18 up,   2 down, 0 flat of  20 measured on 2026-09-11
```

One pass, one `EligibleMoves`, one session — a visible subset over a visibly
different denominator. On the running backend's own wire, same run:
`{"basis": "session", ..., "measured": 0, "tracked": 501, ...}` for the market
row and `{"industry": "Semiconductors & Semiconductor Equipment", ...,
"tracked": 20, ...}` for the group row. **`tracked: 20` against `tracked: 501`
is Done-when 6 as a reader meets it.**

**5. Routed to Task 8.6.2 rather than fixed here: where nothing is measured,
the two breadth rows draw BYTE-IDENTICAL claims.** On a store with no
observations both read `0 up, 0 down, 0 flat of 0 measured on 2026-12-23`, and
the only thing distinguishing them is the step sentence above. That is an
honest consequence of this task's boundary (the claim **wording** is 8.6.2's in
full) and of the borrowed `breadthClaim` grammar — the group's own name travels
on the wire outcome and on `Evidence.rawData`
(`market-overview-pass:industry-breadth:<group>`), where 8.6.2's grammar can
read it. **Named here so it is not discovered as a defect.**

**6. Contention told apart from regression, by the documented protocol.** A
full `pnpm e2e` begun at load 3.66 ended with the machine at 15.39 and three
failures — `overview-degraded-grid` at 768, `overview-market-topology-live-mark`,
and `investigation-workspace`'s known `CONNECTION_LOST` strict-mode violation
(`CLAUDE.md`'s fourth characterised flake). Re-run scoped on a settled machine
(load 3.97), all four of those specs passed: `24 passed (2.0m)`. The one
genuinely broken test among them — `overview-investigation-highlight:563` — was
the literal in finding 3 and was repaired, not re-run until green.

## Gates

Verbatim.

**`pnpm invariants`, mid-change, before `INVESTIGATION_STEP_COUNT` moved** —
the red the task file predicted, read rather than avoided:

```
  ✗ the-checklist-seeds-one-row-per-tool
    The checklist seeds 6 row(s) (`INVESTIGATION_STEP_COUNT` in
    `apps/frontend/src/investigations/investigation-checklist-state.ts`) while the
    pipeline runs 7 tool(s) (`investigationTools` in `apps/backend/src/index.ts`).
1 of 107 invariants failed.
```

**`pnpm break an-industry-breadth-count-in-a-tool-file`** (new):

```
✓ apps/backend/src/tool-industry-breadth.ts broken → red → restored byte-identical.
  matched: site(s) outside the producer count the market's breadth
```

**Red for the RIGHT reason**, performed by hand to read which clause fired:

```
  ✗ breadth-is-counted-over-the-equities-alone
    1 site(s) outside the producer count the market's breadth:
      apps/backend/src/tool-industry-breadth.ts offset 1770 — `industryBreadth(`
1 of 107 invariants failed.
```

One site, naming the **new** function, with the other 106 invariants still
collecting — not a parse error and not the market-wide clause.

**And the complementary plant — the defect somebody else will write — proving
the exemption is NAME-scoped rather than file-scoped.** `void
marketBreadth(inputs.movers);` added inside `overviewPassOf`:

```
      apps/backend/src/market-overview.ts offset 5393 — `marketBreadth(`
1 of 107 invariants failed.
```

Restored; `107 invariants hold.`

**`pnpm break a-seventh-tool-the-checklist-never-paints`** and
**`pnpm break a-breadth-count-in-a-tool-file`** — both still land (finding 2):

```
✓ apps/backend/src/index.ts broken → red → restored byte-identical.
  matched: the-checklist-seeds-one-row-per-tool
✓ apps/backend/src/tool-market-breadth.ts broken → red → restored byte-identical.
  matched: site(s) outside the producer count the market's breadth
```

**Looked at the page before running any suite**, against this developer's own
restarted backend — `pnpm probe /securities/NVDA --widths 390 --within
"Abnormal-move indicators"` (clean), then a press driven by hand at 1440×900
and 390×780:

```
--- 1440x900  rows=7 panel=983.5 firstRow=49.5
--- 390x780   rows=7 panel=1095.5 firstRow=65.5
    completed | Calculate market breadth    ... POSSIBLE 0 up, 0 down, 0 flat of 0 measured on 2026-12-23
    completed | Calculate industry breadth  ... POSSIBLE 0 up, 0 down, 0 flat of 0 measured on 2026-12-23
```

`/investigations/:id` replayed the same run with **7** rows, and focusing the
new row drew the non-`undefined` comparison sentence — the trap closed:

```
focused key: 5
comparison: No chart represents this claim — industry breadth counts one
industry group's members and has no subject security to draw.
```

**`pnpm e2e`** — full, against a freshly restarted backend
(`{"investigations":[],"total":0}`, uptime 35 s). First run under load:
`3 failed, 17 skipped, 370 passed (8.9m)`. After the finding-3 repair, the four
specs involved, re-run scoped on a settled machine: **`24 passed (2.0m)`**.

**`pnpm verify`** — whole, green:

```
107 invariants hold.
packages/shared test:       Tests  847 passed (847)
apps/backend test:          Tests  1619 passed (1619)
apps/frontend test:         Tests  2483 passed (2483)
apps/backend test:process:  Tests  64 passed (64)
ℹ tests 21  ℹ fail 0           (test:scripts)
```

**No `Unhandled Errors` block in any run**, which is read rather than inferred
from the exit code.

**`pnpm test:database` was NOT run, and that is stated rather than skipped
silently.** The accessor performs **zero** `market_bars` reads — it is a filter
and a tally over entries the one join already produced — this task adds no
migration, no schema change and no query, and `industryMemberships()` reads the
checked-in curated file rather than the store. Nothing in the change can move a
database test.

## For a stakeholder

Pressing `Investigate` on a security now runs **seven** steps rather than six.
The new one answers _how broad is this move inside the security's own industry
group_ — for `NVDA`, a count over the twenty securities in
`Semiconductors & Semiconductor Equipment` rather than over technology's
seventy-three, which is the figure this epic's exit criterion is written
around. It appears on the security page and on the investigation workspace,
and the figure it reports is provably a slice of the market-wide count on the
row directly above it: both are read off one pass over one market at one
instant, so the two can never contradict each other.

It costs nothing to compute — no new database read, no new network call, no
new nightly job. A security with no industry group at all (the fifteen funds)
says plainly that the question does not arise, in a new word minted for the
purpose because the existing one would have claimed those funds have no
_sector_, which eleven of them demonstrably do.

**What is honestly not finished.** The sentence the row draws is the shared
breadth grammar and does not yet name the group — Task 8.6.2 owns the wording,
and until then two rows on a quiet store read identically. And on CI, and on
any machine without a live feed, the count is all zeroes over a stated
denominator for ever; the real figure above (`18 up, 2 down, 0 flat of 20`) was
seen on one developer's populated store and has never been seen on a
deployment.

## After independent review — 2026-12-24

A second developer reviewed the commit without having written it, and
re-derived every figure rather than quoting the implementation record.
**Verdict: sound** — the tally correct, the guard proved not to leak
against eight synthetic cases, the `inapplicable` arm keyed on the right
thing, the keyboard walk bounded and unable to pass on arrival. Three
things came back, and the first changed the design.

**1. The first draft would have introduced the repository's ONLY
value-import module cycle, and it is now removed rather than
documented.** `market-overview.ts` imported `industryBreadth` as a value
while `market-breadth.ts` imported `lastCloseOf` back. Verified by running
a detector on the commit and on its parent: one cycle after, **`no
value-import cycles`** before, across all three source trees. And it would
have passed **purely by absence of a rule** — `eslint-plugin-import` is not
installed, there is no `import/no-cycle`, and `CLAUDE.md` says nothing
about cycles, so nothing would have noticed the next one, which might not
have been benign.

Repaired by **injecting the function**: `overviewPassOf(inputs,
countIndustry)`, passed from `index.ts`, which is already a permitted home.
That is this repository's own established idiom at this exact seam
(`closesAsOf`, `sectorLadderStep`, `excessReferenceOf` are all injected
callbacks into the same function) — and it is **strictly better than the
comment it replaces**, because it also removes the per-name carve-out
entirely. `breadth-is-counted-over-the-equities-alone` keeps one home set
for all three names, so its own comment — _"`market-overview.ts` is
deliberately **NOT** exempt"_ — is literally true again rather than
true-with-an-exception. Before the repair, the one file whose guard
comment said it had no exemption was the one file that had one.

**2. A dated measurement had been edited, and is restored.** Task 7.5.2's
record (`POST` at 24.9 ms against a cancel answered at 28.3 ms) had been
reworded from `with all six steps already` to `with all six steps of the
day already`. `CLAUDE.md`: _amend live claims, leave historical ones_ —
correcting one destroys the record. Restored verbatim, with the
pipeline's growth noted parenthetically instead.

**3. The assertions were swept completely and the prose explaining them
was not.** Roughly forty live comments still stated a count of six —
including, worst of all, the **kept** instrument
`scripts/investigation-instrument.mjs`, whose own legend read `(the
SIX-step figure)` three lines from `STEP_COUNT = 7`; two that stated wrong
**figures** rather than stale words (`twelve stops`, now fourteen); and
three files where this task had moved the number and left the sentences.
Forty-one amended, nineteen left standing as dated records, and a third
category left untouched on purpose — the tree is full of unrelated sixes
(six chart states, six volume refusals, six `/` regions, six topology
treatment groups), where a blind substitution would have done more damage
than the staleness.

**And one defect the review found that was not prose at all.**
`InvestigationChecklist.stories.tsx`' `oneStepFailed` labelled its tail
rows `index === 4 ? "Calculate market breadth" : "Calculate return
correlation"`, so with the seventh tool at position 5 the **sixth and
seventh rows both drew `Calculate return correlation`** — a Storybook
surface naming a tool the pipeline does not run at that row, asserted by
nothing and read by nobody but a person, which is exactly who stories are
for. Replaced with a named `TAIL_ROWS` entry per row.

**The pattern worth carrying forward: three separate positions in this
codebase turned out to be arithmetic over a count that moved** — the
timeline spec's `STEP_COUNT - 2`, this story's `index === 4`, and (in a
different register) the breadth tally's home. Each was green. Each was
read by a person before it was caught. The roving list, the mover rows and
the topology walk already key on identity rather than an index for this
exact reason; these three had not caught up.

### Gates, after the review's three fixes

- `pnpm verify` **green, whole**: `107 invariants hold.` · shared 847 ·
  backend 1619 · frontend 2483 · scripts 21 (`fail 0`) · process 64 ·
  `exit=0`. **No `Unhandled Errors` block in any suite.**
- `pnpm lint` clean — after one round red on **my own** story fix
  (`tail === undefined ? {} : tail`, which
  `@typescript-eslint/prefer-nullish-coalescing` correctly refuses), caught
  by running the gate rather than by reading the change.
- The four touched browser specs, **at one worker** (this epic's known
  flakes are 5.6% at four workers and 0% at one), on a freshly restarted
  backend with an empty store: **21 passed (43.3s)**, including _replays its
  seven claims_ and _exactly one checklist of seven rows_ — which is also
  what proved the running backend was current rather than stale.
- The new claim string added to the story is **70 characters against
  `CLAIM_CEILING = 72`**, checked rather than assumed, since that bound is
  live in this story.

### The full browser suite: 6 failed, and all six are CONTENTION

Reported with the figures rather than as a verdict, because a contended
run and a regression produce the same output.

```
pnpm e2e  (whole)   6 failed · 18 skipped · 366 passed (12.1m)
  investigation-workspace.spec.ts:308              a stream that stops mid-run
  overview-degraded-grid.spec.ts:1726  @1440       nine surfaces, every state
  overview-degraded-grid.spec.ts:1726  @390        nine surfaces, every state
  overview-market-topology-burst-absorption.spec.ts:299   BAND FILTER arm
  overview-market-topology-live-mark.spec.ts:70    one decaying graph-level mark
  security-price-chart.spec.ts:930                 the volume plot says what it is
```

**The run began at load average 41.79 and took 12.1 minutes against the
same suite's 8.9 minutes earlier the same day** — `CLAUDE.md`'s own _the
suite is its own plant_, with the load read **before** the run rather than
during it.

Re-run scoped at **one worker** (this epic's flakes are 5.6% at four
workers and **0% at one**): **all six pass**, each confirmed by name
rather than inferred from a total — `30 passed (4.8m)` across five specs,
then `18 passed (3.4m)` across the four non-chart ones, which also covered
the degraded grid at **1024 and 768** as well as the failing 390.

Three conditions of the documented protocol hold:

1. **The diff touches none of the five non-investigation subjects** — the
   overview grid, topology bursts, the live mark and the price chart's
   volume alternative are all surfaces this task does not change.
2. **The one in-scope failure passed at one worker twenty minutes before
   the full run** — `investigation-workspace.spec.ts:308` was green in the
   touched-spec pass, on the same checkout.
3. **All six pass clean scoped**, and notably the re-run machine was
   **still at load 29.33** — not settled — which points at worker
   concurrency rather than load alone.

**What is NOT discharged here**: `docs/GAPS.md` carries running occurrence
counts for several of these specs, and this run is a new occurrence for at
least the live-mark, degraded-grid and burst-absorption entries. Those
counts are **not** incremented by this task — **Task 8.6.5 owns the
`docs/GAPS.md` sweep** and is where they belong, with the figures above to
quote. Leaving them stale is the exact failure this story has already
found twice, so it is routed rather than skipped.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
