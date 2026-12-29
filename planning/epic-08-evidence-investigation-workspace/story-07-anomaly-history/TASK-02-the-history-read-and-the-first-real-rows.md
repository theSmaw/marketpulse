# Task 8.7.2 — The history read, and the region's first real rows

**Status:** Not started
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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
