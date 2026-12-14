# Story 8.5 — The Comparison Chart

**Status:** Not started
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
not threatened: N normalised series is N `<path>` elements, nowhere near
the 9,750-bar/~2,000-mark regime that actually costs anything.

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
product's plain discriminated-union state. The chart exposes a named,
typed handle in the same shape `MarketTopologyHandle` already uses, so a
later, deterministic producer (Epic 10's) has something stable to call
rather than a component to reach into.

## What the user can see when this story lands

One chart region on `/investigations/:id`, always present, that redraws
to match whichever finding a reader has selected — the subject against
its sector benchmark and the market for a relative-move claim, a pair of
securities for a correlation claim, the subject alone for a plain price
claim, and an honest sentence where no single chart can represent the
finding (breadth, volume rate).

## Acceptance criteria

1. Selecting a `RELATIVE_MOVE` finding draws the subject, its sector
   benchmark, and the market on one normalised, zero-anchored track;
   selecting a `RETURN_CORRELATION` finding draws the correlated pair;
   selecting a price finding draws the subject alone.
2. Selecting a `MARKET_BREADTH` or `VOLUME_RATE` finding draws no chart
   and states plainly why ("no single chart shows a count over 501
   equities," matching this product's existing stated-absence voice).
3. The comparator series are dashed/dotted, the subject solid; the
   distinction survives a `grayscale(1)` photograph.
4. Where two moves being compared are not the same kind measured from the
   same close, the chart refuses the comparison and states why, rather
   than drawing a misleading line — Story 5.1's own rule, applied here.
5. The chart's `ChartAxisProvider` is scoped to this route; a change on
   `/securities/:symbol`'s chart does not affect this one and vice versa.
6. The chart exposes an imperative handle (same shape as
   `MarketTopologyHandle`) that a future caller could drive without this
   story building a `WorkspaceCommand` member for it.
7. No routine frame on this route exceeds 50 ms of main-thread work,
   measured with a plant-proved instrument, not argued.

## Design work

Follow `VISUAL-LANGUAGE.md`'s own reserved spec rather than redesigning
it; confirm the legend placement and the stroke-pattern channel against
the canvas before building, and specifically check whether dashed/dotted
strokes here collide with the plot's existing use of dashed for a
coverage edge, or with `ConfidenceMark`'s own dashed/dotted treatment for
`POSSIBLE`/`UNKNOWN` — three meanings for one stroke axis on one screen is
a real risk flagged at Gate 1 shaping and worth a second look once all
three are drawn together.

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

## Out of scope

- Multi-subject investigations — this chart compares the subject against
  _reference_ securities, which does not require widening
  `Investigation.subjectSymbols` (Gate 1, decision 5).
- A `WorkspaceCommand` for opening or comparing charts — deliberately
  deferred to whichever epic first has a deterministic producer for one.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
