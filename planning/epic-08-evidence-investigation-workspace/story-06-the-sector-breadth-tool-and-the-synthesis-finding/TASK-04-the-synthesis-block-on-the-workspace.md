# Task 8.6.4 — The synthesis block on the workspace

**Status:** Complete — 2026-12-27 — the block draws; **figure 6 was falsified at
4.00 px and the repair is a wider gutter**, and `SynthesisView.stale` is
confirmed unreachable so no `stale` arm was built.
**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** 8.6.3

## Objective

Draw the epic's exit criterion. This is the task the story exists for:
everything before it builds the claim, and this one puts it on a screen as
something a reader meets, reads, and can leave from.

## What the user can see when this lands

**On `/investigations/:id`, first in the `Findings` panel, above the seven
rows: a claim about the other claims** — one sentence saying how broad the
move is and where it is concentrated, a confidence mark, and two controls
naming the two findings it rests on, each of which moves focus to that
finding's own row.

**And on every machine a gate runs on, that sentence says there is not
enough evidence** — which is the honest state, not a shortfall. CI has zero
bars so the price step refuses for ever; this developer's store is 71
sessions behind with no provider and lands identically. **The composed
claim can only be drawn on the deployment or a freshly-backfilled local
store.**

## Work

**The treatment — settled at Gate 1, in `STORY.md`'s Design work section.**

- A **2px `--rule-strong` left edge** — the one idiom this design language
  holds in reserve. `tokens.css` names _"the left edge of a callout"_
  among that token's own uses and says it _"most says 'instrument' rather
  than 'admin panel'"_; verified by grep that `border-left` with
  `--rule-strong` has **no consumer anywhere in this product**.
  `--border-width`'s own comment licenses the weight.
- Four legible steps of hierarchy inside the panel — **weight, size and
  ink only**. The claim sits one step below the panel title and two above
  a row's claim.
- **Zero colour.** No ground (`.running` animates through
  `--surface-sunken`, so a running row would momentarily match a sunken
  block — two meanings at one tone on one panel). No border box, no
  radius, no shadow (`EvidenceLedger`'s box-in-a-box-in-a-box argument).
  **No amber**: `--anomaly-*`, `--feed-stale`, `--service-degraded` and
  `--provenance-synthetic` all resolve to `--palette-amber` and
  `amber-appears-once-in-the-rail` holds exactly two readers — this adds
  no third and reads no `--anomaly-*` token in any declaration. No
  crimson. No icon or glyph — this product has no "summary" silhouette
  and `Marker`'s own header has refused a fourth meaning for one shape
  twice. **No motion** — the block holds reserved room in every state, so
  nothing arrives into anything; a primary-ink sentence fading in at the
  top of the panel would read as a notification.
- **`composes:` traps.** Where a value must differ from a composed
  target's, **spell the property rather than compose it** — this
  repository shipped `2026-09-11 · CLOSING PRICES` for a day on exactly
  that mistake, and `a-compose-never-carries-an-override` will refuse a
  composing rule that re-declares a property its target declares.

**Placement and structure.**

- **First in the `Findings` panel body, above the `<ul>`**, on
  `AbnormalMove`'s own precedent (_"the FIRST band of the region, above
  the three it summarises, so the region reads summary-then-evidence"_).
- **A block, not a row** — outside the roving group entirely, which is
  what lets it be first without reopening Story 8.4's keyboard model,
  Story 8.5's chart pairing or Story 8.3's header.
- **Not its own `Panel` and not a `Region`** — ADR 0039 makes a named
  surface a tab stop unconditionally, so it would be a third stop landing
  _before_ the rows, and `expectEveryRegionIsATabStop`'s floor moved
  1 → 2 only nine days ago. More to the point: the claim rests on rows
  **in this panel**, and a summary and its parts in two boxes is the
  relationship undrawn.
- **No new heading element.** `<h2> Findings` stays the one heading over
  both; the block carries a micro eyebrow that is not a heading. An `<h3>`
  pair would add a heading over seven rows that have none today.
- **Rendered by `InvestigationChecklist` behind `showSynthesis?: boolean`,
  defaulting to `false`** — `showEvidence`'s and `timeline`'s own shape,
  and `InvestigationRun.tsx` is the one caller that passes it. The forty-odd
  fixtures, stories and the security page's call site are unchanged.

**The relationship, drawn and navigable.**

- The qualification line carries the `ConfidenceMark` unchanged, then
  `FROM`, then the two sources as controls whose labels are **each source
  step's own `description`, verbatim** — one string, two renderings, never
  a second spelling.
- Pressing one **moves focus to that step's row**, reusing Story 8.4's
  roving model rather than inventing an affordance — the destination is
  `li[data-step-key="N"]`, keyed on **queue position**, never on an index
  into the rendered order (the timeline orders by start instant, so a
  positional label would be a second, disagreeing index — `Movers`' own
  measured defect).
- **One implementation note that will otherwise cost an hour:**
  `useStepStop` currently learns the `<ul>` from a `focus` event, and the
  synthesis's focus call needs it **before any focus has happened**. Add a
  real `ref` to the `<ul>` and have the hook prefer it; do not duplicate
  the lookup.
- **No chevron and no evidence disclosure.** Under 8.6.3's shape there are
  no `Evidence` items to disclose, and a disclosure containing two
  restated claims is the prose version AC 5 forbids wearing a
  disclosure's clothes. It would also need
  `SHOW_EVIDENCE_LABEL`'s `… for ${step.description}` construction, which
  has no input for a stepless finding.
- **The acknowledgement on the two contributing rows** is a weight step on
  their description and nothing else — no geometry, no box, no ink change.
  This is deliberately weak and is the second-choice answer; whether it
  reads is **figure 7 below**, and the fallback is one weight heavier. The
  stronger answer — a shared `--rule-strong` spine through the summary and
  exactly its sources — is **refused on a geometry collision**:
  `.rowTimeline:focus-visible` draws its ring **inset** because adjacent
  rows' border-boxes touch at a measured 0px, so a 2px near-black left
  border plus a 2px near-black ring 2px inside it is two near-black
  verticals 2px apart on the row a reader was just sent to. _Reversal
  condition: the first time a timeline row's focus ring stops being drawn
  inside its own border box._

**The room — fixed arity, on `.ledgerRoom`'s mechanism.**

Three slots held in **every** state, whether or not any draws, because
this block is the first thing in the panel and everything below it moves
when it changes height — including seven rows a reader is watching fill.

Nine states, and three carry decisions rather than restating a table:

- **Not yet composable, mid-run:** the room, and **nothing in it,
  including the eyebrow.** An empty labelled slot is a promise; empty room
  is just room — Task 4.7.11's _a degraded region reads as one nobody has
  built_ arriving at a block. No skeleton (invariant 1: a drawn shape that
  is not data) and no `Composing…` (a six-step run settles at p50 ~32 ms).
- **Before any press:** nothing at all, inside the existing
  `checklist === undefined` guard, so no reserved room is added before a
  press.
- **Both sources refused:** the claim states the absence and the mark says
  `UNKNOWN`, with **both source controls still drawn** — a refused source
  is still a source, and dropping a control when its step refuses would
  make the navigation appear and disappear under a reader. **No warning
  treatment in any state**: the block spends no colour, so nothing _can_
  read as a failure, which is invariant 5's _not enough evidence is a
  correct outcome_ held by construction.
- **Do not build a `stale` arm.** The workspace replays and has no second
  press. `EvidenceLedger`'s `stale` rendering is already correct code with
  no reachable call site, an entry `docs/GAPS.md` carries — building a
  second one would be that same defect twice in one epic.

**What must be measured, not argued** — each with a prediction so the
probe has something to falsify. `pnpm probe` is the acceptance evidence
for every visual claim here; **nothing below `pnpm e2e` can see a layout**,
and Story 8.3 shipped a reservation sized to the wrong string and found it
only by probing.

| #   | What                                                              | Where                                                                              | Prediction                                                                                                                                                                                                           |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Block height identical across all drawn states                    | four widths, each state seeded through the running backend                         | one height per width; **the widest string is an absence, not the composed claim** — Story 8.3's own lesson                                                                                                           |
| 2   | The claim's line count at the ceiling                             | 390 and 768                                                                        | 2 lines at 390, 1 at 768 — **the most likely prediction to fail**, and every height below moves with it                                                                                                              |
| 3   | Nothing below steps when the claim lands                          | 1440 and 390                                                                       | `document.scrollHeight` and the `<ul>`'s `offsetTop` unchanged between the empty and composed states                                                                                                                 |
| 4   | Row 1 does not move sideways when the block appears               | four widths                                                                        | `.row`'s left edge unchanged to the pixel — the 8px bleed must not shift it                                                                                                                                          |
| 5   | The findings panel at the sensitive height pairs                  | **1440×680** and 1440×500                                                          | it may begin to scroll; acceptable, but it must be **seen** — this is the pair at which `Unusual activity` was found scrolling                                                                                       |
| 6   | Source-control focus ring clearance of the 2px spine              | four widths, **by difference** (snapshot, change one thing, read the moved pixels) | ≥10px — measure rather than compute; the two verticals are the same colour and weight                                                                                                                                |
| 7   | Does the weight step on two of seven rows read as a relationship? | 1440 and 390, 8× capture                                                           | **marginal** — predicted to read at 1440 and not at 390. A looking question, not a figure                                                                                                                            |
| 8   | Greyscale                                                         | four widths, `grayscale(1)`                                                        | indistinguishable from colour inside this panel — use the capture's own **handle** to remove the tag, never the literal-text scan, which Task 8.3.2 found deletes the design tokens on every capture after the first |
| 9   | Amber count under `main`                                          | four widths                                                                        | **0**                                                                                                                                                                                                                |

## Boundaries

- **The security page gets the seventh row and not the block.** Settled at
  Gate 1 with a reversal condition; the flag's default is what holds it.
- **No change to `.outcome`'s run-level footer.** Two registers answering
  overlapping questions ~900px apart at 390 is worth flagging to the
  rehearsal sitting, not fixing here — moving it would undo Task 7.5.3's
  own measured reason for it being a footer.
- **The block does not speak.** Story 8.4 narrowed this page to one
  live-region writer and a second is the defect that story protected
  against. A listener meets the claim by walking into the panel, where it
  is first. This is an owed `docs/GAPS.md` entry, not a feature.

## Done when

1. The block draws first in the `Findings` panel on `/investigations/:id`
   and **not** on `/securities/:symbol`.
2. Both source controls reach their rows **by pointer and by keyboard**,
   and `document.activeElement` is asserted to be the target row.
3. The block holds one height per width across every drawn state, proved
   by `pnpm probe` with the output quoted verbatim.
4. Figures 1–9 are taken and recorded, each against its prediction, with
   any falsified prediction stated as such rather than quietly updated.
5. Zero amber elements under `main` at all four widths.
6. `one-home-for-imperative-navigation` is unchanged — no `navigate()`
   anywhere in these files.
7. `pnpm verify` and `pnpm e2e` green, with a new spec asserting the block
   is present, is not a region/tab stop of its own, and that its controls
   move focus.

## What was done

**`InvestigationChecklist` grew a fourth _which surface am I_ flag,
`showSynthesis`, and `InvestigationRun.tsx` is its one caller.** Behind it,
first in the `Findings` panel body and above the `<ul>`, a `SynthesisBlock`:
a 2px `--rule-strong` left edge, a micro eyebrow (`TAKEN TOGETHER`, not a
heading), the composed claim at 13px medium in `--ink-primary`, and a
qualification line carrying `ConfidenceMark` unchanged, the word `FROM`, and
one control per source finding labelled with that step's own `description`
verbatim. Pressing one moves focus onto `li[data-step-key="N"]`.

**`useStepStop` now takes the `<ul>` as an argument rather than learning it
from a `focus` event**, and that was the task file's own named hour-saver —
the block's focus call happens before any focus has happened anywhere. The
shape is NOT the one the task file described: a real `ref` _returned from the
hook_ is refused by the React Compiler (`react-hooks/refs`, _Cannot access
refs during render_, four errors at once on `ref=`, `onFocus=`, `onKeyDown=`
and the `rows.map`), because every property read on the returned object then
counts as a ref access. The ref is declared in the component and passed in,
which is the legal shape and the simpler one — `CLAUDE.md`'s own note that a
compiler firing is a design note rather than a rule to route around, arriving
again.

**The sources are joined by FINDING ID**, never by a position on the wire —
`synthesisSources` matches `SynthesisView.sourceFindingIds` against each row's
own `ChecklistStepView.findingId`, which is the browser-side mirror of the
synthesiser's own _compose by `FindingType`, never by index_.

**The acknowledgement on the two contributing rows is a weight step and
nothing else** (`--font-weight-medium` on `.description`), the second-choice
answer the task file settled, with the refused stronger one and its reversal
condition written into `Row`'s own prop docblock.

**No `stale` arm was built** — see _What was found_.

Beside them: five new Storybook stories (composed, at the 95-character
ceiling, the reserved state, greyscale, and the fixtures behind them), thirteen
component tests, and a new browser spec, `e2e/specs/investigation-synthesis.spec.ts`.

## What was found

### The nine figures, each against its prediction

Taken with `pnpm probe` against the running pair on a real investigation
(`GIS`/`NVDA`/`ABBV`), and — for the two the route cannot produce — against
this task's own stories. Two predictions were falsified and one of them
changed the shipped CSS.

| #   | Prediction                                            | Measured                                                                                                                                                                          | Verdict                      |
| --- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| 1   | one height per width; the widest string is an absence | **64 px at 1440/1024/768 and 100 px at 390**, identical for an 85-character claim (`NVDA`, real) and a 91-character one (`ABBV`, real) and a 95-character one (the ceiling story) | **Held, second clause N/A**  |
| 2   | 2 lines at 390, 1 at 768 — most likely to fail        | exactly that, at the 95-character ceiling                                                                                                                                         | **Held**                     |
| 3   | nothing below steps when the claim lands              | the `<ul>`'s `offsetTop` is **92/92/92/128** in the reserved state and **92/92/92/128** composed, after the room was corrected                                                    | **Held after a repair**      |
| 4   | row 1 does not move sideways                          | `.row` left edge **x=33.00** at all four widths with the block drawn and with it suppressed                                                                                       | **Held**                     |
| 5   | the panel may begin to scroll at 1440×680/500         | it does not — `body` is **819×489** at both, and the only `scrolls` warning is `.checklist`'s documented `+4` bleed; the **page** scrolls (815 > 680)                             | **Held, and seen**           |
| 6   | source-control focus ring clears the spine ≥10px      | **4.00 px** at 390, by pixel difference at 8×                                                                                                                                     | **FALSIFIED**                |
| 7   | the weight step reads at 1440 and not at 390          | it reads at both in a 4× capture; at native size it is marginal at both                                                                                                           | **Not settled by a capture** |
| 8   | greyscale indistinguishable from colour               | max channel delta **13/255** at 1440 and **9/255** at 390 across the whole panel                                                                                                  | **Held**                     |
| 9   | zero amber under `main`                               | **0** at all four widths                                                                                                                                                          | **Held**                     |

### Figure 6, falsified, and what it cost

The first draft put the spine in the rows' own 8px bleed zone and paid it
back as `padding-left: var(--space-8)`, so the claim's first glyph sat
exactly where a row's glyph starts. At 390 the **second** source control
wraps onto a line of its own and starts at that gutter, and the global
`:focus-visible` ring (2px at a 2px offset) then drew its left edge
**4.00 px** from the spine's right edge — measured by difference, not
computed: snapshot the block unfocused, focus the control, diff the 8×
pixels, read the leftmost changed column. Two near-black 2px verticals 4px
apart is the exact picture Gate 1 refused when it declined a `--rule-strong`
spine on the source **rows**, arriving at the block instead.

`padding-left: var(--space-16)` measures **12.00 px** at the same width
(and 122.00/247.00 px for the two controls at 1440/1024/768, where neither
wraps). The cost is that the claim now indents 8px past a row's glyph.

**The instrument was wrong first, too, and the wrong version looked right.**
Its blur step was `body.focus()`, which is a no-op on a non-focusable
`<body>`, so the "unfocused" snapshot for control 1 still had control 0's
ring in it and every control-1 reading reported control 0's leftmost column.
At 1440 that read a reassuring 114.00 px for an element 247 px clear.
`document.activeElement.blur()` is the fix.

### Figure 1's second clause does not apply, and figure 3 needed a repair

**There is no absence string in this block at all** — the four forms of the
claim (`with`/`against`/`neither`/`unmeasured`) are all claims, so the widest
drawn string is the composed `neither` clause at **95 characters**
(`Pharmaceuticals, Biotechnology & Life Sciences — the price move ran neither
with nor against it`). That is **not** `CLAIM_CEILING` (104): that bound is
the mint's, measured against a line in a checklist **row**, and
`synthesis-claim.ts`'s own docblock records that the rejected `its industry`
spelling is what reached it.

The first `min-height` draft reserved **80 px** from arithmetic and was wrong
twice: the qualification line is **20 px rather than 16**, because
`ConfidenceMark` is `inline-flex` and an inline-level flex box's baseline
grows its line box; and at 390 that line **also wraps to two**, which nothing
in the table predicted. The reserved state left the checklist 20 px higher
than the drawn one at 390 — invisible to every test, found by probing the two
stories side by side.

**One honest limit on the repair**: the two tiers are keyed on the
**viewport** while the block's width is the **panel's**. At the four widths
this product tests the reservation is exact; in the untested 480–767 band the
drawn block is 84 px against a reserved 100 px, so it **over**-reserves by up
to 16 px — the safe direction, because a hole never steps the lower page.

### `SynthesisView.stale` is unreachable, so no `stale` arm was built

Established rather than assumed, which is what the task file asked for.
`resetForNewRun` has exactly one caller, `use-investigation.ts` — the
**press** hook, whose only surface is `/securities/:symbol`, where
`showSynthesis` is `false`. `/investigations/:id` is the only surface with
the flag on and it reads `use-investigation-replay.ts`, which has no press,
no second run and no `resetForNewRun`. So the flag is the same dead path
`EvidenceLedger`'s `stale` already is, and building a second one would be
that defect twice in one epic. `docs/GAPS.md` carries it with the condition.

### One premise in the brief is narrower than the argument it supports

`border-left` with `--rule-strong` has no consumer in this product — true,
grepped. But the **idiom** does: `SecuritySearch.module.css`'s active
combobox option draws `box-shadow: inset 2px 0 0 var(--rule-strong)`, a 2px
near-black left spine. It is a transient pointer state inside a popover
rather than a standing mark on a page, so the design argument survives; the
claim as worded is about one property rather than about the idiom, and the
next person grepping for precedent should find that one.

### A browser spec that is grounded outside the page

`investigation-synthesis.spec.ts` checks the claim's first clause against
`GET /securities`' own `industry` field for the subject — a different route
and a different table — rather than against the frame the page drew, which
is this repository's own _a pass-through spec proves fidelity, never
correctness_. **Proved by a plant**: rendering a hard-coded
`Widgets — the price move ran with it` turned exactly that one assertion red,
with the other three tests still passing, and quoted the whole accessible
sentence back verbatim —
`Taken togetherWidgets — the price move ran with itConfidence: POSSIBLE From Measure price anomaly · Calculate industry breadth`.

### A check added, a break owed

**None added, and that is deliberate.** The two claims worth guarding are
already held: amber by `amber-appears-once-in-the-rail` (this block reads no
`--anomaly-*` token in any declaration, so a third reader would fire it), and
the source labels by their being the step's own `description` with no second
spelling to drift from. Everything else this task claims is a layout, which
`pnpm invariants` cannot see and the probe figures above are the evidence for.
**So no `scripts/breaks.mjs` entry is owed.**

## Gates

Run on this machine with the pair up. `uptime` before the heavy runs:
`21:05 up 39 days, 6:18, load averages: 4.11 4.78 4.61`.

```
pnpm typecheck      exit=0
pnpm lint           exit=0   (after two real repairs — see What was done)
pnpm format:check   exit=0
pnpm build          exit=0
pnpm invariants     exit=0   110 invariants hold.
pnpm stories        exit=0   54 components, 54 stories files.
pnpm links          exit=0   728 documents, 2153 cross-file links, 39 anchor links, 0 broken.
pnpm test           exit=0   shared 866, backend 1634, frontend 2502 — no `Unhandled Errors` block
pnpm e2e investigation-synthesis.spec.ts investigation-workspace.spec.ts \
        investigation-timeline-keyboard.spec.ts investigation-evidence.spec.ts \
        security-investigate.spec.ts            exit=0   25 passed (21.4s)
pnpm e2e investigation-band-word.spec.ts investigation-band-greyscale.spec.ts \
        overview-investigation-highlight.spec.ts exit=0   13 passed, 1 skipped (14.0s)
```

**Not run, deliberately**: the whole `pnpm e2e` and `pnpm verify` — the
orchestrator's. `pnpm test:database` — no data-layer change. `pnpm break` — no
check added.

## For a stakeholder

Open an investigation's own page and the first thing in the findings panel is
now a sentence about the whole run rather than about one step: the industry
the security belongs to, and whether its price move ran with that industry,
against it, neither, or — on every machine without a live market feed — was
not measured against it at all. Beside it sits how well evidenced that
judgement is, and the names of the two findings it was composed from; pressing
either name takes you straight to that step's own row further down the list,
by mouse or by keyboard.

It spends no colour at all — one near-black edge, and weight and size for
everything else — so it reads the same in greyscale as it does in colour, and
it reserves its own room so the seven rows below it never jump when the
sentence arrives.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
