# Story 8.5 — The Comparison Chart

**Status:** **Complete — 2026-12-23, accepted by the Product Owner at
Gate 2.** All five tasks shipped (8.5.1–8.5.5, PRs #771–#776), plus
three documentation corrections (#770, #775, #777 — this story's own
Phase 3 sweep). 7 of 7 acceptance criteria met — four of them corrected at
Gate 1 before any code was written, the largest being AC 1's third
series, which no tool produces data for. AC 7 measured with no breach,
and its own named 9,750-bar regime found to be structurally unreachable
on this route (the region has no window control), so the arm
synthesised it: +0.9 ms at the median for 4.8× the drawn points.
[`WORKSPACE.md`](../WORKSPACE.md) §9 is this story's own account.
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.2
**Epic scope covered:** Comparison charts, Evidence-to-chart linking

## Description

**Most of this story's design already exists.** `VISUAL-LANGUAGE.md`'s
own "room reserved for what arrives later" names this epic's comparison
series by name: the same price/volume axes, the value axis switched to
normalised percent change, a legend above the plot, and — because a
single filled wash cannot serve more than one series — the subject drawn
solid and comparators dashed/dotted, a channel that survives greyscale
where hue does not. ADR 0027's own constraint (a count, not a library) is
not threatened — **corrected at Gate 1: the real cost unit is points in
a path string, not elements in the DOM**, and N series multiplies the
renderer's own dominant cost (string build plus SVG path parse)
linearly, not the element count. At the default window this stays
comfortably inside budget; at the 9,750-bar cap with every comparator
drawn at full length it is an unmeasured regime this story's own
performance task must cover, not assume. ADR 0027's own decision
(hand-built SVG, a count rather than a library) is unaffected either
way — nothing here crosses that boundary, only the reasoning for why
needed fixing.

**The chart is one persistent region whose subject changes with the
selected finding, never one that opens, closes or replaces under a
click.** A `RELATIVE_MOVE` finding sets it to subject-vs-sector-benchmark-
vs-market, reusing Story 5.1's anchored-at-zero idiom rather than
inventing a second comparison treatment; a `RETURN_CORRELATION` finding
sets it to the pair; a `PRICE_MOVE`/`PRICE_OBSERVATION` finding sets it to
the subject alone. `MARKET_BREADTH` and `VOLUME_RATE` findings have no
single chart that shows them, and the region states that plainly rather
than drawing nothing with no explanation — the stated-absence idiom this
product already uses everywhere else a figure cannot be drawn.

**The chart lives in its own `ChartAxisProvider`, scoped to this route,
never sharing state with the security page's chart.** This is what keeps
ADR 0023's reversal trigger unfired — the trigger names "a comparison
chart" explicitly as a candidate for "the first piece of state two
features must agree about that neither owns," and the way to keep it
unfired is for this chart to own its own frame rather than reach into
`/securities/:symbol`'s.

**Rebasing is a refusal, not a guess, inherited from Story 5.1's own
rule.** Two moves are comparable only if they are the same kind of move
measured from the same close; where that is not true, the chart states
the refusal rather than drawing a misleading line.

**Evidence-to-chart linking is a reader's own gesture into frontend state,
never a `WorkspaceCommand`** (Gate 1, decision 5) — selecting a finding
sets which subject the chart shows, exactly like any other piece of this
product's plain discriminated-union state. **Selection IS focus** —
settled at this story's own Gate 1 — the chart's subject is the
timeline's existing roving-list stop (Story 8.4's `useStepStop`), lifted
to the route; there is no second gesture, no `aria-selected`, and the
chart never falls back when focus leaves the list (a state persists,
per this product's own motion vocabulary).

**The chart exposes a named, typed handle in the same shape
`MarketTopologyHandle` already uses — corrected at Gate 1 about WHY.**
The original justification ("so a future caller could drive it without
building a `WorkspaceCommand`") was scaffolding ahead of the step
exactly like Story 8.1's own reserved-slot mistake: a handle built for
a hypothetical Epic 10 producer has no real caller to shape its
signature. The real, present caller is this story's own selection
wiring — the route's effect translating "which step is focused" into
"what the chart draws" calls the handle's own setter — and a later,
deterministic producer inherits that same stable call for free. The
handle is built because this story needs it, not because a later one
might.

## What the user can see when this story lands

One chart region on `/investigations/:id`, always present, that redraws
to match whichever finding a reader's keyboard focus is currently on —
the subject against its sector benchmark for a relative-move claim, a
pair of securities for a correlation claim, the subject alone for a
plain price claim, and an honest sentence where no single chart can
represent the finding (breadth, volume rate) or where the comparison
itself is refused.

## Acceptance criteria

1. Selecting a `RELATIVE_MOVE` finding draws the subject and its sector
   benchmark on one normalised, zero-anchored track; selecting a
   `RETURN_CORRELATION` finding draws the correlated pair; selecting a
   price finding draws the subject alone. **Corrected at Gate 1: two
   series, not three** — `compare_securities` (the tool behind
   `RELATIVE_MOVE`) only ever reads the subject against its sector
   benchmark; there is no market proxy anywhere in its reading,
   evidence, or claim, so a third line would be either a real tool
   widening (out of this story's scope) or a figure with no evidence
   behind it (refused by invariant 1 and ADR 0029). Reversal trigger,
   as a condition: _the first tool that measures a subject against the
   broad market directly_.
2. Selecting a `MARKET_BREADTH` or `VOLUME_RATE` finding draws no chart
   and states plainly why, in the same register `NO_COMPARISON`
   already uses elsewhere in this product (never a hard-coded
   population literal, which drifts — read the real figure off the
   frame if a count is ever named at all) — `MARKET_BREADTH` has no
   subject at all (a group fact correctly has none), `VOLUME_RATE` has
   a subject but no comparable series, and the sentence says which.
3. The comparator series are dashed/dotted, the subject solid, all
   three at the same ink and weight; the distinction survives a
   `grayscale(1)` photograph.
4. Where two moves being compared are not the same kind measured from
   the same close, the chart refuses the comparison and states why,
   rather than drawing a misleading line — Story 5.1's own rule,
   applied here. **The chart blanks to the refusal sentence rather than
   holding an older, unrelated comparison** — settled at Gate 1: a
   refusal is a fact about the comparison the reader just asked for,
   and a held picture under a refusal sentence about a different claim
   would be two claims shown at once.
5. The chart's `ChartAxisProvider` is scoped to this route; a change on
   `/securities/:symbol`'s chart does not affect this one and vice
   versa — proved by a mechanical guard (`pnpm invariants` plus a
   `pnpm break`), not only a browser assertion, since "scoped to this
   route" reads identically whether the scoping is there or not.
6. The chart exposes an imperative handle (same shape as
   `MarketTopologyHandle`) driven by this story's own selection wiring
   — see the Description's own corrected justification above.
7. No routine frame on this route exceeds 50 ms of main-thread work,
   measured with a plant-proved instrument, not argued — including
   under a held arrow key (up to six subject changes at platform
   auto-repeat, each potentially a new series request) and at the
   9,750-bar cap with every comparator drawn at full length, not only
   the default window.

## Design work

**The canvas is confirmed structurally unreachable from Claude Code**
(`ADR 0026`'s own 2026-12-18 dated amendment) — this section is built
entirely from `VISUAL-LANGUAGE.md`'s own reserved spec, which already
states the whole treatment verbatim ("Room reserved for what arrives
later," the comparison-series entry): the same price/volume axes, the
value axis switched to normalised percent change, a legend **above
the plot beside the reading**, the directional wash dropped the moment
a second series arrives (it is a single-series treatment), subject
solid, the comparator dashed or dotted depending on the claim kind.
The volume plot stays single-series always — a comparison never
reaches it, even when the price plot above it is comparing two.

**The three-meanings-for-one-stroke-axis risk, resolved at Gate 1
rather than left for a second look**: `ConfidenceMark` turns out not to
collide at all — a 12px inline border-stroke beside its own spoken word
shares no size, length, or neighbourhood with a chart `<path>` hundreds
of pixels long inside a framed, legended plot. The real collision was
internal: the price plot already spends three dash rhythms (`3 3` the
session seam, `2 4` the reference rule, `6 3` the coverage edge), each
with a stated reason. The comparator gets two NEW rhythms distinct
from all three — `10 4` (dashed, for `RELATIVE_MOVE`) and `1 4`
(dotted, for `RETURN_CORRELATION`) — at the same ink (`--chart-series`)
and the same weight as the subject, so weight carries "chrome vs. data"
the way the existing three already use it in the other direction. **A
typed ceiling of exactly TWO series total** (never an open `N`) follows
directly from AC 1's own two-series correction above — one subject,
one comparator, the pattern keyed on which claim kind is selected
rather than on position, since the two comparing kinds never draw
together and both patterns are spent at the same (second) position. A
third series is a compile error rather than a silently reused pattern.
**Corrected 2026-12-22 at Task 8.5.4's own close: an earlier draft of
this paragraph said "comparators dashed and dotted" and "a fourth
series is a compile error," which described three series (one subject,
two comparators) — a drift from AC 1's own two-series correction that
Task 8.5.4 caught and fixed before it reached code.**

**This story fires `RelativePerformance`'s own reversal trigger** ("the
second surface that draws an anchored track," originally named for
Epic 9's peer comparison) — settled at Gate 1: record the firing, take
`RelativePerformance`'s order (subject → sector → market... here,
subject → sector, per AC 1's correction), its zero anchor, its refusal
rule and its words-not-tint rule, and leave its palette (a
single-moment signed-bar encoding has no meaning for a time series that
crosses zero within its own window). Nothing is promoted to a shared
component or token yet — the two surfaces share too little beyond the
anchor and the order to justify an extraction this early.

**The legend** names each series by its ticker in `--font-data` with a
short specimen of its own stroke beside it — `ConfidenceMark`'s own
drawn-stroke-plus-word idiom, reused rather than invented. Order is
fixed subject-first, never ranked.

**The no-chart and refusal sentence reuses `NO_COMPARISON`'s own
register** (`market/relative-performance.ts`), not AC 2's own draft
wording, which hard-codes a population literal this product takes off
the frame rather than off prose. A shared builder, keyed on
`FindingType`, lives beside `describeEvidenceAbsence` in
`packages/shared` — one home, reused by both the no-chart and the
refusal case.

**The stroke channel has no textual equivalent anywhere on this page**,
which is a real accessibility gap this story owes a fix for: the chart
region needs a static, visually-hidden structural sentence (not a
second `role="status"` — the page's one live region stays reserved for
the run's own outcome) naming which series it is currently drawing and
which is the subject, mirroring the static half of `MarketTopology`'s
own two-paragraph accessible-structure split.

**The region is a titled, `scrollable` `Panel`**, per ADR 0039
unconditionally — `expectEveryRegionIsATabStop`'s own population is
`section[aria-labelledby]`, so an untitled panel is not a stop at all.
Its title must be a **subject** ("Comparison," or similar), never a
content type, and — unlike `Findings`' own conditional title — stable
in every state including the no-chart one, since this region's subject
exists in every state. `investigation-workspace.spec.ts` and
`investigation-timeline-keyboard.spec.ts`'s own `atLeast: 1` assertions
both move to `atLeast: 2`.

**Handed here by Story 8.1's own close — 2026-12-14: the workspace's
two-column shell, not only the chart's own content, is this story's to
build.** Story 8.1's own Design work section had assigned the layout —
a two-column reading shape at `≥1440px` with findings as the primary
column and "a reserved but empty slot for 8.5's chart beside it" — to
itself, which would have meant building empty scaffolding four tasks
ahead of the one feature that fills it. Corrected before Story 8.1's
own close: `/investigations/:id` ships single-column at every width,
and this story owns building the second column **at the point it has a
real chart to put in it**, not a reserved placeholder. Read
`apps/frontend/src/routes/InvestigationRun.module.css`'s own docblock
before laying anything out — it independently reached the identical
conclusion while building the narrower shell Story 8.1 did need.

**Found at Gate 1: the comparator ticker is not on the wire today, and
this story's first task is a real backend widening, not only a decoder
one.** The backend already sends a finding's `type` (`FindingType`) and
`id`, but neither `compare_securities` nor `calculate_rolling_correlation`
puts its comparator ticker anywhere but `claim` prose and
`Evidence.rawData` — and parsing either is refused (`rawData` is
documented as a reference to a read, never a copy of a figure, and a
surface deciding a product question from a diagnostic is a shape this
product has already paid for twice). `FindingFacts` gains an optional
`comparedWith?: Ticker`, set at the two tools' own mints from
`referenceSymbol`/`against`, carried by `toWireFinding`, decoded in the
browser alongside `type` and `id` — absent (never `undefined`-as-present)
for the four kinds that have no comparator, so "no comparator" stays a
shape difference rather than a sentinel value.

## Out of scope

- Multi-subject investigations — this chart compares the subject against
  _reference_ securities, which does not require widening
  `Investigation.subjectSymbols` (Gate 1, decision 5).
- A `WorkspaceCommand` for opening or comparing charts — deliberately
  deferred to whichever epic first has a deterministic producer for one.
- Widening `compare_securities` to add a third (market) leg — Gate 1's
  own AC 1 correction; reversal trigger named there.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
