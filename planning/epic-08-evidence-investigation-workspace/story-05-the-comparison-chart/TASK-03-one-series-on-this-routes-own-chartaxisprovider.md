# Task 8.5.3 — One series, on this route's own `ChartAxisProvider`

**Status:** Complete — 2026-12-22
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.2

**The finding:** a comparison is normalised against each series' first
**close**, deliberately not against the first bar's `open` the price plot's own
reference rule takes — that datum exists so the picture agrees with a stated
figure, and this one exists so two lines **leave zero together**, which is the
only anchor a comparison has.

## Objective

The region built in 8.5.2 draws a chart for the first time — the
single-series case, which is both the simplest chart this story builds
and the one that proves the route's own `ChartAxisProvider` is real and
isolated before any N-series complexity arrives.

## What the user can see when this lands

Selecting a `PRICE_MOVE` or `PRICE_OBSERVATION` finding draws the
subject alone, normalised to percent change, zero-anchored, on this
route's own chart — the first real picture this region has ever shown.

## Work

- Render this route's own `<ChartAxis>` wrapper around the comparison
  region — confirmed at Gate 1 to be isolated by construction (a second
  React context instance, nothing module-level to collide with); this
  task proves that rather than re-deciding it.
- A new pure geometry function, `comparisonFrame(time, height, series[])`
  in `chart-geometry.ts` (or a sibling module if that file's size
  argues for one), reusing `timeFrame`/`placeBars`/the scale helpers
  `priceFrame` already uses, but never `DirectionalArea` — that is an
  explicitly single-series wash with no meaning for N series, per Gate
  1's own finding. For this task, N is 1.
- Fetch the subject's own bars via `useBarSeries`, normalised to
  percent change from the window's own first close (confirm the exact
  basis against `VISUAL-LANGUAGE.md`'s reserved spec).
- AC 5's mechanical guard: a `pnpm invariants` entry (with its own
  `pnpm break`) asserting this route's own component tree constructs
  its own `ChartAxis` and does not import any axis state from
  `/securities/:symbol`'s own chart modules — "scoped to this route"
  proved by a check rather than only a browser assertion.
- A real investigation on the dev pair, probed and photographed,
  confirming the single series draws correctly at all four widths.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the new
   geometry function and the region's single-series rendering.
2. The new `pnpm invariants` entry holds, and its `pnpm break` proves
   it red on the defect it exists to catch.
3. `pnpm probe` output is quoted verbatim for the real single-series
   case at all four widths.
4. `pnpm typecheck` passes.

## What was done

### The geometry: `comparisonFrame`, beside `priceFrame` rather than inside it

`chart-geometry.ts` gained `comparisonFrame(time, height, series[])` — `n`
series as percent change on one zero-anchored value axis — reusing `timeFrame`,
`placeBars`, `linearScale`, `scaleSlot`/`scaleValue`, `valueTicks` and the
private `linePath`, and reusing **none** of `DirectionalArea`.

Four decisions in it are load-bearing.

**The basis is each series' own first CLOSE, and that is not the datum a few
hundred lines above it.** `directionalArea` sits its rule at the first bar's
`open` with a long recorded argument: `series-facts.ts` computes the stated
figure as `(lastClose − firstOpen) / firstOpen`, and the picture and the figure
have to be the same fact. This surface states no such figure, and what it owes
instead is that two series **start together** — normalised against each line's
own first close, every series leaves zero at the same pixel and the vertical gap
at any x is the divergence since, which is Story 5.1's _the gap rather than
three lengths to subtract by eye_. Against the first open each line would start
at its own first bar's intraday change: a different number per security and an
anchor that is not shared. The task brief's own wording (_percent change from
the window's own first close_) was confirmed rather than re-decided, and the
difference from the neighbouring datum is written into both docblocks so the
next reader meets it rather than assuming one is a copy of the other.

**It is placed first and normalised second.** The basis is _the first bar that
reached the picture_ rather than the first bar in the array: `placeBars` drops a
bar the axis has no slot for (a security listed mid-window, a bar outside the
requested range), and normalising against one of those would anchor a visible
line at an invisible price.

**The domain is anchored at zero rather than taken from the data.** A window in
which every series fell for the whole of it still draws its zero rule, at the
top of the plot — a domain from the extremes alone would push the datum off the
frame exactly when a reader most needs it, and the picture would be `n` lines
with no stated relationship to anything. Held by a test that fabricates a
strictly-falling series off the recorded fixture and asserts the rule is still
inside the box.

**`valueTicks` is relabelled, never re-implemented.** The
1/2/5-times-a-power-of-ten step is the piece `CHARTING.md` §1 called _the one
genuinely fiddly piece_ and declined a library for; what differs here is the
label, so the values come from that function and the strings from
`formatChangePercent` — this product's one spelling of a signed percentage. The
step floor (`MIN_TICK_STEP`, a hundredth) and `PERCENT_DISPLAY_DECIMALS` (two)
agree by arithmetic, so two gridlines cannot carry the same label; a test
asserts the labels are distinct and that every one of them is a signed
percentage rather than a price.

`linePath` was **widened** rather than duplicated — it takes two coordinates
instead of a `ChartPoint`, because the comparison plot has no bar to hand over
at the point the string is built. A `ChartPoint[]` still satisfies it, so the
price plot's call is unchanged.

### The component: `ComparisonChart`, a renderer of a value

`components/PriceChart/ComparisonChart.tsx` + its module + its stories. It draws
the legend, the uncovered ground, the gridlines, the session seams, the zero
rule, the coverage edges, `n` paths, the time axis, the percent gutter and
`ChartVacancy`. It takes `series` and `requested` and **fetches nothing** —
`PriceChart`'s own boundary, and the reason Task 8.5.4 can add a second read
without touching the renderer.

- **The wash is gone structurally**, not by omission: `ComparisonPlot` has no
  field for one. `VISUAL-LANGUAGE.md`'s reserved spec says the comparison
  displaces it, and a type with an optional wash is a type in which it can be
  drawn under two series.
- **The zero rule takes `--chart-reference` and `2 4`** — the price plot's own
  reference ink and rhythm, because it is the same kind of mark. Story 8.5's
  design work allocates the two NEW rhythms (`10 4`, `1 4`) to comparator
  series; a fourth rhythm here would spend a channel on a distinction that does
  not exist.
- **It runs the full frame where the price plot's reference rule stops at the
  coverage edge**, which is `CHARTING.md` §14's rule applied rather than broken:
  that rule is a fact about bars, this one is a fact about the axis.
- **`ChartVacancy` is reused rather than reworded.** `PROVENANCE.md`'s table
  puts _why is there no picture_ at the per-empty-plot grain with exactly one
  surface, and a second sentence invented here would be that rule broken in the
  direction hardest to notice. `stored="unknown"` is passed explicitly: this
  route reads no universe, so it cannot say whether the store holds nothing for
  this security or nothing in this window.
- **The legend is `aria-hidden`** for the value gutter's stated reason — it is a
  label on a picture, and read aloud in document order it is a bare ticker
  immediately before a paragraph that says the same thing in a sentence.

### The accessible sentence, which is the half this chart genuinely owes

`comparison-alternative.ts`. The comparison's second channel is **stroke
pattern**, and a stroke pattern is not in a DOM, an axe pass or a screenshot —
Story 8.5's design work names that as a real accessibility gap this story owes a
fix for. One static, visually-hidden paragraph inside the picture's own place in
reading order names how many series are drawn, which is the subject, how each is
drawn, where each finishes and what the value axis measures. It is **not** a
live region: this page has one, `useInvestigationReplay`'s, and it stays
single-writer.

It is deliberately distinct from the region's own `COMPARISON_STRUCTURE`, which
says the **mechanism** (_this picture follows the timeline's focus_). Two
paragraphs, two subjects, and a route test asserts the structural one is not
duplicated when the chart arrives.

### The wiring, and the one sentence that was narrowed rather than deleted

`ComparisonSubject` in `InvestigationRun.tsx` reads the subject's bars through
`useBarSeries` and renders **this route's own `<ChartAxis>`** around the chart.
The window is `DEFAULT_WINDOW_SESSIONS` — the five sessions `time-window.ts`
already holds for three surfaces and now a fourth — taken rather than chosen,
because the ticker beside this panel's title opens `/securities/:symbol`, whose
chart draws that window: two pictures of _recently_ that disagreed one click
apart would be the product disagreeing with itself. There is **no control and no
`?sessions=` read**; a URL parameter a reader cannot see or change is a feature
with no way in.

It is a component rather than a hook call in the region so that the request is
made only while a chart is drawn; the cost is a remount when a reader's focus
crosses between a chartable claim and one of the four that are not, which
`series-cache.ts` answers from memory in the first commit.

`COMPARISON_NOT_DRAWN_YET`'s reversal trigger — _the first commit that draws a
series in this region_ — **fired halfway, and the constant stays**.
`PRICE_OBSERVATION` and `PRICE_MOVE` now reach a real chart; `RELATIVE_MOVE` and
`RETURN_CORRELATION` still reach the sentence, because nothing fetches a
comparator's bars yet and a chart of the subject alone **labelled as a
comparison** is a fully-formed picture of the wrong claim. The trigger is
re-worded to _the first commit that draws a **comparator** series_, which is
Task 8.5.4's.

Which kinds draw a chart is `isSingleSeriesFindingType` in `packages/shared`,
**derived** from the two records that already answer _which kinds have no chart_
and _which kinds name a comparator_ rather than spelled as a pair of names at
the call site — so a seventh claim kind falls out of the `satisfies` rather than
needing somebody to remember. A shared test asserts the three answers
**partition** the vocabulary exactly: a kind in none of them draws nothing with
nothing said, and a kind in two draws a chart under a sentence saying it cannot.

### AC 5's mechanical guard: `one-chart-axis-per-route`, and two breaks

`pnpm invariants` holds **107** (was 106). Four clauses:

1. `chart-axis-context.ts` still declares `createContext<ChartAxisValue | null>`
   — the anchor, so the other three cannot pass vacuously about a mechanism that
   has gone.
2. Every shipped `<ChartAxis ` is inside `apps/frontend/src/routes/`, and there
   are at least two of them (stories and tests excluded, because
   `BarSeriesPanel`'s own render one on purpose).
3. `InvestigationRun.tsx` is among them — named, because a route that drew a
   comparison chart and rendered no provider of its own would be reaching for
   somebody else's, which is the criterion failing in the exact direction it was
   written against.
4. No file under `routes/` imports `chart-axis-context.js`, and that file
   declares no module-level `let` — the escape hatch Gate 1 confirmed absent,
   kept absent.

**Clause 4 keyed on the words first, and this check's own first run caught it**:
`InvestigationRun.tsx`'s docblock _names_ `chart-axis-context.ts` while
explaining why it does not reach it, and the run reported that prose as a
defect. An import must spell the emitted filename (`nodenext`'s rule) and prose
names the source file, so the specifier's `.js` is what tells a reference from a
reach.

**Two breaks, because two different authors write the two defects**
(`scripts/breaks.mjs`): `a-chart-axis-lifted-above-the-routes` plants the
provider in `App.tsx`, and `a-route-reaching-the-axis-context` plants a direct
`useChartAxis` import in the route. Both go red on `one-chart-axis-per-route`
and the tree is restored byte-identical.

**And the check was confirmed to pass WRONGLY first**, by hand, with a plant
that is the real repair rather than a token — `<ChartAxis view={{ state:
"loading" }}>` wrapped around `<Routes>` in `App.tsx`, with its import, which is
what somebody making two routes agree about a window actually writes:

```
=== typecheck with the lift planted ===
$ tsc -b                                     (clean, no output)
=== the two suites that touch a chart ===
 Test Files  1 passed (1)   Tests  45 passed (45)      (InvestigationRun)
 Test Files  4 passed (4)   Tests  36 passed (36)      (App)
=== and the invariant, with the same plant in place ===
  ✗ one-chart-axis-per-route
    1 site(s) break the one-axis-per-route rule:
      apps/frontend/src/App.tsx  renders <ChartAxis> outside a route
```

So the defect typechecks, passes every test that could see it, and is caught by
exactly one thing. What it would break is visible only to a person with both
screens open: two plots of different widths reporting into one `price` slot, so
the shared width is whichever route rendered last.

### Two other checks went red on this change, and both were right

**`one-home-for-the-change-from-a-close`, clause three.** The normalisation
divides by a local called `basis`, and a percentage whose denominator is a close
is what `changeFromClose` exists to be. It is exempt on the same reasoning
`five-minute-return.ts` already is, and the exemption is **written down rather
than dodged by renaming the local**: both operands are closes out of one fetched
series on one tape, no stored session close is read anywhere in the module, and
`changeFromClose` cannot express the figure — its whole body is _which session's
close is the basis_, and a first-bar-to-every-bar normalisation inside one
window has no session basis to choose. The shape half still binds: the exemption
lapses the moment this module reads anything from the closes side.

**`one-comparator-for-the-order-of-a-move`.** It flagged
`change: values[values.length - 1]?.percent ?? null` — the words _change_ and
_percent_ either side of a `-`. Not a real ordering, and the repair is the one
the line wanted anyway: bind the last point before the object literal. A line a
reader has to parse twice to be sure of is a line worth splitting.

### A real layout defect, found by `pnpm probe` and by nothing else

The legend's first draft took `line-height: 1`, copied from the tick labels. The
probe reported, at **every** width:

```
  chart                1019×325  @33,59  grid 963 56  rows 19 281 25 0  ⚠ scrolls 325/326 (+1)
  legend                1019×11  @33,59  ⚠ scrolls 11/12 (+1)
  entry                   56×11  @33,59  flex 0 1 auto  ⚠ scrolls 11/12 (+1)
```

An 11px line box is tighter than this face's own content area at 11px, so the
row's `scrollHeight` exceeded its `clientHeight` by a pixel and carried the
chart's whole box with it — inside a `scrollable` `Panel`, which is exactly the
shape Task 5.4.1 found a shipped region scrolling its own placeholder sentence
in. The tick labels get away with `1` because they are absolutely positioned and
clip nothing. `--line-height-micro` fixes it; after the change the legend and
the entry report no overflow at all.

The remaining `chart … ⚠ scrolls 330/331 (+1)` is **pre-existing and not this
task's** — measured on the shipped security page in the same session:

```
pnpm probe /securities/NVDA --within Price --widths 1440
  chart                 889×306  @41,468  flex 0 1 auto  grid 833 56  rows 281 25 0  ⚠ scrolls 306/307 (+1)
```

Same `+1`, same structure, on a region `CLAUDE.md` records as one of _0 of 8 on
`/securities` at every pair_ — nothing has `overflow: auto` at that level, so
nothing clips and nothing scrolls.

## Gates

All run from the repository root on 2026-12-22, against the real dev pair
(backend, frontend, Storybook and a real PostgreSQL) where a server was needed.

```
pnpm --filter @marketpulse/frontend typecheck   → $ tsc -b   (clean, no output)

pnpm --filter @marketpulse/frontend test chart-geometry
   Test Files  1 passed (1)
        Tests  51 passed (51)      (7 of them new — `-t "comparison plot"`
                                    reports 7 passed | 44 skipped)

pnpm --filter @marketpulse/frontend test comparison-alternative
   Test Files  1 passed (1)
        Tests  5 passed (5)        (all new)

pnpm --filter @marketpulse/frontend test InvestigationRun
   Test Files  1 passed (1)
        Tests  45 passed (45)      (4 of them new)

pnpm --filter @marketpulse/shared test comparison-absence
   Test Files  1 passed (1)
        Tests  11 passed (11)      (2 of them new)

pnpm test
   packages/shared   42 files   847 passed
   apps/backend      85 files  1601 passed
   apps/frontend    123 files  2462 passed

pnpm invariants
   107 invariants hold.            (106 before this task)

pnpm break a-chart-axis-lifted-above-the-routes
   ✓ apps/frontend/src/App.tsx broken → red → restored byte-identical.
     matched: one-chart-axis-per-route

pnpm break a-route-reaching-the-axis-context
   ✓ apps/frontend/src/routes/InvestigationRun.tsx broken → red → restored
     byte-identical.
     matched: one-chart-axis-per-route

pnpm stories   → 54 components, 54 stories files.
pnpm links     → 723 documents, 2146 cross-file links, 39 anchor links, 0 broken.

pnpm verify    → exit 0, end to end (build → lint → format:check → stories →
                 env:check → links → invariants → coverage:check → test →
                 test:scripts → test:process).

pnpm e2e investigation
   1 failed, 1 skipped, 39 passed (1.1m)

pnpm e2e investigation-workspace.spec.ts investigation-timeline-keyboard.spec.ts
   12 passed (14.5s)               (the two specs that assert this route's
                                    regions and its keyboard model, run alone)
```

**The one e2e failure is contention, told apart from a regression by the
documented protocol rather than by assertion.** It is
`overview-investigations-live.spec.ts` — `/`'s `Current investigations` region,
a surface this task does not touch — and its own assertion message names the
cause: _something started at least five newer investigations between the release
and this read_. This session seeded real runs by hand (`POST /investigations`)
into the one in-process store `pnpm e2e` shares, which is the same condition.
Re-run alone on a settled machine:

```
pnpm e2e overview-investigations-live.spec.ts
   ✓ a run started while / is open reaches the region with no navigation (980ms)
   ✓ the poll carries a running row to its terminal state, and then stops (34.0s)
   2 passed (35.5s)
```

The `Unhandled Errors` block was read on every run above and is absent.

### `pnpm probe`, verbatim — and what it can and cannot reach

**The chart itself, with a real series, from the workshop** (recorded bodies,
which is the only place a drawn series exists outside a deployment):

```
pnpm probe --story market-comparisonchart--subject

=== 1440 × 900   document scrollHeight 900
  chart                1019×330  @33,59  grid 963 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                1019×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto

=== 1024 × 900   document scrollHeight 900
  chart                 992×330  @33,59  grid 936 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                 992×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto

=== 768 × 800   document scrollHeight 800
  chart                 736×330  @33,59  grid 680 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                 736×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto

=== 390 × 780   document scrollHeight 780
  chart.compact         358×270  @33,59  grid 312 46  rows 24 221 25 0  ⚠ scrolls 270/271 (+1)
  legend                 358×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
```

Looked at rather than only measured: the 1440 screenshot is one solid line
leaving the dashed zero rule at the window's first close, with signed percentage
labels down the gutter (`0.00%` through `+2.00%` in half-point steps), the
session seams crossing it, and a legend reading `— NVDA` above.

**The region on the real route, with nothing selected** — every first paint:

```
pnpm probe /investigations/d5f5c6ab-dc50-45bb-8aba-29ce841c0924 --within Comparison

=== 1440 × 900   document scrollHeight 900
  header                 545×47  @870,188  flex 0 1 auto
  headings                87×22  @886,200  flex 0 1 auto
  body                   545×68  @870,235  flex 1 1 auto

=== 1024 × 900   document scrollHeight 900
  header                 974×47  @25,620  flex 0 1 auto
  headings                87×22  @41,632  flex 0 1 auto
  body                   974×68  @25,667  flex 1 1 auto

=== 768 × 800   document scrollHeight 866
  header                 718×47  @25,620  flex 0 1 auto
  headings                87×22  @41,632  flex 0 1 auto
  body                   718×68  @25,667  flex 1 1 auto

=== 390 × 780   document scrollHeight 1091
  header                 340×47  @25,805  flex 0 1 auto
  headings                87×22  @41,817  flex 0 1 auto
  body                   340×68  @25,852  flex 1 1 auto
```

**`pnpm probe` cannot press a key, and this region's whole selection model is
keyboard focus** — so a throwaway Playwright instrument drove the real route,
focused the real `PRICE_MOVE` row of a real six-step run, and reported the same
boxes. Run, recorded, deleted; its whole output:

```
=== 1440 × 900
  chart              513×270  @886,251  scrolls 270/271
  plot               467×221  @886,275
  paths              0
  gutter labels      0
  legend             ["NVDA"]
  spoken             null
  vacancy            "No bars stored for this window."
  absence sentence   null

=== 1024 × 900
  chart              942×330  @41,683  scrolls 330/331
  plot               886×281  @41,707
  paths              0
  gutter labels      0
  legend             ["NVDA"]
  spoken             null
  vacancy            "No bars stored for this window."
  absence sentence   null

=== 768 × 800
  chart              686×330  @41,683  scrolls 330/331
  plot               630×281  @41,707
  paths              0
  gutter labels      0
  legend             ["NVDA"]
  spoken             null
  vacancy            "No bars stored for this window."
  absence sentence   null

=== 390 × 780
  chart              308×270  @41,868  scrolls 270/271
  plot               262×221  @41,892
  paths              0
  gutter labels      0
  legend             ["NVDA"]
  spoken             null
  vacancy            "No bars stored for this window."
  absence sentence   null
```

No page errors at any width. Four things in it are worth keeping:

- **The chart replaces the sentence rather than joining it** — `absence
sentence` is `null` at every width, which is the assertion the route test
  makes and this confirms on a real run.
- **The density keys on the REGION, not the viewport.** At 1440 the second
  column is 513px, below `chart-density.ts`'s 600px boundary, so the chart is
  `compact` (270px) at the widest viewport and full height (330px) at 1024 and
  768, where the columns have collapsed and the panel runs the page's width.
  That is `CHARTING.md` §2's rule behaving correctly on a layout no chart in
  this product had been in before.
- **`paths 0` and `vacancy "No bars stored for this window."` are correct, not a
  defect.** This developer's store is **70 sessions behind** with no provider
  configured (`/diagnostics/freshness` reports `newestSession 2026-09-11`
  against `lastCompletedSession 2026-12-21`), so the five-session window is an
  honest `empty` — exactly as `/securities/NVDA`'s own price chart is on this
  machine.
- **`spoken null` is the same fact one layer along.** The accessible sentence is
  built from the frame's own drawn series, so with no bars there is nothing to
  describe and `comparisonAlternative` answers `null` rather than describing an
  empty picture. It has therefore **never been rendered on a real route**, only
  in the workshop and at the unit level.

## What no machine and no person has seen

**No drawn series has ever reached this region on a real route**, and that is a
property of the three stores rather than of the code. CI's holds 516 securities
and **zero bars**, so the comparison chart draws a frame and a vacancy sentence
there for ever; this developer's store is 70 sessions behind with no provider,
so any window inside the last seventy sessions is answered `empty` on it too.
The only machine that can draw one of these lines is a real deployment, and
nobody has opened `/investigations/:id` on one. The geometry is verified against
**recorded** bodies at the one level that can see a coordinate, and the picture
is photographed in the workshop over those same bodies — neither is a
deployment.

**No real screen reader has heard the sentence this chart owes.** It is the
content half of a repair Story 8.5's design work names for a channel — stroke
pattern — that has no textual equivalent anywhere on this page, and it is proved
at the unit level and by nothing else. `docs/GAPS.md`'s standing screen-reader
section is where that belongs, and its cadence question is live here: the
sentence is re-rendered on every arrow press that moves between two chartable
claims, in a paragraph that is deliberately **not** a live region precisely so
it is not spoken at that rate.

**No performance figure exists for this chart.** Story 8.5's AC 7 — no routine
frame over 50ms, including under a held arrow key and at the 9,750-bar cap — is
Task 8.5.5's, and nothing here measures it. What is known is the shape of the
cost: a focus move between a chartable claim and a non-chartable one unmounts
and remounts the chart, which re-asks for the series and is answered from
`series-cache.ts` in the first commit.

## For a stakeholder

The investigation page's `Comparison` panel now **draws a picture**. Stand on a
step whose claim is about the security's own price — `Measure move`, or
`Measure price anomaly` — and the panel shows that security's recent path as a
percentage: a single line leaving a dashed zero rule at the window's first
close, with signed percentage labels down the right-hand side and the session
boundaries marked across it. Move to a step whose claim no chart can show —
market breadth, a volume rate, a refused comparison — and the picture goes and
the sentence saying why comes back. There is still no second thing to press: the
step you are on is the selection.

It is the subject **alone** for now. A claim that compares the security against
its sector benchmark, or against a security it moves with, still says so in
words — drawing the subject by itself under a heading that says _comparison_
would be a convincing picture of the wrong thing, and the second line arrives in
the next task.

**On this machine and on the build machines the picture is an honest empty
frame**, because neither has recent price history: the axis, the session marks
and the legend all draw, with a sentence in the middle saying no bars are stored
for that window — the same thing the security page's own chart says here. A
deployment has the history; nobody has looked at one yet.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
