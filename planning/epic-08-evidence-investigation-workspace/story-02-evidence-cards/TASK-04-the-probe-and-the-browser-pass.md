# Task 8.2.4 — The probe and the browser pass

**Status:** Complete — 2026-12-15
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** 8.2.3 (the component this task verifies)

**The finding, in one line:** this task found **no product defect** — AC 8 and
AC 9 both hold, measured — and what it did find is that **this machine has a
populated store after all**, which makes two of Story 8.2's own standing claims
false in the useful direction: `pnpm e2e` ran **whole** here for the first time
in Epic 8 (365 passed), and a real browser drew an `alpaca:sip`
`calculated_metric` card that every record in this story says no machine can
produce.

## Objective

AC 8 and AC 9 are explicitly not provable by a component test — layout
and a CSS Module typo are both invisible below `pnpm probe`. This task
runs the whole assembled feature, on the real route and in Storybook,
and holds the same final-holistic-check discipline Story 8.1's own close
proved is load-bearing: narrow review catches what narrow review can see,
so this task looks at all three prior tasks together, not each in
isolation.

## What the user can see when this lands

Nothing new — this task verifies, it does not add. If it finds a real
defect (the Story 8.1 precedent says to expect one), the fix lands here.

## Work

- Seed a real investigation on the dev pair and probe the workspace route
  with a card expanded and collapsed:
  ```
  pnpm probe /investigations/<real id>
  pnpm probe /investigations/<real id> --viewports 1440x680,1440x500
  ```
  Also probe a Storybook story rendered with a card pre-expanded
  (`<details open>` in the story), since `pnpm probe` cannot click.
  Quote the resolved grid tracks for every new module class
  (`EvidenceLedger`'s, `.toggle`'s, `.row`'s widened areas) and
  `document.scrollHeight`/`clientHeight` collapsed vs. expanded at all
  four widths, verbatim, in this task's own record.
- Confirm AC 8 as Gate 1 settled it: nothing **above** the pressed
  control moves when a card expands. Specifically probe the sixth row's
  expansion at 390×780 against the sticky status bar — the one real
  hazard this shape creates that `AbnormalMove`'s closed-arity ledger
  never had to answer.
- Confirm AC 9 by naming every expected module class in the Done-when
  list below and checking it is actually present in probe's output — a
  typo'd `styles.x` resolves to `undefined`, `cx` drops it silently, and
  the element vanishes from probe output exactly as if it had been
  excluded by probe's own container/flex filter. Use `--all` to rule that
  confusion out.
- Re-run `expectEveryRegionIsATabStop(page, { atLeast: n })` for
  `/investigations/:id` with the new toggle buttons in the tab order, and
  confirm the chevron toggle's own tab stop doesn't shift any existing
  stop's position in a way an existing e2e assertion didn't anticipate.
- New e2e coverage for the toggle's keyboard and pointer behaviour,
  seeded on symbols confirmed unused across the suite
  (`ACN`, `ADSK`, `AKAM`, `CDNS`, `DDOG`, `FICO`, `FTNT`, `GDDY`, `IBM`,
  `INTU`, `PANW`, `PLTR`, `SNPS`, `WDAY`, `ANET` — measured by
  intersecting all curated tickers against every `e2e/` spec file; assert
  each test's own seed count before seeding, per Story 7.6's idempotency
  lesson).
- Run the whole assembled feature once more by hand against both the
  workspace route and the security page, specifically looking for
  anything the three prior tasks' own narrower reviews could not have
  seen together.

## Done when

1. Every `pnpm probe` invocation above is quoted verbatim in this task's
   record, with the named module classes present and their resolved
   tracks.
2. The 390×780 sticky-bar clearance reading is recorded, pass or fail,
   with a figure.
3. `pnpm e2e investigation-workspace.spec.ts` (or a new evidence-specific
   spec) passes, seeded on confirmed-unused symbols.
4. `pnpm verify` passes.
5. Any defect found by this task's own holistic pass is recorded with
   what combination of prior tasks produced it, mirroring Story 8.1's
   own close.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## Amended by Task 8.2.1 — 2026-12-15: probe a real run's actual shape,

not an assumed six-card one.

A real investigation on this developer's own machine completes with
**five** `FINDING_CREATED` rows and **one `STEP_FAILED` row**
(`calculate_rolling_correlation`, no database) — not six evidenced or
unevidenced cards. Seed the probe run the same way: one real symbol,
`POST /investigations`, read through to completion, then probe. Confirm
by eye that the failed row draws no chevron toggle at all (nothing to
disclose) and that its existing Story 7.5 treatment is undisturbed by
the new fourth grid area the other rows gained. Only the `MARKET_BREADTH`
row is evidenced on this machine — that is the one row this task can
probe expanded for real against `/investigations/:id`; the other
refusal rows cover AC 4's sentence-with-no-toggle case. The four other
source families remain Storybook/fixture-only for this probe, which is
worth a line in the story's own close rather than something this task
needs to manufacture a database to fix.

---

## What was done — 2026-12-15

### The premise this task was handed was false, and correcting it is the most useful thing in the record

Task 8.2.1's amendment above, Task 8.2.3's own record, Story 8.1's four task
files and `WORKSPACE.md` §4 all say the same two things about this development
machine: that it **has no local PostgreSQL**, so `pnpm e2e` cannot run on it at
all; and that only `market-overview-pass` evidence is producible here, leaving
`alpaca:iex` / `alpaca:sip` / `trailing-window` / `${provider}:${feed}`
fixture-and-unit-test-only.

**Both are false.** The database exists, is migrated, holds 516 securities and
~48M bars; what was down was the **Docker daemon**, which `pnpm ready` reports
as `ECONNREFUSED — not running` in words that read exactly like _this machine
has no database_. Started, migrated (`Nothing pending`) and seeded
(`516 unchanged`) in under three minutes.

Two consequences, and they run in opposite directions from where this story was
written:

- **`pnpm e2e` ran whole on this machine** — 365 passed — for the first time
  anywhere in Epic 8. Story 8.1 shipped its own spec unexecuted, with CI as its
  first real run; this task did not have to.
- **A real run here produces SIX findings, TWO of them evidenced**, and the
  second one is `calculate_rolling_correlation` answering with a real figure:
  `kind: calculated_metric`, `source: alpaca:sip`, `method: pearsonCorrelation`,
  `security: FICO`, `rawData: market_bars:FICO+SPY`. **A browser has now drawn
  a second source family and a second evidence kind**, which every document in
  this story says is unreachable.

This is `CLAUDE.md`'s own Story 5.5 lesson arriving again, in the same shape it
takes every time: _a refusal taxonomy cannot be ranked from a machine that can
only reach one of its members_ — and the machine's reach was itself mis-measured
from one failing line of `pnpm ready`.

**Three stores, three different runs**, measured rather than predicted, and the
new spec is written to be insensitive to which one it is on:

| Store                                       | Findings | Evidenced                      | `STEP_FAILED` | Chevrons |
| ------------------------------------------- | -------- | ------------------------------ | ------------- | -------- |
| CI — 516 securities, zero bars, no provider | 6        | 1 (breadth)                    | 0             | 6        |
| A laptop with the database down             | 5        | 1 (breadth)                    | 1             | 5        |
| A laptop with the real store                | 6        | **2** (breadth + `alpaca:sip`) | 0             | 6        |

### `pnpm probe`, collapsed — Done-when 1

`pnpm probe /investigations/a4803a5e-… --all`, verbatim (the storeless arm, five
toggles and one reserve; `document scrollHeight` per viewport on the `===` line):

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×432  @24,187  flex 0 1 auto
  checklist            1358×311  @41,251  flex 0 1 auto  ⚠ scrolls 311/315 (+4)
  row.rowDisclosable    1374×54  @33,247  flex 0 1 auto  grid 13 1256 49 16  rows 18 20 0
  glyph.glyphQueued       13×13  @41,251
  description           1256×18  @62,251
  duration                49×18  @1326,251
  toggle                  16×13  @1383,251
  chevron                 13×13  @1384,251  flex 0 1 auto
  claim                 1337×20  @62,273
  evidence                  0×0  @0,0
  …
  row.rowDisclosable    1374×50  @33,516  flex 0 1 auto  grid 13 1256 49 16  rows 18 16 0
  toggleReserve           16×0   @1383,533

=== 1024 × 900   document scrollHeight 900
=== 768 × 800    document scrollHeight 800
=== 390 × 780    document scrollHeight 944
  checklist              308×409  @41,308  ⚠ scrolls 409/413 (+4)
  row.rowDisclosable      324×70  @33,304  grid 13 206 49 16  rows 18 36 0
  toggle                  16×13   @333,308
  evidence                  0×0   @0,0
  row.rowDisclosable      324×50  @33,671  grid 13 206 49 16  rows 18 16 0
  toggleReserve           16×0    @333,688
```

**The fourth track is 16px at every width**, which is `.toggle`'s own
`min-width: var(--space-16)` and `.toggleReserve`'s identical one — a
`STEP_FAILED` row's duration lands at the same x as its neighbours'. The
`.checklist ⚠ scrolls +4` is Task 8.1.4's settled `--space-4` row bleed,
**unchanged by this story** at all four widths.

The two height pairs this screen is known to be sensitive at
(`--viewports 1440x680,1440x500`): `document scrollHeight 709` in both,
`panel.scrollable 1392×432` with **no** scroll warning in either, and the same
`+4` on `.checklist`. Nothing in this story scrolls a region.

### `pnpm probe`, expanded — Done-when 1, and `pnpm probe` cannot click

Three throwaway Playwright instruments, deleted after use (`CLAUDE.md`'s own
_run it, record the findings, delete it_ shape, with the figures quoted
verbatim here because the instrument is gone).

**The `alpaca:sip` card, the richest one any machine has drawn** (the `FICO`
run, pressing the last row — four fields and the reference, so `observedAt`
absent and `security`/`method` present, AC 3 proved in both directions on one
card):

```
=== 1440 × 900   toggles 6   expanded: last
  document scrollHeight  collapsed 900 / client 900   expanded 900 / client 900
  0  completed @247 h54 toggle=yes   →   completed @247 h54 toggle=yes
  1  completed @301 h54 toggle=yes   →   completed @301 h54 toggle=yes
  2  completed @355 h54 toggle=yes   →   completed @355 h54 toggle=yes
  3  completed @408 h54 toggle=yes   →   completed @408 h54 toggle=yes
  4  completed @462 h54 toggle=yes   →   completed @462 h54 toggle=yes
  5  completed @516 h54 toggle=yes   →   completed @516 h196 toggle=yes
  checklist   1358×315 @41,251 scrolls 319/315   →   1358×457 @41,251 scrolls 461/457
  items_1b1ox_24        1337×138 @62,570
  kind_1b1ox_53         1328×16  @71,570
  fields_1b1ox_71       1328×118 @71,590 grid [64.1406px 1255.86px] rows [16px 16px 16px 16px 38px]
  field × 4             0×0 (display: contents)
  label_1b1ox_97        64×16    ×4
  value_1b1ox_106       1256×16  ×4
  field.referenceField  1328×34  @71,674
  reference_1b1ox_118   1328×18  @71,690

=== 390 × 780   toggles 6   expanded: last
  document scrollHeight  collapsed 936 / client 780   expanded 1078 / client 780
  0  completed @304 h70 toggle=yes   →   completed @304 h70 toggle=yes
  1  completed @374 h70 toggle=yes   →   completed @374 h70 toggle=yes
  2  completed @444 h70 toggle=yes   →   completed @444 h70 toggle=yes
  3  completed @513 h88 toggle=yes   →   completed @513 h88 toggle=yes
  4  completed @601 h70 toggle=yes   →   completed @601 h70 toggle=yes
  5  completed @671 h70 toggle=yes   →   completed @671 h212 toggle=yes
```

**The breadth card, with a row beneath it to move** (the `IBM` run, pressing
row 4 — two fields and the reference, so `fields … rows [16px 16px 38px]`, the
three real absences):

```
=== 1440 × 900   toggles 5   expanded: breadth
  document scrollHeight  collapsed 900 / client 900   expanded 900 / client 900
  0  completed @247 h54   →   completed @247 h54
  1  completed @301 h54   →   completed @301 h54
  2  completed @355 h54   →   completed @355 h54
  3  completed @408 h54   →   completed @408 h54
  4  completed @462 h54   →   completed @462 h156
  5  failed    @516 h50   →   failed    @618 h50
  row.rowDisclosable 1374×156 @33,462 grid [13px 1255.73px 49.2656px 16px] rows [18.3281px 19.5px 102px]
  evidence           1337×102 @62,512
  fields             1328×78  @71,536 grid [64.1406px 1255.86px] rows [16px 16px 38px]

=== 1024 × 900   collapsed 900/900   expanded 900/900     rows 0–3 unmoved, 4: h54→h156, 5: 516→618
=== 768  × 800   collapsed 800/800   expanded 931/800     rows 0–3 unmoved, 4: h54→h156, 5: 516→618
=== 390  × 780   collapsed 944/780   expanded 1062/780
  0  completed @304 h70   →   completed @304 h70
  1  completed @374 h70   →   completed @374 h70
  2  completed @444 h70   →   completed @444 h70
  3  completed @513 h88   →   completed @513 h88
  4  completed @601 h70   →   completed @601 h188
  5  failed    @671 h50   →   failed    @789 h50
```

**Storybook, where the states no route can reach live** —
`pnpm probe --story investigations-evidenceledger--<id> --all --widths 1440,390`:

```
breadth           items 1408×98   fields grid 64 1327 rows 16 16 38           (390: 358×98,  64 277)
full-item         items 1408×284  fields grid 64 1327 rows 16 16 16 16 38 ×2  (two items)
gathered-nothing  absence 1408×16                                             (390: 358×16)
nothing-observed  absence 1408×16
no-subject-move   absence 1408×16
stale             items.stale 1408×98  — the `.stale` class, resolved and applied
```

### AC 8 — nothing above the pressed control moves — Done-when 2

**Met, measured at four widths on two different runs** (the tables above). Rows
at or above the pressed one are at byte-identical `y` before and after; the row
below moves by exactly the card's own height. The equality is a measurement
rather than a card that failed to open, because the row below moved in the same
reading.

**The 390×780 sticky-status-bar clearance, with a figure, Done-when 2.**
`pnpm probe` cannot scroll, so this was read with every card open and the page
scrolled to its own end — the worst case the task names:

```
=== 1440 × 900  {"scrollY":0,  "maxScroll":0,  "footerTop":858,"footerHeight":33,"cardBottom":694,"clearance":164}
=== 390  × 780  {"scrollY":426,"maxScroll":426,"footerTop":707,"footerHeight":73,"cardBottom":503,"clearance":204}
=== 390  × 680  {"scrollY":526,"maxScroll":526,"footerTop":607,"footerHeight":73,"cardBottom":403,"clearance":204}
```

**Pass: +204 px of clearance** between the bottom-most card and the sticky status
bar's top edge, at both 390 heights. The hazard the task named — the last row's
card hiding behind the sticky bar — does not occur, and the reason is structural
rather than lucky: the route's own bottom padding plus `scroll-padding-bottom`
reading `--sticky-footer-height` already reserve more room than the tallest card
this product can draw.

**One clause of the task's brief is vacuous as written and that is worth
saying**: _the sixth row's expansion at 390×780_ cannot be probed on a storeless
machine, because the sixth row is the `STEP_FAILED` one and **has no chevron**.
The reading above is the real worst case on each store — the last row that can
disclose anything, with the page at its own scroll end.

### AC 9 — every new module class resolves — Done-when 1

Read off the **rendered DOM**, never off the source, with the breadth row shut
and then open (a typo'd `styles.x` is `undefined`, `cx` drops it silently, and
the element then vanishes from probe's output exactly as if it had been
filtered out):

```
shut:                                   open:
  rowDisclosable   _rowDisclosable_12yis_116    _rowDisclosable_12yis_116
  toggle           _toggle_12yis_137            _toggle_12yis_137
  chevron          _chevron_12yis_165           _chevron_12yis_165
  chevronOpen      ABSENT                       _chevronOpen_12yis_170
  toggleReserve    _toggleReserve_12yis_179     _toggleReserve_12yis_179
  evidence         _evidence_12yis_194          _evidence_12yis_194
  items            ABSENT                       _items_1b1ox_24
  item             ABSENT                       _item_1b1ox_24
  kind             ABSENT                       _kind_1b1ox_53
  fields           ABSENT                       _fields_1b1ox_71
  field            ABSENT                       _field_1b1ox_71
  label            (three other modules')       _label_1b1ox_97 …
  value            ABSENT                       _value_1b1ox_106
  referenceField   ABSENT                       _referenceField_1b1ox_118
  reference        ABSENT                       _reference_1b1ox_118

undefined-in-class-attribute anywhere: 0
```

**All fifteen resolve, and zero `undefined` anywhere in any class attribute.**
The shut-column absences are correct by construction and not the typo failure
mode: the panel's _content_ is mounted only while open, and `chevronOpen` is
conditional on `open`. `.stale` is the one class with no route that reaches it —
see the `docs/GAPS.md` entry below — and it resolves in Storybook.

### The tab order, and `expectEveryRegionIsATabStop`

The real walk on `/investigations/:id`, read as `document.activeElement` after
each press:

```
   0–3  A  (the masthead's four nav links)
   4    SECTION «_r_0_»                                    ← Panel, `Findings`
   5    A                                                   ← the ticker anchor
   6    BUTTON «Show evidence for Measure move»                  expanded=false
   7    BUTTON «Show evidence for Measure price anomaly»          expanded=false
   8    BUTTON «Show evidence for Measure volume anomaly»         expanded=false
   9    BUTTON «Show evidence for Compare against sector benchmark» expanded=false
  10    BUTTON «Show evidence for Calculate market breadth»       expanded=false
  11    BODY
```

The toggles land **after** every stop Story 8.1 shipped, in row order, and shift
none of them. `expectEveryRegionIsATabStop(page, { atLeast: 1 })` and the other
eight tests in `investigation-workspace.spec.ts` pass unchanged (9 of 9) — that
helper's population is `section[aria-labelledby]` and it reads the section's own
`tabIndex`, so a focusable descendant cannot move it either way.

Keyboard activation, on the same control:

```
  focused:      BUTTON «Show evidence for Calculate market breadth» expanded=false  cards 0
  after Enter:  BUTTON «…»                                          expanded=true   cards 1
  after Space:  BUTTON «…»                                          expanded=false  cards 0
  after Enter:  BUTTON «…»                                          expanded=true   cards 1
  shut:  cards 0   panel present 5   text “market-overview-pass:breadth” readable 0
```

Focus never moves off the control; the panel stays in the DOM while shut so
`aria-controls` never dangles, and nothing in it is readable.

### The `showEvidence` off boundary, which only a holistic pass can see

`/securities/ANET` after a real press, both widths:

```
=== /securities/ANET  1440 × 900
  completed  cols [13px 341.078px 49.2656px]  rows [18px 19.5px]  class _row_12yis_55
  …×5
  failed     cols [13px 341.078px 49.2656px]  rows [18px 16px]    class _row_12yis_55
  toggles: 0   reserves: 0   evidence panels: 0   open-investigation links: 1
=== /securities/ANET  390 × 780   (identical shape, cols [13px 229.734px 49.2656px])
```

**Three tracks, `_row_` alone, no `rowDisclosable`**, and the security page's
`Open investigation` link untouched. Task 8.2.3's conditional-fourth-column
decision is confirmed on the surface it was taken to protect.

And the **connection-lost** state, which is where this story's grid and Story
8.1's five blank reserved rows meet for the first time — produced through the
real stream by truncating a real replayed body after its first frame:

```
  rows 6  toggles 0  reserves 6
    queued  cols [8px 1260.73px 49.2656px 16px]  class _row_ _rowDisclosable_
    …×4
    dropped cols [8px 1260.73px 49.2656px 16px]  class _row_ _rowDisclosable_
```

Six rows, six reserves, one grid — the dropped row's early return carries
`rowDisclosable` and a `ToggleReserve` exactly as the live rows do, so nothing
steps sideways when the stream dies.

### What this task shipped: one new e2e spec, five tests

`e2e/specs/investigation-evidence.spec.ts` — a sibling rather than an extension
of `investigation-workspace.spec.ts`, because that spec's subject is the route
and this one's is a row opening.

**Grounded outside the frame the page drew**, which is the half this repository
has paid for twice (_a pass-through spec proves fidelity, never correctness_,
Task 5.2.4). Every claim about what a card says is checked against two things
the page cannot supply: the backend's **own SSE body**, fetched by the spec
directly from `GET /investigations/:id/events?from=0` before the page is ever
opened, and `packages/shared`'s own **closed vocabularies** (`EVIDENCE_KINDS`,
`TOOL_REFUSALS`, `EVIDENCE_ABSENCE_READS`, `NO_EVIDENCE_RECORDED`). AC 7 is
checked as a **difference** — the card must draw `describeEvidenceSource(slug)`
and must **not** draw the slug — which is exactly what a pass-through that
forwarded the raw word would fail.

Seeded on `PANW`, `SNPS`, `CDNS`, `WDAY`, `ACN` — **grepped against every
`e2e/**/*.ts` in this task rather than taken from the fifteen the brief above
names**, per Story 8.1's own lesson that two of its five "confirmed free"
symbols were not. Each `startRun` asserts `subjectSymbols` equals the symbol it
asked for, which is the one assertion that catches an idempotent `POST` handing
back another spec's run (Story 7.6).

Also carries one `expectNoAxeViolations` on an expanded card — a gate and never
coverage, for the two rules nothing below a browser can run on this new
primitive: `definition-list`/`dlitem` (the visually-hidden caption is a `<p>`
**sibling** of the `<dl>` for exactly this reason, and invalid markup there is
something a browser silently reparents) and `color-contrast` on a label register
this surface had not spent before. Clean.

### Three defects found, all three in this task's own new tests, none in the product

Found by **running** rather than by reading, which is the point of the exercise:

1. **`allInnerTexts()` reflects `text-transform`.** The `<dt>`s read `SOURCE`,
   `RETRIEVED`, `REFERENCE` on screen; the assertion compared against
   `Retrieved`. Repaired by lower-casing both sides — asserting the uppercase
   would be asserting a **style**, which is on this repository's own
   must-not-assert list.
2. **`filter({ has: <an absolute, indexed locator> })` matches nothing.** The
   refusal test located each row by `has:` a `toggles.nth(i)` built off `page`,
   where `has` must be relative to the outer locator. Rewritten to open every
   toggle and locate each row by the sentence it discloses, which is also the
   better shape: which row holds which refusal is the orchestrator's business.
3. **The geometry test assumed a row below the one it pressed.** True on a
   storeless machine (the last row fails and has no toggle) and **false on a
   populated store**, where the sixth row discloses and nothing is beneath it.
   Repaired by computing the last disclosable row _that still has a neighbour_,
   so both ends of the assertion mean something on all three stores.

The third is the one worth remembering: it is the environment difference this
task discovered, caught by the same test that discovered it.

### One `docs/GAPS.md` entry, and it is a real holistic finding rather than a defect

**`EvidenceLedger`'s `stale` rendering has no reachable call site on any
route.** `resetForNewRun` is called only from `use-investigation.ts` — the
**press** hook, whose one caller is `/securities/:symbol`, where `showEvidence`
is `false`; and `/investigations/:id`, the only surface with `showEvidence` on,
reads `use-investigation-replay.ts`, which has no press and no second run. So
the surface that can draw a stale ledger never has stale state, and the surface
with stale state never draws a ledger.

**Which combination of prior tasks produced it**: Task 8.2.2's reducer
carry-forward, Task 8.2.3's `stale` prop and `.stale` rule, and Task 8.2.3's own
`showEvidence`-on-the-workspace-route-alone wiring — each individually correct,
each reviewed in isolation, and the gap existing only once all three are on the
tree. This is precisely the shape `WORKSPACE.md` §2 records Story 8.1's close
finding, arriving again on this story, which is why this check is run at every
close rather than treated as evidence the per-task reviews were thin. It is **not
a defect** and shipping it was the cheaper side of the trade; the entry carries
a grep-able re-measure and an owner condition.

## Gates

Verbatim, from this machine:

```
$ pnpm verify
53 components, 53 stories files.
106 invariants hold.
packages/shared  test:  Test Files   41 passed (41)   Tests   835 passed (835)
apps/backend     test:  Test Files   85 passed (85)   Tests  1597 passed (1597)
apps/frontend    test:  Test Files  122 passed (122)  Tests  2377 passed (2377)
apps/backend test:process:  Test Files 3 passed (3)   Tests    64 passed (64)
EXIT 0
```

No `Unhandled Errors` block anywhere in the log — read rather than inferred from
the exit code, per `CLAUDE.md`'s own rule. `pnpm invariants` is **106**,
unchanged by this task; no new check is owed, because nothing here is a claim a
grep could hold — AC 8 and AC 9 are both measurements a browser takes and a
`verify` step structurally cannot.

```
$ pnpm e2e investigation-evidence.spec.ts
Running 5 tests using 1 worker
  ✓  1 pressing a finding's chevron reveals the evidence the backend actually sent (1.7s)
  ✓  2 the chevron opens and closes from the keyboard, and focus stays on it (526ms)
  ✓  3 a refused step discloses one sentence rather than an empty list (798ms)
  ✓  4 a step that threw draws no chevron at all (542ms)
  ✓  5 expanding a card moves nothing above the control that was pressed (547ms)
  5 passed (4.6s)

$ pnpm e2e investigation-workspace.spec.ts        (Story 8.1's own, unchanged)
  9 passed (6.9s)
```

**And the whole suite, which has never run on this machine before** — load read
**before** the run, per this repository's own protocol:

```
$ uptime   →  17:03  load averages: 20.46 10.83 6.71
$ pnpm e2e
  365 passed (7.7m)
  1 failed
    overview-market-topology-live-mark.spec.ts:70 › a live burst produces one decaying graph-level mark…
  16 skipped
```

**Diagnosed rather than called a regression.** That spec is one of the two
documented pre-existing flakes, it touches nothing this story changed, and the
load reading is the documented contention condition — _the suite is its own
plant_. Re-run alone on a settled machine:

```
$ uptime   →  17:14  load averages: 3.39 12.32 11.90
$ pnpm e2e overview-market-topology-live-mark.spec.ts
  2 passed (5.1s)
```

`pnpm test:database` was not run: nothing in this story reads the store, which
is the same scoping Story 8.1 took.

## For a stakeholder — a status report, 2026-12-15

This task was verification and it verified: open an investigation's own page,
press any finding's chevron, and the evidence behind that claim appears without
anything above it on the screen moving — measured at four widths, on two
different runs, rather than argued. On a phone-width screen the card clears the
status bar at the foot of the page by 204 pixels with room to spare. Nothing on
the security page changed, which is what the design decision behind this
disclosure promised.

Two things turned out better than the record said. This machine **can** run the
full browser suite — it always could; what was switched off was Docker, and one
misread line in a readiness check has had four task files and a subject document
saying otherwise for a week. So the new tests for this feature ran here, 365
tests passed, and the one failure was a known flake that passed cleanly once the
machine was quiet. And a real investigation here draws a **second** kind of
evidence card nobody believed any machine could produce — a calculated
correlation against the broad market, naming the tape it read, the method it
used and the exact reference it traces to. That is the first time this product
has shown a reader where a _computed_ number came from, as opposed to an
observed one.

One honest limit is written down rather than hidden: the dimmed, carried-forward
version of an evidence card — the one a second press would show — cannot be
reached from any page today, by construction. The code for it is correct and
tested; it simply has nowhere to appear until a later story turns the disclosure
on for a screen that can be pressed twice. That is recorded with an owner.
