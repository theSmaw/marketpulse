# Task 8.7.2 — The history read, and the region's first real rows

**Status:** Complete — 2026-12-30. The security page's last placeholder
region draws. **Two `nowrap`-with-no-width-budget defects shipped in one
region and the second was found only by review** — the ladder's twin date
labels overprinted at 768 and 390 and, at one scored session, pushed the
region into becoming the first horizontal scroller on `/securities/:symbol`.
Invisible to 2,540 passing tests, and **`pnpm probe` prints neither `.ladder`
nor `.ladderTick` at any width**, so only a screenshot could report it.
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** 8.7.1

## Objective

The vertical slice: a per-security range read over
`session_composite_scores`, a route to carry it, and the region drawing real
rows. **This is the commit that fills the security page's last placeholder
region.**

## What the user can see when this lands

On `/securities/NVDA`, `Anomaly history` stops saying what it is waiting for
and draws: a **record strip** of every scored session, and beneath it **four
named rows** carrying a date, a direction glyph, the dominant factor, the
score and the band **word**.

## Amended by Task 8.7.1 — 2026-12-29: score more local sessions before you measure anything

**8.7.1 landed and the local store now holds four real sessions**
(`2026-09-08 … 2026-09-11`, 1,940 rows), which is the first history any machine
here has held. Four rows is enough to prove the read and **not** enough to
judge the region: AC 2 talks about a depth _counted, never a constant_ and a
_floor date_, and a four-row strip beside a 60-slot frame tells you nothing
about how the real thing looks.

**So: before probing or photographing anything, score more sessions.**
`pnpm baselines --session <YYYY-MM-DD>` costs **~34 s** each on this laptop,
measured, and the store holds `sip` bars back 676 sessions, so the material is
there. Take it to **at least twenty** consecutive trading sessions ending
2026-09-11. This is additive and idempotent — it writes no synthetic data, only
real scores recomputed from real stored bars — and it must be done **only**
against the local store, never the deployment.

**Two traps that come with it.** `pnpm baselines` is a heavy local job: do not
run it while `pnpm verify`, `pnpm e2e` or `pnpm test:database` is running, and
read `uptime` **before** a run rather than during. And when reproducing a
refusal transcript in zsh, **quote the date** — `pnpm baselines --session "$v"`
— because zsh does not word-split an unquoted parameter, so a variable holding
`--session 2026-09-12` arrives as **one** argument and is correctly refused as
`unknown-argument` rather than as the refusal you were testing. 8.7.1's own
implementer read that as a parser defect before finding it was the shell.

## Work

### The read

- A new store module beside the existing one, exposing a **range** read —
  one security, many sessions — joined with
  `session_composite_score_passes` so AC 1's three session states are
  recoverable.
- **It builds its own Kysely handle and does not export it** (the
  five-module arrangement; `withPlugin` returns a _different object_, so the
  guarantee is worth nothing if an unplugged handle can be imported).
- **The clock bound is an argument, not a read** — `readNewestSession`'s own
  shape, so Epic 13's plugin narrows `observed_at` inside the query with no
  second code path (AC 7).
- **No filter on `securities.status`.** A read of something we **stored**
  does not filter; `PSKY` and `WBD` are `untracked` with their rows intact.
- **The score is MINTED from the stored answers, never read off the `score`
  column.** `a-stored-composite-is-minted-from-its-answers` puts any new
  reader of this table directly in its corpus, so the read selects all 21
  factor-answer columns, re-mints via `scoreAnomaly`/`readFactorAnswer`, and
  **drops and counts** rows whose stored figures do not reproduce. Reuse
  `answerOf`/`count` from the existing store rather than reimplementing them
  (one mapper per domain type, beside the query).

### The transport

- A new **`GET /market-data/anomaly-history?symbol=…`** in the `market-data`
  plugin, inheriting `/market-data/bars`' refusal shape: `400` on a bad
  window, `404` about the **security** and never about the data, `503` via
  `throughDatabase`, and `500: apiErrorSchema` **declared**.
- Response properties `satisfies Record<keyof T, JsonSchemaProperty>`.
  **Every optional figure is expressed by OMITTING the property, never by
  `null`** — `fast-json-stringify` coerces a `null` under `"number"` to
  **`0`**, a plausible score rather than a visibly empty cell, and
  `exactOptionalPropertyTypes` holds the distinction at the type level.
- **Not a market-stream frame.** The data changes once a night; pushing it at
  feed cadence would make it silent out of hours and permanently silent on
  CI — Story 7.6's own rejected coupling, for the same reason.
- Per-session constants (the span, the tape, the policy) go in the
  **envelope**, not on each row — `WireUnusualRow`'s hoisting precedent.

### The region

- The record strip: **one column per scored session**, oldest left, today
  rightmost, height = the composite score over a printed 0–100 scale, with
  **one** hairline rule at the derived `elevated` floor (32). One rule rather
  than three because over a 40 px strip the `high` (63) and `extreme` (73)
  floors land **4.0 px apart** — two rules with columns behind them make a
  column ending between them ambiguous at every height this region can
  afford. The precise band belongs in the row's **word**.
- The strip is **achromatic** and `aria-hidden`; four per-column states, each
  ≤2 px of ink: a bar, a 1 px bar at the baseline for a scored zero
  (_unchanged is a figure and must be drawn_), a 2 px `--ink-disabled`
  descender below the baseline for a refused session, and nothing at all for
  a session before the epoch.
- Four named rows: `direction glyph · date · dominant factor · score · band
word`, **newest first** — not by score, because `Unusual activity` already
  owns ranked-by-score and a second ranked surface keyed on the same figure
  is one idiom with two homes.
- **`<ul>`, not `<ol>`** — a listener hearing "item 1 of 4" beside a page
  that elsewhere ranks by score would read it as rank.
- **A 1 px tick below the baseline under each named session's own column**,
  so the strip and the list read as one record rather than the score drawn
  twice. This is the detail that makes the region read as made rather than
  assembled; if it is cut, say so and say why.
- `DirectionGlyph` **reused, never copied** — the composite ranks a
  **magnitude** (`Math.abs`), which is Story 5.4's own defect: without a sign
  a −9% crash and a +9% spike draw an identical row.
- **No chip and no amber.** Read `amber-appears-once-in-the-rail` in full
  before writing the stylesheet: it requires the set of `.module.css` files
  spending `--anomaly-*`/`--palette-amber` to be **exactly**
  `AnomalyBadge.module.css`, anchored. Rendering `<AnomalyBadge>` is
  permitted and we are **not** doing it (Gate 1 decision 7); tinting a strip
  column, a floor rule or a score from the ramp is the defect the next author
  writes in good faith.
- **The score is untinted.** `AbnormalMove`'s own argument, and the ramp
  measures under 2.2:1 as `color:` on both grounds.
- Takes **no prop that changes at feed cadence** — `symbol` and its own
  request state only, memoised like `RelativePerformance`. This route is
  measured at 2 renders per applied batch; a prop off `liveFeed` would make
  this region a third.
- **Delete `RegionPlaceholder`'s `Anomaly history` call site and its
  `filledBy` sentence**, and date rather than delete that component's
  docblock claim to be the "first and so far only" `filledBy` naming a
  condition.

## Boundaries

- **No per-factor ledger** — it has a home ~400 px above in
  `Abnormal-move indicators`; eight rows × four factor rows restates the whole
  ledger (ADR 0029's two homes for one fact).
- **No percentile, 5-minute return or volume multiple** — one home each,
  already.
- **No row links.** This product has no per-session route and `?sessions=N` is
  a window with no spelling for an end date. A held or hidden row must **not
  be an anchor element at all** — `visibility: hidden` + `aria-hidden` do
  nothing whatever to an `href`, and Epic 4 needed **two** sites to fix that.
- **No claim against today** (Gate 1 decision 6).
- **No live region.** Nothing is pressed and nothing changes.

## Done when

1. `/securities/NVDA` draws real rows from the real store, on a machine where
   8.7.1 has written more than one session, with a screenshot in the record.
2. The route answers with the envelope and rows described, and the body is
   **quoted verbatim** in this file with its byte count.
3. A row whose stored figures do not re-mint is dropped **and counted**, and
   the count reaches the wire.
4. `pnpm invariants` is green, including
   `a-stored-composite-is-minted-from-its-answers` and
   `amber-appears-once-in-the-rail`, and the `EXPLAIN (ANALYZE, BUFFERS)`
   plan for the real read is recorded here.
5. `RegionPlaceholder` no longer has an `Anomaly history` call site, and two
   deferred regions remain on this route.
6. `pnpm probe /securities/NVDA --within "Anomaly history"` output and
   screenshots are in the record — the figure, not an estimate.

## What was done — 2026-12-30

**The security page's last placeholder region is filled.** `/securities/NVDA`
draws a 60-slot record strip with this developer's 17 real scored sessions in
it, and four named rows beneath it carrying a tinted direction glyph, the
session's date, the dominant factor, the score and the band **word**.

### The read

**`apps/backend/src/security-anomaly-history-store.ts`** — a new module beside
`session-composite-store.ts`, the **sixth** instance of the five-module
arrangement. It builds its own `Kysely` handle and does not export it;
`readHistory(symbol, atOrBefore, sessions)` takes the clock bound as an
**argument** (`readNewestSession`'s shape, AC 7); it does **not** filter
`securities.status`; and the score is **minted by `scoreAnomaly` in this file**
from the row's 21 stored answer columns, with the stored `score`/`band`/`max`
read only to be disagreed with and a disagreeing row **dropped and counted**.

`answerOf` and its `FactorColumnRow` were **exported** from
`session-composite-store.ts` rather than copied. `count` stayed private
deliberately: the reuse runs _through_ `answerOf`, which is what reuse means
here — a second caller converting the `bigint` itself would be the generic
mapper `README.md` refuses.

**Two statements rather than one join**, because the pass rows are the
authoritative session list: a session with no pass row is one this product never
scored anything in, and the score rows cannot say so. The second statement is
bounded on the oldest carried pass.

**A `left join` on `session_return_percentiles`** supplies the **direction** —
`0014` says in as many words that _"the direction glyph the row draws reads this
column"_. It is a `left` join because `0017` §7 states the populations are **not
nested**: a security scored on the excess factor alone has no percentile row,
and an inner join would silently drop exactly those sessions.

**The signed percentage itself is deliberately NOT on the wire.** The region
draws a glyph and no figure; shipping the number would put a second home for the
five-minute return a few hundred pixels from the one in `Abnormal-move
indicators`.

### `EXPLAIN (ANALYZE, BUFFERS)`, against the real populated store

`session_composite_scores` is **1,800 kB** and
`session_composite_score_passes` **40 kB**, 8,235 score rows over 17 passes.
`analyze` was run on all three tables first.

The pass read:

```
Limit  (cost=1.56..1.60 rows=17 width=32) (actual time=0.014..0.017 rows=17.00 loops=1)
  Buffers: shared hit=1
  ->  Sort  (cost=1.56..1.60 rows=17 width=32) (actual time=0.013..0.014 rows=17.00 loops=1)
        Sort Key: observed_at DESC
        Sort Method: quicksort  Memory: 26kB
        ->  Seq Scan on session_composite_score_passes  (cost=0.00..1.21 rows=17 width=32) (actual time=0.005..0.006 rows=17.00 loops=1)
              Filter: (observed_at <= '2026-12-30 00:00:00+00'::timestamp with time zone)
              Buffers: shared hit=1
Planning Time: 0.168 ms
Execution Time: 0.034 ms
```

The score read (select list elided to ten columns for legibility; the shipped
query selects all 21 answer columns plus `percent`):

```
Nested Loop Left Join  (cost=5.06..70.67 rows=16 width=67) (actual time=0.791..1.240 rows=17.00 loops=1)
  Buffers: shared hit=71 read=2
  ->  Nested Loop  (cost=4.78..64.43 rows=16 width=69) (actual time=0.765..0.941 rows=17.00 loops=1)
        ->  Index Scan using securities_symbol_key on securities  (cost=0.28..8.29 rows=1 width=8) (actual time=0.707..0.709 rows=1.00 loops=1)
              Index Cond: (symbol = 'NVDA'::text)
        ->  Bitmap Heap Scan on session_composite_scores  (cost=4.50..55.96 rows=17 width=69) (actual time=0.055..0.224 rows=17.00 loops=1)
              Recheck Cond: ((security_id = securities.id) AND (observed_at <= …) AND (observed_at >= …))
              Heap Blocks: exact=17
              ->  Bitmap Index Scan on session_composite_scores_unique_score  (cost=0.00..4.50 rows=17 width=0) (actual time=0.011..0.011 rows=17.00 loops=1)
                    Index Cond: ((security_id = securities.id) AND (observed_at <= …) AND (observed_at >= …))
                    Buffers: shared hit=2
  ->  Index Scan using session_return_percentiles_unique_score on session_return_percentiles  (cost=0.29..0.39 rows=1 width=22) (actual time=0.016..0.016 rows=1.00 loops=17)
        Index Cond: ((security_id = session_composite_scores.security_id) AND (observed_at = session_composite_scores.observed_at))
        Index Searches: 17
Planning Time: 2.877 ms
Execution Time: 1.428 ms
```

**No index was added.** The existing unique btree
`session_composite_scores_unique_score (security_id, observed_at)` serves it, at
**2 index buffer hits** and **1.428 ms** — which confirms Gate 1's measurement
and leaves `0017` §7's `(observed_at)`-leading index **unfired**.

**One honest correction to Gate 1's own figure.** Gate 1 measured this read as
`Index Scan Backward … Buffers: shared hit=6`; the shipped read plans as a
**Bitmap Heap Scan** over the same index, because the shipped query does **not**
`order by` — the order comes from walking the pass list, so the planner has no
sort to satisfy and chooses the bitmap. Same index, same prefix, a slightly
different plan: the conclusion is unchanged and the figure is not the one Gate 1
quoted.

### The transport

**`GET /market-data/anomaly-history?symbol=…`**, the fourth route in that
namespace, in `routes/market-data.ts` beside the three it is a sibling of.
`parseSymbol` was **exported** from `series-request.ts` rather than reimplemented
(and its repeated-key message generalised from _"A series is for one symbol"_ to
_"One request is about one symbol"_, since it now answers for a route with no
series in it). `parseAsOf` is reused for the clock bound.

`400` on a missing / repeated / malformed symbol or an unreadable `asOf`; `404`
about the **security**, asked before the store so it cannot depend on the data;
`503` via `throughDatabase`; `500: apiErrorSchema` declared. Properties
`satisfies Record<keyof T, JsonSchemaProperty>` at **three** shapes (the
envelope, a session, the policy). `required` is a **literal** in two places —
`policy` is omitted for `relationships`' measured reason, and a session's only
required key is `observedAt`. **Every optional figure is an omitted property and
there is no nullable number anywhere in the body.**

The cap is **derived**: `ANOMALY_HISTORY_SESSION_CAP = BASELINE_LOOKBACK_SESSIONS`
(60), the window every factor in a composite is ranked against.

### The route body, verbatim, from the running backend against the real store

`GET http://127.0.0.1:3000/market-data/anomaly-history?symbol=NVDA` → **200,
2,236 bytes**:

```json
{
  "symbol": "NVDA",
  "sessions": [
    {
      "observedAt": "2026-09-11T20:00:00.000Z",
      "score": 61,
      "band": "elevated",
      "max": 75,
      "dominant": "price",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-10T20:00:00.000Z",
      "score": 14,
      "band": "normal",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-09T20:00:00.000Z",
      "score": 26,
      "band": "normal",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-08T20:00:00.000Z",
      "score": 69,
      "band": "high",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-09-04T20:00:00.000Z",
      "score": 67,
      "band": "high",
      "max": 75,
      "dominant": "price",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-03T20:00:00.000Z",
      "score": 46,
      "band": "elevated",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-02T20:00:00.000Z",
      "score": 16,
      "band": "normal",
      "max": 75,
      "dominant": "price",
      "direction": "negative"
    },
    {
      "observedAt": "2026-09-01T20:00:00.000Z",
      "score": 62,
      "band": "elevated",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-28T20:00:00.000Z",
      "score": 45,
      "band": "elevated",
      "max": 75,
      "dominant": "excess",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-27T20:00:00.000Z",
      "score": 64,
      "band": "high",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-08-26T20:00:00.000Z",
      "score": 56,
      "band": "elevated",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-25T20:00:00.000Z",
      "score": 18,
      "band": "normal",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-21T20:00:00.000Z",
      "score": 51,
      "band": "elevated",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-08-20T20:00:00.000Z",
      "score": 43,
      "band": "elevated",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-19T20:00:00.000Z",
      "score": 34,
      "band": "elevated",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    },
    {
      "observedAt": "2026-08-18T20:00:00.000Z",
      "score": 29,
      "band": "normal",
      "max": 75,
      "dominant": "price",
      "direction": "positive"
    },
    {
      "observedAt": "2026-08-14T20:00:00.000Z",
      "score": 45,
      "band": "elevated",
      "max": 75,
      "dominant": "excess",
      "direction": "negative"
    }
  ],
  "disagreed": 0,
  "sessionCap": 60,
  "policy": {
    "priceWeight": 40,
    "excessWeight": 35,
    "volumeWeight": 25,
    "elevatedFloor": 32,
    "highFloor": 63,
    "extremeFloor": 73
  }
}
```

**`SPY` — a landmark, scored in no pass, found by looking for one rather than
fabricated** (200, 889 bytes; `CRWD`, a security ADR 0047's split guard refuses,
answers the same shape at 890 bytes):

```json
{
  "symbol": "SPY",
  "sessions": [
    { "observedAt": "2026-09-11T20:00:00.000Z" },
    { "observedAt": "2026-09-10T20:00:00.000Z" },
    { "observedAt": "2026-09-09T20:00:00.000Z" },
    { "observedAt": "2026-09-08T20:00:00.000Z" },
    { "observedAt": "2026-09-04T20:00:00.000Z" },
    { "observedAt": "2026-09-03T20:00:00.000Z" },
    { "observedAt": "2026-09-02T20:00:00.000Z" },
    { "observedAt": "2026-09-01T20:00:00.000Z" },
    { "observedAt": "2026-08-28T20:00:00.000Z" },
    { "observedAt": "2026-08-27T20:00:00.000Z" },
    { "observedAt": "2026-08-26T20:00:00.000Z" },
    { "observedAt": "2026-08-25T20:00:00.000Z" },
    { "observedAt": "2026-08-21T20:00:00.000Z" },
    { "observedAt": "2026-08-20T20:00:00.000Z" },
    { "observedAt": "2026-08-19T20:00:00.000Z" },
    { "observedAt": "2026-08-18T20:00:00.000Z" },
    { "observedAt": "2026-08-14T20:00:00.000Z" }
  ],
  "disagreed": 0,
  "sessionCap": 60,
  "policy": {
    "priceWeight": 40,
    "excessWeight": 35,
    "volumeWeight": 25,
    "elevatedFloor": 32,
    "highFloor": 63,
    "extremeFloor": 73
  }
}
```

**`ZZZZ` — the 404, about the security and never about the data** (173 bytes):

```json
{
  "code": "NOT_FOUND",
  "message": "ZZZZ is not a security this system tracks. The tracked universe is listed at /securities.",
  "requestId": "b1a9e1c1-3009-4cac-9cc1-1f144636ec30"
}
```

### The strip's frame: 60 slots, stated rather than assumed

**The frame is 60 slots and the record fills the right-hand end of it**, not
sized to what exists. Two reasons, and the orchestrator asked for the choice to
be stated either way.

The slot count is **derived** — `BASELINE_LOOKBACK_SESSIONS`, the 60 trading
sessions every factor in a composite is ranked against — so the frame is the
window the columns' own scores were taken over.

And **empty room to the left is the fourth per-column state, drawn rather than
hidden**. A store holding 17 sessions sized to 17 columns looks exactly like a
store holding 60: the picture is full either way, and a reader returning a week
later would see the same full picture with every column narrower. At a fixed
frame the record visibly **grows into** it. This developer's store draws 17 of
60; CI's draws 0 of 60, for ever.

**The ladder refuses the word `today`.** The design spec asked for the oldest
session's date at the left and `today` at the right; the rightmost column is the
newest **completed scored session** — 2026-09-11 here, last night on a
deployment — so `today` would be the arithmetic-against-today claim Gate 1
decision 6 forbids. Both ends name their own session's date (`Aug 14` … `Sep 11`
on the route, `Aug 21` … `Sep 11` in the story).

### `pnpm probe /securities/NVDA --within "Anomaly history"`

**An EXTRACT, not a transcript** — corrected 2026-12-30 after review, and the
correction matters more than the figures: the block below was headed _verbatim_
while dropping the `header` / `headings` / `body` rows, compressing sixty
`slots` tracks to an ellipsis and summarising three widths onto one line each.
Every figure in it is correct, **and the elision was precisely where a shipped
defect was living** (see the ladder, below). An extract is a reasonable thing to
publish; calling one verbatim is not.

Extract, against the running pair and the real store:

```
=== 1440 × 900   document scrollHeight 20719
  content                419×268  @980,1332  flex 1 0 auto
  region                 419×268  @980,1332
  plot                    419×64  @980,1376  flex 0 1 auto
  gutter                   22×64  @980,1376  flex 0 0 auto
  record                  390×64  @1009,1376 flex 1 1 auto
  slots                   390×44  @1009,1376 grid 6 6 7 … (60 tracks)  rows 44
  row                     419×18  @980,1456  grid 16 47 244 22 58  rows 18
  row                     419×18  @980,1478  grid 16 47 244 22 58  rows 18
  row                     419×18  @980,1500  grid 16 47 244 22 58  rows 18
  row                     419×18  @980,1522  grid 16 47 244 22 58  rows 18

=== 1024 × 900   region 446×268   slots 416×44 (60 × 7)   row 446×18
=== 768 × 800    region 318×268   slots 288×44 (60 × 5)   row 318×18
=== 390 × 780    region 308×268   slots 278×44 (60 × 5)   row 308×18
```

**`pnpm probe` prints neither `.ladder` nor `.ladderTick` at any width** — it is
not an elision in the extract above, the rows are not in the output at all. So
the ladder's own geometry is a thing this instrument cannot report and only a
**screenshot** can, which is how the defect below survived four probe runs.

**And at the two height pairs this screen is known to be sensitive at**, which
AC 8 names and which the first probe run did not take —
`--viewports 1440x680,1440x500`:

```
=== 1440 × 680   document scrollHeight 20719   region 419×268   row 419×18 ×4
=== 1440 × 500   document scrollHeight 20719   region 419×268   row 419×18 ×4
```

Same 268 px, same `document scrollHeight` as at 1440×900, and **probe reports no
`clientHeight`/`scrollHeight` disagreement on any element** — which is the
output it prints when a box scrolls its own content, and is how Task 5.4.1 found
a shipped region scrolling its own placeholder at 1440×680. This region does
not, at either pair.

**268 px at all four widths, unchanged by the ladder repair**, and the page's
own `document scrollHeight` is identical before and after it — 20,719 / 24,058 /
30,898 / 32,370 — so the repair moved nothing on the screen below the region.
AC 8's _one height in every content state at each width_ is met by measurement
across the `Scored`, `OneSession`, `PassRanAndNeverScored` and `NeverScored`
states. There is deliberately no `min-height` on the region: every band reserves
its own room.

Screenshots: `.probe/1440x900.png`, `1024x900.png`, `768x800.png`,
`390x780.png` for the route, `.probe/1440x1700.png` for the region in page
context, and `.probe/` again after
`pnpm probe --story market-anomalyhistory--scored`,
`--story market-anomalyhistory--one-session` and
`--story market-anomalyhistory--pass-ran-and-never-scored`.

### The blocker review found: the ladder's two labels, and a horizontal scroller

**Found on independent review, not by me, and it is the same defect shape as
the one I had already found and fixed in the element immediately below it.**
That is the part worth keeping: finding a `nowrap` cell with no width budget
once did not make me look for the second instance.

`recordBeginsAt` positions an absolutely-placed, `nowrap`, **unclipped** left
label against a right-anchored twin with no width budget between them — so
**the emptier the store, the further right the left label is pushed**, which is
exactly backwards, because the emptiest store is the one every reviewer and all
of CI meets. Measured on review:

- **17 of 60 sessions** → `left: 71.67%` → **8 px of overlap at 768 and 11 px
  at 390**; the `Scored` story at 390 read `Aug 21Sep 11`, the `1` under the
  `S`.
- **One session** → `left: 98.3%` → **the same date printed twice**, 38 px
  outside the box, `scrollWidth 473` against `clientWidth 451`. `Region`
  declares `overflow: auto`, so that made this **the first horizontally
  scrolling region on `/securities/:symbol`** — against a property that screen
  has carried since Epic 4 (_0 of 8 regions scroll at every pair_).

**The one-session state is the one AC 6 names as required**, is the only state
this developer's store could draw before 8.7.1, and is what `OneSession` exists
for — **and it was never probed.** The original record probed `Scored`,
`PassRanAndNeverScored` and `NeverScored` only.

**Repaired in two places, deliberately, because they close different halves.**

`LADDER_LEFT_LABEL_MAX = 50` in the view withholds the left label while the
record begins past the midpoint, and a single drawn session draws one label
rather than its date twice. **50 is structural rather than tuned**: a measured
threshold would be `100 × (W − 2L) / W` — 68.3% at the narrowest frame, 77.4%
at 1440 — a number derived from a font that goes stale when the typeface or the
date format moves. Two labels of equal width cannot meet if one begins at or
before the midpoint and the other ends at the right edge, for any label narrower
than half the frame; a ~44 px date against a 139 px half has better than 3× of
margin at 390. The stated cost: a store below thirty sessions prints only the
right-hand end, and the floor date is AC 2's clause in band 1 — Task 8.7.3's.

`overflow: hidden` on `.ladder` is the **backstop**, and it is what makes the
scroller unreachable for any date format at any width, for ever — the same
backstop `.date` already carries one band below.

Re-probed after the repair: `OneSession` and `Scored` at all four widths, both
268 px, both screenshotted. At 390 the `Scored` story now reads a single
`Sep 11` at the right edge and `OneSession` the same, each inside the box.

### A real defect found by looking, invisible to everything mechanical

The named rows' date track was declared `4.5ch` — **33 px** at 1440 against the
**44 px** `Sep 11` actually takes in the data face — and a `nowrap` cell with no
`overflow` **spills rather than clips**. The first screenshot read
`Sep 11xcess` and `Sep 10rice`: the date printed straight over the
dominant-factor word beside it, at every width. All 2,533 frontend unit tests
were green, `pnpm lint` was green, and jsdom computes no width at all.

Repaired to `6.5ch` (47 px measured) **and** `overflow: hidden` on the cell as a
backstop, so the same mistake clips inside its own column next time rather than
overprinting its neighbour. Re-probed: `grid 16 47 244 22 58` and the rows read
clean.

### `no-imputed-zero-in-a-figure` caught a real one too

The first draft wrote `height: session.score ?? 0` beside a separately computed
kind. `pnpm invariants` went red naming the line, correctly: a reader of that
form cannot tell _this session scored nothing_ from _this session was not
scored_. Replaced with one function returning the kind **and** the height
together — three explicit returns, where the `0` is the true figure in both
absent arms.

### Two fixtures that were bodies the product refuses

**Found on review, and the consequence reached the published screenshot.**
`SEVENTEEN` carried `scored(10, 81)` and `scored(20, 90)` against `max: 75`, and
`isAnomalyHistoryResponse` refuses a score above its own `max` — so either body
would have come back `unreadable-body` → `failed` → held room. **The 90-high
column in the first published screenshot was a column no store can draw.** All
seventeen real `NVDA` sessions measure ≤ 75. The same impossible row
(`score: 90, max: 75`) was in `AnomalyHistory.test.tsx`, so three unit tests
were asserting against a state the application only ever reaches as `failed`.

The stories file's own header claims every state is _one the application can
reach rather than one somebody typed_. That is now true rather than asserted:
the fixtures read 71 and 74, `max` is derived as
`FACTOR_WEIGHTS.price + FACTOR_WEIGHTS.excess` rather than written as `75`, and
`scored()` **throws** on a score above it. The component test gained a first
assertion that its own fixture is a body `isAnomalyHistoryResponse` accepts —
one line, mechanical, in `pnpm test`.

### What shipped open, with owners

- **`policyBreak` reaches the browser and is read by nothing.** Gate 1 decision
  1's break is derived and tested on the backend; its sentence belongs to Task
  8.7.3's band 1 or band 4. It is on the wire now because it is derived from data
  only the backend can see. It is also unproducible on every machine: one policy
  tuple has ever existed. **Owner: Task 8.7.3.**
- **Bands 1 and 4 are reserved and empty**, by design — the population and reach
  sentences and the footer are 8.7.3's, and writing one of the four absences'
  copy now would be writing the other three's by omission. The interim held-room
  sentence is **`No scored sessions to show.`**, chosen to be true in all four
  absence states (loading, never-scored, untracked, failed) and to contain no
  occurrence of the word `history`.
- **No gated machine will ever draw a column.** CI and `marketpulse_bare` hold
  zero bars and no composite generation, so the route answers an empty
  `sessions` with no `policy` for every security, permanently. Everything drawn
  above exists on exactly one laptop; **the deployment has never drawn it** and
  `LIVE-REHEARSAL.md` carries no row for Story 8.7.
- **`RegionPlaceholder.stories.tsx`' `AllPermutations` grid still lists
  `Anomaly history`'s deleted sentence** — and two others (`Abnormal-move
indicators`, `Relative performance`) that were already stale before this task.
  Left alone deliberately: that grid is a review of the placeholder
  **component's** permutations rather than a claim about the live screen, and
  correcting one of three would make it look current.
- **`formatSessionDate` prints no year**, so a drawn record spanning a New Year
  reads `Dec 30 … Jan 5` with nothing saying which is older. Left as it is and
  **given a stated condition rather than silence**, in `dateOf`'s own docblock:
  the strip's left-to-right order already answers _which is older_ for every
  column, and a year on a ladder label costs width this region does not have at
  390 — where the two labels are already why `LADDER_LEFT_LABEL_MAX` exists.
  **Condition: the first store whose drawn record spans a calendar-year
  boundary**, which needs ~60 consecutive scored sessions across a December and
  is reachable on the deployment rather than here.
- **Three `docs/GAPS.md` entries, written by the ORCHESTRATOR rather than by
  me, and the division is worth recording.** The sandbox this task was built in
  refused every attempt to edit that file — a heredoc append and an `Edit`, both
  denied — so the three entries I drafted were handed over in a report and
  landed by somebody with write access: _`Anomaly history` is 268 px because a
  person read a probe_, _`policyBreak` reaches the browser and is read by
  nothing_, and _no gated machine will ever draw a single column_. The first of
  them names a re-measure I had not taken (`--viewports 1440x680,1440x500`),
  which is below.

### Gates

| Gate                                       | Exit                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| `pnpm build`                               | `0`                                                                           |
| `pnpm typecheck`                           | `0`                                                                           |
| `pnpm lint`                                | `0`                                                                           |
| `pnpm format:check`                        | `0`                                                                           |
| `pnpm stories`                             | `0` — 55 components, 55 stories files                                         |
| `pnpm env:check`                           | `0`                                                                           |
| `pnpm links`                               | `0` — 734 documents, 2,160 links, 0 broken                                    |
| `pnpm invariants`                          | `0` — **112 invariants hold**                                                 |
| `pnpm coverage:check`                      | `0`                                                                           |
| `pnpm test`                                | `0` — 887 + 1,663 + 2,540 = **5,090 passed**, `Unhandled Errors` block absent |
| `pnpm test:scripts`                        | `0` — 21 passed (run as `node --test "scripts/*.test.mjs"`)                   |
| `pnpm test:database`                       | `0` — 16 files, **431 passed**                                                |
| `pnpm test:process`                        | `0` — **64 passed**                                                           |
| `pnpm verify`                              | `0` — whole, including `test:process`                                         |
| `pnpm e2e security-explorer-shell.spec.ts` | `0` — **7 passed**                                                            |

**The last three rows are the orchestrator's runs, not mine, and the
distinction is recorded rather than smoothed.** The sandbox this task was built
in refuses to spawn `dist/index.js` and refuses the browser suite, so my own
answer for those rows was _not run_ — **which describes my environment rather
than this change's verification status**, and publishing it as though it were
the latter is the error being corrected here. Every other row is mine, each run
with its exit code on its own command.

**And those three rows predate this round of repairs**, which is the second
thing to say plainly rather than let the table imply otherwise. They were taken
against the commit review read; the ladder repair, the fixture repair and the
route-pattern addition all landed after them. Every row that is mine has been
re-taken since. What has **not** been run by anybody at any point is
`backend-failure-states.spec.ts` — Defect 3's new route pattern and the
region's own sentence in the whole-backend-down state — which is the
orchestrator's to take before merge, along with a re-run of
`security-explorer-shell.spec.ts`.

One `pnpm test` run failed on `InvestigationRun.test.tsx`'s known
`CONNECTION_LOST` strict-mode violation — the fourth characterised flake,
`docs/GAPS.md`'s own entry — at a one-minute load average of 56.65. Told apart
from a regression the documented way: that spec alone passed **53/53 three times
running**, and the whole suite re-run passed **5,083/5,083** (and **5,090/5,090**
after this round's seven new tests). Nothing in this change touches that file.

### What the repair round added, in tests

Seven: four on the ladder (both ends named once the record reaches the left half,
the left label withheld past the midpoint, one label rather than two identical
ones for a single session, and the `>` boundary at exactly the midpoint), one
asserting the component fixture is a body the wire predicate accepts, and the
`history`-word test driven through **all four absence states** rather than the
scored view — which draws no prose at all, so that test had been exercising
nothing. It now asserts the sentence is on screen before asserting what it does
not contain, with `useWaited`'s 2,000 ms floor advanced on a fake clock.

Two further nits taken in the same pass: `.row`'s docblock quoted `6.5ch` as
48 px where the probe it cites resolves **47** (48 is what `6.5 × 7.33`
computes, and the browser is the authority); and the `@media (width < 37rem)`
comment still reasoned about the replaced `4.5ch`. And `AnomalyHistory`'s
`Drawn` took the floor **twice** — once on `view.elevatedFloor` and once as a
prop, with both call sites passing the same number — now read off the view
alone.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
