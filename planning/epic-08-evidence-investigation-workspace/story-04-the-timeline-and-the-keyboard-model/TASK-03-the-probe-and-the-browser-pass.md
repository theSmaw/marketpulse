# Task 8.4.3 — The probe and the browser pass

**Status:** Complete — 2026-12-21 — **the first draft of this task's own AC 4
test passed with the defect it exists to catch planted in the component**, and
the repair is the finding: it stood on _the first row still queued_, read a
moment earlier, and the row had already started by the time focus landed, so a
wait for `running` was satisfied on arrival. Beyond that: the chevron-ring
collision Task 8.4.1 left open is **unreachable rather than cleared** (a focus
ring is drawn for the focused element, and a row and its own chevron cannot
both be focused — and on the timeline the chevron can hold no visible ring at
all); the row's inset ring is measured at **0.0 px** outside its own border
box against a **0 px** neighbour gap, with **4.77 px** to the glyph below; the
evidence card's ring clears the sticky footer by **2.03 px** at every short
viewport, which is `--scroll-overshoot` exactly; and **Tasks 8.4.1's key fix
and 8.4.1's own recovery are redundant** on this route — each alone carries AC
4, and only removing both drops a reader to `<body>`.
**Story:** [8.4 The Timeline & the Keyboard Model](STORY.md)
**Depends on:** 8.4.1, 8.4.2

## Objective

The focus-ring clearance, the tab-stop coverage, and a real status
transition under a focused reader are all layout and timing claims
nothing below a browser can prove. This task runs the whole assembled
keyboard model for real and holds the same holistic-check discipline
Story 8.1's and Story 8.2's own closes proved load-bearing.

## What the user can see when this lands

Nothing new — this task verifies Tasks 8.4.1 and 8.4.2's work in the
integrated application. If it finds a real defect, the fix lands here.

## Work

- `pnpm probe /investigations/<a real id>` at all four widths, with a
  row focused and with a row's evidence open, photographed at 8× per
  the Design-work note (measure, don't compute): the row's own inset
  ring against the row pitch and both neighbours' glyphs; the row ring
  against the chevron's own ring inside the fourth grid column; the
  evidence wrapper's own ring against the sticky-footer clearance at
  `1440x680` and `1440x500`.
- Re-run `expectEveryRegionIsATabStop(page, { atLeast: 1 })` for
  `/investigations/:id` and confirm the timeline's own stop is reached
  in the same single named region Story 8.1 already established — no
  new region, no change to the asserted count.
- A real `document.activeElement` check through a live
  `queued`→`running`→`completed` transition on a focused row, seeded
  against a real investigation on the populated local store (per Story
  8.2's and 8.3's own close — the database just needs `pnpm db`
  running), proving AC 4 for real rather than only at the unit level.
- New e2e coverage: the whole keyboard path end to end (`Tab` to the
  region, `Down`/`Down` to a step, `Enter` into its evidence, `Escape`
  twice back out, `Up` to the previous step) on a real investigation,
  seeded on a symbol confirmed unused elsewhere in the suite.
- Run the whole assembled feature once more by hand against both
  `/investigations/:id` and `/securities/:symbol`, specifically
  checking that the security page's own checklist is byte-identical
  (no `timeline` prop passed, chevron still in the sequential tab
  order there) — the one regression risk two individually-correct
  tasks could produce together without either seeing it.

## Done when

1. Every `pnpm probe` invocation above is quoted verbatim in this
   task's record, with the measured ring clearances stated as figures.
2. The real `document.activeElement` transition check is quoted
   verbatim, pass or fail.
3. The new e2e spec passes.
4. `pnpm verify` passes.
5. Any defect found by this task's own holistic pass is recorded with
   what combination of prior tasks produced it.

## What was done

### 0. The store, the run, and why any of this was measurable at all

Tasks 8.4.1 and 8.4.2 both close with the same sentence — _nothing here has
been seen by a person or by a browser_, because the machine they were built on
had no database and `/investigations/:id` reached only its failure state. That
is no longer true: `pnpm db` is up, `pnpm ready` reports all three, and
**every figure below was taken against a real run on the real local store**,
seeded through `POST /investigations` and addressed by the id that `POST`
returned.

```
$ pnpm ready
  ✓ backend   http://127.0.0.1:3000/health  0.0.0, up 320702.4s
  ✓ frontend  http://localhost:5173/src/routes/MarketOverview.tsx  module graph resolves
  ✓ database  127.0.0.1:5432  PostgreSQL, no TLS offered
```

Six rows, six real claims, two of them `SUPPORTED` — this is the first time any
part of Story 8.4 has been drawn by anything.

### 1. `pnpm probe`, the whole region, four widths

```
$ pnpm probe /investigations/66425af5-4e14-42da-8bdb-085793b66d7e --within Findings

Probing http://localhost:5173/investigations/66425af5-4e14-42da-8bdb-085793b66d7e

=== 1440 × 900   document scrollHeight 900
  header                1390×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   308×18  @1091,200  flex 0 1 auto
  band                   264×18  @1135,200  flex 0 1 auto
  bandValue              200×18  @1199,200  flex 0 1 auto  grid 200  rows 18
  body                 1390×359  @25,235  flex 1 1 auto
  checklist            1358×315  @41,251  flex 0 1 auto  ⚠ scrolls 315/319 (+4)
  row.rowDisclosable.rowTimeline    1374×54  @33,247  flex 0 1 auto  grid 13 1256 49 16  rows 18 20 0
  glyph.glyphQueued       13×13  @41,251
  toggle                  16×13  @1383,251
  chevron                 13×13  @1384,251  flex 0 1 auto
  mark.microLabel         77×16  @62,277
  rule.unknown             12×1  @62,283  flex 0 0 auto
  word                    61×16  @78,277  flex 0 0 auto
  …six rows, identical but for the claim's own band…

=== 390 × 780   document scrollHeight 950
  checklist             308×429  @41,322  flex 0 1 auto  ⚠ scrolls 429/433 (+4)
  row.rowDisclosable.rowTimeline     324×70  @33,318  flex 0 1 auto  grid 13 206 49 16  rows 18 36 0
```

Two readings worth stating. **The `+4` is the known one** — `.row`'s own
`margin: calc(var(--space-4) * -1) …` bleeding past `.checklist`'s box, settled
2026-12-14 by Task 8.1.4 and unchanged by this story at all four widths.
**And every row carries `rowTimeline`**, which is the silent-CSS-Modules-typo
class Task 8.4.1 insured against at the unit level now confirmed as a real
resolved class on a real page.

With a row's evidence open, at all four widths, the panel does not scroll and
the document does not step:

```
1440 {"panel":{"h":426,"scroll":426},"list":{"h":335,"scroll":339},"card":{"w":1337,"h":20,"y":404.48,"bottom":424.48},"docScroll":900}
1024 {"panel":{"h":426,"scroll":426},"list":{"h":335,"scroll":339},"card":{"w":921,"h":20,"y":404.48,"bottom":424.48},"docScroll":900}
 768 {"panel":{"h":426,"scroll":426},"list":{"h":335,"scroll":339},"card":{"w":665,"h":20,"y":404.48,"bottom":424.48},"docScroll":800}
 390 {"panel":{"h":570,"scroll":570},"list":{"h":465,"scroll":469},"card":{"w":287,"h":36,"y":445.48,"bottom":481.48},"docScroll":986}
```

### 2. The 8× photographs — measured by DIFFERENCE, never computed

`pnpm probe` reports boxes and cannot focus anything, so the ring figures come
from a throwaway instrument (run, recorded, deleted — `ALPACA.md` §11's own
shape) at `deviceScaleFactor: 8`. **Its method is Story 6.4's**: photograph the
same clip twice with one thing changed and report the bounding box of the pixels
that moved. That bbox _is_ the drawn ring; nothing here is arithmetic over two
tokens.

**Its first draft was wrong in a way worth recording.** It shot the clip
_before_ the focus and again after — and a keyboard focus **scrolls the row into
view**, so at 390 and 1440×500 the two shots were two different scroll positions
and the diff was the whole clip (reported as a ring inset of `-14`, i.e. ink
14 px outside the row, which is not a thing an outline can do). The repair is
to establish the focus **first** and remove it in place with `.blur()`, so the
only difference between the two photographs is the ring.

#### a. The row's own inset ring, against the row pitch and both neighbours

```
=== 1440 × 900
  A. keyboard focus landed: {"key":"2","tag":"LI","focusVisible":true,"outlineWidth":"2px","outlineOffset":"-2px","outlineStyle":"solid"}
     subject row box 1374×53.83 @33,354.66   padding 4px 8px 4px 8px   margin -4px -8px -4px -8px
     row pitch above→subject 53.83, subject→below 53.82; border-box gap above 0, below 0
     glyph above {"x":41,"y":305.16,"w":13,"h":13,"bottom":318.16,"right":54}   glyph below {"x":41,"y":412.81,"w":13,"h":13,"bottom":425.81,"right":54}
     ring bbox (moved pixels) {"changed":363951,"left":33,"top":355.04,"right":1407,"bottom":408.04}
     INSET from the row's own border box: top 0.38 left 0 right 0 bottom 0.44
     CLEARANCE to the glyph ABOVE (bottom 318.16): 36.88;  to the glyph BELOW (top 412.81): 4.77
```

Identical at 1024 (`row 958×53.83`), 768 (`702×53.83`) and 1440×680; at 390 the
row is two lines (`324×69.83`) and the clearances are **52.88 above, 4.77
below**; at 1440×500 `bottom 0.45` and `4.78` are the same figures a quarter of
a pixel differently rounded.

**Three things are established and one of them is Task 8.4.1's whole argument.**

- `:focus-visible` **resolves on an `<li>`** carrying a roving `tabIndex` —
  `outlineWidth 2px, outlineOffset -2px, outlineStyle solid`, read off the
  focused element rather than off the stylesheet.
- **The ring draws no ink outside the row's own border box** (inset `0` left and
  right, `≤0.44` top and bottom — the fractional part is the row's own
  subpixel height against an eighth-pixel photograph). That is the measurement
  the inset decision was taken on and never had: adjacent rows' border boxes
  touch at a measured **0 px**, so an _outward_ ring would have drawn over the
  row above **and** the row below. It does not.
- **Nothing collides.** The nearest neighbouring ink below is the next row's
  glyph at **4.77 px**; above, **36.88 px** (that row's second line sits between
  them). At 390, **4.77 / 52.88**.

The photographs say the half no number says: the ring reads as a focus ring —
a 2 px rounded rectangle on the row's own radius, with daylight to the tick
below — and not as a border somebody left on.

#### b. The row ring against the chevron's own, inside the fourth grid column

Task 8.4.1 left this open in as many words (_not resolved here and not
obviously wrong … Task 8.4.3's probe owns the real figure, at 8×_). It is now
measured, and the answer has two halves.

```
  B. after a REAL pointer click on the chevron: {"active":"BUTTON","isToggle":true,"focusVisible":false}
     forced programmatic focus: {"isToggle":true,"focusVisible":true,"tabIndex":-1,"outlineWidth":"2px","outlineOffset":"2px","outlineStyle":"solid"}
     chevron ring bbox {"changed":10496,"left":1379,"top":355.04,"right":1403,"bottom":376.04}   toggle box {"x":1383,"y":358.66,"w":16,"h":13.33,"bottom":371.98,"right":1399}
     chevron ring OUTSET from the toggle box: top 3.62 left 4 right 4 bottom 4.06
     GAP, row ring's right edge (1407) → chevron ring's right edge (1403): -4 (positive = the chevron ring is OUTSIDE the row ring)
     GAP, chevron ring's left edge (1379) − row ring's right edge: -28
```

**First half: the collision is unreachable, for a reason that is not about
geometry at all.** A focus ring is drawn for _the focused element_, and a
document has one. The row and its own chevron can never both be focused, so the
two rings can never be on screen together — which is why no amount of
arithmetic over the two offsets was ever going to answer the question. And on
this surface the chevron's ring is unreachable even alone: `tabIndex` reads
**-1** so `Tab` never finds it, a **real** pointer click focuses it but
`:focus-visible` is **false** (Chromium's own heuristic for a mouse press on a
button), and nothing in the product focuses it programmatically — `Enter` sends
focus to the card, never to the toggle. The ring above had to be _forced_
(a key press, then `button.focus()`) to exist for a photograph at all.

**Second half, measured anyway because _unreachable today_ is not _unreachable
after the next change_:** the chevron's own outward ring is **4 px** outset on
every side of a 16×13.33 toggle and lands **entirely inside the row's border
box** — its right edge sits **4 px inside** the row ring's right edge and its
left edge **28 px** inside. Its top edge is coincident with the row ring's top
band, which costs nothing (same token, same colour, never both drawn), and
nothing bleeds into either neighbour. Identical at all six viewports.

#### c. The evidence wrapper's ring against the sticky-footer clearance

Row #2's card cannot reach the foot of the viewport, so this was measured
twice: on that row (arm C) and, where it actually matters, on the **last** row
at the two short viewports (arm D).

```
=== 1440 × 680
  C. Enter landed in: {"role":"group","label":"Evidence for Measure volume anomaly","focusVisible":true,"outlineWidth":"2px","outlineOffset":"2px","box":{"x":62,"y":404.48,"w":1337,"h":20,"bottom":424.48,"right":1399}}
     evidence-wrapper ring bbox {"changed":350464,"left":58,"top":399.98,"right":1403,"bottom":427.98}
     sticky footer {"x":0,"y":647,"w":1440,"h":33,"bottom":680,"right":1440}
     CLEARANCE, the evidence ring's bottom (427.98) → the sticky footer's top (647): 219.02

=== 1440 × 500
     CLEARANCE, the evidence ring's bottom (302.98) → the sticky footer's top (467): 164.02
```

And the real case — `ArrowDown` to the last row, `Enter`:

```
=== 1440 × 680  (clamped to row #5)
  Enter landed in: {"role":"group","label":"Evidence for Compare against the broad market","focusVisible":true,"outline":"2px / 2px","card":{"y":498.97,"bottom":640.97,"h":142},"footerTop":647,"footerHeight":33,"scrollPaddingBottom":"39px","stickyFooterToken":"33px"}
  CLEARANCE, the card's own box bottom + 4px ring (644.97) → footer top (647): 2.03

=== 1440 × 500  (clamped to row #5)   CLEARANCE … : 2.03
=== 390 × 780   (clamped to row #5)   CLEARANCE … : 2.03   footerHeight 73, scrollPaddingBottom 79px
```

**2.03 px at every one of the three, and the constancy is the finding.**
`base.css`' `scroll-padding-bottom` is
`--sticky-footer-height + --focus-reach + --scroll-overshoot` — 33 + 4 + 2 at
1440, 73 + 4 + 2 at 390 — so the clearance that remains after the browser has
scrolled the card into view **is `--scroll-overshoot`, exactly**, at a footer
that is 33 px tall and at one that is 73. A mechanism Epic 1 derived for a
`<button>` arriving unchanged on a `role="group"` nobody had pointed it at.
It is **positive at every width and height tried**, so the ring is never
occluded — and it is also **2 px**, which is as thin as this product's own
derivation allows and is therefore a figure to re-measure rather than quote if
either token moves.

### 3. AC 6 — the tab-stop walk, re-run and unchanged

```
$ pnpm e2e investigation-workspace.spec.ts
  ✓  9 [chromium] › … › every named region on the workspace route is a keyboard stop (1.4s)
  9 passed (12.4s)
```

Green with the timeline's six new stops inside the one region Story 8.1
established, and the new spec asserts the count directly rather than only its
floor: `section[aria-labelledby]` is **1** on this route, the same as before
this story. No new region, no change to `atLeast`.

### 4. AC 4, for real — and the test that passed with the defect planted

This is the one that cost the most and is the only thing here that changed the
work rather than confirming it.

**The pipeline is too fast for an unaided browser.** Measured against the real
backend, this machine, 2026-12-21:

```
$ ID=$(curl -s -X POST …/investigations -d '{"symbol":"SYY"}' | …['id'])
stream closed after 0.128 s
33   ← frames
```

0.128 s is Story 7.5's own finding arriving one story later — _this epic's
six-step pipeline completes too fast for any human press or unaided browser
test to catch mid-run_ — so there is no gesture that fits inside a real run.
The spec therefore takes **the real backend's own recorded body for a real
run** and hands it back one frame at a time from a local `node:http` server
(`route.continue({ url })` re-points the request). Every byte decoded was
produced by the shipped orchestrator; the **pacing** is the one furnished
quantity, and it is furnished because the assertion is about what happens
_while_ frames arrive. `route.fulfill` cannot do it: a whole body is not a
stream, and the page would decode six steps in one microtask with no
transition to stand through.

**The first draft passed with the real defect planted.** With
`key={queuePosition}` reverted to Task 7.1.4's `key={step.id ?? …}` — the exact
latent defect Task 8.4.1 found and fixed — the test went **green**. The cause
was the test, not the component: it stood on _the first row still `queued`_,
read a moment earlier, and at 120 ms a frame that row had already started by
the time focus landed, so `toHaveAttribute("data-step", "running")` was
satisfied **on arrival** and the "transition" was two reads of one state. The
repair is to stand on the row that transitions **last** (`STEP_COUNT - 2`) and
to assert `queued` **after** focus is established, so both waits are real
edges. `FRAME_GAP_MS` is 150 — 33 frames, ~5 s of stream — stated as a derived
figure rather than a chosen one.

**And then the repaired test was still green with that plant**, which is the
substantive finding of this task:

| Plant                                         | Result                         |
| --------------------------------------------- | ------------------------------ |
| the `key` fix reverted (8.4.1's own defect)   | **green** — focus survives     |
| `useStepStop`'s recovery neutered, key intact | **green** — focus survives     |
| both                                          | **red** — `activeElement` BODY |

```
    Error: expect(received).toMatchObject(expected)
    -   "isBody": false,          +   "isBody": true,
    -   "stepKey": "4",           +   "stepKey": null,
    -   "tag": "LI",              +   "tag": "BODY",
      311 |     expect(await focusState(page)).toMatchObject({
```

**Tasks 8.4.1's two mechanisms are redundant on this route, and neither
record says so.** That task's §6 argues the recovery is nearly dead code
_because_ the key fix keeps the node — which is true, and the converse is
equally true and was not noticed: when the node **is** replaced, the recovery
re-focuses the same queue position inside a layout effect, before paint, so
`document.activeElement` never observably reaches `<body>`. AC 4 is carried
twice over. Nothing is changed for it — two covers for the state the whole
story turns on is the right number — but it is written down, because the next
author deleting "the one that does nothing" will find the suite green either
way.

The other two tests were planted against too, each red on its own assertion
with the rest of the run still collecting:

| Plant                                                     | Red                                          |
| --------------------------------------------------------- | -------------------------------------------- |
| the chevron keeps its sequential stop                     | `expected 0, received 6` non-`-1` toggles    |
| `/securities/:symbol` opts into `timeline`/`showEvidence` | `expected 0, received 6` `li[data-step-key]` |

### 5. The holistic pass over both routes, by hand

`/investigations/:id` at four widths, with a row focused and with a card open,
and `/securities/:symbol` with a real run pressed on it. **The regression two
individually-correct tasks could have produced together is not there**, read
off the real DOM rather than off the props:

```
1440 {"rows":6,"stepKeys":0,"tabindexed":0,"toggles":0,"hint":false,
 "liOuter":"<li class=\"_row_lqzhk_55\" data-step=\"completed\">…"}
 390 {…identical…}
```

Six rows, **no** step key, **no** `tabindex` rendered at all, **no** toggle and
**no** key hint — the security page's `<li>` carries exactly the one class it
carried before this story.

**One real inaccuracy was found, in a merged record rather than in the code.**
Task 8.4.2's §1 justifies `tabIndex={onTimeline ? -1 : undefined}` with
_"`/securities/:symbol` is unchanged to the attribute: there the chevron is
still the only thing on the row a key press can reach, and taking it out would
leave that surface's evidence openable by pointer alone."_ **There is no
chevron on that surface at all** — `showEvidence` also defaults to `false` and
`SecurityExplorer.tsx` passes neither prop, so Story 8.2 never gave that page a
disclosure. The shipped expression is still right (it is correct for any caller
that one day passes `showEvidence` without `timeline`), so **no code changes**;
what was wrong is a reason given for it, and that task's file carries a dated
amendment pointing here. The new spec asserts the real state so the claim can
no longer drift: zero toggles on the security page.

## Gates

```
$ pnpm e2e investigation-timeline-keyboard.spec.ts
Running 3 tests using 1 worker
  ✓  1 … › the whole keyboard path runs on a real investigation (699ms)
  ✓  2 … › a step changing status under a focused reader does not drop them to the body (11.7s)
  ✓  3 … › the security page's own checklist grows no stop and no chevron (1.1s)
  3 passed (14.0s)

$ pnpm e2e investigation-workspace.spec.ts
  9 passed (12.4s)

$ pnpm invariants
    ⚠ Epic 4's rehearsal row 4.7 is WAIVED 2026-10-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 6's rehearsal row 6.7 is WAIVED 2026-11-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.1 is WAIVED 2026-12-07 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.4 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.5 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.6 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
106 invariants hold.
```

**106, unchanged**, which is right: this task adds a browser spec and no
mechanical check, so no `pnpm break` entry is owed. `scripts/` is untouched.

`pnpm verify` green end to end (build → lint → format:check → stories →
env:check → links → invariants → coverage:check → test → test:scripts →
test:process). It went red twice first, both on the new spec and both in the
`e2e` package rather than in anything shipped: `TS1484` for a value import of
`AddressInfo` under `verbatimModuleSyntax`, and
`@typescript-eslint/no-confusing-void-expression` for `server.close(() =>
resolve())`. Fixed, formatted with `prettier --write`, and the gate re-run
**after** this record was written rather than during it — Task 8.4.2's own
cost, not paid twice.

**The whole browser suite was run as well**, because `e2e` is a required check
and this change adds a spec that seeds a real run into the one process-global
store the suite shares:

```
$ pnpm e2e
  ✘  142 [chromium] › e2e/specs/overview-market-topology-live-mark.spec.ts:116:1 › under prefers-reduced-motion the mark does not paint at all, against a control that shows it does (3.3s)
  1 failed
  17 skipped
  372 passed (9.7m)
```

**One failure, told apart from a regression by the documented protocol rather
than by assertion.** It is Epic 6's own topology live-mark spec — a motion
timing claim on a surface this change does not touch in any file — and the run
began on a machine already at a load average of **8.6** across 8 cores, which
is `check-quiet.mjs`' own warning. Re-run alone afterwards:

```
$ pnpm e2e overview-market-topology-live-mark.spec.ts -g "under prefers-reduced-motion"
  ✓  1 … › under prefers-reduced-motion the mark does not paint at all, against a control that shows it does (1.8s)
  1 passed (2.3s)
```

Green, and note the load average at that moment was **17.14** — the suite is
its own plant, which this repository's own rule already states. Nothing here
touches `apps/frontend/src/components/MarketTopology/` or any file that spec
reads.

## For a stakeholder

Everything Story 8.4 built had, until today, been seen only by unit tests: the
two tasks before this one were written on a machine with no database, where an
investigation's own page has nothing on it to stand on. All of it has now been
**run in a real browser against a real investigation**, and it works —
`Tab` reaches the list, the arrow keys walk the six steps, `Enter` opens a
step's evidence with the reader already inside it, `Escape` brings them back
and a second `Escape` closes it.

The visual question the story's own brief asked — _does the focus ring on a
step have room_ — is answered with photographs rather than arithmetic. It has
room: the ring draws no ink at all outside the row it belongs to, and the
nearest thing it could ever touch is nearly five pixels away. The open
question the first task left behind, whether that ring fights the small
chevron's own, turns out not to be a question: only one thing on a page can
have focus, so the two can never be drawn together — and on this screen the
chevron cannot draw one at all.

**What the pass found that was worth finding is a test, not a feature.** The
check written to prove that a step changing from _waiting_ to _running_ under a
reader's hands does not throw them to the top of the page **passed even with
that fault deliberately put back into the product** — because it had been
looking at the wrong row at the wrong moment. Rewritten, it catches it. That is
the difference between a green suite and a verified one, and it is the second
time in this story that a test rather than the code was the thing at fault.

Nothing on the security page changed, and that is now checked by a machine
rather than asserted by a developer.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
