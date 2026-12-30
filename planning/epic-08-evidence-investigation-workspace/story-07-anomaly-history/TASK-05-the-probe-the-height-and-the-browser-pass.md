# Task 8.7.5 — The probe, the height, and the browser pass

**Status:** Not started
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** 8.7.4

## Objective

Every height, column width, row count and occlusion claim in this story is
**arithmetic from recorded figures, not a measurement**. Nothing below
`pnpm e2e` can see a layout, and this region lands in a rail whose siblings
reserve room for it. This task takes the real numbers and proves the behaviour
in a browser.

It is also **the first time a plural history is rendered by anything** — the
region's own subject matter, which no machine and no person had seen before
this story.

## What the user can see when this lands

Possibly nothing new. What changes is that the figures in the record become
measurements, and a reader on a short viewport is no longer a guess.

## Work

### The measurements, each by difference and on the page that produced it

- `pnpm probe /securities/NVDA --within "Anomaly history"` at
  `--widths 1440,1024,768,390`, and separately at
  `--viewports 1440x900,1440x680,1440x500,390x780` — the two height pairs this
  screen is known to be sensitive at. `pnpm probe` prints `clientHeight`
  against `scrollHeight` when they differ, which is how Task 5.4.1 found a
  shipped region scrolling its own placeholder sentence.
- **The region is one height in every content state at each width** — zero
  sessions, one, four, more-than-four, all-refused, landmark, failed. Not a
  `min-height`: reserved band by band, as `RelativePerformance` does. Note
  **one height at a width**, not across widths: at 390 the derived cells stack
  and the region is legitimately taller.
- **The lower page's displacement**, recorded as a real figure rather than the
  designer's ~308 px budget. `MARKET-OVERVIEW.md` §1.4's trigger fires a fourth
  time on this screen; the Product Owner accepted it at Gate 1, and what is
  owed is the number.
- **The derived row count** (`N` named rows) comes **from the probe**, not from
  the design budget — a tolerance is measured, never argued.
- **Re-measure the rail's adjacency claim rather than citing it.**
  `VISUAL-LANGUAGE.md` records that at 1024 the three Epic 5 regions do **not**
  share a column — two land in column 2 and `Anomaly history` lands in column 1
  with two unrelated regions between — and that **nothing asserts it at any
  width**. This story is the last Epic-5-shaped region on the route and the
  natural place to either assert it or widen `docs/GAPS.md`'s entry.

### The browser pass

- **The tab stop.** `Region` is a tab stop unconditionally (ADR 0039) and this
  region already is one, so **filling it should change the tab count by zero** —
  assert that rather than assume it. Rows are **not** focusable and **not**
  anchors (Gate 1), so `expectEveryRegionIsATabStop` is the check and axe will
  be silent for the other reason.
- **The sticky-chrome budget.** `scroll-padding` does **not** help a target
  taller than the viewport, because the browser does not scroll something it
  already considers in view. Task 7.1.4 hit exactly this on
  `Abnormal-move indicators`, in this same column. **Probe 390×780 before
  believing it fits**, then let `search-keyboard.spec.ts`' walk confirm.
- **Greyscale.** The band word, the strip's heights and the direction glyph
  must each survive `grayscale(1)` — colour is never the sole encoding, and
  the price palette differs by **1.04:1** in greyscale. Use the greyscale tag
  through its own handle: Story 8.3 found that mechanism **deletes the design
  tokens and the market palette on every capture after the first in a
  sequence**, because it scans `<style>` tags for literal text that also
  appears in those stylesheets' comments.
- **An independent-recompute arm, grounded outside the frame.** A pass-through
  spec proves fidelity and never correctness — proved in this repository by
  deleting a producer's refusal and watching four specs shrug. The available
  ground here is **the store queried outside the frame**: the depth and reach
  on screen against a direct `select count(distinct observed_at) … where
security_id = X`. That catches the likely real defect (wrong security's rows,
  wrong session, a silently truncated range) and **nothing** about whether the
  scores are right.
- **The trap to avoid, named so it is not reached for:** do **not** assert the
  newest history row against `Abnormal-move indicators`' score above it. They
  are different quantities — the stored composite's only shipped consumer is
  `rankingAsOf` for `/`, and the security page's score is computed on read.
  That assertion would be flaky and wrong.

### Seeding, scoped by name

Seeding is **necessary** here — it is the only way to produce the mixed
outcome set AC 1 exists for (scored / pass-ran-no-row / no-pass). Boundaries:

- **CI, `marketpulse_bare`, and `pnpm test:database`'s own store: legitimate**,
  and in convention — `session-composite-scores.database.test.ts` already
  writes and deletes at nine sites.
- **This developer's `marketpulse` store: NOT legitimate.** It holds the only
  real composite rows on this machine, there is **no `synthetic` column and no
  provenance flag**, `recorded_at` does not distinguish a seeded row from a
  generated one, and `/`'s `Unusual activity` would immediately rank the
  fabrications. The poisoning is silent and permanent.
- **The deployed store: forbidden.** _Production only tells the truth._
- Hold that boundary with a `pnpm invariants` entry and a break, because the
  failure is silent — prefer 8.7.1's `--session` arm over seeding wherever a
  real score will do.

## Amended by Task 8.7.2 — 2026-12-29: the deployed series is still uncounted, and `--session` does not change that

> **Attribution corrected 2026-12-30.** This block was written during 8.7.1's
> own loop and originally headed _Amended by Task 8.7.1_ — but 8.7.1's commit
> (`b4efc209`) does not contain it, and a reader checking that commit for it
> would find nothing. It lands with 8.7.2. Found by that task's own review,
> and it is the same class as the two citation defects 8.7.1 itself shipped:
> a dated attribution is a claim about a commit, and a claim about a mechanism
> reads identically whether the mechanism is there or not.

8.7.1 made a past session **recoverable** — but only by a person noticing a
hole and typing the date. Three facts to carry into this task's
`docs/GAPS.md` work, and the first is a correction:

- **No hole in the deployed series has been demonstrated.** A shaping report
  inferred one from `baselines` job failures on 2026-12-25 and 2026-12-27;
  `gh run list` shows each was followed by a **same-day success**. Possible in
  principle, not observed. Do not repeat the stronger claim.
- **Nobody can count the deployed sessions.** There is no route reporting
  `session_composite_scores`' distinct-session count, and the deployed database
  is Entra-only with no password auth, so the **≤40** figure this story has
  quoted throughout is _arithmetic from `0017`'s landing date_, not a
  measurement. AC 2's figures are therefore unchecked on the one store that
  has a real history. A diagnostics route would close it cheaply; whether to
  build one is the Product Owner's, and the entry should name that rather than
  assume it.
- **Filling a deployed hole is a write to production** and needs explicit
  authorisation, every time. It would not violate _production only tells the
  truth_ — a recomputed score is a real score from real stored bars, not
  synthetic data — but it is still a production write and is nobody's to do
  unasked.

## Done when

1. Every figure in this story's record is a measurement with the command that
   produced it beside it, and no inherited number is cited unre-taken.
2. The region is proved one height in every content state at each of the four
   widths and both height pairs, with the readings in this file.
3. The displacement figure is recorded.
4. The tab count on this route is proved unchanged, and 390×780's budget is
   measured rather than assumed.
5. The greyscale captures exist and the band/strip/glyph are each legible
   without hue.
6. The independent-recompute arm passes, and what it does **not** certify is
   written down.
7. `docs/GAPS.md` gains, at minimum: no row of this history has ever been
   checked against anything outside this product **and none ever can be**
   (owner: a person, condition not command); the nineteenth standing
   screen-reader entry (the strip is `aria-hidden`, so a listener gets the
   counts and **not the shape**); and a missed nightly pass's hole — now
   recoverable via 8.7.1, which changes that entry rather than removing it.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
