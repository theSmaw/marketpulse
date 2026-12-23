# Task 8.6.4 — The synthesis block on the workspace

**Status:** Not started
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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
