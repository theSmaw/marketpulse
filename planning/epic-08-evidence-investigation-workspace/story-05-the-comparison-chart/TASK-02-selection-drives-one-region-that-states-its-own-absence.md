# Task 8.5.2 — Selection drives one region that states its own absence

**Status:** Not started
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.1

## Objective

Before any chart is drawn, this task gives `/investigations/:id` the
second column, the new titled region, and the full honest-absence
vocabulary (no-chart, refusal) wired to Story 8.4's existing selection
mechanism. This is the one state every gated machine will ever see —
CI's store has zero bars, so no chart this story builds will ever
render there — and it is worth shipping and proving on its own before
anything visual arrives.

## What the user can see when this lands

A second column appears beside the findings panel at `≥1440px`
(single-column below, per the existing responsive convention). It
always shows something: a sentence naming why no chart represents the
currently-focused finding (breadth, volume rate, or a refused
comparison), tracking whichever row currently holds keyboard focus
with no extra gesture required.

## Work

- Read `apps/frontend/src/routes/InvestigationRun.module.css`'s own
  docblock in full before laying anything out — it already reached the
  conclusion this task needs about not scaffolding ahead of need, and
  names the point at which the two-column shell becomes real.
- Build the two-column CSS shell at `≥1440px`: findings as the primary
  column, this new region beside it. Single column below, findings
  first, matching this route's existing responsive convention.
- A new titled, `scrollable` `Panel` for the chart region. The title is
  a **subject** ("Comparison" or similar — confirm the exact word
  against `VISUAL-LANGUAGE.md`'s own reserved spec if it names one),
  stable in every state including the no-chart one — unlike
  `Findings`, this region's subject exists even when there is nothing
  to draw.
- Wire the region to Story 8.4's existing `useStepStop` — the roving
  group's current stop IS the selection, lifted from
  `InvestigationChecklist` to the route (or read via a callback/handle
  — decide the cheapest wiring that doesn't duplicate the stop's own
  state). No new gesture, no `aria-selected`.
- A shared sentence builder, keyed on `FindingType`, living beside
  `describeEvidenceAbsence` in `packages/shared` (not a new file if
  `finding.ts`'s own size argues against it — follow Task 8.2.1's
  precedent for when a sibling module is warranted). Reuses
  `NO_COMPARISON`'s register from `market/relative-performance.ts`,
  never a hard-coded population literal. Two real sentences from one
  builder: `MARKET_BREADTH` ("no subject at all — a group fact
  correctly has none") and `VOLUME_RATE` ("a subject but no comparable
  series"), not one generic sentence for both.
- The same builder (or a sibling clause) produces the refusal sentence
  for AC 4's rebasing case, echoing `return-percentile.ts`'s own shipped
  words for "not comparable" where that fits.
- The region blanks to whichever sentence applies the moment focus
  moves to a step whose comparison can't be drawn — no held picture
  from a previous selection (this task builds no chart yet, so this is
  really "no chart state ever holds a stale chart," proven properly
  once 8.5.3 exists).
- `expectEveryRegionIsATabStop`'s `atLeast: 1` assertions in
  `investigation-workspace.spec.ts` and
  `investigation-timeline-keyboard.spec.ts` both move to `atLeast: 2`.
- A static, visually-hidden structural sentence on the region (not a
  live region — the page's one `role="status"` stays reserved for the
  run's own outcome) naming what the region currently shows, mirroring
  `MarketTopology`'s own static-structure half.

## Done when

1. `pnpm --filter @marketpulse/frontend test InvestigationRun` passes:
   both no-chart sentences, the refusal sentence, and the region
   tracking focus with no new gesture.
2. `expectEveryRegionIsATabStop(page, { atLeast: 2 })` passes in both
   existing specs.
3. `pnpm typecheck` passes.
4. `pnpm invariants` is unchanged in count.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
