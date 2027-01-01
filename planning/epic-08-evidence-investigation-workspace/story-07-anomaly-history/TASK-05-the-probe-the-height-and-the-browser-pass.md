# Task 8.7.5 — The probe, the height, and the browser pass

**Status:** Complete — 2027-01-01. The displacement is **+102 px**, the tab
count changed by **zero**, and the region is **268 px** in ten states at six
viewport pairs. One sentence in Task 8.7.3's record does not reproduce and is
dated rather than rewritten.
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

## What was measured — 2027-01-01

The lower page's displacement, measured by difference against the commit
before this region filled, is **+102 px at every width**. The region's own
section grew 263 → 365 px and `document scrollHeight` grew 20,617 → 20,719 at
1440, 23,956 → 24,058 at 1024, 30,796 → 30,898 at 768 and 32,268 → 32,370 at 390. The region's top did not move, so the displacement is wholly below it.

Taken against the running local pair (Vite dev server, the real populated
store: 8,235 score rows over 17 passes, 2026-08-14 … 2026-09-11).

`uptime` was read **before** a measurement and never during one, which is this
repository's own rule and the reason the figure is worth stating: the
one-minute load average read **5.32** before the first probe run and **6.51**
before the displacement run, and no heavy job was running beside either. It
read **63.33** immediately after `pnpm test` — which is _the suite is its own
plant_, and is why no measurement in this record was taken after that point.

**One figure in the brief is off and the correction is small**: the store holds
**490** distinct securities with at least one score, not 485. `485` is the
`scored` count **of one pass**; across seventeen passes the set is larger,
because different securities clear the 2,500-sample floor in different
sessions. Nothing in this story depends on it.

### 1. How the displacement was taken, and why it was still missing

Every earlier task in this story measured `document scrollHeight` before and
after its **own** change and found it unchanged — a different question. Nobody
had measured the region against the **placeholder it replaced**.

The five frontend files that existed at `b4efc209` were restored in place,
Vite hot-reloaded into the placeholder state, the page was measured, and the
same five were returned to `HEAD`: `api-client.ts`,
`market/anomaly-score.ts`, `market/index.ts`, `routes/SecurityExplorer.tsx`
and `components/RegionPlaceholder/RegionPlaceholder.tsx`. The four files Task
8.7.2 **created** were left on disk — once `market/index.ts` is the older one
they are imported by nothing and are not in the module graph.

| Viewport   | section before | after         | `scrollHeight`      | displacement |
| ---------- | -------------- | ------------- | ------------------- | ------------ |
| 1440 × 900 | 453 × **263**  | 453 × **365** | 20,617 → **20,719** | **+102 px**  |
| 1024 × 900 | 480 × **263**  | 480 × **365** | 23,956 → **24,058** | **+102 px**  |
| 768 × 800  | 352 × **263**  | 352 × **365** | 30,796 → **30,898** | **+102 px**  |
| 390 × 780  | 342 × **263**  | 342 × **365** | 32,268 → **32,370** | **+102 px**  |
| 1440 × 680 | 453 × **263**  | 453 × **365** | 20,617 → **20,719** | **+102 px**  |
| 1440 × 500 | 453 × **263**  | 453 × **365** | 20,617 → **20,719** | **+102 px**  |

The two figures agree: the section grew by exactly what the page below it
moved, and the region's own top is 1252 / 1531 / 1627 / 2853 on **both**
checkouts.

**It is a third of the designer's own budget**, and that is the reason it had
to be measured. The ~308 px figure this story quoted was a budget for the
**region**, and the placeholder it replaced already held 263 px of reserved
room. `MARKET-OVERVIEW.md` §1.4's trigger fires a fourth time on this screen
at **+102**, against `Relative performance`'s own **+74**.

### 2. The tab count, by difference on the same two checkouts

**Zero change, and two instruments agree** — a static count of what Chromium
considers tabbable, and a real `Tab` walk stopped on its own cycle:

| Checkout                   | tabbable | walked stops | `section[aria-labelledby]` |
| -------------------------- | -------- | ------------ | -------------------------- |
| `b4efc209` (a placeholder) | **562**  | **558**      | **8**                      |
| `HEAD` (the drawn region)  | **562**  | **558**      | **8**                      |

Identical at all six viewport pairs, and the walk's order is unchanged —
`… Relevant filings › Anomaly history › Tracked universe …` — so the region
occupies the same single stop it always did.

**What holds it going forward is the clause rather than the count**, because
562 is a fact about this store's 518-row table and is a different number on
CI. `security-anomaly-history.spec.ts` asserts the thing that makes zero true:
the region's `<section>` is `tabIndex 0` and contains **0 focusable elements
and 0 anchors**. Gate 1's _rows are not focusable and not anchors_, checked
rather than assumed — and it matters because `visibility: hidden` and
`aria-hidden` do nothing whatever to an `href`, which Epic 4 needed two sites
to repair.

### 3. One height in every content state, at six viewport pairs

**The route**, `pnpm probe /securities/NVDA --within "Anomaly history" --all`:

| Viewport   | `content` | `population` | `footer` | `header` |
| ---------- | --------- | ------------ | -------- | -------- |
| 1440 × 900 | 419 × 268 | 419 × 32     | 419 × 48 | 451 × 47 |
| 1024 × 900 | 446 × 268 | 446 × 32     | 446 × 48 | 478 × 47 |
| 768 × 800  | 318 × 268 | 318 × 32     | 318 × 48 | 350 × 47 |
| 390 × 780  | 308 × 268 | 308 × 32     | 308 × 48 | 340 × 47 |
| 1440 × 680 | 419 × 268 | 419 × 32     | 419 × 48 | 451 × 47 |
| 1440 × 500 | 419 × 268 | 419 × 32     | 419 × 48 | 451 × 47 |

`/securities/SPY` — the landmark, four `row.held` — reads **268 px** at all
six as well, with `header` at `451 × 47`: the head slot costs nothing where it
correctly falls silent, which is Task 8.7.3's claim re-taken rather than
carried.

**The Storybook states, all ten, at all six pairs**, via
`pnpm probe --story market-anomalyhistory--<state> --within "Anomaly history"
--all --viewports 1440x900,1024x900,768x800,390x780,1440x680,1440x500`:
`Scored`, `OneSession`, `PassRanAndNeverScored`, `ScoredNeverThisEquity`,
`WeightsOrFloorsChanged`, `NeverScored`, `Loading`, `Failed`, `Untracked` and
`StaleRecord` each read **419 × 268** at 1440 / 1024 / 768 / 680 / 500 and
**324 × 268** at 390. Sixty readings, one height. The 419/324 widths are the
**story canvas's** box rather than the route's column — and the claim is _one
height at a width_, never one height across widths.

**Which states have a route and which are Storybook-only**, stated rather than
left to be inferred. This store reaches **three** on the real route: a drawn
record (`/securities/NVDA`), a landmark (`/securities/SPY`) and a failed
request (`/securities/ZZZZ`, a 404 about the security). `NeverScored` is
reachable on CI and on every fresh store, and is produced in the browser suite
by aborting the request so that it is the same state on every machine.
`OneSession`, `ScoredNeverThisEquity`, `Loading` past its own floor and
`StaleRecord` have **no route on this machine**; `WeightsOrFloorsChanged` has
none on **any** machine that exists, since exactly one policy tuple has ever
been written.

### 4. The 390 × 780 budget, probed rather than reasoned about

`scroll-padding` does not help a target taller than the viewport, because the
browser will not scroll something it already considers in view — Task 7.1.4
hit exactly that on the region directly above this one. Measured by focusing
the region and reading the boxes:

```
clearance@390 = { top: 218, bottom: 583, height: 365,
                  chrome: 94, footer: 73, viewport: 780 }
```

The budget between the two sticky edges is **780 − 94 − 73 = 613 px** against
a **365 px** region, and having been focused it sits clear of the masthead by
**124 px** and of the status bar by **124 px**. **No breach, and a wide margin
rather than a narrow pass** — worth saying because the status bar at this
width grows from 109 px to 149 when the feed stops and to 169 when the backend
goes, and the worst of those still leaves **538 px**. Asserted rather than
only recorded, in `security-anomaly-history.spec.ts`.

### 5. Greyscale — all three channels survive, and somebody opened the files

`e2e/specs/security-anomaly-history-greyscale.spec.ts`, four widths, colour
and `grayscale(1)`, the tag removed **by its own handle** — Story 8.3's
repair, because the text-scan idiom deletes `tokens.css` and `market.css`
along with itself, both containing the literal `grayscale(1)` inside a
comment. Read identically at all four widths:

```
ramp = ["rgb(240, 221, 164)", "rgb(226, 181, 68)", "rgb(192, 138, 18)"]
amber under the region = 0
columns = 17   distinct heights = 16
glyphs = ▼▼▼▲   words = elevated, normal, normal, high
```

**The verdict, from `.capture/security-anomaly-history-greyscale/`** — the
region itself rather than the page, because a full-page shot of this route is
a 20,719 px column in which the region is 365 px, and the first run produced
eight files totalling 56 MB that answered nothing:

- **the band word** (`elevated`, `normal`, `normal`, `high`) is text, and is
  as legible grey as in colour;
- **the strip's column heights** carry the record unaided — seventeen columns,
  sixteen distinct heights, visibly varied against the printed `32` rule;
- **the direction glyph** is a shape, `▼ ▼ ▼ ▲`, and up/down is as plain in
  the grey capture as in the colour one. In colour the glyphs are red and
  green; in greyscale they are mid-grey and **nothing is lost**, which is the
  whole of the 1.04:1 argument.

And the negative: **0** elements under the region paint any step of the
anomaly ramp, at every width — `amber-appears-once-in-the-rail` rendered
rather than grepped. The three resolved ramp colours are read in the same
call, which is what proves the page still had its tokens when the zero was
counted.

### 6. The independent-recompute arm, and what it does not certify

A new case in `security-anomaly-history.database.test.ts` — _"agrees with a
raw-SQL recompute of its own depth, reach and floor"_ — recomputes the depth,
the reach, the floor and this security's own scored count in **raw SQL against
the same tables**, outside Kysely, outside the store module and outside the
wire, with a positive control asserting another security's rows exist so that
a read keyed on anything but the id would pick them up.

Run separately against the **real populated store** for the record, rather
than only the suite's own three-session fixture:

```
raw SQL   depth 17  reach 2026-09-11  floor 2026-08-14  NVDA 17  SPY 0
the route depth 17  reach 2026-09-11  floor 2026-08-14  NVDA 17  disagreed 0
```

**What it catches**: the wrong security's rows, the wrong session, a silently
truncated range — the three defects that produce a short or misattributed
record on which every drawn figure is individually well-formed.

**What it certifies nothing about**: whether any score is **right**. Both
sides read the same stored rows, so a nightly pass that computed a figure the
wrong way reproduces identically on both — which has happened once, to 485
rows, and was found only because a later story went looking. `docs/GAPS.md`
carries the full form, including why an outside check is unavailable **in
principle** rather than merely untaken.

**The browser arm is fidelity and says so in its own header**: the drawn
counts are compared against the route body the spec reads itself, which a
broken producer satisfies exactly as well as a correct one — Task 4.3.8's
finding, proved again by Task 5.2.4 against a deleted refusal.

**The trap was not reached for.** No assertion anywhere compares the newest
history row to `Abnormal-move indicators`' score ~400 px above it: a session's
close and an intraday instant are different quantities, and the spec says so
at the place the next author would otherwise add it.

### 7. The seeding boundary is mechanical now — one invariant, two clauses

The task asked for this, and the reason is that the failure is **silent and
permanent**: `session_composite_scores` has no `synthetic` column and no
provenance flag, `recorded_at` does not tell a seeded row from a generated
one, and `/`'s `Unusual activity` would rank the fabrications.

`a-database-test-creates-its-own-database` — `pnpm invariants` holds **116**.
Every `*.database.test.ts` under `apps/backend/src` must declare its own
`TEST_DATABASE_NAME`, that name must not be a store anybody reads
(`marketpulse`, `postgres`, `template1`), and every `create database` in the
file must use that constant rather than a literal. Anchored against vacuity on
there being a database suite at all. Sixteen suites are in the corpus today
and all sixteen are green.

**It keys on the pair rather than on the prefix**, deliberately: _the file
says `marketpulse_vitest`_ is a naming convention, avoidable by choosing
another prefix; _a `create database` passes a name and that name is not the
configured one_ is the clause a re-implementer cannot avoid writing.

Registered as `a-database-suite-pointed-at-a-store-somebody-reads` in
`scripts/breaks.mjs`. **`pnpm break` refuses a dirty target** and the target is
this task's own edit, so both clauses were performed by hand through the same
mechanism — read, checksum, substitute, run `check-invariants.mjs`, restore,
re-checksum. **The sha matched after both**, `919f80e1…`:

```
  ✗ a-database-test-creates-its-own-database
      …: `create database marketpulse` does not use its own `TEST_DATABASE_NAME`
1 of 116 invariants failed.
```

```
  ✗ a-database-test-creates-its-own-database
      …: declares no `TEST_DATABASE_NAME`, so whatever it creates, migrates
         and drops is whatever `DATABASE_NAME` happened to hold
1 of 116 invariants failed.
```

Each is an assertion failure **with the other 115 checks still collecting**
and each names its own clause. The second cannot be a registered break: the
defect is an **absence**, and `every-break-can-still-land` needs the `find`
text to survive its own substitution, which an append cannot express for a
missing declaration. Task 8.7.4 met the same shape and recorded it the same
way.

**The _passes wrongly first_ half, stated only as far as it was run.** With
the plant applied, the other **115 invariants collected green** — so nothing
else in `pnpm invariants` sees this defect. `pnpm lint` and `pnpm typecheck`
were **not** re-run against the plant, and the reason the conclusion holds
anyway is structural rather than measured: the plant is a second
well-formed `adminPool.query` call, which is valid TypeScript and valid
ESLint by inspection. The suite itself would **pass** — it is a correct test
against the wrong database, which is the one outcome a green run cannot tell
from the right one.

**No store was seeded by this task.** The only statements issued against
`marketpulse` were the read-only `select`s quoted in this record; the suite
creates and drops `marketpulse_vitest_anomaly_history`.

### 8. Previous figures re-run rather than trusted

Two of the four earlier tasks in this story shipped a record defect, so every
figure this task could cheaply re-take was re-taken. **Reproduced exactly:**

| Claim                                                      | Source | Re-taken |
| ---------------------------------------------------------- | ------ | -------- |
| `GET …/anomaly-history?symbol=NVDA` → 200, **2,236 bytes** | 8.7.2  | ✓        |
| `…?symbol=SPY` → 200, **889 bytes**                        | 8.7.2  | ✓        |
| `…?symbol=CRWD` → 200, **890 bytes**                       | 8.7.2  | ✓        |
| `…?symbol=ZZZZ` → **404, 173 bytes**                       | 8.7.2  | ✓        |
| 17 sessions, 17 scored, `disagreed: 0`, `sessionCap: 60`   | 8.7.2  | ✓        |
| newest 2026-09-11, 61 elevated; oldest 2026-08-14, 45      | 8.7.2  | ✓        |
| region **268 px**, `population` **32**, `footer` **48** ×6 | 8.7.3  | ✓        |
| `document scrollHeight` 20,719 / 24,058 / 30,898 / 32,370  | 8.7.3  | ✓        |
| SPY **268 px** at all six; `header` 451 × 47 with no slot  | 8.7.3  | ✓        |
| **8,235** score rows, **17** passes, **one** policy tuple  | 8.7.4  | ✓        |
| the passes span 2026-08-14 … 2026-09-11                    | 8.7.4  | ✓        |

**One claim does not reproduce, and it is a sentence rather than a figure.**
Task 8.7.3's last section says _"there is now **no `⚠ scrolls` line on any
element of this region** in any state at any width."_ `pnpm probe --all`
prints four per state at every width:

```
  visuallyHidden.visuallyHidden        1×1  @995,1455  ⚠ scrolls 1/18 (+17)
```

— one per named row, which is `DirectionGlyph`'s visually-hidden `up`/`down`
label in the 1 px clip idiom every such string in this product uses. **It is
not a defect and it changes no conclusion**: what that task measured and was
right about is that no element of the region's own _drawing_ scrolls, which is
still true, and the dropped `0` label's own `+8` really is gone. The claim was
generalised one step further than the measurement behind it. Dated in
`docs/GAPS.md` rather than rewritten in 8.7.3's historical record.

### 9. The rail's adjacency claim, re-measured rather than cited

`docs/GAPS.md` records that at 1024 the three Epic 5 regions do **not** share
a column, and that **nothing asserts it at any width**. Re-taken from the
route's own section geometry: the DOM order is `Price ·
Abnormal-move indicators · Volume · Relative performance ·
Connected securities · Relevant filings · Anomaly history · Tracked universe`,
and `Anomaly history` is the **seventh of eight** at every width, with two
unrelated regions between it and `Relative performance`.

**The claim is still unasserted and this task deliberately did not assert
it**, which is a decision rather than an omission: an assertion pinning which
grid column a region lands in at 1024 would be a second home for the grid, and
the thing it protects against — a region moving under a reader — is covered at
this region's own level by the one-height assertion above. That entry is left
as it stands, with its owner unchanged.

### 10. What a listener is handed, read verbatim

Captured off the rendered region, because the nineteenth screen-reader entry
is written from it rather than from the markup:

```
region "Anomaly history"
  heading "Anomaly history"
  text: Newest 4
  paragraph: Our nightly pass covers 17 sessions, the newest 2026-09-11.
             NVDA has a score in 17 of them.
  list:
    listitem: down Sep 11 price 61 elevated
    listitem: down Sep 10 excess 14 normal
    listitem: down Sep 9 excess 26 normal
    listitem: up Sep 8 price 69 high
  paragraph: Our nightly pass has not run before 2026-08-14. Scored out of
             75, not 100 — one of the three factors had no data. Weights and
             band floors unchanged.
```

`/securities/SPY` is the same shape with one difference that matters: the
`list` has **no items at all**, because the four held rows are `aria-hidden`.
`docs/GAPS.md`'s nineteenth entry carries both.

## `docs/GAPS.md`

Three changes:

1. **The 268 px entry is dated rather than swept.** Its owner condition — _the
   next change to `AnomalyHistory.module.css`_ — has **fired twice** since it
   was written, and the figure held both times. Amended with the six-pair
   table, the ten Storybook states, the note that half of it is now mechanical
   (the relative claim is asserted in `pnpm e2e`; the **absolute** and the
   **picture** remain nobody's but a person's), and the `⚠ scrolls`
   correction.
2. **New: no row of this record has ever been checked against anything outside
   this product, and none ever can be.** Not the usual version of this entry —
   the comparison is unavailable **in principle**, because a row is this
   product's own policy over this product's own stored bars and no public
   source publishes any of its inputs. It carries what the raw-SQL arm does
   catch, what it does not, and the one nearby outside check that is a
   different claim. **Owner: a person, under the condition _the first time a
   drawn score is disputed by somebody who did not build it_.**
3. **New: a NINETEENTH entry for the standing screen-reader item** — four
   questions only a listener can answer, including the one no DOM shows: a
   landmark is handed an **empty list**.

The deployed series being uncounted is already owned in that file — the
_no gated machine will ever draw a single column_ entry, point 2 — and is
unchanged by this task.

## What shipped open, with owners

1. **`CLAUDE.md`'s screen-reader count line is NOT swept by this task** and
   still says `EIGHTEEN`. The nineteenth is in `docs/GAPS.md`; the line is the
   orchestrator's, the same division Task 8.6.4 recorded. **That line has now
   been stale five times**, which is itself the argument for making it
   mechanical.
2. **`CLAUDE.md`'s `ANOMALY.md` row does not list ADR 0052**, carried forward
   from Task 8.7.4's own open list. Same owner, same reason.
3. **A row is five unlabelled tokens to a listener, and a landmark is handed
   an empty list** — `docs/GAPS.md`'s nineteenth screen-reader entry. A
   person's question, not a DOM's.
4. **The dominant factor word still has no label anywhere.** Task 8.7.3 raised
   it visually and left it; this task found it strictly worse aurally and did
   **not** repair it, because repairing it is a change to the region's
   appearance and this task's job was to measure what shipped.
5. **The deployed series is still uncounted**, so every `~40 sessions` figure
   in this story is arithmetic from `0017`'s landing date. A diagnostics route
   would close it cheaply, and whether to build one is the Product Owner's.

## Gates

Every exit code read from its own command, never through a pipe.

| Gate                                | Exit | Note                                                  |
| ----------------------------------- | ---- | ----------------------------------------------------- |
| `pnpm typecheck`                    | 0    |                                                       |
| `pnpm lint`                         | 0    |                                                       |
| `pnpm format:check`                 | 0    |                                                       |
| `pnpm links`                        | 0    | 735 documents, 2,164 links, 39 anchors, 0 broken      |
| `pnpm invariants`                   | 0    | **116 invariants hold**                               |
| `pnpm test`                         | 0    | 887 + 1,663 + 2,579 = **5,129**; no `Unhandled` block |
| `pnpm test:database`                | 0    | 16 files, **433 passed** (432 before)                 |
| `pnpm e2e security-anomaly-history` | 0    | **7 passed**                                          |
| `pnpm verify` / full `pnpm e2e`     | —    | **not run** — the orchestrator's, by request          |

Two breaks were performed by hand rather than through `pnpm break`, which
refuses a dirty target; both went red naming their own clause and the file's
sha matched after each restore.

**Three browser tests failed on their first runs and all three were this
task's own assertions rather than the product's**, which is worth recording
because two are shapes this repository already warns about.

**A negative assertion that could never pass.**
`expect(panel).not.toContainText(/\bhistory\b/)` over the region resolves to a
`<section>` whose own heading **is** `Anomaly history` — the mirror of a
negative assertion that can never fail, which this suite has shipped once
already. The naming mitigation was always about what the region **says**,
never about the name the Product Owner deliberately kept, so it is now scoped
to the region's `<p>` elements and anchored on the sentence being present
first.

**A read taken before its own floor.** The same test read the sentences
straight away and got `["", ""]`, because `useWaited`'s 2,000 ms floor leaves
the region drawn and deliberately silent before it elapses — which is honest,
and which only a run could have shown.

**And a photograph that answered nothing**: the greyscale captures were
full-page, eight files totalling 56 MB of a 20,719 px column in which the
subject is 365 px. Scoped to the region, they are 21–25 kB and legible.

## The height test cost CI its budget, and the restructuring was proved — 2027-01-02

PR #794's `e2e` job failed on **one** test, and on a `page.goto` rather than
on an assertion:

```
✘ security-anomaly-history.spec.ts:152 › it is one height in every state this
  store can reach, at six viewport pairs (32.4s)
  Error: page.goto: Test timeout of 30000ms exceeded.
```

`pnpm verify` and `database` were green. The cause is arithmetic rather than
timing noise: the first shape loaded **six viewports × three routes = 18
documents**, which fits a four-worker laptop inside Playwright's 30 s and does
not fit `ubuntu-latest`, where this job gets **two**.

### The restructuring, and the risk that made it worth proving

Three navigations instead of eighteen: navigate once per route, then resize
through the six pairs. **The risk in that is specific to this route and is
not hypothetical in shape** — `AppHeader` and `AppFooter` each **measure
themselves** and publish `--sticky-chrome-height` / `--sticky-footer-height`,
so a value captured on mount could go stale across a resize and hand the test
a height a fresh load would never produce. That would make the test quietly
measure something the product does not do, which is worse than the timeout.

So both shapes were run against the same pair in one process, reading the
region's box **and both published sticky heights**, for all three routes at
all six pairs:

| Key        | navigated (h, w, chrome, footer) | resized          | verdict   |
| ---------- | -------------------------------- | ---------------- | --------- |
| 1440 × 900 | 365, 453, 57, 33                 | 365, 453, 57, 33 | **AGREE** |
| 1024 × 900 | 365, 480, 57, 33                 | 365, 480, 57, 33 | **AGREE** |
| 768 × 800  | 365, 352, 57, 53                 | 365, 352, 57, 53 | **AGREE** |
| 390 × 780  | 365, 342, 94, 73                 | 365, 342, 94, 73 | **AGREE** |
| 1440 × 680 | 365, 453, 57, 33                 | 365, 453, 57, 33 | **AGREE** |
| 1440 × 500 | 365, 453, 57, 33                 | 365, 453, 57, 33 | **AGREE** |

**0 of 6 keys disagree**, on every figure, for all three routes. The strongest
part of that is the two sticky heights: they are the values that could have
gone stale, and they **move correctly under resize** — `chrome` 57 → 94 and
`footer` 33 → 53 → 73 as the viewport narrows, identical to a fresh load at
the same size. **Load history does not matter either**: the navigated arm
reached 390 with no prior layout and the resized arm arrived there from 1440,
and they read the same numbers.

Cost, same run, same machine: **8,685 ms → 3,338 ms** for identical readings.

### `networkidle` is gone from both specs, and removing it found a real gap

It is the slowest wait available and this spec did not need it — except in
one place where it was doing work nobody had noticed, which is the finding
worth keeping.

**The greyscale spec failed the moment it was removed**, reading
`columns=0 distinct=0 glyphs= words=` and falling over its own _more than one
distinct column height_ assertion. The region's visibility assertion does
**not** substitute for the network wait there: the held geometry is visible
the instant the route renders, before the history request has answered. So
that spec had been gated on _the network went quiet_ rather than on _the
record is drawn_ — and with a weaker assertion it would have photographed
whatever happened to be painted and passed.

Repaired by waiting for a **band word** inside the region, which is one of
the three things the spec exists to photograph. It failed loudly, which is
the only reason this is a footnote rather than a defect.

### What it costs now

| Arm                                             | Before        | After      |
| ----------------------------------------------- | ------------- | ---------- |
| the height test alone                           | 20.8–26.2 s   | **6.1 s**  |
| both specs, 7 tests, four workers (`real`)      | 37.9 s / 38 s | **15.0 s** |
| the height test, five repeats at **one** worker | not taken     | 5.1–5.6 s  |

**`test.slow()` was not taken, and the reason is the margin rather than
taste.** Five repeats at a single worker ran 5.1–5.6 s — a tight spread at
17–19% of the 30 s budget — and the failing CI run gives the conversion
factor directly: 18 navigations took 32.4 s there, so a navigation costs
roughly 1.8 s on `ubuntu-latest` against this laptop's ~0.5 s. Three of them
is ~5.4 s plus eighteen resizes, which no longer has the shape of a test that
is one contended run away from the ceiling. Seven specs in this suite already
use `test.slow()`; raising a budget is the right move when the work is
genuinely large, and here the work was eighteen loads of three pages.

### The figures are unchanged, which is the point of doing it this way

```
heights={"1440x900":[365,365,365],"1024x900":[365,365,365],
         "768x800":[365,365,365],"390x780":[365,365,365],
         "1440x680":[365,365,365],"1440x500":[365,365,365]}
```

Byte-identical to the shape that timed out, and the greyscale spec still
reads `columns=17 distinct=16 glyphs=▼▼▼▲ words=elevated,normal,normal,high`
with `amber=0` at all four widths. **7 passed**, `real 15.03`.

One clause was added to the assertion rather than carried across unchanged:
the readings now **accumulate** per key across the outer route loop instead of
being taken three at a time, and a key holding one reading would satisfy
_every height here is the same height_ **vacuously**. A dropped route is
exactly how that could happen, so the count is asserted against
`ROUTES.length` before the equality is.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
