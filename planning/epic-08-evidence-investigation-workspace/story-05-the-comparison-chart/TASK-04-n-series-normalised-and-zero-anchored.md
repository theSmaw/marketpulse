# Task 8.5.4 — N series, normalised and zero-anchored, with the stroke channel

**Status:** Complete — 2026-12-22
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.1, 8.5.3

**The finding:** Gate 1's own prediction about the stroke channel is **inverted
by measurement** — the `1 4` dotted rhythm it flagged as the one that might
degenerate towards solid at real point density is the one that survives best
(**42.8%** of the plot's x-columns carrying ink, against the solid subject's
91.0%), and `10 4` is the closer of the two (**68.6%**) — and what spends the
difference is not the rhythm at all but `stroke-linecap: round`, which extends
every dash by the stroke width and quietly turns a stated 20% duty cycle into
62.6%.

**Amended at Gate 1 (post-8.5.3), confirmed by the Product Owner on
2026-12-22: the comparator's own series uses the SAME `DEFAULT_WINDOW_SESSIONS`
window the subject's series already uses, not the claim's own longer
measurement span.** Consistent with every other chart this product draws;
the factor ledger beside it already states the real sample size and span
in words, so this chart shows recent price action around the claim rather
than reproducing its statistical window literally.

## Objective

This task builds the comparison case proper — two series on one
track, the subject solid and the comparator dashed or dotted, which is
the whole reason this story exists per its own exit criterion.

## What the user can see when this lands

Selecting a `RELATIVE_MOVE` finding draws the subject and its sector
benchmark on one normalised, zero-anchored track, the comparator
dashed; selecting a `RETURN_CORRELATION` finding draws the correlated
pair, the comparator dotted. A legend above the plot names each
series by ticker with a short specimen of its own stroke.

## Work

- Widen `comparisonFrame` (from 8.5.3) to accept N series (N ≤ 2 for
  this story — a typed ceiling, confirmed at Gate 1: the reserved spec
  names exactly two patterns, dashed and dotted, so a third series has
  nothing left to draw it with. Make a third comparator a compile
  error, not a silently-reused pattern.
- Fetch the comparator's own bars via a second `useBarSeries` call,
  keyed on `comparedWith` (from Task 8.5.1's wire widening).
- The two new dash rhythms, confirmed at Gate 1: `10 4` (dashed,
  `RELATIVE_MOVE`'s comparator) and `1 4` (dotted,
  `RETURN_CORRELATION`'s comparator), both at `--chart-series`'s own
  ink and the same stroke weight as the subject — distinct from the
  plot's three existing chrome rhythms (`3 3` seam, `2 4` reference,
  `6 3` coverage edge).
- The legend: each series named by its ticker in `--font-data`, with a
  short drawn specimen of its own stroke beside it — `ConfidenceMark`'s
  own drawn-stroke-plus-word idiom, reused rather than invented. Fixed
  order: subject first, then the comparator.
- AC 4 (already structurally present via 8.5.2's refusal sentence):
  confirm the chart itself asks the right question before drawing —
  the two series' own windows and coverage must agree per Story 5.1's
  rule, read off the returned `BarSeriesView`s rather than guessed; if
  they disagree, the region (from 8.5.2) shows the refusal sentence
  and no chart, not a chart drawn over mismatched data.
- The volume plot (if one exists on this route at all — confirm
  against `VISUAL-LANGUAGE.md`'s reserved spec whether this story
  draws a volume plot below the comparison, and if so) stays
  single-series always, the subject's own volume only, never the
  comparator's.
- AC 3's greyscale photograph: both dash rhythms, at all four widths,
  confirmed distinguishable in `grayscale(1)` — trivially true since
  there is no colour difference at all between subject and comparator,
  but confirm the DASH PATTERNS themselves remain legible at the
  plot's own point density (flagged at Gate 1 as the real risk: a `1 4`
  dotted rhythm on a steep segment can degenerate toward a solid line
  — probe this specifically, don't assume the pattern survives).
- The static, visually-hidden structural sentence (from Task 8.5.2)
  updated to name both series when two are drawn.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the N-series
   geometry, the legend, and the typed two-comparator ceiling (a third
   comparator must be a compile error, proven by a `@ts-expect-error`
   test mirroring this repo's own branded-type negative-test
   convention).
2. The greyscale photograph is quoted verbatim for both dash rhythms
   at all four widths, including a specific check of dot legibility at
   the plot's own real point density.
3. `pnpm typecheck` passes.
4. `pnpm invariants` is unchanged in count.

## What was done

### The ceiling is a TYPE, and it is two series rather than three

`chart-geometry.ts` gained `ComparisonSeriesList` — a tuple union, not an array:

```ts
export type ComparisonSeriesList =
  | readonly [ComparisonSeriesInput]
  | readonly [ComparisonSeriesInput, ComparatorSeriesInput];
```

A third element matches neither arm, and so does the shape a widening to `n` is
actually written in — a list built by `.map`, which has no length the compiler
knows. Both are proved by a `@ts-expect-error` test declared and never called,
`finding.test.ts`' own convention: the assertion is that `tsc -b` fails on the
line the directive marks, and calling it would only exercise what an untypeable
value does at run time. The directive sits on the **argument** rather than on
the third element, because that is where `tsc` reports a tuple that is too long
— established by the test's own first run reporting `Unused '@ts-expect-error'
directive` rather than by reading.

**Two series, not three, and the story's own two paragraphs disagree about
that.** `STORY.md`'s design work says "a typed ceiling of exactly two
comparators … make a fourth series a compile error," which is three series; its
own AC 1 was corrected at Gate 1 to **two** series (there is no market leg), and
this task's brief says a third series is the compile error. The task file's
reading is the one implemented, and it is the one that follows from the
mechanism: **the two comparator rhythms are keyed on the CLAIM KIND rather than
on position** — `RELATIVE_MOVE` dashed, `RETURN_CORRELATION` dotted — and the
two comparing kinds are never on screen at once, so both patterns are spent at
the _same_ position and a third line has nothing left. A position-keyed
vocabulary would have read as room for three and drawn a correlation claim's
comparator dashed. `COMPARISON_SERIES_LIMIT` narrowed from 3 to 2 with that
reasoning written into it.

### The stroke travels with the series, on the frame

`ComparatorSeriesInput` carries its own `stroke` and `ComparisonSeries` carries
it out again, filled in as `solid` for position one. Three readers take that one
field — the drawn `<path>`'s class, the legend's specimen, and the spoken word
in `comparison-alternative.ts` — which is `symbol`'s own stated reason one field
up: a second list indexed alongside this one is the shape in which the word a
listener is told and the pattern a reader sees come to name different lines.
`comparisonAlternative` previously read the stroke off the **index**, which was
correct while one series was drawn and would have called every comparator
`dashed` the moment two were.

### A real sentence defect, found by reading it back rather than by a check

The accessible sentence ended `…so the dashed rule across the plot is no change
at all`. With a `10 4` comparator in the picture that names **two different
marks in one sentence**, one of which the same sentence has just called `drawn
dashed`. It now says `the horizontal rule`. Same shape as Story 7.4's own close
on the topology, where two de-emphasis treatments shared one verb phrase; the
test for it names the defect rather than the string.

### The two rhythms, and the `butt` caps that are a measurement rather than a tidy-up

`.dashed` is `10 4` and `.dotted` is `1 4`, both `composes: series` from
**earlier in the same file** — the one overlap
`a-compose-never-carries-an-override` allows, and it is load-bearing here
because both rules re-declare `stroke-linecap`, which `.series` declares.

Both take `butt` caps. `.series`' `round` cap extends each dash by half the
stroke width at _each_ end, so at `--chart-series-width` (1.5px) a `1 4` dot
renders 2.5px long inside a 2.5px gap — 50% where the rhythm says 20%. Measured
on the real 1,950-bar pair at 1440, as the share of the plot's 960 x-columns
carrying any of that line's ink, with the solid subject as the control at
**91.0%**:

| rhythm | round caps | butt caps |
| ------ | ---------- | --------- |
| `10 4` | 74.4%      | **68.6%** |
| `1 4`  | 62.6%      | **42.8%** |

**Why the duty cycle is the whole channel at this density, and why Gate 1's
prediction inverted.** A dash array is measured along the path's own arc length.
At the default window's 0.49 px per bar a minute series reverses direction
constantly, so most of that arc length runs _vertically_ and the alternation
happens many times per horizontal pixel — what survives is average ink, not
pattern. That makes the LOW-duty rhythm the robust one, which is the opposite of
the Gate-1 worry that `1 4` would fill in. `10 4` is the one that comes closest
to reading solid, and it is still visibly broken (see the photographs below);
whether 68.6% against 91.0% is enough separation at the route's own default
window is a judgement a person should take, and it is named under _what nobody
has decided_ below.

**Spelled inline rather than as two tokens**, which is the house pattern: all
three rhythms this plot already spends (`3 3`, `2 4`, `6 3`) are literals in
these modules, `tokens.css` carries no dash array at all, and a rhythm is not a
value `ADR 0026`'s chain publishes — the canvas is structurally unreachable
(its own 2026-12-18 amendment), so these come from `VISUAL-LANGUAGE.md`'s
reserved spec and Gate 1.

### The second read, and AC 4 asked of the two answers

`ComparisonPair` in `InvestigationRun.tsx` calls `useBarSeries` twice — the
subject and `comparedWith` — both at `DEFAULT_WINDOW_SESSIONS`, confirmed by the
Product Owner at this task's own Gate 1 against the claim's own longer
measurement span. **Two components rather than one with an optional second
hook**: `useBarSeries` cannot be called conditionally, and always calling it
twice would ask the server for a series nothing draws on two of the four
chartable kinds. The cost is a remount when focus crosses between a comparing
claim and a plain price one, which is the cost the region already pays crossing
to a non-chartable one, answered from `series-cache.ts` in the first commit.

AC 4 is **read off the two returned `BarSeriesView`s** rather than guessed:
`coversTheSameWindow` compares the two answers' `timeframe` and their
`covered` range, and the region blanks to a sentence when they disagree. Three
things it deliberately does not compare, each with its reason in the code: a
missing bar inside the covered stretch (an interior gap is an ordinary property
of a thin security, not an incomparable basis); an answer either side has not
given yet (**`null` on either side is comparable**, or a refusal would flash
between the subject's answer landing and the comparator's, two requests settling
at two instants); and the requested window, which both call sites spell from the
same two constants.

**A real bug, caught before it shipped, in the first draft of that function**:
it compared `covered.start === theirs.start`, and `TimeRange` carries `Date`s —
identity on two `Date`s for the same instant is `false`, so **every real pair
would have been incomparable** and the refusal sentence would have become this
product's ordinary state for a comparison. `getTime()` now, with the failure
written beside it, because it is the direction that looks like a feature
working.

### Three sentences, one of them retired and one of them new

`COMPARISON_NOT_DRAWN_YET` is **gone** — its own reversal trigger (_the first
commit that draws a comparator series in this region_) is this commit, and the
constant, its branch, its export and its two tests went with it. Two things
replace it:

- `NO_SUBJECT_YET`, for the state it was implicitly standing in for — a chart
  applies and the run has not named its security. Unreachable in practice,
  handled rather than asserted away, and a fact about the **run** rather than
  about the claim.
- `COMPARISON_WINDOWS_DISAGREE`, AC 4's own sentence, in `MIXED_BASIS`' register
  one surface over. Distinct from `COMPARISON_REFUSED`, which is about a tool
  that refused before differencing anything.

`drawsASeries` was also **re-derived rather than widened**: it now asks
`describeComparisonAbsence` alone (a chart applies exactly where that builder
answers neither of its two absences) instead of asking
`isSingleSeriesFindingType` beside it, which was right while only one of the two
answers could draw and becomes a second list of kinds the moment both can.

`COMPARATOR_STROKES` is total over `FindingType` and is **exported for a test
that holds it against `packages/shared`' own three-way partition** — a seventh
claim kind is a compile error in both, but a kind moved from one arm to the
other in only one of them is not, and the symptom would be a comparing claim
drawn as the subject alone under a heading saying `Comparison`.

### One new recorded fixture, and a stale count corrected on the way past

`bar-series/dense-comparator.json` — AMD's 1,950 bars over `dense`'s own five
sessions, to the minute, recorded off this developer's store through the shipped
route. It exists because the dot-legibility question is unanswerable from the
rhythm's numbers and unanswerable against the 30-bar pair: it needs a real
second security at the density this product opens at. The 30-bar pair is `full`
(NVDA) against `untracked` (AMD), which were already the only two recorded
bodies over one identical window.

While adding it: the file's header read **seventeen** bodies and the registry
held **eighteen**. Counted rather than cited, corrected to nineteen, and the
paragraph now points at `BAR_SERIES_FIXTURE_NAMES.length` instead of itself.

## Gates

All run from the repository root on 2026-12-22, against the real dev pair
(backend, frontend, Storybook, real PostgreSQL) where a server was needed.

```
pnpm --filter @marketpulse/frontend typecheck   → $ tsc -b   (clean, no output)

pnpm --filter @marketpulse/frontend test chart-geometry
   Test Files  1 passed (1)
        Tests  55 passed (55)      (4 new, including the @ts-expect-error ceiling)

pnpm --filter @marketpulse/frontend test comparison-alternative
   Test Files  1 passed (1)
        Tests  9 passed (9)        (4 new, 1 rewritten, 1 retired)

pnpm --filter @marketpulse/frontend test InvestigationRun
   Test Files  1 passed (1)
        Tests  49 passed (49)      (4 new, 1 retired with COMPARISON_NOT_DRAWN_YET)

pnpm verify    → exit 0, end to end
   723 documents, 2146 cross-file links, 39 anchor links, 0 broken.
   107 invariants hold.                     (107 before this task — unchanged,
                                             as "Done when" 4 requires)
   packages/shared   42 files   847 passed
   apps/backend      85 files  1601 passed
   apps/frontend    123 files  2474 passed
   apps/backend test:process  3 files  64 passed

pnpm e2e investigation-workspace.spec.ts investigation-timeline-keyboard.spec.ts
   12 passed (15.1s)
```

The `Unhandled Errors` block was read on every run above and is absent. No new
`pnpm invariants` entry was added, so no new `pnpm break` was owed; the two
breaks Task 8.5.3 registered are untouched and `every-break-can-still-land`
passes inside the run above.

### `pnpm probe`, verbatim — the workshop, which is where a drawn line exists

**The pair at thirty bars, all four widths** (`full` + `untracked`, NVDA and AMD
over the same thirty minutes):

```
pnpm probe --story market-comparisonchart--pair

=== 1440 × 900   document scrollHeight 900
  chart                1019×330  @33,59  grid 963 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                1019×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
  entry                   48×16  @101,59  flex 0 1 auto

=== 1024 × 900   document scrollHeight 900
  chart                 992×330  @33,59  grid 936 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                 992×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
  entry                   48×16  @101,59  flex 0 1 auto

=== 768 × 800   document scrollHeight 800
  chart                 736×330  @33,59  grid 680 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                 736×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
  entry                   48×16  @101,59  flex 0 1 auto

=== 390 × 780   document scrollHeight 780
  chart.compact         358×270  @33,59  grid 312 46  rows 24 221 25 0  ⚠ scrolls 270/271 (+1)
  legend                 358×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
  entry                   48×16  @101,59  flex 0 1 auto
```

**The second legend entry costs nothing**: every box is the figure Task 8.5.3
recorded for one series, including at 390 where both entries sit on one 16px
row (`56` and `48` wide, the second at `@101`). The `+1` on `chart` is the
pre-existing overflow that task measured on the shipped security page too.

**Looked at rather than only measured** (`.probe/1440x900.png`): two lines
leaving the zero rule at the same pixel at the window's first close, the AMD
line above the NVDA one for the whole window, a legend reading `— NVDA  –– AMD`,
and the gutter `0.00%` through `+2.50%`. The dotted arm
(`market-comparisonchart--pair-dotted`) is the same picture with `···· AMD`.

**The density arm — the one Gate 1 asked for by name**
(`market-comparisonchart--dense-pair`, 1,950 bars a line, both rhythms stacked):

```
=== 1440 × 900   document scrollHeight 900
  stack                1408×804  @16,16  grid 1408  rows 390 390
  chart                1019×330  @33,59  grid 963 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                1019×16  @33,59
  entry                   56×16  @33,59  flex 0 1 auto
  entry                   48×16  @101,59  flex 0 1 auto
  chart                1019×330  @33,473  grid 963 56  rows 24 281 25 0  ⚠ scrolls 330/331 (+1)
  legend                1019×16  @33,473
  entry                   56×16  @33,473  flex 0 1 auto
  entry                   48×16  @101,473  flex 0 1 auto
```

and the ink measurement from that screenshot, counting x-columns carrying each
line's ink over the plot's own 960 columns:

```
FINAL BUTT — subject 91.0 dotted 42.8 dashed 68.6
ROUND CAPS — dotted 62.6  dashed 74.4   subject 91.0
```

At 4× the dashed comparator is plainly a segmented line and the dotted one is
plainly dots; at 1:1 the dotted arm reads unmistakably as a second kind of line
and the dashed arm reads as a _slightly_ broken one.

### AC 3's greyscale photograph, and the stronger claim beside it

`market-comparisonchart--greyscale` now draws the dashed pair, the dotted pair
and the single-series daily chart in `grayscale(1)`. Both rhythms are
distinguishable from solid and from each other in the photograph.

**And the claim is measured rather than photographed**, which is stronger: the
maximum chroma spread (max channel − min channel) anywhere in the chart region
of the un-simulated pair is **12 / 255 at all four widths and in both rhythms**,
and that 12 is the page's own cool ground. There is no hue carrying information
on this plot at all, so `grayscale(1)` is a no-op by construction and the stroke
channel is the only thing that can be lost — which is why the density
measurement above, not the greyscale one, is the real test of AC 3.

### The real route, which has no bars on this machine

`pnpm probe` cannot press a key and this region's whole selection model is
keyboard focus, so a throwaway Playwright instrument drove the real route
against a real six-step run (`POST /investigations` for `NVDA`), arrowed to the
`RELATIVE_MOVE` row and then to the `RETURN_CORRELATION` row, and recorded what
each width draws and **which bar requests were made**. Run, recorded, deleted;
its 1440 output, which is identical in substance at 1024, 768 and 390:

```
=== 1440 × 900   RELATIVE_MOVE
  chart            null
  legend           null
  paths            0  dasharray []  cap []
  bars requested   ["NVDA","NVDA"]
  spoken           null
  vacancy          null
  absence sentence "The comparison was refused, so there is no comparable pair to draw — the step’s own claim says which read refused."
=== 1440 × 900   RETURN_CORRELATION
  chart            513×270
  legend           ["NVDA","SPY"]
  paths            0  dasharray []  cap []
  bars requested   ["NVDA","NVDA","NVDA","SPY","NVDA","SPY"]
  spoken           "No bars stored for this window."
  vacancy          "No bars stored for this window."
  absence sentence null
```

The chart boxes at the other three widths are `942×330`, `686×330` and
`308×270`, and there were no page errors at any width.

Four things in it are worth keeping, and the first is the one this task is
about:

- **`SPY` is requested.** The comparator's own bars are fetched by ticker, which
  is the assertion that separates a real pair from the subject drawn twice.
  `RETURN_CORRELATION` on this run compares against `SPY`, off the wire, from
  Task 8.5.1's widening.
- **`RELATIVE_MOVE` draws the refusal here, not a chart** — and that is correct
  rather than a shortfall: `compare_securities` refused on this store for want
  of bars, so the finding carries no `comparedWith` at all, which is exactly the
  state Task 8.5.2 built the refusal sentence for. **The dashed rhythm is
  therefore unreachable on this machine's real route**, and the only place it
  has been drawn is the workshop.
- **`paths 0` and the vacancy sentence are the store, not the code.** This
  developer's store is 70 sessions behind with no provider
  (`/diagnostics/freshness`: `newestSession 2026-09-11` against
  `lastCompletedSession 2026-12-21`), so a five-session window is an honest
  `empty` — the same answer `/securities/NVDA`'s own price chart gives here.
- `spoken` reads the vacancy rather than `comparisonAlternative`'s sentence,
  which is the instrument's own selector taking the first `<p>` in the chart.
  The accessible sentence is `null` in this state by design and for the same
  reason `paths` is 0.

## What no machine and no person has seen

**No comparator line has ever been drawn on a real route**, and that is a
property of the three stores rather than of the code — CI holds 516 securities
and zero bars, and this developer's store is seventy sessions behind. The pair
is verified against **recorded** bodies at the one level that can see a
coordinate and photographed in the workshop over those same bodies; neither is a
deployment. The **dashed** rhythm is further away still: it needs a
`RELATIVE_MOVE` claim that did not refuse, which needs a store with recent bars.

**No real screen reader has heard the two-series sentence.** It is the half of
Story 8.5's accessibility repair a listener actually gets — the stroke channel
has no textual equivalent anywhere on this page — and it is proved at the unit
level and by nothing else.

**No performance figure exists for the second request.** A comparing claim now
costs two `GET /market-data/bars` per focus change that lands on one, and Story
8.5's AC 7 (no routine frame over 50 ms, including under a held arrow key) is
Task 8.5.5's. What is known is the shape: six arrow presses at auto-repeat
across a six-step run touches at most two comparing rows, and `series-cache.ts`
answers a re-ask from memory.

## What nobody has decided

**Is 68.6% against 91.0% enough separation for the dashed comparator at the
route's own default window?** It is the one number in this task that is a
judgement rather than a fact. The rhythm is Gate-1 confirmed and is shipped
unchanged; the caps are an implementation fix that honours it rather than a
change to it. If the answer is no, the cheap move is a longer gap (`10 8` is
~56% before caps), and it is a design decision rather than this task's. The
condition to look at it under is **the first person who sees a `RELATIVE_MOVE`
comparison drawn against a populated store**, which is the same sitting Story
8.5 owes anyway.

## For a stakeholder

The investigation page's `Comparison` panel now draws **two lines**. Stand on a
step whose claim compares the security against something — _Compare against
sector benchmark_, _Compare against the broad market_ — and the panel shows both
securities' recent paths as percentages on one track, starting together at a
zero line, so the gap between them at any point is how far apart they have
moved since. The second line is drawn differently rather than in a different
colour: dashed for a sector comparison, dotted for a correlation, both the same
weight and the same ink as the subject's own solid line, with a small key above
the plot naming each by ticker beside a sample of its own stroke. Nothing on
this chart is told apart by colour, so it survives being printed in black and
white, and a screen reader is read a sentence naming both securities, which one
is the subject, how each is drawn and where each finishes.

Where the two securities' stored history does not cover the same stretch, the
panel says so and draws nothing rather than putting two lines on one picture
that do not start from the same place.

**On this machine and on the build machines the picture is still an honest empty
frame**, because neither has recent price history — the axis, the key and the
session marks all draw, with a sentence in the middle saying no bars are stored.
The pair has been drawn, and looked at, over real recorded market data in the
component workshop. A deployment has the history; nobody has opened this page on
one yet.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
