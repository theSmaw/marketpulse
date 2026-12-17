# Task 8.3.2 — The probe and the browser pass

**Status:** Complete — 2026-12-17
**Story:** [8.3 The Band Moves to the Header](STORY.md)
**Depends on:** 8.3.1

**Finding:** the 33-character reserved box did **not** fit at 390 — it
crushed `Panel`'s own title to `0 × 22` and painted `Findings` straight
through the ticker — repaired by a wrap and a measured cap scoped to
this route, with all three wider widths byte-identical to what shipped.

## Objective

AC 1, 2 and 6 are provable at the component level; AC 3's own real
risk — a band word and a `ConfidenceMark` ever reading as one
compound scale — is a layout claim nothing below a browser can see.
This task runs the header for real, at every width, in both reachable
states (CI's and every fresh store's permanent no-score state included,
since that is the state every gated machine will actually render), and
adds the regression coverage that keeps it true.

## What the user can see when this lands

**One thing, and it is a repair rather than a feature.** At 390 the
workspace's panel header no longer draws `Findings` and the subject's
ticker on top of each other with the band sentence cut off by the
viewport: the title keeps its own line and the subject, its `ANOMALY`
label and the sentence take the line beneath it. At 1440, 1024 and 768
nothing changed at all — every box is identical to the pixel.

~~Nothing new — this task verifies Task 8.3.1's work, in the integrated
application rather than in isolation.~~ — false the moment the first
probe ran.

## Work

- `pnpm probe /investigations/<a real id>` at all four widths, in the
  no-score state (reachable on this machine with no provider, or on
  any symbol this store has never scored) and, if a scored subject is
  easy to reach without the database work Task 8.3.3 owns, in the
  band-present state too. Quote the header's resolved box and the
  panel's `scrollHeight`/`clientHeight` collapsed vs. with the band
  drawn, verbatim, at all four widths — confirm nothing steps the
  lower page.
- A component test asserting the structural guarantee AC 3 rests on:
  the header subtree contains no element carrying `ConfidenceMark`'s
  class, and the findings list subtree contains no element carrying
  the band word's class or any `AnomalyBadge`. State in
  `InvestigationRun.tsx`'s own header comment why no band may ever
  reach a finding row, so the next author meets the reasoning at the
  call site rather than only in a test.
- Re-run `expectEveryRegionIsATabStop` for `/investigations/:id` and
  confirm the new header text adds no keyboard stop and disturbs no
  existing one.
- New e2e coverage in `investigation-workspace.spec.ts` (or a sibling
  spec): the no-score sentence renders for a real unscored investigation
  seeded on a symbol confirmed unused elsewhere in the suite; no
  `AnomalyBadge` or chip markup appears anywhere on the route; the
  landmark sentence renders for an investigation on a landmark
  security if one is easy to seed, otherwise defer that specific case
  to Task 8.3.3 and say so plainly.
- Confirm `confidence-and-band-never-share-a-component` and
  `the-confidence-mark-spends-no-fill-and-no-colour` both still hold
  unchanged (AC 6) — this task proves a design decision around them,
  it does not touch either invariant.

## Done when

1. Every `pnpm probe` invocation above is quoted verbatim in this
   task's record.
2. The new component test and e2e spec both pass.
3. `pnpm verify` passes.
4. `pnpm invariants` is unchanged in count.

## What was done

### 1. The 390 question, answered first, and the answer is NO

The amendment below made this the task's own first measurement. Three
real runs were seeded through `POST /investigations` against the running
pair — `SPY` (an `index_etf`, so `Not scored · no sector to compare`,
the 33-character widest string), `XLK` (a `sector_etf`,
`Not scored · it is the benchmark`) and `NVDA` (an equity, which on this
provider-less store draws `No factor could be scored`). This machine's
`GET /market-data` answers `{"feed":null}`, so every one of the three is
the unscored arm for real rather than by furnishing.

**Shipped (Task 8.3.1 as merged), `SPY`, `pnpm probe
/investigations/01e885ab-57ef-4535-8b54-f18007a43602 --all`, verbatim:**

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×400  @24,187  flex 0 1 auto
  header                1390×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @1100,200  flex 0 1 auto
  band                   265×18  @1134,200  flex 0 1 auto
  bandLabel.microLabel      56×16  @1134,201  flex 0 1 auto
  bandValue              201×18  @1198,200  flex 0 1 auto  grid 201  rows 18

=== 1024 × 900   document scrollHeight 900
  panel.scrollable      976×400  @24,187  flex 0 1 auto
  header                 974×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @684,200  flex 0 1 auto
  bandValue              201×18  @782,200  flex 0 1 auto  grid 201  rows 18

=== 768 × 800   document scrollHeight 800
  panel.scrollable      720×400  @24,187  flex 0 1 auto
  header                 718×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @428,200  flex 0 1 auto
  bandValue              201×18  @526,200  flex 0 1 auto  grid 201  rows 18

=== 390 × 780   document scrollHeight 896
  panel.scrollable      342×482  @24,244  flex 0 1 auto
  header                 340×47  @25,245  flex 0 1 auto
  headings                 0×22  @41,257  flex 0 1 auto  ⚠ 0-size (this page IS visible — real, not the CDP trap)
  meta                   299×18  @57,257  flex 0 1 auto
  band                   265×18  @92,257  flex 0 1 auto
  bandValue              201×18  @155,257  flex 0 1 auto  grid 201  rows 18
```

**`headings 0 × 22` at 390 is the defect, and the screenshot is worse
than the number.** `Panel`'s header is a flex row that cannot wrap, so
an overflowing pair is resolved by **shrinking**, and `.headings`
carries `min-width: 0` precisely so it is the one that gives. With
`white-space: nowrap` on the reservation this slot's min-content width
is the whole 201 px sentence, so the title got nothing: the word
`Findings` painted **straight through** the ticker `SPY` beside it, and
the sentence's last word (`compare`) was cut off by the viewport. A
title resolved to zero is not a narrow layout, it is two strings in one
place.

So the layout did **not** absorb it as built. The amendment's own
alternative — a narrower phrasing — was refused rather than taken: Task
8.3.1 bound those strings by equality to the factor ledger's own
`INAPPLICABLE_REASONS` row so the two surfaces cannot drift, and
rewording one of them is a product judgement rather than a layout
repair.

### 2. The repair, and the one it was NOT

**Tried first and reverted: `flex-wrap: wrap` on `Panel`'s own
`.header`.** It fixes this route cleanly — at 390 the whole `meta` drops
below the title — but `Panel` is the component `Region` sits on, and
`Region` draws seven regions on `/` and eight on `/securities/:symbol`.
Probed either side on three routes at four widths: `/securities` and
`/securities/:symbol` are untouched, and **`/` moves**. `Sector
performance` at 1024 currently wraps its own title to two lines to sit
beside a 101 px `meta` (`headings 139×44`); with the wrap it takes one
line and the `meta` drops under it (`headings 143×22`, header
`288×69 → 288×73`), which grows that grid row from **524 to 528 px**,
carries `Market breadth` and `Movers` with it, and steps the document
from **1952 to 1956**. A 4 px step on another epic's measured surface is
not this task's to spend, so the shared file was restored and the repair
was scoped to this route.

**Shipped instead, all three in `InvestigationRun.module.css`:**

1. `white-space: nowrap` **removed** from `.bandValue`. Its preferred
   width is still `max-content`, so a flex item is only shrunk when the
   line overflows and the three wider widths resolve to the same 201 px
   box; its _min-content_ becomes a word rather than a sentence, so at
   390 `.meta` can shrink and the title survives.
2. A measured cap, `@media (width < 30rem) { .bandValue { max-width:
8rem } }`. The wrap alone left the title at **48 px against the 58 px
   `Findings` needs** — not clipped, nothing hides its overflow, but
   painting into the 16 px gap and arriving ~6 px from the ticker. The
   budget is arithmetic on that row: 308 px of inner room − 58 (title) −
   16 (gap) = 234 for `meta`, less the ticker, two gaps and the label
   (33 + 8 + 56 + 8) = **129 px**; `8rem` is that rounded down.
3. `align-self: flex-start` on `.subject`, because `Panel`'s `meta` is
   `align-items: center` and a centred ticker dropped half a line below
   the `ANOMALY` label the moment the sentence took two lines.

### 3. The probe after the repair, all four widths, three states

**`SPY` — the landmark sentence, the widest string, verbatim:**

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×400  @24,187  flex 0 1 auto
  header                1390×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @1100,200  flex 0 1 auto
  subject                 27×18  @1100,200  flex 0 1 auto
  band                   265×18  @1134,200  flex 0 1 auto
  bandLabel.microLabel      56×16  @1134,201  flex 0 1 auto
  bandValue              201×18  @1198,200  flex 0 1 auto  grid 201  rows 18
  bandReserve            201×18  @1198,200
  bandReserve            201×18  @1198,200
  bandReserve            201×18  @1198,200
  bandDrawn              201×18  @1198,200

=== 1024 × 900   document scrollHeight 900
  panel.scrollable      976×400  @24,187  flex 0 1 auto
  header                 974×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @684,200  flex 0 1 auto
  bandValue              201×18  @782,200  flex 0 1 auto  grid 201  rows 18

=== 768 × 800   document scrollHeight 800
  panel.scrollable      720×400  @24,187  flex 0 1 auto
  header                 718×47  @25,188  flex 0 1 auto
  headings                58×22  @41,200  flex 0 1 auto
  meta                   299×18  @428,200  flex 0 1 auto
  bandValue              201×18  @526,200  flex 0 1 auto  grid 201  rows 18

=== 390 × 780   document scrollHeight 910
  panel.scrollable      342×496  @24,244  flex 0 1 auto
  header                 340×61  @25,245  flex 0 1 auto
  headings                58×22  @41,257  flex 0 1 auto
  meta                   226×36  @123,257  flex 0 1 auto
  subject                 27×18  @123,257  flex 0 1 auto
  band                   192×36  @157,257  flex 0 1 auto
  bandLabel.microLabel      56×16  @157,258  flex 0 1 auto
  bandValue              128×36  @221,257  flex 0 1 auto  grid 128  rows 36
  bandReserve            128×36  @221,257
  bandReserve            128×36  @221,257
  bandReserve            128×36  @221,257
  bandDrawn              128×36  @221,257
```

**`XLK` — `Not scored · it is the benchmark`, verbatim:**

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×404  @24,187   header 1390×47   headings 58×22
  meta  299×18 @1100,200   subject 27×18   bandValue 200×18 grid 200 rows 18
=== 1024 × 900   document scrollHeight 900
  panel.scrollable      976×404  @24,187   header  974×47   headings 58×22
  meta  299×18 @684,200    bandValue 200×18 grid 200 rows 18
=== 768 × 800   document scrollHeight 800
  panel.scrollable      720×404  @24,187   header  718×47   headings 58×22
  meta  299×18 @428,200    bandValue 200×18 grid 200 rows 18
=== 390 × 780   document scrollHeight 930
  panel.scrollable      342×516  @24,244   header  340×61   headings 58×22
  meta  226×36 @123,257    subject 27×18 @123,257
  band  192×36 @157,257    bandValue 128×36 @221,257  grid 128  rows 36
```

**`NVDA` — `No factor could be scored`, AC 2's own sentence, verbatim:**

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×408  @24,187   header 1390×47   headings 58×22
  meta  308×18 @1091,200   subject 35×18   bandValue 200×18 grid 200 rows 18
=== 1024 × 900   document scrollHeight 900
  panel.scrollable      976×408  @24,187   header  974×47   headings 58×22
  meta  308×18 @675,200    bandValue 200×18 grid 200 rows 18
=== 768 × 800   document scrollHeight 800
  panel.scrollable      720×408  @24,187   header  718×47   headings 58×22
  meta  308×18 @419,200    bandValue 200×18 grid 200 rows 18
=== 390 × 780   document scrollHeight 950
  panel.scrollable      342×536  @24,244   header  340×61   headings 58×22
  meta  234×36 @115,257    subject 35×18 @115,257
  band  190×36 @159,257    bandValue 127×36 @222,257  grid 127  rows 36
```

### 4. Collapsed against drawn, and the panel never scrolls

**Collapsed was produced rather than derived**: the `<BandWord />` call
was temporarily removed from `InvestigationRun.tsx`, the same `SPY` run
re-probed, and the file restored. Verbatim:

```
=== 1440 × 900   document scrollHeight 900
  panel.scrollable     1392×400   header 1390×47   meta 27×18 @1372,200
=== 1024 × 900   document scrollHeight 900
  panel.scrollable      976×400   header  974×47   meta 27×18 @956,200
=== 768 × 800    document scrollHeight 800
  panel.scrollable      720×400   header  718×47   meta 27×18 @700,200
=== 390 × 780    document scrollHeight 896
  panel.scrollable      342×482   header  340×47   meta 27×18 @322,257
```

So the band word costs:

| width | header collapsed → drawn | panel     | document  |
| ----- | ------------------------ | --------- | --------- |
| 1440  | 47 → **47** (+0)         | 400 → 400 | 900 → 900 |
| 1024  | 47 → **47** (+0)         | 400 → 400 | 900 → 900 |
| 768   | 47 → **47** (+0)         | 400 → 400 | 800 → 800 |
| 390   | 47 → **61** (+14)        | 482 → 496 | 896 → 910 |

**Nothing steps the lower page, because there is nothing below this
panel** — `/investigations/:id` is one panel in one column, which is
exactly why the +14 px at 390 is affordable here and the 4 px on `/` was
not.

**`scrollHeight` against `clientHeight`:** `pnpm probe` prints
`⚠ scrolls X/Y` for every element whose two disagree, and
**`panel.scrollable` appears in that list in none of the four states at
none of the four widths** — collapsed, `SPY`, `XLK` and `NVDA` alike.
The entries that do appear are all pre-existing and all outside this
panel: the masthead's `wordmarks`/`productName`/`descriptor`, the
clock's `time.dataCell`, the page `title` at +2, each visually-hidden
1×1, and `checklist` at **+4** — identical in all three attached states
and present in the collapsed one too, so it is a line-box rounding this
task neither caused nor changed.

### 5. The component test for AC 3

`the band and the confidence mark never share a row`, two tests in
`InvestigationRun.test.tsx`, asserting **subtree containment** rather
than sibling identity: neither `Panel`'s header subtree nor its body
subtree holds the other's mark anywhere inside it, in both the band
state (`elevated`) and the no-score state.

Three things make it a real check rather than a shape:

- **The class names are read out of the components' own CSS modules**
  (`ConfidenceMark.module.css`, `AnomalyBadge.module.css`,
  `Panel.module.css`, `InvestigationRun.module.css`) rather than matched
  by a `_mark_` hash pattern. This package's Vitest config merges the
  build config precisely so a rendered component carries Vite's real
  scoped names; an undefined entry throws **by name**, so a rename is a
  failure that says what moved rather than a query that silently stops
  matching.
- **Positive controls first.** An earlier draft was green for the wrong
  reason: the spec's SSE fixture emitted only `INVESTIGATION_STARTED`,
  every row was a queued placeholder, and _no confidence mark in the
  header_ was true because there was **no confidence mark anywhere**.
  `sseResponse` gained an opt-in `FINDING_CREATED` frame (default
  `false`, so every existing caller is unchanged), and both tests now
  assert the header holds exactly one band and the body holds at least
  one mark before asserting any absence.
- **A whole-route assertion beside the two subtree ones**: zero
  `AnomalyBadge` anywhere in the container, because a chip outside both
  subtrees would satisfy the narrower pair and still put a filled band
  on this page.

`InvestigationRun.tsx`'s own file header gained the reasoning — the two
marks measure different **objects** (the security, and one claim), a
band in a row would be one fact restated six times beside six
confidences it has nothing to do with, and what is forbidden is the two
in one **row** rather than `AnomalyBadge` anywhere in the product.

### 6. The tab stop

`investigation-workspace.spec.ts`' own AC 8 test —
`expectEveryRegionIsATabStop(page, { atLeast: 1 })` on
`/investigations/:id` — was re-run against the new header and **passes
unchanged**. The new spec adds the complementary half that helper cannot
see: the band's own subtree holds **0** elements matching
`a, button, [tabindex], [role]`, so the word joined nothing.

### 7. The e2e spec

`e2e/specs/investigation-band-word.spec.ts`, a sibling rather than more
tests inside `investigation-workspace.spec.ts`, for the reason that spec
gives for `investigation-evidence.spec.ts`: that one is about the route
and this one is about one slot in its header. Four tests — the landmark
sentence, the no-score sentence, no amber and no chip, and no keyboard
stop.

**The landmark case is real, not deferred to Task 8.3.3.** It is seeded
on `IWM`, a market proxy, whose relative-move factor is `inapplicable`
by the shape of the universe rather than by the state of any store.

**Symbols grepped fresh, and the result is stronger than "these two are
free":** no spec anywhere in the suite `POST`s an investigation on a
landmark fund — the POSTing specs use `NVDA`, `AMD`, `COST`,
`GWW/TGT/WMT/LOW/TJX/ROST`, `PANW/SNPS/CDNS/WDAY/ACN` and
`ADBE/ORCL/KO/MDLZ/KMB` — so all fifteen are free. `IWM` and `MCD` are
`POST`ed by nothing else.

**Neither sentence is asserted unconditionally**, which matters for
`pnpm e2e:deployed`: a deployment whose price factor ranks will score
either subject and correctly draw a band word instead. So each test
asserts membership of an admissible set always — built from
`ANOMALY_BANDS`, the product's own vocabulary, imported rather than
typed — and pins the exact sentence only where `GET /market-data`
answers `{"feed":null}`. That is `security-abnormal-move.spec.ts`'
technique: a claim grounded **outside** the frame the page drew.

**Both scans are proved on a plant before they are believed.** The amber
scan resolves each ramp token by painting it onto a throwaway element
and reading `backgroundColor` back — comparing
`getPropertyValue("--anomaly-high")` (a hex literal) against a computed
`rgb(…)` is a scan that can never match anything, which is the exact
shape of a check that passes for ever having stopped looking. The chip
scan is **structurally vacuous** on every machine that reaches this
page, because nothing here draws a band name at all while nothing is
scored. So each arm plants the defect it forbids inside `main`, asserts
the detector finds it, removes it in a `finally`, and only then asserts
the real page.

## Gates

```
$ pnpm --filter @marketpulse/frontend test InvestigationRun
 Test Files  1 passed (1)
      Tests  31 passed (31)
```

```
$ pnpm e2e investigation-band-word.spec.ts
Running 4 tests using 1 worker
  ✓  1 › a landmark with no score says why, rather than implying a wait (595ms)
  ✓  2 › an ordinary equity with nothing to rank says so plainly (AC 2) (526ms)
  ✓  3 › the header's band spends no part of the amber ramp and draws no chip (AC 1) (512ms)
  ✓  4 › the band word adds no keyboard stop to the header (567ms)
  4 passed (2.7s)
```

```
$ pnpm e2e investigation-workspace.spec.ts
Running 9 tests using 1 worker
  ✓  1 › pressing Investigate and following the new link lands on that run's own workspace (1.2s)
  ✓  2 › a finished run replays its six claims, and a reload draws the identical ones (811ms)
  ✓  3 › an id this service never held says so, carries a reference, and offers no retry (495ms)
  ✓  4 › a service that is briefly away draws a different sentence and DOES offer a retry (543ms)
  ✓  5 › a stream that stops mid-run says nothing more is arriving, not that the run failed (578ms)
  ✓  6 › a wait with nothing back yet draws a cover rather than a claim or a sentence (755ms)
  ✓  7 › the bare route draws no list and points at where an investigation starts (565ms)
  ✓  8 › the subject's ticker opens its own security page (1.3s)
  ✓  9 › every named region on the workspace route is a keyboard stop (546ms)
  9 passed (7.3s)
```

```
$ pnpm e2e investigation-workspace.spec.ts investigation-evidence.spec.ts
  14 passed (9.5s)
```

```
$ pnpm verify
… [exited with code 0]
```

```
$ pnpm invariants
106 invariants hold.
```

**One flake, reported rather than smoothed.** The _first_ run of that
two-file pair failed `a stream that stops mid-run…` on a **strict-mode
violation** — `getByText(CONNECTION_LOST)` resolved to two elements, the
route's `role="status"` region and a dropped row's own description. It
is pre-existing and nothing in this task can reach it: this task's
shipped frontend changes are three CSS declarations and a comment. The
same test passed alone immediately afterwards (`1 passed`), the whole
file passed alone (`9 passed`), and the same two-file combination passed
on a re-take (`14 passed`). Routed to the developer as a spec
fragility — that assertion is written as though only one element can
ever carry the sentence, and the shipped product can legitimately put it
in both.

**AC 6 is untouched and confirmed.**
`confidence-and-band-never-share-a-component` and
`the-confidence-mark-spends-no-fill-and-no-colour` were neither edited
nor renamed, and this task adds no invariant of its own: `pnpm
invariants` holds **106**, the count it held before this task.

## For a stakeholder

The investigation page says how unusual the security it is about is,
once, beside its ticker — and on a phone-width screen it was saying it
**on top of** the panel's own title, with the last word running off the
edge. That is fixed. On every wider screen the page is unchanged to the
pixel.

The page now also carries machine checks that keep two things true: that
sentence never turns into a coloured badge, and a badge never appears
beside the per-claim confidence marks further down, where the two would
read as one score rather than as two facts about two different things.

**What this task did not verify.** Whether the two read as
distinguishable facts to a person in greyscale is AC 4 and belongs to
Task 8.3.3 — this task proves the structure, never the perception. And
no band word other than an absence sentence has been drawn by any
machine here: this store has no market-data provider, so `elevated`,
`high` and `extreme` were exercised in the component test and by nothing
in a browser.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## Amended by Task 8.3.1 — 2026-12-16: the landmark sentence is real,

and the real widest reserved string is its own, not `extreme`'s

The landmark sentence shipped for real (no deferral): a sector ETF
investigated draws `Not scored · it is the benchmark` and a market
proxy draws `Not scored · no sector to compare`, both read verbatim
from the same `INAPPLICABLE_REASONS` string the factor ledger already
uses — tested by equality against that ledger's own row so the two
surfaces cannot drift apart. A sector ETF CAN be scored (its own price
factor ranks), so the sentence is the no-score state specifically, not
every landmark unconditionally.

**The reserved box's widest string is 33 characters**
(`Not scored · no sector to compare`), not `extreme`'s 7 or
`NO_SCORE`'s 25 — measured in the real face at the real size via an
`aria-hidden` sibling of every absence string rather than a `ch`-based
`min-width` (rejected: a proportional face's zero over-reserves
lowercase by a non-constant amount). **Whether that 33-character box
fits beside the ticker at 390 without wrapping or stepping the panel
header is now this task's own first measurement** — probe it before
anything else, since it decides whether AC 1/AC 2's wording needs a
narrower phrasing at that width or whether the layout absorbs it as
built.
