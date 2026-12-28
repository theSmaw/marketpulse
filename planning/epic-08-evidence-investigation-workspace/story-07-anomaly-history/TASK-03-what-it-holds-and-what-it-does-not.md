# Task 8.7.3 — What it holds, and what it doesn't

**Status:** Not started
**Story:** [8.7 Anomaly History](STORY.md)
**Depends on:** 8.7.2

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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
