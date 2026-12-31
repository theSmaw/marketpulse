# Task 8.7.3 — What it holds, and what it doesn't

**Status:** Complete — 2026-12-31 (three review rounds; see the sections from 2026-12-30 down)
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** 8.7.2

## Amended by Task 8.7.2 — 2026-12-30: the sentences are drafted, and the ladder now owes you a date it withholds

**Band 1 and band 4 are reserved and empty on `main`.** 8.7.2 drew the strip
and the rows and left both sentence bands for you, with their room already
held — so filling them must not change the region's **268 px**, measured at
all four widths and at `1440x680` / `1440x500`.

**A consequence of 8.7.2's own ladder repair lands on you.** Its two date
labels overprinted — and at one scored session pushed the region into being
the first horizontal scroller on `/securities/:symbol` — so the left-hand
label is now **withheld while the record begins past the midpoint of the
frame**. On a store under ~30 of 60 sessions the ladder prints **only its
right-hand date**. The floor date is therefore **yours**: band 1's clause is
the only place a reader learns when the record begins, and until you ship it
a 17-session store says nothing about its own left edge.

**Four denominator clauses** (AC 2), and the denominator is a fact about
**us** rather than about the security or the market:

- **depth** — counted, never a constant;
- **reach** — read off the **pass** rows, not the score rows, or a security
  refused in the newest session makes the region claim the product is behind
  the market;
- **the floor date** — the most consequential string in this story: a product
  running since 2026-09 under a region called `Anomaly history` looks like it
  holds the year and holds eight weeks;
- **the maximum** — stated **once** where every drawn row shares one, on the
  rows where they differ. Two scores on different maxima are not comparable
  (ADR 0046 §2), and `2 of 3` has three maxima depending on **which** two.

**Counts, never a percentage**, and the two counts stated separately rather
than the subtraction performed — the gap between _sessions with a pass_ and
_sessions this security scored in_ is not provably one cause.

**Build it in a NEW module, not as a third reader of `measured-set.ts`.**
Checked at Gate 1 and the mismatch is structural: that module's population is
_securities at one instant_, both its grammars are keyed on a live-vs-shut
basis this region does not have, and its reach clause adds
`OBSERVATION_INTERVAL_MS` because a bar's `startsAt` is the start of a minute
— whereas `observed_at` here is a session's **close**, already an end. Import
**`countInWords`** from it verbatim (`none` rather than `0`) and **not**
`formatBarInstant`.

**Three absence sentences, and none may contain the word `history`** — the
Product Owner kept the region's name knowing `history` already carries three
reader-facing senses on this screen, and made that mitigation binding. 8.7.2
ships one interim string, `No scored sessions to show.`; you replace it.
**The guard is yours**: a `pnpm invariants` entry plus a `pnpm break`, and
write the break as the file the next author would write. Note 8.7.2's own
`history`-word test was green against a state that draws **no prose at all** —
assert the sentence is on screen **before** asserting what it does not
contain.

**The fifteen landmarks get their own sentence**, reusing
`anomaly-score.ts`' `INAPPLICABLE_REASONS` **verbatim** (`it is the
benchmark` / `no sector to compare`), detected from the frame with no
hard-coded ticker list — Story 8.3's precedent. They are **out of
population**, never refused. `refused` is the wrong reader word twice over:
it is already spent as a **per-factor** word with eleven payloads and a
database state, and it implies a judgement about the security where the fact
is that the factors had nothing to work with. Use the shipped `NOT_SCORED`.

## Objective

A region that draws rows but cannot say **what it does not hold** makes a
silently short history look complete. This task is AC 2 and AC 6, and on a
store with no scoring it is **the only thing the region ever draws** — so it
is not the trimming at the end, it is most readers' entire experience of this
feature.

## What the user can see when this lands

Under the rows: how many sessions this product has scored, how many of them
this security has a score in, the date history **begins**, and the maximum its
scores were computed to. On a security with nothing: one honest sentence
rather than an empty frame. On `/securities/SPY`: a sentence saying it is a
benchmark, not a sentence saying it was refused forty times.

## Work

### The denominator, in four clauses

A **new** module (`scored-sessions.ts` or similar), **not** a third reader of
`measured-set.ts` — checked at Gate 1 and the mismatch is structural, not
stylistic: that module's population is _securities at one instant_, both its
grammars are keyed on a live-vs-shut basis this region does not have, and its
reach clause adds `OBSERVATION_INTERVAL_MS` because a bar's `startsAt` is the
start of a minute, whereas `observed_at` here is a session's **close** —
already an end. Adding an interval would push every row a minute past the
bell.

Import **`countInWords`** from it verbatim (`none` rather than `0`, for its own
recorded reason) and **not** `formatBarInstant` — the grain is a session, and
this product already spells that one way.

The four clauses:

- **depth**, counted and never a constant;
- **reach**, read off the **pass** rows, not the score rows — otherwise a
  security refused in the newest session makes the region claim the product is
  a week behind the market;
- **the floor date**, which is the most consequential string in this story: a
  product running since 2026-09 under a region called `Anomaly history` looks
  like it holds the year and holds eight weeks;
- **the maximum**, stated **once** where every drawn row shares one and on the
  rows where they differ — one builder, two grammars, `Unusual activity`'s own
  `all extreme` / `led by extreme` shape. Two scores on different maxima are
  not comparable (ADR 0046 §2), and `2 of 3` has three different maxima
  depending on **which** two.

**Counts, never a percentage**, and the counts stated separately rather than
the subtraction performed: the gap between _sessions with a pass_ and
_sessions this security scored in_ is not provably one cause, so a sentence
inviting a reader to derive it asserts an exhaustiveness nothing holds.

**No threshold, no status word, no connection word.** This is an **age**; the
reader does the subtraction. Note the region's reach may legitimately disagree
with the status bar — a `LIVE` feed over a pass that last ran three nights ago
is a true pair.

### The absence states — three sentences, one room, and none may say `history`

Gate 1 kept the region's name and the mitigation is binding: **`history`
already carries three reader-facing senses on this screen**, so none of these
sentences may use the word.

| State                                      | Reachable where                                               |
| ------------------------------------------ | ------------------------------------------------------------- |
| nothing scored for this security           | CI, every fresh store, **permanently**; and 33 of 518 locally |
| scored, but every session in range refused | a security below the 2,500-sample floor (11 of 511)           |
| nothing before the floor date              | every store, for the sessions before `0017`                   |
| **the one-row state**                      | **this developer's store — what every reviewer meets**        |

**The empty state draws the instrument, not a hidden copy of the content**:
the strip's frame, baseline, floor rule and `100 / 32 / 0` scale labels render
for real, with **no columns and no ladder dates**. A drawn, correctly labelled,
empty scale reads exactly one way — _the instrument is here, the record is
empty_ — and cannot read as broken (nothing is half-drawn) or as unbuilt (the
scale is printed and right). This is deliberately **not** the sibling's
treatment (`Relative performance` hides its geometry and centres one sentence),
because that reads as apologetic and Task 4.7.11's routed finding — _a degraded
region reads as one nobody has built_ — is still live on this route.

Band 1's cells keep their labels and render **words rather than digits** in the
shipped `.absent` idiom. **An em dash is refused**: `—` is `unchanged` in
`PriceChange`, and a dash in a score cell asserts a zero.

### The fifteen landmarks

Their own sentence, reusing `anomaly-score.ts`' `INAPPLICABLE_REASONS`
**verbatim** (`it is the benchmark` / `no sector to compare`), detected **from
the frame** with no hard-coded ticker list — Story 8.3's precedent exactly.
They are **out of population**, not refused; `0017` §7 is explicit, and these
pages are two clicks from `/`.

**`refused` is the wrong reader word, in two directions**: it is already spent
as a **per-factor** word with eleven payloads and a database state, and it
implies a judgement about the security where the fact is that the factors had
nothing to work with. Use the shipped **`NOT_SCORED`** (`Not scored`). For a
pass-without-a-row session the reason slot is **blank room, never a dash**.

## Boundaries

- No new vocabulary where a shipped string exists. Every sentence here should
  be reused or built from an existing builder; a genuinely new string needs its
  reason in this file.
- No percentage anywhere.
- No second home for the factor ledger's figures.

## Done when

1. All four denominator clauses render, over 0, 1 and N sessions, with the
   figures quoted verbatim from a real store.
2. The three absence sentences are **distinct strings**, and a test asserts
   they are — Story 5.1 shipped two of these as one sentence for a day.
3. **No sentence this region draws contains the word `history`**, held by a
   `pnpm invariants` entry with a break, because this is a naming mitigation
   the Product Owner made binding and a prose promise would not survive.
4. `/securities/SPY` draws the landmark sentence and **not** a refusal, proved
   in a browser.
5. The one-row state is photographed, because it is what every reviewer meets.
6. The empty state is photographed at all four widths — it is the only state a
   gated machine can ever draw.

## What was done — 2026-12-30

### The sentences, and where each one is drawn

**A new module, `apps/frontend/src/market/scored-sessions.ts`**, not a third
reader of `measured-set.ts`. The only thing imported from that module is
`countInWords`, verbatim. The reasons are in the new module's own header and
are the Gate 1 ones: a different population (sessions for one security, not
securities at one instant), two grammars keyed on a basis this region does not
have, and a reach clause that adds `OBSERVATION_INTERVAL_MS` because a bar's
`startsAt` is a minute's **start** — where `observed_at` is a session's
**close**, already an end.

**The four clauses are split across the two reserved prose bands**, which is
the one place this task's own wording and 8.7.2's reservations had to be
reconciled. The task's amendment put all four in band 1; the stylesheet 8.7.2
shipped reserves **two** micro lines there and **three** in band 4, and calls
band 4 _"the reach clause, the floor date and the maximum"_. Measured rather
than argued: band 1's two clauses resolve to exactly `32 px` (2 × 16) at all
four widths including 308 px, and band 4's to `48 px` (3 × 16). Putting all
four in band 1 would have needed a third line at 390 and grown the region.

- **Band 1** — the depth, this security's own count, and the reach:
  `We have scored 17 sessions, the newest 2026-09-11. NVDA has a score in 17 of
them.`
- **Band 4** — what the record does not hold: the landmark's reason where there
  is one, the floor date, and the maximum:
  `We have scored nothing before 2026-08-14. Scored out of 75, not 100 — one of
the three factors had no data.`

The counts are **stated separately and never subtracted**, there is no
percentage anywhere, and the reach is read off `sessions[0]` — the newest
**pass** row, scored or not.

**Two grammars on the floor date**, keyed on the producer's own `sessionCap`:
`We have scored nothing before 2026-08-14.` below the cap, and
`Nothing older than 2026-08-14 is drawn.` at it — _this is all there is_
against _this is all we asked for_, which is AC 2's own distinction.
**Two on the maximum**, both of which say what the figure **is**: see the
2026-12-30 revision below. The date carries its **year** (`2026-08-14`,
`describeMeasuredSet`'s own spelling of a session) where the ladder's micro
label cannot afford one.

**The three absences, distinct, none containing `history`** (the strings
below are superseded by the 2026-12-31 review's change 6 — `scored` stopped
meaning three things and the sentences name the **pass**):

| State                                 | Sentence                                    |
| ------------------------------------- | ------------------------------------------- |
| no pass has ever run (`never-scored`) | `We have not scored any session yet.`       |
| scored, never this security           | `NVDA has a score in none of them.`         |
| nothing before the floor date         | `We have scored nothing before 2026-08-14.` |
| **a landmark** (the fourth)           | `Not scored · no sector to compare.`        |

`loading`, `untracked` and `failed` keep 8.7.2's `No scored sessions to show.`
between them — a **stated narrowing**, not an oversight: those three are facts
about the request rather than about the record, and AC 6 names three absences.
See the question to the Product Owner below.

**The landmark is detected from the frame**, Story 8.3's precedent:
`landmarkNotScored(security)` calls `excessMoveReference`, which branches on
`Security.kind` and on nothing else, and spells the reason with
`INAPPLICABLE_REASONS` and `notScoredBecause` — both now exported from
`anomaly-score.ts`, where `anomalyBandWord` and `BAND_WORD_ABSENCES` were
re-pointed at the same composition so the `·` has one home. The component takes
a `security` prop, which `SecurityExplorer` fills from the `found` row it
already holds for `Relative performance`. **No ticker list anywhere.** The word
`refused` appears in none of it; `NOT_SCORED` is the shipped word.

### Two defects found by looking, not by reading

**1. Band 4 ran two sentences together on `/securities/SPY`.** Reusing
`notScoredBecause`'s string literally — it carries no terminal stop, because
`/investigations/:id` draws it as a labelled fragment with nothing after it —
produced, at all four widths:

```
Not scored · no sector to compare Nothing has been scored here before 2026-08-14.
```

Two claims reading as one sentence, with the floor date's own subject lost.
Repaired by adding this region's own terminal stop at the composition site
(`${notScoredBecause(…)}.`), which leaves the header's string unchanged and the
words verbatim. Invisible below a screenshot: every assertion was a
`toContain`.

**2. The one-session state printed the same date twice.** `1 session scored
here, the newest 2026-09-11.` over `Nothing has been scored here before
2026-09-11.` — one date at both ends of the region, the second clause carrying
nothing the first had not settled. This is 8.7.2's **ladder** rule (_never the
same date twice_) arriving in prose, and it is now suppressed on the same
predicate (`oldest === newest`). Band 4 then draws
`All scored to a maximum of 75.` alone.

### The guard — `the-anomaly-record-never-says-history`, with two breaks

`pnpm invariants` holds **113**. Two clauses, because they catch different
authors:

1. **The word**, with `\b` on both sides, over the region's three source files
   with comments stripped. The boundaries are what make the identifiers
   invisible: `AnomalyHistory`, `ANOMALY_HISTORY_SLOTS` and `anomalyHistory`
   each put a word character either side of the `H` and do not match, while
   `scoring history` and `No history yet` do.
2. **The positive half** — the component renders no literal JSX text at all, so
   every sentence it draws is a value from `scored-sessions.ts`. Without it the
   first clause is avoidable by typing the sentence straight into markup, where
   it is not a string literal and is imported from nowhere.

What it does **not** prove is stated in the check: a sentence imported from a
**fourth** module would escape both, with the condition for widening named.

**Both breaks were performed by hand rather than through `pnpm break`**, and
the reason is mechanical: `break-verify.mjs` refuses a target with uncommitted
changes, and both targets are this task's own new or modified files. The
registry entries are in `scripts/breaks.mjs`
(`a-sentence-in-the-anomaly-record-that-says-history`,
`a-sentence-typed-into-the-anomaly-records-markup`), their `find` text is
asserted present by `every-break-can-still-land` in the same green run, and
`pnpm break <name>` is **still owed** once this branch is committed. The
hand-performed transcripts, each an assertion failure with the other 112
invariants still collecting:

```
  ✗ the-anomaly-record-never-says-history
    apps/frontend/src/market/scored-sessions.ts says the word `history` outside a comment:
      export const NOTHING_SCORED_SHORT = "No scoring history here yet.";
1 of 113 invariants failed.
```

```
  ✗ the-anomaly-record-never-says-history
    apps/frontend/src/components/AnomalyHistory/AnomalyHistory.tsx draws literal text of its own:
      No scored sessions yet.
1 of 113 invariants failed.
```

The second plant deliberately does **not** carry the word `history`: the
component is in the first clause's own corpus, so a plant carrying it would go
red from that clause and establish nothing about this one. Each break was
reverted and `pnpm invariants` re-run green (`113 invariants hold.`, exit 0).

### The store these figures came from

`GET /market-data/anomaly-history?symbol=NVDA` against the running local pair,
2026-12-30:

```
sessions: 17 disagreed: 0 cap: 60
newest: {"observedAt":"2026-09-11T20:00:00.000Z","score":61,"band":"elevated","max":75,"dominant":"price","direction":"negative"}
oldest: {"observedAt":"2026-08-14T20:00:00.000Z","score":45,"band":"elevated","max":75,"dominant":"excess","direction":"negative"}
scored: 17
maxima: [ 75 ]
policy: {"priceWeight":40,"excessWeight":35,"volumeWeight":25,"elevatedFloor":32,"highFloor":63,"extremeFloor":73}
```

`…?symbol=SPY` — the landmark, seventeen pass rows and **no** score on any of
them:

```
sessions: 17 scored: 0
newest: {"observedAt":"2026-09-11T20:00:00.000Z"}
oldest: {"observedAt":"2026-08-14T20:00:00.000Z"}
{"symbol":"SPY","sessions":[{"observedAt":"2026-09-11T20:00:00.000Z"},{"observedAt":"2026-09-10T20:00:00.000Z"}, …
```

### The region is 268 px, in every state, at six viewport pairs

`pnpm probe /securities/NVDA --within "Anomaly history"`, 2026-12-30, verbatim:

```
Probing http://localhost:5173/securities/NVDA

=== 1440 × 900   document scrollHeight 20719
  header                 451×47  @964,1253  flex 0 1 auto
  headings               117×22  @980,1265  flex 0 1 auto
  body                  451×316  @964,1300  flex 1 1 auto
  content               419×268  @980,1332  flex 1 0 auto
  region                419×268  @980,1332
  plot                   419×64  @980,1376  flex 0 1 auto
  gutter                  22×64  @980,1376  flex 0 0 auto
  record                 390×64  @1009,1376  flex 1 1 auto
  slots                  390×44  @1009,1376  grid 6 6 7 …  rows 44
  row                    419×18  @980,1456  grid 16 47 244 22 58  rows 18
  row                    419×18  @980,1478  grid 16 47 244 22 58  rows 18
  row                    419×18  @980,1500  grid 16 47 244 22 58  rows 18
  row                    419×18  @980,1522  grid 16 47 244 22 58  rows 18

=== 1024 × 900   document scrollHeight 24058
  content               446×268  @41,1611  flex 1 0 auto
  region                446×268  @41,1611
  row                    446×18  @41,1735  grid 16 47 271 22 58  rows 18   (× 4)

=== 768 × 800   document scrollHeight 30898
  content               318×268  @41,1707  flex 1 0 auto
  region                318×268  @41,1707
  row                    318×18  @41,1831  grid 16 47 143 22 58  rows 18   (× 4)

=== 390 × 780   document scrollHeight 32370
  content               308×268  @41,2933  flex 1 0 auto
  region                308×268  @41,2933
  row                    308×18  @41,3057  grid 16 47 149 22 58  rows 18   (× 4)
```

(The 1024/768/390 blocks are abridged to the lines that carry a figure; the
`plot`/`gutter`/`record`/`slots` lines are the same shape as 1440's, and the
60-track `slots` row is elided at every width.)

The two prose bands do not appear above because `pnpm probe` lists only flex
and grid boxes; with `--all` they read:

```
=== 1440 × 900   region 419×268   population 419×32   footer 419×48
=== 1024 × 900   region 446×268   population 446×32   footer 446×48
===  768 × 800   region 318×268   population 318×32   footer 318×48
===  390 × 780   region 308×268   population 308×32   footer 308×48
```

`--viewports 1440x680,1440x500`, the two pairs this screen is known to be
sensitive at: `region 419×268`, `population 419×32`, `footer 419×48` at both.

`pnpm probe /securities/SPY --within "Anomaly history"` — the landmark state,
whose four rows are all held:

```
=== 1440 × 900   region 419×268   row.held 419×18  grid 3 47 257 22 58   (× 4)
=== 1024 × 900   region 446×268   row.held 446×18  grid 3 47 283 22 58   (× 4)
===  768 × 800   region 318×268   row.held 318×18  grid 3 47 155 22 58   (× 4)
===  390 × 780   region 308×268   row.held 308×18  grid 3 47 161 22 58   (× 4)
```

and `region 419×268` at `1440x680` and `1440x500` as well. The `population`
band is exactly `2 × --line-height-micro` and the `footer` exactly `3 ×` at
every width — so both bands fill their reservation and neither exceeds it,
which is the measurement that says filling them stepped the lower page by
nothing.

### What each state actually reads

Taken by screenshotting the `<section>` itself at four widths, because the
probe's own screenshot is viewport-top only and this region sits ~1,300 px down
the page. Images in `.probe/region/` — `nvda-*`, `spy-*`, `one-session-*`,
`never-scored-*`, four widths each.

- **`/securities/NVDA`** (17 of 60 slots, four named rows):
  `17 sessions scored here, the newest 2026-09-11. NVDA has a score in 17 of
them.` … `Nothing has been scored here before 2026-08-14. All scored to a
maximum of 75.`
- **`/securities/SPY`** (seventeen descenders, four held rows):
  `17 sessions scored here, the newest 2026-09-11. SPY has a score in none of
them.` … `Not scored · no sector to compare. Nothing has been scored here
before 2026-08-14.`
- **One session** (`market-anomalyhistory--one-session`):
  `1 session scored here, the newest 2026-09-11. NVDA has a score in 1 of
them.` … `All scored to a maximum of 75.`
- **Nothing scored** (`market-anomalyhistory--never-scored`), the only state a
  gated machine will ever draw: `No session has been scored here yet.`, over
  the held geometry.

### Gates

| Gate                       | Exit | Note                                         |
| -------------------------- | ---- | -------------------------------------------- |
| `pnpm build`               | 0    |                                              |
| `pnpm typecheck`           | 0    |                                              |
| `pnpm lint`                | 0    |                                              |
| `pnpm format:check`        | 0    |                                              |
| `pnpm stories`             | 0    |                                              |
| `pnpm env:check`           | 0    |                                              |
| `pnpm links`               | 0    |                                              |
| `pnpm invariants`          | 0    | `113 invariants hold.`                       |
| `pnpm test`                | 0    | 887 + 1,663 + 2,563; no `Unhandled` block    |
| `pnpm test:scripts`        | 0    |                                              |
| `pnpm test:process`        | 0    | 64 tests, 3 files                            |
| `pnpm test:database`       | 0    | 431 tests, 16 files                          |
| `pnpm verify` / `pnpm e2e` | —    | **not run** — the orchestrator's, by request |

Every exit code was read from its own command, never through a pipe.

### Open, and routed rather than decided

**1. The empty state does not draw the instrument, and this task file says it
should.** — **CLOSED at review on 2026-12-30: the Product Owner overruled this
routing and it is built. See the revision section below; the paragraph is left
standing because the judgement in it was wrong and that is worth seeing.** The
_"The absence states"_ section above specifies that the empty
state renders _"the strip's frame, baseline, floor rule and `100 / 32 / 0`
scale labels … for real, with no columns and no ladder dates"_, explicitly
**not** `Relative performance`'s hide-the-geometry treatment. What 8.7.2
shipped and what this task left in place is exactly that treatment:
`.reserved { visibility: hidden }` over the whole drawing, with one sentence
centred over an empty box — see `.probe/region/never-scored-1440x900.png`.
Changing it is a visual change to a sibling task's shipped band with its own
recorded argument (the `visibility`-inheritance trap), and it would need the
sentence to move out of the centred overlay, so it is **routed rather than
taken**. It costs no height either way.

**2. `loading`, `untracked` and `failed` share one sentence.** This task
replaced the interim string for `never-scored` only. `untracked`
(`/securities/ZZZZ`) saying `No scored sessions to show.` is true but says
nothing about the real fact, which is that this product does not track the
symbol. Three more sentences were not asked for and are not written.

**3. The maximum is stated once in a sentence, never on a row.** AC 2's wording
is _"stated once where every drawn row shares one, **on the rows** where they
differ"_. The row grid is five tracks at `16 47 244 22 58` with no sixth, and
band 3 is 8.7.2's; the two grammars are in the sentence instead, which is the
`all extreme` / `led by extreme` shape the same clause names. Reachable only on
a store holding a one-factor score, of which there are none anywhere.

**4. `policyBreak` and `disagreed` reach no sentence.** The wire carries both
and AC 3 wants a **break** stated where a session's own weights or floors
differ from the newest pass's. Nothing in this task draws either; one policy
tuple has ever existed, so neither is reachable. Named here because Task 8.7.4
is `The policy bound and ADR 0052`.

**5. A pre-existing geometry observation, not this task's.** `pnpm probe --all`
reports `gutterField 22×40 ⚠ scrolls 40/48 (+8)` at every width in every state:
the `32` and `0` scale labels are 16 px line boxes centred on points 12.8 px
apart, so they crowd each other at the foot of the gutter. Legible in the
screenshots and it moves no height, but it is the kind of thing only a picture
shows. **Sharper since the revision below**: with the empty state now drawing
the scale, this is the most prominent thing in the state CI is permanently in,
and the overlap is measured at 3.2 px. — **CLOSED 2026-12-30 by the last
section of this file: the `0` is dropped, the overlap is gone and no
`⚠ scrolls` line survives anywhere in the region.**

## Revised at review — 2026-12-30: three changes, all about whether a person can read it

The Product Owner verified the gates, the route bodies, the probe figures and
both defects above, then asked for three changes. **All three are now built**,
and the two sections above are amended rather than rewritten — the sentences
they quote are superseded by the ones below.

### 1. The empty state draws the instrument, not a blank box

**This was routed above and the routing was overruled, correctly.** Task 8.7.2
shipped `RelativePerformance`'s treatment — the whole geometry behind
`.reserved { visibility: hidden }` with one sentence centred over it — and this
task had left it alone. It reads as a region nobody finished, which is Task
4.7.11's routed finding and is live on this route; and it is **the state CI is
permanently in** and the one every reviewer of this story meets, so it is the
single most-seen drawing in the region.

What ships now: the printed scale, the floor rule and the strip's own frame
render **for real**; the record does not — every slot is `absent` and draws
nothing, both ladder ends are blank, every row is held. A correctly labelled,
empty scale reads exactly one way. (It was `100 / 32 / 0` when this section
was written; the `0` went in the section below, on the same day, for reasons
this state is the whole reason for.)

**It is a visibility rule and not new drawing**, which is what keeps the
region's height: `visibility` never affected layout, so the slots, the ladder
and the four rows occupy exactly the room they occupied while hidden. One
structural change was needed — the sentence is now positioned against the
**named-rows box** (a new `.list` wrapper, `position: relative`, which takes
over the `<ul>`'s own `margin-top` so its padding box is exactly the four
rows' room) rather than against the whole region, because a sentence centred
over the region would print across the scale beside it. The two-box
arrangement is gone and with it the `visibility`-inheritance trap that made it
necessary: there is no hidden ancestor left, because the held rows carry their
own `.held`.

A component test asserts the structure jsdom can see — the three gutter labels
are in the tree in all four absence states, and no `.reserved` wrapper
survives. That it is **visible** is the probe's, below.

### 2. The maximum clause says what 75 is

`All scored to a maximum of 75.` was unreadable: it says nothing about what 75
is, why there is a maximum, or why it is not 100 — beside a strip that prints
`100` on its own scale a hundred pixels above, so the two read as a
contradiction. It now reads:

```
Scored out of 75, not 100 — one of the three factors had no data.
```

**Both figures are read and the count is derived.** `100` is the sum of the
pass's own three weights rather than a literal, so a rollback that changed them
moves this sentence with them. The **count** is recovered by asking which
subset of those weights sums to the shortfall: `40 · 35 · 25` against a
maximum of 75 admits only `{25}`, so the count is one. Where more than one
subset fits — `50 · 30 · 20` against a shortfall of 50 admits `{50}` and
`{30, 20}`, which are different counts — the count is **withheld** and the
sentence states the rule instead: `Scored out of 50, not 100 — a factor with no
data is left out.` Three tests cover the three branches, including a
deliberately ambiguous policy.

`factors` rather than `measures`, because `FACTOR` is the column heading the
ledger ~400 px up this same screen already draws, and this repository's rule is
no new vocabulary where a shipped word exists. The numerator and the
denominator are both words (`one of the three`) so that `one of the 3 factors`
cannot happen.

### 3. `here` is gone — the subject is spelled in every sentence

Three sentences used `here` and a reader could not tell whether it meant this
screen, this security or this product. All three meant **this product**. The
voice is now `measured-set.ts`' own shipped first person (`the 516 companies we
track`, `has reached us`): **`we` is this product, a ticker is the security**,
and nothing is left to be inferred.

| Was                                               | Is                                          |
| ------------------------------------------------- | ------------------------------------------- |
| `17 sessions scored here, the newest …`           | `We have scored 17 sessions, the newest …`  |
| `Nothing has been scored here before 2026-08-14.` | `We have scored nothing before 2026-08-14.` |
| `No session has been scored here yet.`            | `We have not scored any session yet.`       |

### The heights, before and after — measured, not estimated

Every figure from `pnpm probe … --all`, taken on the same running pair either
side of the change. **Nothing moved.**

| Viewport   | region before | region after  | band 1 | band 4 |
| ---------- | ------------- | ------------- | ------ | ------ |
| 1440 × 900 | 419 × **268** | 419 × **268** | 32 px  | 48 px  |
| 1024 × 900 | 446 × **268** | 446 × **268** | 32 px  | 48 px  |
| 768 × 800  | 318 × **268** | 318 × **268** | 32 px  | 48 px  |
| 390 × 780  | 308 × **268** | 308 × **268** | 32 px  | 48 px  |
| 1440 × 680 | 419 × **268** | 419 × **268** | 32 px  | 48 px  |
| 1440 × 500 | 419 × **268** | 419 × **268** | 32 px  | 48 px  |

Band 1 is `2 × --line-height-micro` and band 4 is `3 ×` in every one of them,
before and after. `document scrollHeight` is **identical** either side at every
width — 20,719 / 24,058 / 30,898 / 32,370 on `/securities/NVDA` — so the
longer sentences moved the lower page by nothing. `/securities/SPY` reads
`268 px` at all six pairs too, and the `never-scored` story reads `268 px` at
all four widths with `.nothingArrived` measuring `419 × 84` — exactly the
named-rows box it is now positioned against.

**Band 4 fits at 390, with about a line of headroom.** (The character counts
here are the 2026-12-30 strings; change 6 the next day added six characters
and the re-measure is in that section.) ~~Band 4 fits at 390
with no spare line, and that is the figure to know. The longest producible band
4 is the NVDA state … It fits, and the next word added to either sentence does
not.~~ — **both halves corrected on review, 2026-12-31, and the wrap printed
below already contradicted the second one.** The NVDA state is **107**
characters and wraps to three of three reserved lines at 308 px:

```
We have scored nothing before 2026-08-14. Scored
out of 75, not 100 — one of the three factors had no
data.
```

The third line holds one word, so the headroom is the rest of it — roughly
**45 characters**, not zero. And the NVDA state is **not** the longest
producible one: a mixed-maxima record draws
`We have scored nothing before 2026-08-14. Scored out of 35 to 75, not 100 — a
factor with no data is left out.` at **110** characters, which
`scored-sessions.test.ts` exercises by name — so the longest band 4 this
product can build is one of this task's own tests, three characters past the
state the figure was taken from, and still inside three lines.

The conclusion was in the safe direction and is unchanged: the band fits in
its reservation and the region is 268 px. The shorter form (`a factor with no
data is left out.`, three characters less) therefore buys nothing worth the
count, which was the reason for keeping it anyway.

**The 141-character state is now unreachable rather than merely unlikely.**
All three clauses together — a landmark reason, a floor date and a maximum —
would need a fourth line at 390, and that combination was reachable through a
universe reclassification until the landmark sentence was made conditional on
`scored === 0` (see the review fixes below).

### What each state reads now (`.probe/region/`, four widths each)

- **`/securities/NVDA`** — `We have scored 17 sessions, the newest 2026-09-11.
NVDA has a score in 17 of them.` … `We have scored nothing before 2026-08-14.
Scored out of 75, not 100 — one of the three factors had no data.`
- **`/securities/SPY`** — `… SPY has a score in none of them.` …
  `Not scored · no sector to compare. We have scored nothing before 2026-08-14.`
- **One session** — `We have scored 1 session, the newest 2026-09-11. NVDA has
a score in 1 of them.` … `Scored out of 75, not 100 — one of the three
factors had no data.` (no floor date: one record, one date.)
- **Never scored** — the printed scale, and `We have not scored any session
yet.` in the rows' own room.

### Gates, re-run

| Gate                       | Exit | Note                                         |
| -------------------------- | ---- | -------------------------------------------- |
| `pnpm build`               | 0    |                                              |
| `pnpm typecheck`           | 0    |                                              |
| `pnpm lint`                | 0    |                                              |
| `pnpm format:check`        | 0    |                                              |
| `pnpm stories`             | 0    |                                              |
| `pnpm env:check`           | 0    |                                              |
| `pnpm links`               | 0    |                                              |
| `pnpm invariants`          | 0    | `113 invariants hold.`                       |
| `pnpm test`                | 0    | 887 + 1,663 + 2,566; no `Unhandled` block    |
| `pnpm test:scripts`        | 0    |                                              |
| `pnpm test:process`        | 0    | 64 tests                                     |
| `pnpm test:database`       | 0    | 431 tests, 16 files                          |
| `pnpm verify` / `pnpm e2e` | —    | **not run** — the orchestrator's, by request |

**Both breaks were re-performed by hand** after the first one's `find` text
changed with the sentence it plants beside, and both went red naming the right
clause, with the other 112 invariants still collecting; the tree was restored
and `pnpm invariants` re-run green each time. `pnpm break` itself still refuses
an uncommitted target and is still owed once this is committed.

### Two further observations, neither taken

**The row reads `Sep 11  price  61  elevated` and nothing on screen says what
`price` is.** Noted at the Product Owner's instruction rather than fixed: the
row is Task 8.7.2's and a fourth change is a fourth change. The word is the
**dominant factor** — which of the three measures carried that session's score
— and it is the only cell in the region with no label, no heading and no
sentence anywhere near it. The ledger that would explain it (`FACTOR | WEIGHT |
CONTRIBUTED`) is a different region ~400 px up and is about **today**, not
about that row's session. Owed by a later pass; the cheapest repair is probably
a word in band 1 or a column heading on the list, and both cost height the
region does not obviously have.

**Drawing the empty instrument has made a pre-existing crowding defect the most
visible thing in the most-seen state.** `pnpm probe --all` reports
`gutterField 22×40 ⚠ scrolls 40/48 (+8)` at every width in every state, and the
arithmetic is that the `32` label's 16 px line box spans 4.8–20.8 px above the
baseline while the `0` label's spans −8–8 px: **3.2 px of overlap**, which is
why they read as stacked in `.probe/region/never-scored-1440x900.png`. It was
there before this change and it moves no height; what changed is that there is
now nothing else in the picture to look at. The gutter is Task 8.7.2's and this
was not one of the three changes asked for.

## The gutter's third label is gone — 2026-12-30, the last change before commit

**Asked for rather than deferred**, because drawing the empty instrument made
this the most visible thing in the state CI is permanently in, and because this
story owns this region.

### The measurement, against the real boxes

`pnpm probe --all` on `/securities/NVDA`, before:

```
  gutterField             22×40  @980,1376  ⚠ scrolls 40/48 (+8)
  gutterTick              22×16  @979,1368      100
  gutterTick              15×16  @987,1395      32
  gutterTick               7×16  @1004,1408     0
```

The field spans `[1376, 1416]`, so the baseline is `1416`. `100` occupies
`[1368, 1384]`, centred on the ceiling; the floor label `[1395, 1411]`,
centred 13 px above the baseline; `0` `[1408, 1424]`, centred on it.
**`[1408, 1411]` — 3 px of box overlap**, matching the arithmetic. The glyph
centres are **13 px apart at 11 px type**, which leaves roughly **2 px** of
white between the digits: not an overprint, but two lines of type with no
leading, which is why it reads as one stacked blob.

### The fix taken: the `0` is dropped

Two reasons, and the first is the one that decided it.

**It is a class of defect rather than an instance.** Three 16 px line boxes
cannot be placed on a 40 px band at their own values without two meeting, and
the floor label's position is `0.4 × floor` px above the baseline — where the
floor is **the producer's figure, read off the pass row**. It is 32 today; a
pass with an `elevated` floor of 20 would put the two labels 8 px apart, and a
nudge sized for today's 32 would collide again on data this region does not
control. Every offset-shaped fix is tuned to a number that can move.

**And the `0` is the honest one to drop.** This region draws no baseline rule
— the observation that came out of the previous round — so `0` labelled no ink
at all, while `100` states the scale a column's height is read against and the
floor label marks the one rule that is drawn. A reader meets the ceiling and
the reference line; the bottom of a column strip being zero is what a bottom
is. `anomaly-history.ts`' `zero` slot — a 1 px bar **at** the baseline,
because _unchanged is a figure and must be drawn_ — is unaffected: it is a
mark, and its figure is printed in the row below it.

The two shapes not taken: **moving `0` below the baseline** (it fits — the
gutter column is 64 px tall and the field plus its margin is 44, so there is
20 px of spare room — but it is the tuned-to-data fix above, and at a low
floor it would need to sit far enough down to read as part of the ladder); and
**shrinking the labels' line-height**, which was measured in the head and
rejected as worthless: a glyph is centred in its line box, so a smaller box
leaves the glyph in exactly the same place. It would have removed the probe's
warning and changed the picture by nothing — fixing the instrument rather than
the defect.

### A prediction this change falsified, in the comment written to explain it

The stylesheet's first draft said `.gutterField`'s `⚠ scrolls 40/48 (+8)`
would survive on `100`'s account, since `100` is centred on the ceiling and
half its box sits above the field. **The probe said otherwise and the comment
was corrected before it shipped**: `scrollHeight` counts overflow **below** a
box and not above it, so the `+8` was `0`'s own line box hanging under the
baseline all along. With `0` gone the warning is gone — there is now **no
`⚠ scrolls` line on any element of this region** in any state at any width.

### The heights, after — region, and the two labels' boxes

| Viewport   | region        | band 1 | band 4 | `100` box     | floor box     | clear gap |
| ---------- | ------------- | ------ | ------ | ------------- | ------------- | --------- |
| 1440 × 900 | 419 × **268** | 32 px  | 48 px  | `[1368,1384]` | `[1395,1411]` | **11 px** |
| 1024 × 900 | 446 × **268** | 32 px  | 48 px  | `[1647,1663]` | `[1674,1690]` | **11 px** |
| 768 × 800  | 318 × **268** | 32 px  | 48 px  | `[1743,1759]` | `[1770,1786]` | **11 px** |
| 390 × 780  | 308 × **268** | 32 px  | 48 px  | `[2969,2985]` | `[2996,3012]` | **11 px** |
| 1440 × 680 | 419 × **268** | 32 px  | 48 px  | `[1368,1384]` | `[1395,1411]` | **11 px** |
| 1440 × 500 | 419 × **268** | 32 px  | 48 px  | `[1368,1384]` | `[1395,1411]` | **11 px** |

The empty state, the same six pairs, measured on the `never-scored` story:
**419 × 268** at 1440/1024/768 and **324 × 268** at 390 (the story's own box,
not the route's column), with `100` at `[132, 148]`, the floor label at
`[159, 175]` and the same **11 px** of clear separation in every one.
`.nothingArrived` is `419 × 84` — still exactly the named-rows box.

`document scrollHeight` on `/securities/NVDA` is **20,719 / 24,058 / 30,898 /
32,370** — identical to the figures before this change and before the three
changes above it. The region has not moved once.

### Gates, re-run after the change

| Gate                       | Exit | Note                                         |
| -------------------------- | ---- | -------------------------------------------- |
| `pnpm build`               | 0    |                                              |
| `pnpm typecheck`           | 0    |                                              |
| `pnpm lint`                | 0    |                                              |
| `pnpm format:check`        | 0    |                                              |
| `pnpm stories`             | 0    |                                              |
| `pnpm env:check`           | 0    |                                              |
| `pnpm links`               | 0    |                                              |
| `pnpm invariants`          | 0    | `113 invariants hold.`                       |
| `pnpm test`                | 0    | 887 + 1,663 + 2,566; no `Unhandled` block    |
| `pnpm test:scripts`        | 0    |                                              |
| `pnpm test:process`        | 0    | 64 tests                                     |
| `pnpm test:database`       | 0    | 431 tests                                    |
| `pnpm verify` / `pnpm e2e` | —    | **not run** — the orchestrator's, by request |

The component test that reads the gutter now asserts **two** labels rather
than three, with the reason beside it, so the next author who adds a third
meets a red test rather than the blob.

Screenshots re-taken at all four widths for all four states:
`.probe/region/{nvda,spy,one-session,never-scored}-*.png`.

## Six review fixes — 2026-12-31

An independent review said **do not merge as-is** and was right on every
count. Four defects, plus two Product Owner changes about whether the text
reads correctly. **Everything the review verified as sound is untouched**: the
subset search (33,957 permitted pairs enumerated, zero miscounts, ambiguity
withheld in 294), the landmark path's `Security.kind`-only branch, the reach
off the pass rows, the dropped `0`, and both rejected gutter fixes.

### 1. The maximum clause lied when nothing was missing

`absentCount` answers `0` for two opposite facts — _the weights do not
determine a count_ and _there was no shortfall at all_ — and the clause read
the second as the first. A three-factor score therefore printed:

```
Scored out of 100, not 100 — a factor with no data is left out.
```

Self-refuting, beside a gutter printing `100`. The clause exists to explain
**why a maximum is below the whole scale**, so where the lowest one is not
below it there is no subject and the clause is now withheld entirely
(`if (lowest >= whole) return []`). `>=` rather than `===` also swallows an
incoherent pass whose maximum exceeds its own weights — a rollback rather than
a figure, and `not 90` beside a 95 is arithmetic that did not happen.

A second arm went with it: where **one** session reached the whole scale and
another did not, `not 100` is false of the first, so the ceiling is named only
where every drawn maximum is under it — `Scored out of 75 to 100 — a factor
with no data is left out.`

Three tests added, none of which the existing three covered: every factor
contributing, one session at the ceiling, and a maximum above its own weights.

### 2. The guard's widening condition had fired inside the commit that wrote it

The check read three files and said its condition for widening was _the first
sentence this region draws that is built outside `scored-sessions.ts`_ — which
the landmark sentence already was. `notScoredBecause` and
`INAPPLICABLE_REASONS` both live in `anomaly-score.ts`, a **fourth** module,
which carries three reader-facing strings with the forbidden word:

```
anomaly-score.ts:155:  "too-few-sessions": "too little IEX history",
anomaly-score.ts:175:  "no-same-tape-baseline": "no IEX volume history",
anomaly-score.ts:202:  const NO_DISTRIBUTION_REASON = "no history to rank it";
```

**It guards the composition rather than the module**, which is the narrower
cut the review suggested and the right one: adding `anomaly-score.ts` to the
corpus would go red on `REFUSAL_REASONS`, which is correct code belonging to a
different region ~400 px up the same screen. The third clause instead pins
**which names** this region may compose a sentence from — exactly
`INAPPLICABLE_REASONS` and `notScoredBecause` — and reads
`INAPPLICABLE_REASONS`' own values for the word. Reaching for
`REFUSAL_REASONS` is red **at the import**, before a sentence exists.

Two new breaks, because they catch different authors: one widening this
region's reach (`a-refusal-vocabulary-imported-into-the-anomaly-record`), one
editing the vocabulary without knowing a second region spends it
(`a-landmark-reason-that-says-history`). Both proved red naming their own
clause.

### 3. Three stale comments, one of them a sibling's falsified premise

`AnomalyHistory.tsx`' `Empty` docblock and the stylesheet's empty-state
section both still said `100 / 32 / 0`; both corrected. The third is the one
that matters and is in a file this change does not otherwise touch:
`anomaly-history.ts`' `RESERVED_ANOMALY_HISTORY` justified its hard-coded
floor with _"nothing is drawn against it, since no column is"_ — **made false
by drawing the empty instrument**. Swept with a dated correction that also
states why the constant stays this bundle's own (there is no pass row, so
there is no producer's figure to prefer; it is a claim about our policy rather
than about data) and a condition for revisiting it.

### 4. The landmark sentence is withheld where the record disagrees with it

`landmarkNotScored` branches on `Security.kind` alone and knows nothing about
this security's own rows. The universe file **is** edited: a ticker
reclassified to `sector_etf` with its stored rows surviving would have drawn
real scored columns under _Not scored · it is the benchmark_, and put all
three clauses in band 4 — 141 characters, a fourth line at 390, and the 268 px
this region is built around. Two lines: the clause is included only where
`scored === 0`.

### 5. The cut is named where the rows are

A reader was told `17 sessions` and shown four rows with nothing saying which
four. It now draws **`NEWEST 4`** in `Region`'s `meta` — the same slot and the
same `.slot`/`.bound` shape `Top 10` and `Top 5 each way` already use,
rendered by the route from a separate `AnomalyHistoryMeta` export, because the
head and the body are two of `Panel`'s slots and only the route holds both.

`Newest` rather than `Top`, because this list is **not ranked**: it is the
newest four that carry a score, and `Top 4` would promise an order the rows do
not draw. It states the **bound** and never a count (`UnusualMeta`'s rule: a
second `N of M` beside band 1's own two counts is the badge that region
refuses by name), and it **falls silent where no row is drawn** — so SPY, the
empty state, `loading` and a record about another security draw no cut at all.

One divergence from the sibling, stated rather than copied: no `min-width`.
That region reserves 101 px because its slot swaps between a bound and an
`ORDER HELD` badge; this one has no order to hold. And the class is
`.headSlot`, not `.slot`, because this stylesheet already has a `.slot` — one
of the strip's sixty columns — and the first probe printed the head's box in a
list of sixty identically-named ones.

### 6. `scored` stopped meaning three things

It meant _we ran a pass over a session_, _this security has a figure_, and
_the ceiling those figures were measured against_ — so
`We have scored 17 sessions … SPY has a score in none of them.` read as a
contradiction.

**`measure` was the obvious replacement and is the wrong one**, which is worth
recording because it was the Product Owner's own first suggestion:
`Abnormal-move indicators` on this same screen draws `How unusual · not a risk
measure` and `A measure of how unusual, not of risk or opportunity`, where a
_measure_ **is** a score. It would have restated the overload in a second
word.

The sentences name the **pass** instead — the concept a reader was missing
rather than a synonym for one they had. `session_composite_score_passes` is
the schema's own noun and ADR 0044's title is _computed nightly_, so the words
are this product's.

| Was                                         | Is                                                  |
| ------------------------------------------- | --------------------------------------------------- |
| `We have scored 17 sessions, the newest …`  | `Our nightly pass covers 17 sessions, the newest …` |
| `We have scored nothing before 2026-08-14.` | `Our nightly pass has not run before 2026-08-14.`   |
| `We have not scored any session yet.`       | `Our nightly pass has never run.`                   |

`score` now means exactly one thing in this region: the figure a security has.
The three absences remain three distinct strings and the set assertion still
compares the right clauses.

### A false positive in my own check, caught by the check

The literal-JSX-text clause went red on `AnomalyHistoryMeta`'s own code:
`(session) => session.score !== undefined).length,`. The first draft matched
**any** `>` — including the one in `=>` — so an arrow function followed later
by JSX with no brace between them read as a text node. Narrowed with a
`(?<![=!])` lookbehind and by excluding `(`, `)` and `;` from the captured
text, which real JSX prose never carries. Re-proved red on its own plant.

### The heights, after all six — region, header, and the bands

| Viewport   | header   | region        | band 1 | band 4 | head slot |
| ---------- | -------- | ------------- | ------ | ------ | --------- |
| 1440 × 900 | 451 × 47 | 419 × **268** | 32 px  | 48 px  | 59 × 22   |
| 1024 × 900 | 478 × 47 | 446 × **268** | 32 px  | 48 px  | 59 × 22   |
| 768 × 800  | 350 × 47 | 318 × **268** | 32 px  | 48 px  | 59 × 22   |
| 390 × 780  | 340 × 47 | 308 × **268** | 32 px  | 48 px  | 59 × 22   |
| 1440 × 680 | 451 × 47 | 419 × **268** | 32 px  | 48 px  | 59 × 22   |
| 1440 × 500 | 451 × 47 | 419 × **268** | 32 px  | 48 px  | 59 × 22   |

**The head slot costs nothing**: `header` is `451 × 47` with the bound and
`451 × 47` without it (`/securities/SPY`, where it correctly falls silent), at
every pair. `/securities/SPY` is `268 px` at all six; the `never-scored` story
is `419 × 268` at 1440/1024/768 and `324 × 268` at 390, with `.nothingArrived`
still `419 × 84`. `document scrollHeight` on `/securities/NVDA` is
**20,719 / 24,058 / 30,898 / 32,370** — unchanged through all six fixes and
through the two rounds before them.

**Band 4 grew by six characters and still fits.** The longest producible band
4 is the mixed-maxima record at **116** characters (was 110), the NVDA state
is **113** (was 107), and band 4 measures 48 px — three of three reserved — in
every state at every width. At 390 the NVDA state wraps to three lines with
the third holding three words.

### Gates, re-run

| Gate                       | Exit | Note                                         |
| -------------------------- | ---- | -------------------------------------------- |
| `pnpm build`               | 0    |                                              |
| `pnpm typecheck`           | 0    |                                              |
| `pnpm lint`                | 0    |                                              |
| `pnpm format:check`        | 0    |                                              |
| `pnpm stories`             | 0    |                                              |
| `pnpm env:check`           | 0    |                                              |
| `pnpm links`               | 0    |                                              |
| `pnpm invariants`          | 0    | `113 invariants hold.`                       |
| `pnpm test`                | 0    | 887 + 1,663 + 2,571; no `Unhandled` block    |
| `pnpm test:scripts`        | 0    |                                              |
| `pnpm test:process`        | 0    | 64 tests — see the flake note below          |
| `pnpm test:database`       | 0    | 431 tests                                    |
| `pnpm break` × 4           | 0    | all four red on their own clause             |
| `pnpm verify` / `pnpm e2e` | —    | **not run** — the orchestrator's, by request |

**`pnpm break` ran through the real harness for the first time**, because the
work was committed between rounds and the targets were briefly clean: both
original entries reported `broken → red → restored byte-identical`. The two
new entries and the two whose `find` text moved with the sentences were
re-proved by hand afterwards, each red on its own named clause with the other
112 invariants still collecting.

### A pre-existing flake, characterised rather than assumed

`pnpm test:process` failed once mid-round on
`market-gateway.process.test.ts > … leaves a HEALTHY client on the same
process untouched` (`expected +0 to be 1`). Measured rather than called
contention: the spec alone, **10 runs, 8 passed and 2 failed**, on a machine
at load 10.69–10.95 that this round's own suites had loaded. It is a backend
file, and **this change touches zero backend files** — `git diff --name-only`
returns none under `apps/backend/`, so the built artefact the spec spawns is
byte-identical to the committed one. A WebSocket backpressure assertion under
load, not a regression; it passed on the settled re-run at the end of the
round. Recorded here rather than in `docs/GAPS.md` because it belongs to
`market-gateway.process.test.ts`, not to this region.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
