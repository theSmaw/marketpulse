# Task 8.5.2 — Selection drives one region that states its own absence

**Status:** Complete — 2026-12-22
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.1

**The finding:** `useStepStop`'s single stop answers _where does `Tab` land_ and
**not** _which row has the reader chosen_ — the two differ on every first paint,
and reporting the stop drew a breadth claim's absence sentence for a row nobody
had selected, until the hook was split.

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

## What was done

### The two-column shell, built at the point it had content

`InvestigationRun.module.css`' own docblock had said the layout was
deliberately out and named the condition for it arriving; this is that
condition, and the paragraph is struck in place rather than deleted — its
reasoning was ratified and only its **ownership** clause was wrong (Story 8.1's
close moved the layout here, to be built when there was something real for the
second column).

`.columns` is one column everywhere and `minmax(0, 3fr) minmax(0, 2fr)` at
`≥90rem`, with `align-items: start`. Three of the four widths this product
tests are below that line, which is the decision rather than an oversight: a
plot with a legend and two series needs more than half of 1024 px to be a
picture of anything. Both tracks are `minmax(0, …)`, which is `CLAUDE.md`'s own
recorded grid trap closed by construction — a track whose default `min-width:
auto` refuses to shrink below a 72-character claim grows the grid past its
container, with every mechanical check green.

**Probed against the running pair** on a real investigation
(`/investigations/e9fe6451-…`, a populated local store, six real steps):

```
=== 1440 × 900   document scrollHeight 900
  columns              1392×408  @24,187  grid 821 547  rows 408
  panel.scrollable      821×408  @24,187     (Findings)
  panel.scrollable      545×…    @870,188    (Comparison)
=== 1024 × 900 / 768 × 800 / 390 × 780 — one column, findings first
```

Nothing scrolls that did not before: the page's own `scrollHeight` is the
viewport at 1440, neither panel reports a scrollport, and the one `⚠ scrolls
429/433 (+4)` on `.checklist` is **pre-existing** — it reads identically at 390,
where the layout is byte-for-byte what shipped before this task.

### The region

A titled, `scrollable` `Panel` headed **`Comparison`** — a subject, stable in
every one of the region's own content states, which is the whole difference from
`Findings`' conditional title one column over. It is drawn in the route's
`attached` state and in no other, and the call site carries the reading of
_stable in every state_ that licenses that: the requirement is about the
region's three content states (no-chart, refused, and a chart from Task 8.5.3),
not about the route's attach states, where there is no run, no step and so no
subject — a region headed `Comparison` over a page saying this service holds no
such investigation is exactly the header-over-nothing defect Task 8.1.1 found by
looking at a rendered page, and the findings panel beside it drops its own title
in that same state for that same reason.

### The wiring: a callback, not a lifted hook

`InvestigationChecklist` gained one prop, `onFocusedStep`, reported from an
effect — `SecurityExplorerProps.onLiveFocus`' own shape, taken deliberately:
`App` passes that one a `useState` setter, stable for the life of the
application, so the effect fires on a **value** change. The route passes the
same thing.

Lifting `useStepStop` to the route was the alternative and is the more expensive
wrong one. That hook's state is written from a `focus` event **on the list**,
recovered from a `data-step-key` read off the DOM and compared against the rows
as last drawn — three facts about markup the route does not render. Duplicating
it would put two answers to _which row is focused_ one component apart.

**What travels is a queue position, never a step.** A `ChecklistStepView` is a
fresh object on every reducer write, so an effect keyed on one would fire on
every live event rather than on a reader's press; and a position is resolved
against `ChecklistState.steps` by the route **at render**, which is why this
callback has no withdrawal and no cleanup at all, unlike both effects it takes
its shape from. A stale position resolves to nothing on the next render, by
construction.

### The sentences

`packages/shared/src/comparison-absence.ts`, a sibling of `evidence-absence.ts`
by that module's own stated test (`finding.ts` is 723 lines with four
vocabularies and both mint sites in it), exporting
`describeComparisonAbsence(type, comparedWith)`:

- **`MARKET_BREADTH`** — `No chart represents this claim — market breadth
counts the tracked equities and has no subject security to draw.`
- **`VOLUME_RATE`** — `No chart represents this claim — this security's volume
rate is measured against a stored typical minute, not against a second
series.`
- **The refusal (AC 4)** — `The comparison was refused, so there is no
comparable pair to draw — the step's own claim says which read refused.`

The two no-chart reasons live in a `satisfies Record<FindingType, string |
undefined>` record, so a **seventh claim kind is a compile error** here rather
than an `undefined` member silently reading as _a chart applies_.

Three things about the register, all of them AC 2's own words rather than
preference. There is **no population literal anywhere** — Story 8.5's design
work refused AC 2's draft wording for exactly that, and a test asserts no
sentence in the module contains a digit. The refusal **does not restate the
step's own refusal word**: `TOOL_REFUSAL_CLAIMS` already says which read refused
on the line a centimetre away and the evidence ledger beneath it says _therefore
nothing was gathered_, so a third spelling would be one fact with three homes on
one screen. And the two no-chart kinds get **two sentences, never one generic
one** — collapsing them would tell a reader the product cannot draw something,
where the truth is that a group fact has nothing to draw and a rate is measured
against a number rather than a line.

**How a refusal is detected at all**: a comparing kind (`RELATIVE_MOVE`,
`RETURN_CORRELATION`) with no `comparedWith`. That is exactly what Task 8.5.1
shipped — `createUnevidencedFinding` takes no comparator, because both producers
reach it holding a `ToolRefusal` and no reading, so the comparison was refused
before a benchmark or a pair was ever differenced. The kind and the comparator
are kept as two questions and never derived from one another, which is
`ChecklistStepView.comparedWith`'s own stated rule.

Two further sentences are the route's own: `NO_STEP_SELECTED` (every first
paint) and `NO_CLAIM_ON_THIS_STEP` (a queued, running or failed row) — the
second deliberately distinct from the shared two, because _this claim has no
chart_ is a fact about a claim that exists and _there is no claim yet_ is a fact
about the run.

**One string is explicitly temporary and says so**: `COMPARISON_NOT_DRAWN_YET`,
for a kind a chart does represent on a surface that cannot yet draw one. Its
reversal trigger is a condition — _the first commit that draws a series in this
region_ — at which point the constant, its branch and its test go. Drawing
nothing there would be a region that looks broken; a `reserved` hatch would
claim this is a surface nobody has built, which is false the moment Task 8.5.3
lands.

### The accessible structure

One static, visually-hidden `<p>` — `MarketTopology`'s own two-paragraph split,
and this is the **structural** half, never the `role="status"`. The page's one
live region stays `useInvestigationReplay`'s single writer; a second here would
speak on every arrow press, which is the cadence question `docs/GAPS.md`'
standing screen-reader section already carries at its extreme for the topology's
cluster walk.

It names the **mechanism** rather than the content: _this region shows the
comparison for whichever step currently holds focus in the findings timeline; it
is not a separate selection_. What a listener is not told is not the drawn
sentence — they are read that — but the relationship between two columns, and
restating the sentence would be one fact with two homes in one panel. It names
no key either: `TIMELINE_KEY_HINT` is the list's own description and already
does. The **content** half — which series are drawn and which is the subject —
is Task 8.5.3's, with the chart.

### The real finding, and it is one a test caught rather than a review

The first draft reported `useStepStop`'s `stop` and the region drew the breadth
sentence **before a reader had focused anything**. The hook's own comment says
what `stop` is for in as many words — _never nothing while there is a row to
hold it, or the list would have no stop for `Tab` to find at all_ — and that is
a different question from _which row has the reader chosen_, which on every
first paint is none. Drawing a chart for the row `Tab` happens to point at is a
claim nobody asked this surface to make.

The hook is now split: `selected` (the remembered row while it is still a
member, `undefined` otherwise) and `stop = selected ?? keys[0]`. The roving
group's behaviour is unchanged to the attribute — all 95 of
`InvestigationChecklist`'s own tests pass untouched — and the comparison region
reads `selected`.

### A second finding, from running rather than reading

`investigation-timeline-keyboard.spec.ts` carried an **exact** count beside its
floor — `expect(…"section[aria-labelledby]"…count()).toBe(1)` — which the task
file did not name and which went red on the first e2e run. That assertion is the
one doing real work: a floor only rises, so `atLeast` passes for a region added
without anybody noticing, and the exact count is what makes a new named region
on this route something a story has to say out loud. Moved to `2` with the
reasoning written beside it rather than quietly bumped.

## Gates

All run from the repository root on 2026-12-22, against the real dev pair where
a server was needed.

```
pnpm --filter @marketpulse/frontend typecheck   → $ tsc -b   (clean, no output)

pnpm --filter @marketpulse/frontend test InvestigationRun
   Test Files  1 passed (1)
        Tests  41 passed (41)      (12 of them new)

pnpm --filter @marketpulse/frontend test InvestigationChecklist
   Test Files  1 passed (1)
        Tests  95 passed (95)      (unchanged by the hook split)

pnpm --filter @marketpulse/shared test
   Test Files  42 passed (42)
        Tests  845 passed (845)    (9 of them new)

pnpm invariants
   106 invariants hold.            (unchanged in count — this task adds none)

pnpm e2e investigation-workspace.spec.ts investigation-timeline-keyboard.spec.ts
   12 passed (14.4s)               (against the running pair, both
                                    `atLeast: 2` assertions included)
```

`pnpm verify` green end to end (build → lint → format:check → stories →
env:check → links → invariants → coverage:check → test → test:scripts →
test:process). The `Unhandled Errors` block was read and is absent on every run
above.

`pnpm probe /investigations/<id>` at all four widths, against a real six-step
run on a populated local store — the figures are under _The two-column shell_
above, and the screenshot is what settled that the short `Comparison` panel
beside a tall `Findings` one reads as deliberate rather than as a box with
nothing in it.

## For a stakeholder

Open an investigation's own page at a wide screen and there are now **two
columns**: the claims on the left, and beside them a panel headed
`Comparison`. Move up and down the list of steps — with the arrow keys, or by
clicking a step — and that panel follows you. There is no second thing to
press: the step you are on **is** the selection.

It has nothing to draw yet. What it does instead is say, for each step, why:
market breadth is a count over the whole market and has no one security to put
on a chart; a volume rate is measured against a stored typical minute rather
than against a second line; and a comparison the product refused has no pair to
show at all. Those are the sentences the next two tasks will leave standing
around the chart, so they are built and proved first — and they are the only
state a build machine will ever see, because its database has no price history
in it at all.

Below 1440px nothing changes: one column, findings first, as before.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
