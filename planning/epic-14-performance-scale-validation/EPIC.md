# Epic 14 — Performance & Scale Validation

**Status:** Not started
**Sequence:** 14 of 15 — follows Epic 13 (Market Replay)
**Spec references:** PRODUCT_SPEC.md §27 (high-performance rendering), §28 (performance targets)

**The universe count every figure below assumes — corrected 2026-10-12.** CI's
store holds **516** securities, not 518, and the equity population is **501**,
not 503 (Task 2.3.9 untracked `PSKY` and `WBD`, two tickers the vendor has never
heard of). **Every figure below is a dated measurement taken at 518/503 and is
left standing as one** — the aggregate frame's **928 B** in CI's shape included,
which is now a frame over 516 `unknown` figures and has **not** been re-taken.
The **deployed** store holds 518 rows of which 516 are active, so an entry whose
re-measure counts rows must say which store it means. `UNIVERSE.md` §17 is the
only place to take the count from.

## Goal

Demonstrate that the architecture can operate beyond the deliberately constrained live-data universe.

## Outcome

MarketPulse contains measurable evidence of frontend and streaming performance.

## Scope

- Synthetic-market generator
- 5,000+ synthetic securities
- 25,000+ graph relationships
- High-frequency update simulation
- Performance instrumentation
- Frame-rate measurement
- Main-thread task measurement
- Streaming-latency measurement
- Web Worker optimization where justified
- Bottleneck analysis
- Published benchmark results

## Exit criteria

Performance targets are reproducible and documented rather than claimed.

## Measured exceptions this epic inherits, with a named owner

**Handed here deliberately rather than rediscovered.** Both are the same
component — the 518-row tracked-universe table Story 2.11 built — and both are
almost certainly the same repair. `planning/EPICS.md` carries the same two
entries beside this epic's summary; this file is where a person starting the
epic will look.

**Neither is an amendment to `PRODUCT_SPEC.md` §28.** The target is right. These
are measured exceptions to it, with figures, and the work of closing them is
this epic's.

### 1. The cold load of `/securities` and `/securities/:symbol`

**Every cold load of the two most-visited routes spends a main-thread task of
50–76 ms, and it is the table rather than the chart.** Against §28's _no routine
main-thread task over 50 ms_.

Measured three times in real Chromium against the built artefact — 2026-09-12
(Task 2.12.9), 2026-09-13 (Task 2.13.9) and 2026-09-15 (Task 2.14.8) — and
attributed from both ends every time: **the task is present on `/securities`
where no chart exists at all, and absent with a 20-row universe while both plots
are still drawn**. It does not track the bar count; 9,750 bars, 1,950 and zero
produce the same figure.

The continuous instrument is what makes it more than a page marginally over a
line: the largest gap between consecutive `requestAnimationFrame` callbacks is
**20–33 ms on every 20-row page**, which is one to two frames and is the floor,
and **66–84 ms on every 518-row page**. The table costs roughly **35–50 ms of
frame** that a small universe does not spend, over a **10,385-node** document
against 848.

**And a fourth measurement, taken over a network against the deployed store on
2026-09-15 by Task 2.14.9, because none of the other three was.** The breach is
present and **softer**: **52–54 ms on two of six cold loads at 1440**, three per
route — the bottom of the 50–76 ms band, and **intermittent** where locally it is
every cold load. The plausible reading is that an internet round trip spreads the
same work across more frames; it is a reason the deployed number is softer, never
a reason to think the repair is less needed. **No timing assertion was added to
`specs-deployed/`**, deliberately — a duration measured from one machine over one
link cannot tell its own network from the environment.

- **The three candidate repairs, with what is wrong with each**, are in
  [`SEARCH-AND-SELECTION.md` §10](../epic-02-security-universe-historical-data/story-11-security-search-and-selection/SEARCH-AND-SELECTION.md):
  `content-visibility: auto` per band, collapsed bands below a row threshold, or
  virtualisation. The first changes column sizing and the jump control's measured
  offsets; the second reverses a product decision Task 2.11.8 took on its merits;
  the third is the honest fix and is an ADR with a dependency decision inside it.
- **The trigger is a condition and not this epic's number: the first time a
  second surface on this page renders per-row markup at universe scale.** Epic
  5's anomaly score per security is the obvious candidate, and two of these in
  one load is a delay nobody mistakes for a slow laptop. **If it fires before
  Epic 14, the repair is due then.**
- **Re-measure rather than cite.** Nothing below `pnpm e2e` can see this — jsdom
  computes no layout — and the browser suite cannot assert it either, because
  CI's store is 518 securities and zero bars and the figure there would be a
  duration on a shared runner. Load the built artefact in Chromium with
  `PerformanceObserver({ entryTypes: ["longtask"] })` and an rAF-gap recorder
  installed **before** navigation, ten cold loads, then repeat with the universe
  response trimmed to twenty rows. Check `document.visibilityState` first: a tab
  driven over CDP reports `hidden`, which pauses `requestAnimationFrame` and
  makes every figure here small, plausible and meaningless.

  > **Amended 2026-10-09 by Task 4.8.6 — the `longtask` half of this command no
  > longer sees the breach, and run verbatim it would report the entry
  > repaired.** Forty interleaved cold loads on a production build with this
  > method plus a `long-animation-frame` observer: `/securities` produced **no
  > `longtask` entry over 50 ms in 10 of 10 loads**, where 2026-09-22 read
  > 50–56 ms on 7 of 10. The breach is unchanged — a long animation frame of
  > **62.8–77.4 ms on 10 of 10 loads**, of which **script 26.2–31.0 ms** and
  > **style, layout and paint 34.2–38.3 ms**, with a worst rAF gap of **p50
  > 66.7 / p95 68.5 ms** against 49–87 then. The work is no longer one task over
  > the line; it is one frame over it whose largest task is not, and the render
  > half that `longtask` cannot see is now the larger half. **So add
  > `long-animation-frame` to the observer, and prove the plant per channel** —
  > a 120 ms block caught by LoAF and missed by `longtask` leaves the
  > tasks-over-50 ms figure unobtainable on an arm that looks proved. The
  > 20-row control re-taken the same session: **0 of 10, gaps 18.5–33.4 ms**,
  > and the document is **10,318 nodes against 765** (was 10,385 against 848 on
  > 2026-09-11). Figures, transcript and the attribution are in
  > [Task 4.8.6](../epic-04-market-overview/story-08-the-overview-at-universe-scale/TASK-06-the-cold-load-of-the-landing-page-against-the-explorer.md).
  >
  > **And the landing page is not this entry.** `/` calls `useSecurities()` too,
  > so both routes pay the same 518-security payload; measured against a
  > 20-row control on **each** route, the payload costs `/` **≈6 ms** of worst
  > frame and the table's markup costs `/securities` **≈48 ms** — `/` draws
  > **447 nodes and no `<tr>`**, identical at 20 securities, and carries **no
  > task over 50 ms and one 50.9 ms frame in ten loads**. The lever for this
  > entry is still DOM size, and the page that has the DOM is still the one
  > named in it.

### 2. `Expand all` on the tracked universe

**69–87 ms** (12 → 530 rows), against the same target. Taken 2026-09-11 by Task
2.11.8 against a **production** build in Chromium, four runs; `Collapse all` is
17–44 ms and the dev build is 151–222 ms, which is why the production figures are
the ones that count.

The argument for accepting it at the time was that the work is neither **new**
(the same 518 rows are built on every first paint and always have been) nor
**routine** (a deliberate press, once), and that virtualisation was declined with
this measurement behind it rather than in ignorance of it. What this epic owes it
is **a re-take on the then-current universe and a decision**, not a
rediscovery — and the re-take should be taken together with entry 1, because the
"not new" half of that argument is entry 1.

### Re-taken 2026-09-22 by Task 3.6.5, with the feed running — and the trigger answered in writing

**Both entries stand and stay here.** The same instruments, on a production
build at 1440, on the day the live feed was on the page:

| Entry                              | Before this task                       | After it                                      |
| ---------------------------------- | -------------------------------------- | --------------------------------------------- |
| 1. Cold load of `/securities`, ×10 | 56–83 ms on **8 of 10** loads          | **50–56 ms on 7 of 10**, none on 3            |
| 1. Cold load of `/securities/NVDA` | 52–58 ms on 6 of 6                     | not re-taken after; the repair is route-blind |
| 1. The 20-row control              | none on 5 of 6 (66 ms on first launch) | —                                             |
| 2. `Expand all`, ×5                | 80–88 ms (was 69–87 on 2026-09-11)     | **65–86 ms**                                  |

**What moved them is a fourth lever, taken there because it fell out of other
work and cost nothing visible:** `table-layout: fixed` from 1024 px up. The
`<col>` proportions already decided every width, so the automatic algorithm
was measuring 518 rows to confirm an answer it had been given. It is **not**
one of the three candidates and it does not close either entry — a mount is
still 530 rows built — so the candidates stand exactly as written. It was
photographed at four widths first: at 390 it crushed the columns, which is
why it is gated.

**The trigger, evaluated rather than assumed** — _the first time a second
surface on this page renders per-row markup at universe scale_ — **did not
fire as worded.** Story 3.6's arrival mark is per-row markup, but it is a child
of the price cell on the surface that already existed and was measured not to
cost. What fired instead was a condition this epic's entries do not cover:
**a routine task**, once a minute for ever, from the live feed re-rendering
every row — plus 40 ms every 30 s from the health poll re-rendering the route
with nothing changed. §28's word _routine_ put that ahead of these two, and
Task 3.6.5 repaired it in place with memo boundaries rather than with anything
here: the steady state now has no task over 50 ms on a production build with
every row changing. **The lever for these two entries is DOM size; the lever
for that one was render work.** They are different problems on one component,
and this table now carries two memo boundaries a virtualisation would have to
keep.

## Handed here by Story 3.7's close — 2026-09-23: a measured cost that belongs to the deploy rather than to a page

**The largest single latency figure anywhere in this product's read path is not
a query, and no instrument this epic owns can see it.** A migration on
`market_bars` takes an `ACCESS EXCLUSIVE` lock; Postgres queues later requests
behind a waiting exclusive one; and an ordinary chart read whose own lock
conflicts with nothing that was granted waited **16.16 s** behind a queued
migration in a rehearsal on the populated store, against a **0.09 s** baseline.
The migration itself waited 18.16 s, which was simply the length of the
transaction ahead of it.

It is a fact about a **lock queue**, so it does not appear in a query plan, a
long-task observer, or any p95 taken from a running pair — every instrument in
this epic would read the affected request as a slow one with no cause.
`docs/GAPS.md` carries the figures, the `lock_timeout` cure and why it was not
bought; `CLAUDE.md`'s _Data layer_ trap carries the rule.

**And the row size moved, slightly.** `0010` added 4 bytes to rows written after
2026-09-22 and none to the 48 million already stored — `BARS.md` §8.3's amendment
has the arithmetic. The figure still worth this epic's attention is the one that
was already there: `market_bars_pkey` at **1,029 MB with zero scans** (§8.5),
which is 25× the new column's annual cost.

> **Added 2026-09-24 by Story 3.8's close — that index is now NAMED as the
> funder of a decision that has already shipped, which changes what dropping it
> is.** Story 3.8 keeps **both tapes** for a minute the live feed and the
> nightly backfill both saw (ADR 0035), priced at **+69% rows a year**,
> **+6.1 GiB a year**, and headroom from ~2.6 years to **~1.5**. **Amended 2026-09-25 at Epic 3's close: the store was measured rather than projected — 13.62 GB at 41% of the provisioned disk, which is **~2.1 years** of headroom at today's rate, and the `~1.5` assumed a two-tape growth that has **no signal in the measurement yet**. The figures here are the projection they were; `HOSTING.md` carries the reading.** ADR 0035 names
> `market_bars_pkey` beside that price as where the space comes from.
>
> So this is no longer only _an index nobody reads_: it is the bill for a
> product decision that has been taken, and the reversal trigger on the
> decision — the storage alert firing before the predicted headroom — fires
> **sooner** if this epic does not spend it. What the drop needs is the ordinary
> care (a surrogate key a foreign key or an `ORDER BY` might rely on, and a
> non-concurrent build on this table does not fit `deploy.yml`'s 120 s, which is
> why `pnpm index:prepare` exists — `migrations/README.md` §9). Story 3.11 owes
> the measured rows-and-bytes of a real two-writer day; that figure is the one
> to size this against rather than the 69% ceiling.

## The trigger evaluated a second time — 2026-09-24 by Task 3.10.4

The condition is **the first time a second surface on that page renders per-row
markup at universe scale**. Story 3.10 added a per-row instant to the universe
table — `Live price from 12:07` — for every row whose live price is behind the
newest observation on the page.

**It did NOT fire, and the argument is structural rather than a measurement
that came in under the line.** The instant is drawn into a span the column had
**already reserved**, so there is no second surface and no new element: the
same cell, the same row count, more characters. Measured on a production build
at the worst case — every one of 517 rows behind, every instant drawn —
**36.75–36.83 ms of script a tick** against §28's 50 ms, about **4 ms** for all 517.

**The two exceptions this epic owns are unchanged** and were last re-taken by
Task 3.6.5 with the feed running: the cold load at **50–56 ms** (7 in 10) and
`Expand all` at **65–86 ms**.

## The trigger evaluated a THIRD time — 2026-10-07 by Task 4.3.8, and this is the first evaluation on a different page

The condition is **the first time a second surface on that page renders per-row
markup at universe scale**. Story 4.3 put **eleven sector rows** on `/`, each with
a rank, a label, a ticker, a reserved mark slot, a figure and a bar — the first
ranked, per-row surface this product has shipped outside `/securities`.

**It did NOT fire, and the arithmetic is not close.** Eleven rows is **2.1% of 518**,
so this is not _universe scale_ by two orders of magnitude; the condition's own word
is what rules it out rather than a figure coming in under a line. **The verdict is
recorded here because somebody will reasonably ask** — a per-row ranked list on a
page is exactly the shape the trigger describes, and the only thing that saves it is
the row count.

**Two things make this worth more than a one-line "no".**

**1. The trigger is written against a page, and this is the OTHER page.** Its words
are _"a second surface on **this** page"_, and every previous evaluation was about
`/securities`, where the 518-row table already is. **On `/` there is no first surface
at universe scale at all** — the proxy strip is four rows, the sector list eleven. So
the trigger as worded **cannot fire on the landing page until something there renders
518 of anything**, however many surfaces accumulate. Four aggregate regions over the
whole universe could ship on `/` without firing it, because each renders a _summary_
rather than per-row markup.

**That is the trigger working as designed and it is worth saying out loud**, because
the next reader may assume Epic 4 fired it simply by being Epic 4. It did not, and
the thing that would is named below.

**2. What WOULD fire it is already in this epic's sequence: `Movers`.** Story 4.5
ranks a top-N over all 518 securities. The **rendered** rows are ten or twenty, so
**on a strict reading it still does not fire** — but the _computation_ is at universe
scale, and Story 4.8 (`The Overview at Universe Scale`) exists to measure exactly
that. **Story 4.8 is where this question is properly answered**, with the instrument
up and the production build running, and its own file already carries the figures and
the caveats.

### What this epic should NOT inherit from Story 4.3, stated so it is not re-litigated

- **The per-tick cost on `/` is Story 4.8's**, not this epic's. Epic 4 introduced an
  overview frame that re-renders on four routes that display no overview, and that
  consequence is **owned by name** in Story 4.8's `STORY.md` — it is §28's _routine_
  word, the same category as the 40 ms-every-30-s health poll Task 3.6.5 repaired,
  rather than the once-per-visit cold load this epic owns.
- **The sector region's own cost was measured and is not a breach.** One FLIP over
  eleven rows, 20 re-orders: **1,098 rAF gaps, p50 16.7 ms, p95 17.6, worst 37.5,
  zero over 50 ms, zero long tasks** (Task 4.3.6). Caveats recorded with it: **a dev
  server**, and **a frame gap is a proxy for the task rather than the task**.

**The two exceptions this epic owns are unchanged** and were last re-taken by Task
3.6.5: the cold load at **50–56 ms** (7 in 10) and `Expand all` at **65–86 ms**.

## Handed here by Story 4.4 — 2026-10-07: a named candidate, and it is not the aggregate

**The trigger still has not fired** and nothing here changes that: Story 4.4's
breadth region renders **four rows** — three counts and a remainder — over a
computation across 503 securities, so it is a summary rather than per-row markup,
exactly as the paragraph above predicted of an aggregate region.

**What is new is a measured cost with an attribution, and the attribution names
something that is this epic's rather than Epic 4's.** Task 4.4.4 widened the one
overview call site from fifteen symbols to all 518, inside the socket callback,
~16 applied batches a minute. Measured on `dist/`, 400 timed iterations after 300
warm-up, two reproducible runs, **all 518 observed** — the worst case, against
~332 in a median minute:

|                                          | median       | p95   | max   |
| ---------------------------------------- | ------------ | ----- | ----- |
| before, the fifteen, no breadth          | **0.118 ms** | 0.150 | 0.187 |
| after, 518 + breadth                     | **3.497 ms** | 3.768 | 4.552 |
| **the breadth count alone**, 503 entries | **0.041 ms** | 0.044 | 0.183 |
| join over 518, **nothing** observed      | 0.016 ms     | 0.016 | 0.087 |
| join over 518, observed, **no closes**   | 0.019 ms     | 0.022 | 0.071 |

≈ **56 ms of script a minute**, and **the count is 1.2% of it.**

> **Amended 2026-10-12 by Task 4.9.3 — both derived figures above are
> pre-repair and neither survives.** The ≈56 ms a minute was 3.497 ms × ~16
> batches; Task 4.8.7 took `marketDateAt` from 3.366 to **1.288 ms** over 518
> instants and Task 4.8.11 re-took the whole per-batch path at **1.521 ms
> p50** — so the per-minute figure is **unmeasured rather than smaller**:
> **re-measure rather than rescale.** And it is **0 ms a minute with nobody
> attached** since Task 4.8.11's early return (0 joins over 500 bursts). The
> **1.2%** is a pre-repair denominator — 0.041 ms against 3.497 — and the
> count's own **0.041 ms** is a dated Story 4.4 measurement that stands.
> Task 4.8.10's §2 named three pre-repair figures and **did not name these
> two**, which is why they are amended here rather than there.

**The candidate: 518 `Intl` conversions per applied batch.** Nothing observed →
0.016 ms. Observed with no closes, so `changeFromClose` returns before its
session comparison → 0.019 ms. With closes → **3.42 ms**. That 3.4 ms is **518
`marketDateAt` calls at ~6.6 µs each**, one per live entry, inside
`changeFromClose`'s same-session branch — `packages/shared/src/market-time.ts` is
the only module in this repository permitted to construct an
`Intl.DateTimeFormat`, and this path constructs one per entry per batch.

> **Amended 2026-10-09 by Task 4.8.7 — the last clause is false, and the
> candidate is smaller than it was.** The formatters are memoised in
> module-level `let`s, so this path constructs **2 `Intl.DateTimeFormat`
> instances for the life of the process**, not one per entry. Instrumented by
> patching the constructor over 2,590 `marketDateAt` calls (5 batches × 518):
> `constructions: 2`. What the 3.4 ms actually was is **`formatToParts`**:
> `marketDateAt` was `marketWallClockAt(instant).date`, which reads the clock's
> parts, then reads them again inside `marketOffsetAt`, then reads the offset
> formatter's own parts — **three calls per answer, one used**, instrumented at
> **1,554 calls for 518 conversions**. Task 4.8.7 removed the two that were
> discarded: **3.366 ms → 1.288 ms** over 518 instants (n = 398 of 400 after
> 300 warm-up, p95 3.425 → 1.356, tight loop, calibrator reference 1.03 ms
> either side), with the whole wall clock down from three parts reads to two
> (3.365 → 2.176 ms). **The memoised-conversion cache is still this epic's
> candidate and is still declined** for the reason stated below; what it is now
> worth is the remaining 1.29 ms rather than 3.4. `pnpm invariants`'
> `market-date-reads-the-parts-once` keeps the repair.

**It is not a breach today and was not Story 4.4's to fix.** 3.5 ms is well
inside §28 and the path runs ~16 times a minute. It becomes this epic's the
moment either of two things happens: **the cadence rises** — a per-trade or
per-quote subscription rather than per-minute bars — or **a second universe-scale
per-tick computation is added to the same callback**, which Story 4.5's top-N and
Story 4.8's measurement both approach. The obvious repair is a memoised
conversion keyed on the UTC minute, which is one lookup per batch rather than
518; it was deliberately not taken here because a cache inside the one module
that owns market time is an architectural change rather than an optimisation.

> **Amended 2026-10-09 by Task 4.8.8 — both halves of that clause are repaired
> IN PLACE, because one was met and declined on a figure and the other was
> never answerable by counting anything.** The clause as written above is what
> Story 4.5 was measured against, and the record of that is below; what follows
> replaces it going forward. The repair is deliberately **readable rather than
> numerical** — a condition answered with a stopwatch is a budget wearing a
> condition's clothes, and this file has now produced that defect once.
>
> **Half 1, the cadence — _the first time the subscribe message in
> `apps/backend/src/alpaca-stream.ts` carries a channel other than `bars` and
> `updatedBars`, OR the aggregate is produced from a call site the three
> existing on 2026-10-09 do not include._** Both halves are **counts**. The
> first is two words in one object literal (`bars:` and `updatedBars:`, the
> `subscribe` action); a `trades:` or `quotes:` key beside them is the cadence
> rising, and it is visible in a diff without a measurement. The second is the
> three paths `overviewMessage()` is reached by — **on connect** and **on every
> readable `subscribe` message**, both through `sendSnapshot()`, and **once per
> applied batch** from `publishObservations` — which Task 4.8.3 counted off the
> wire as three joins for a browser opening `/`. `pnpm invariants`'
> **`the-aggregate-has-three-producer-paths`** holds that count, and its own
> claim says in as many words that **three is not endorsed as correct**: a
> fourth path is a decision somebody has to take rather than a defect, and the
> point of the check is that the decision is taken rather than discovered.
>
> **Amended 2026-10-10 by Task 4.7.3: three PATHS, and no longer three
> JOINS.** The clause above is keyed on the call-site count and that count is
> unchanged — what moved is what two of the three paths do. `sendSnapshot()`
> serves the gateway's **last broadcast** aggregate rather than computing one
> (ADR 0038's second dated amendment on decision 1), so a browser opening `/`
> pays **one** join once anything has been broadcast and **three** only on a
> process that has not broadcast yet. The repair was taken for a correctness
> reason — a recomputed aggregate during an outage contradicts itself region by
> region — and the cost is a consequence rather than its purpose, so **do not
> credit this epic with it**. The clause fires on a fourth call site exactly as
> before; the figure to re-take beside it is the **per-cold-load** product,
> which Task 4.8.11 already said was an estimate rather than a measurement and
> which is now an estimate of a different thing.
>
> **Half 2, the second computation — _the first computation added to that
> callback that DERIVES a figure per security, rather than ranking or counting
> figures the join has already produced._** The old wording was _a second
> universe-scale per-tick computation_, and that is the half that was **met on
> 2026-10-08** and then **declined on a figure**: Story 4.5's top-N is a second
> universe-scale per-tick computation by any reading, and it cost
> **0.28–0.41 ms** (re-taken by Task 4.8.3 on interleaved arms at
> **0.118–0.123 ms**, so about 0.2 ms of Story 4.5's figure was drift between
> blocked arms rather than cost). **The decline was right and the clause was
> wrong.** What made 4.5 cheap is not its row count and not its luck: it
> **ranked** figures the join had already produced, where a per-security
> derivation is the shape that costs — **1.29 ms per 518 conversions** after
> Task 4.8.7's repair of `marketDateAt`, and **3.37 ms** before it. The new
> wording names the thing that differs, so the next author can answer it from
> their own diff: _am I reading a figure the join made, or making one per
> security?_

**These are local figures on a dev machine against a `dist/` build.** Re-take them
with the production build and the instrument up; what they give this epic is
**where to look**, not a number to carry forward.

## Handed here by Story 4.5 — 2026-10-08: a second universe-scale computation in the same callback, and a verdict on the trigger

**The condition this epic's own file wrote on 2026-10-07 has had its second
clause approached, and it did not fire.**

> _"It becomes this epic's the moment either of two things happens: **the
> cadence rises** … or **a second universe-scale per-tick computation is added
> to the same callback**, which Story 4.5's top-N and Story 4.8's measurement
> both approach."_

Story 4.5 added that second computation. **It costs 0.28–0.41 ms**, measured
with a control, because it **ranks the figures the join already produced
rather than re-deriving a move** — which is exactly what Story 4.4's
attribution told it to do. Had it re-derived, it would have been a second
3.4 ms of `Intl` conversions and the condition would have fired.

|                                           | median                       |
| ----------------------------------------- | ---------------------------- |
| the join with breadth and movers          | **3.866 / 4.002 / 3.943 ms** |
| the control, movers' eligible set emptied | **3.494 / 3.722 / 3.534 ms** |
| `selectMovers` alone over 503             | 0.123–0.129 ms               |

~**5–7 ms of script a minute** on top of the ~56 ms already there. The control
reproduces Story 4.4's **3.497 ms** baseline **to 0.1%**. The **maxima are
unusable** — the control moved 3.74 → 25.7 ms between runs while its median
moved 0.23 — and are recorded as unusable rather than quoted.

**So the candidate this epic was handed is unchanged and is still the whole of
the cost**: 3.4 of the 3.5 ms is **518 `marketDateAt` calls** at ~6.6 µs each
inside `changeFromClose`'s same-session branch. Two universe-scale
computations now sit on top of that one conversion loop and **together they
are under 0.4 ms.**

### The trigger: the verdict, and the recommendation not to re-word it

**It does not fire.** _"The first time a second surface on **this** page
renders per-row markup at universe scale"_ — `Movers` renders **ten rows** on
`/`, not per-row markup at universe scale on `/securities`.

**And the recommendation is to leave the wording alone**, recorded here so it
is not re-litigated at a keyboard:

- the trigger is quoted **verbatim in five live places**, so a rewrite changes
  retroactively what this epic was told it owns — `CLAUDE.md`'s rule is a
  **dated amendment beside** a description that has become false, not a
  rewrite;
- a trigger naming _computation_ at universe scale would **already have
  fired**, on Task 4.4.4's widening, making this epic retroactively due for a
  **3.5 ms** cost against a 50 ms line — a trigger re-worded into firing on a
  non-breach is worse than one scoped to a page;
- and **the two costs want different repairs**. This epic's candidates are
  DOM-size levers — `content-visibility`, collapsed bands, virtualisation —
  where `/`'s cost wants memo boundaries and a memoised `marketDateAt`. **One
  condition over two levers is how a trigger stops meaning anything.**

The proposal is a **second condition for `/`**, beside the first, and that
fork belongs to **Story 4.8** by plan. **Reversal trigger for this verdict, as
a condition**: _the first surface on `/` that renders one element per tracked
security_ — at which point the trigger as worded fires on the landing page too
and the second condition becomes redundant.

> **Amended 2026-10-09 by Task 4.8.8 — that reversal trigger has been PROMOTED
> to the second condition itself**, with its words unchanged. It is now clause
> A of the section below, and it is no longer this verdict's reversal trigger,
> because a condition cannot be its own reversal trigger — the sentence above
> would otherwise read as though the second condition retires on the event that
> fires it. The second condition has its own reversal trigger, two conditions,
> stated below.

## The trigger evaluated a FIFTH time — 2026-10-09 by Task 4.8.8, and this is the evaluation that adds a second condition

**It does not fire. Its wording stands, unchanged, for the fourth consecutive
evaluation.** And the fork Story 4.5 proposed is taken here: **one** further
clause, for `/`, beside the existing trigger rather than instead of it.

**The ordinal first, because the one in circulation is wrong.** This file
records **four** previous evaluations and only **three** of them carry an
ordinal: Task 3.6.5's (2026-09-22, _"the trigger, evaluated rather than
assumed"_), Task 3.10.4's (_"a second time"_), Task 4.3.8's (_"a THIRD
time"_) — and then **Story 4.5's, on 2026-10-08, which has no ordinal at all**
(it is headed _"the verdict, and the recommendation not to re-word it"_). That
is why _"three evaluations"_ is the figure quoted elsewhere, including in this
task's own brief. **This is the fifth.** An unnumbered verdict in a file whose
other verdicts are numbered is a verdict that drops out of the count, and the
count is the only evidence this trigger has of being used rather than quoted.

### The verdict, in the order the argument runs

**1. Nothing was added.** Every previous evaluation had to argue a row count
down — eleven sectors against 518, ten movers against 518, a per-row instant
inside a cell that already existed. **This one has nothing to count.** Story
4.8's only shipped behaviour change is `packages/shared/src/market-time.ts`
(Task 4.8.7), which **removes** two discarded `formatToParts` reads per
conversion and **renders no element at all**. Every other task in the story is
an instrument, a measurement or a document. There is no surface, so there is no
surface at universe scale.

**2. For the first time, the page the trigger cannot see has been measured
against a control, and it is not in breach.** Forty interleaved cold loads on
one session, production build, 1440×900, two 20-row control arms (Task 4.8.6):

| route             | tasks over 50 ms | frames over 50 ms           | worst rAF gap p50 / p95 | nodes      | `<tr>` |
| ----------------- | ---------------- | --------------------------- | ----------------------- | ---------- | ------ |
| `/`               | **0 of 10**      | 1 of 10 (**50.9 ms**)       | **24.7 / 34.7 ms**      | **447**    | **0**  |
| `/securities`     | 0 of 10          | **10 of 10** (62.8–77.4 ms) | **66.7 / 68.5 ms**      | **10,318** | 518    |
| `/ @20 rows`      | 0 of 10          | 0 of 10                     | 18.6 / 18.7 ms          | **447**    | 0      |
| `/securities @20` | 0 of 10          | 0 of 10                     | 18.8 / 33.4 ms          | 765        | 20     |

So the verdict is not _the landing page is probably fine_: `/` draws **447
nodes and zero `<tr>` at 518 securities, identical at 20**, and its worst frame
collapses to the one-frame floor when the payload is trimmed. **The 518-security
payload both routes fetch costs ≈6 ms; the 518-row markup only one of them
draws costs ≈48 ms.**

**3. The breach this epic owns is unchanged, and only the channel that sees it
moved.** `longtask` read 50–56 ms on 7 of 10 loads on 2026-09-22 and reports
**nothing at all** now; the continuous rAF channel read 49–87 then and **50.0–
68.5 on every load** now. Entry 1's own `Re-measure:` line already carries the
dated amendment saying so. **A channel going quiet and a cost going away produce
the same output**, and the zero is a zero only because a 120 ms plant was caught
by both channels on all 40 loads, after each measurement window, on the page that
produced the figure.

**4. And the wording is not touched**, which is Story 4.5's recommendation
adopted rather than restated. Verified on 2026-10-09: `per-row markup at
universe scale` appears **31 times across 20 files** (30 lines — `docs/GAPS.md`
line 142 carries two). A re-wording changes retroactively what this epic was
told it owns, in 20 files, and `CLAUDE.md`'s rule for a description that has
become false is a **dated amendment beside it**, never a rewrite.

### The second condition — ONE clause, for `/`, adopted as written

> **A. The first surface on `/` that renders one element per tracked
> security.**

**It is answerable by reading the tree and counting, with no stopwatch**, which
is the whole property that makes the original trigger worth having.

**Why _first_ on `/` where the trigger says _second_ on `/securities`, which is
the sentence that stops the next reader harmonising the two.** They are not two
spellings of one condition and must not be merged into one. On `/securities`
the **first** such surface **is already the breach** — the 518-row table is
entry 1 — so the only question left there is **when it doubles**, and _second_
is the right word. On `/` the first such surface **creates** a breach, because
the ≈6 ms shared payload is **already paid** and the ≈48 ms of markup is
**not**. The two conditions differ because their baselines differ, and that is
the only reason they differ.

**The price, attached before it fires, as arithmetic stated as arithmetic.** `/`
sits at a worst frame of **24.7 ms p50**. A 518-element ranked surface on it is
**strictly more than a table row** — since Story 4.6 every ranked row carries
an **anchor** and a **roving `tabIndex`** (`RankedList.tsx`) — so ≈48 ms is a
floor rather than an estimate: **24.7 ms → roughly 60–75 ms of worst frame**,
by arithmetic on this page's own measured numbers rather than by analogy with
the table. That is a second helping of entry 1 on a second page, which is
precisely what the original trigger exists to prevent.

**It is a PROMOTION, not a new clause.** These exact words were already in this
file, as the **reversal trigger** of Story 4.5's verdict (2026-10-08). Nothing
about them is re-litigated; what changed is their job. The amendment beside
that verdict says so, because a file in which a condition also appears as its
own reversal trigger reads as a mistake and invites somebody to delete one of
the two.

### Clause B was proposed, is WITHDRAWN, and is not replaced

Task 4.8.8's brief carried a second clause — _the first time the overview
aggregate is produced on any path other than the observations publish, at a
cadence the bar feed does not set_. **It is withdrawn because it was already
true on both of its readings**, and a condition that has never been false cannot
fire:

- **a cadence the bar feed does not set already exists and is accepted in
  writing** — `App`'s 30 s `/health` poll re-renders the route, measured by
  Task 4.8.5 rebuilding both chart plots twice in 45 seconds with nothing
  arriving, accepted since Task 1.12.3;
- **and the aggregate is already produced off the observations path** —
  `overviewMessage()` has **three** call paths in
  `apps/backend/src/market-gateway.ts` (on connect and on every readable
  `subscribe` message, both via `sendSnapshot()`, plus once per applied batch
  from `publishObservations`), which Task 4.8.3 counted off the wire as **three
  joins for one browser opening `/`**.

**Its content was not discarded**: it is where the repair of this file's own
2026-10-07 clause came from, as a dated amendment in place — half 1 now names
the subscribe channels and the call-site count, half 2 names a per-security
**derivation** rather than a second computation. Both are above.

### Reversal trigger for this decision — two conditions, either sufficient

1. **The first evaluation of clause A that is settled by a duration rather
   than by counting elements.** At that point it has become a budget, and a
   budget belongs in `PRODUCT_SPEC.md` §28's exception list rather than in a
   trigger. This file has produced that defect once already — the 2026-10-07
   clause, met on 2026-10-08 and declined on a figure — and the amendment
   above is the repair.
2. **The first time `/` and `/securities` draw a per-security surface from one
   component.** At that point the two conditions should be **merged**, because
   the two-condition structure exists only because the baselines differ: 6 ms
   paid against 48 ms unpaid. One component means one baseline.

### The mechanism, because a condition keyed on a call-site count reads identically whether anything holds it or not

Half 1's second count is now held by `pnpm invariants`'
**`the-aggregate-has-three-producer-paths`**, with the break
**`a-fourth-path-to-the-aggregate`**. Two checks already stand near this and
**neither counts what half 1 counts**:
`the-overview-frame-is-not-a-heartbeat` holds the **feed path** and the single
**encode site**, and `one-producer-of-the-overview-aggregate` holds one call
site of `buildMarketOverview`. A fourth path added **from a timer outside the
keepalive slice** was green under both.

### What no gated machine can see, and it is the whole of this

**CI's store has 518 securities and zero bars**, so on a gated run the join
reads **0.013 ms** with nothing observed, the aggregate frame is **928 bytes**
for ever, and every figure in this section is unobtainable. Every absolute
figure above is a **tight-loop figure on one laptop** — at a 250 ms gap the same
backend computation inflates ×2.4–3.5 along with a fixed-cost control that does
no work, so the inflation is a Node process waking from idle — while the
**browser** figures carry no such multiplier at all (**×1.00** in a visible
renderer at gaps of 3.7 s and 8.8 s, five arms out of five). **Two caveats, not
one**, and §28's line is an absolute 50 ms.

## Handed here by Story 4.8's close — 2026-10-10 by Task 4.8.10: what you still own, what you no longer own, and three figures above that are pre-repair

**Story 4.8 is Epic 4's measurement story and it is complete. This section is
the net: what moved into your scope, what moved out, and which of the figures
above must not be carried forward.**

### 1. You still own the cold load of `/securities`, and nothing in Epic 4 touched it

Exception 1 stands. Re-taken a fourth time on 2026-10-09 (Task 4.8.6) over 40
interleaved cold loads on a production build, every observer proved by a plant
on the page that produced the figure: **10 of 10 loads over the line**, as a
**frame of 62.8–77.4 ms** — script 26–31 ms, style/layout/paint 34–38 ms — with
the worst rAF gap at **50.0–68.5 ms** and the `longtask` channel **silent**.
The 20-row control is **0 of 10** at an 18.8 ms floor, over **10,318 nodes
against 765**.

**The attribution is now split, and the second half is new**: ≈ **6 ms** for
the 518-security payload — fetch, parse, `useSecurities` and `/`'s three
whole-universe computations, which the landing route **also** pays — and ≈
**48 ms** for the 518-row table's markup, at ≈ 3.9 µs a node over 9,871 extra
nodes and 505 extra anchors. **So the lever is still DOM size** and this epic's
entry 1 was re-derived from a page that did not exist when it was written.

### 2. You no longer own the `marketDateAt` candidate's magnitude, and the per-batch join is not the figure above

**Three figures in the sections above are pre-repair and must not be quoted as
current.**

- The **3.497 ms** widening and the **3.4 ms / ~6.6 µs** attribution are Story
  4.4's dated measurement and stay standing as one. Task 4.8.7 took three
  `Intl.formatToParts` reads out of `marketDateAt` on 2026-10-09 — **3.366 →
  1.288 ms** over 518 instants — so the per-call figure is now ~2.5 µs and the
  **attribution is still correct about WHERE the cost is while the magnitude is
  about a third of what it says.**
- The **3.72 ms** per-batch join (Task 4.8.3) was **re-taken** on 2026-10-10 by
  Task 4.8.11, inside the real gateway on `apps/backend/dist` with the producer
  composed as `index.ts` composes it, all 518 observed with closes, arms rotated
  per burst and a calibrator paired: **1.521 ms p50** (p95 1.620, n = 298/300,
  calibrator reference 1.217 ms, 2 discarded, load ratio 0.324).
- **And it is now ZERO when nobody is attached.** `publishObservations`
  evaluated `overviewMessage()` as an **argument** to `broadcast`, so the
  518-join ran before the client map was read. It returns early on
  `clients.size === 0`: **0.000 ms p50 and 0 joins counted over 500 bursts**.
  The idle-deployment line this epic might have inherited — 10.3 ms of script a
  minute at the 6.8-batch midday floor, 24.5 ms at the close's 16.1, for a
  frame sent to nobody — **closes rather than moves.**

**Re-measure rather than subtract.** Nothing has re-run the
`buildMarketOverview`-alone arm, breadth's arm or movers' arm since the repair,
so their shares of 1.521 ms are unmeasured. And the products derived from
3.72 ms — **11.2 ms** a cold `/`, **7.4 ms** a placeholder route, **3.72 ms** a
mover resubscribe — are all pre-repair. A naive rescale at 1.521/3.708 puts a
cold `/` near **4.6 ms**, and that is an **estimate rather than a
measurement**: 1.521 ms is the whole `overviewMessage()` on an all-observed
fixture, while the three snapshot joins run against whatever the live map holds.

**The memoised-conversion cache is still yours**, unchanged, and Gate 1's
reason for not taking it here is unchanged: it puts mutable state in the one
module held out as a pure conversion seam. What is new beside it is a guard —
`pnpm invariants`' **`market-date-reads-the-parts-once`**, break
**`the-market-date-takes-the-offset-path-again`** — because the repair is
invisible in every rendered string and the delegation that undoes it is the
better-looking code.

### 3. The landing route is measured and is NOT in breach, which is what clause A is priced against

Per applied batch on `/`, production build, 1440×900, furnished socket at the
measured cadence, **net of a quiet control driven at the same cadence**:
**3.7–5.1 ms** of main-thread work, of which the aggregate is **2.8–3.9 ms**;
**0** `longtask` entries in seven arms; worst rAF gap **17.7–17.8 ms** against a
16.7 ms quantum; largest single task **4.5 ms**; at the cadence, **25–82 ms a
minute**. On a cold load: **447 nodes and zero `<tr>` at 518 securities,
identical at 20**, 0 tasks over 50 ms on 10 of 10, one 50.9 ms frame, worst rAF
gap p50 24.7 / p95 34.7 ms.

**So clause A has a measured price before it fires and a measured headroom
until it does.** `/ @20` collapses to the 18.7 ms one-frame floor, which is
what licenses attributing the ~6 ms to the payload rather than to the page's
own chrome.

### 4. Two instrument rules that bound every figure in this file

**They are not optional and both were produced by measurement rather than
argued.**

- **A gapped Node sample inflates, and the calibrator does not divide it out.**
  Task 4.8.3 measured a fixed-cost control with no ICU and no allocation
  inflating ×2.4–3.5 at a 250 ms gap beside a subject inflating ×3.5–3.8, which
  reads as a property of the machine. Task 4.8.11 re-took one arm with the
  calibrator **re-referenced at the gap** and the arms rotated: the calibrator
  inflated **2.29×** and the subject **4.38×** on the same bursts — ratios a
  factor of ~1.9 apart, so a gapped figure corrected by the calibrator's own
  inflation would have **under-reported by nearly half**. **A gapped absolute
  is an upper bound on the shape and nothing more**, and `the ratio travels` is
  withdrawn as a rule.
- **That effect does not reproduce in a visible renderer** — ×1.00 at gaps of
  3.7 s and 8.8 s, five arms of five (Task 4.8.4), corroborated at ×0.91–×1.09
  of a 2.2 ms reference by 4.8.5 and 4.8.6. **Two caveats, not one**: the Node
  legs carry it and the browser legs do not.

### 5. The one thing to read before re-measuring anything here

**`PerformanceObserver({ entryTypes: ["longtask"] })` alone can no longer see
this epic's own exception.** `PRODUCT_SPEC.md` §28 now states the method as
three channels — `longtask`, `long-animation-frame` and an rAF-gap recorder —
**each proved by a plant on the page that produced the figure**, because a
channel going quiet and a cost going away produce the same output. Exception
1's `Re-measure:` line already carries a dated amendment saying it is
insufficient as written (Task 4.8.6); this is the rule behind it.

## Handed here by Task 4.7.11 — 2026-10-12, at Story 4.7's close: one cost removed, one doubled, and a figure that is no longer the figure it was

Written here rather than linked. Task 4.7.3's amendment to the three-paths
clause is already above; these three are not, and none of them was found by a
grep.

**1. ~332 `feed` frames a minute, ≈15.4 MB a session per attached browser, are
gone — and it is NOT a render saving.** `alpaca-stream.ts`' `apply()` notified
`onConnectionChange` once per **item** of an inbound vendor message and again
on the vendor's **`ping`**, and `index.ts` answered each with a broadcast:
median **332 frames a minute in session** (min 3, max 385) at **119 bytes**,
measured against the deployed gateway. `publishFeedState()` now compares the
**published** view (`sameWireFeedState` over `WireFeedState`'s three
primitives) and sends nothing when it has not moved. **`/`'s two renders per
applied batch are unchanged**: `sameLiveFeedView` already suppressed the no-op
render, so the mitigation for the symptom predated any count of the cause.
Read it as **bytes and battery**, and do not credit this epic with a render
figure it cannot see. The **deployed in-session re-count is owed** (expectation
~1.4 frames in 75 s) and is written into Story 4.9's file.

**2. The keepalive doubled, deliberately, and it is the one new recurring
cost.** `KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3` = **55 s**, from
120 s, because the repair above removed Alpaca's 54 s heartbeat from the
browser's inbound stream and our own timer became the idle floor. Measured
through the shipped encoder: **119 B** for `live`/`iex`/open, 120 for `stale`,
127 for `disconnected`/`null` — so **129.8 B/min** per attached browser against
59.5. It clears Azure's 240 s ingress idle ceiling by **4.36×** against 2×.

**3. The per-cold-load join product is now an estimate of a different thing.**
Task 4.8.11 had already said the ~4.6 ms rescale was an estimate rather than a
measurement; since Task 4.7.3 the **count behind it has moved from three to
one** — `sendSnapshot()` serves `lastBroadcastOverview` where there is one, so
only a process that has broadcast nothing computes on connect (every cold
start, every no-provider deployment, **every gated run**). The **path** count
is unchanged at three and `the-aggregate-has-three-producer-paths` still holds
it. **If this epic wants the figure, re-take it with Task 4.8.11's recipe
rather than dividing.**

## Handed here by Story 5.3's close — 2026-10-14: a periodic multi-minute database pass is a cost class §28 has nothing to say about

Epic 5 now runs a **nightly full-universe pass** over `market_bars` — a job in
`backfill.yml` after the fill, computing 60-session return baselines for 516
securities.

**Measured on a developer's store (48.8 M bars), not derived:** **11.78 s warm,
20.67 s cold**, 2,193,087 samples. Per security the read is **538 blocks at ~45
rows a block** — a **well-correlated** heap, which is the bandwidth regime rather
than the 120-IOPS one. The whole universe is **~2,105 MB**.

**Three things for you.**

**1. `PRODUCT_SPEC.md` §28 has nothing to say about a background pass**, and that
silence is now a known gap rather than an assumption. Every target there is about
a reader waiting — a main-thread task, an event reaching application state — and
none of them constrains a job that runs while nobody is looking, on a **Burstable
tier with a CPU-credit model**. Whether that wants a target, or wants saying out
loud that it does not, is yours.

**2. The deployed arm has never been taken, and the local one cannot stand in.**
A laptop NVMe is orders above the tier's provisioned throughput, and
**`HOSTING.md` provisions 120 IOPS rather than the SKU's advertised 640**. The
measurement route exists — `GET /diagnostics/baseline-cost` returns the plan node
type, the block counts and the two-tape row counts from inside Azure — because
**the operator's own laptop cannot reach the database**: outbound 5432 is
refused, which is a precondition `HOSTING.md`'s operator path does not state.

**3. The planner under-estimates this read by 212–223×**, measured on two
independent windows (`rows=114` against 24,142; `rows=105` against 23,400). That
is the misestimate that would flip a per-security index scan into a sequential
scan over 5 GB, and it is the single figure that decides whether the pass is
~3.5 minutes or tens of minutes on the tier. **The plan node type matters more
than the milliseconds.**

## Handed here by Task 5.4.2 — 2026-10-16: your BACKEND condition has FIRED, and here is the price

**The condition, verbatim from Epic 5's `EPIC.md` where it lives:** _the first
computation added to that callback that **derives a figure per security**, rather
than ranking or counting figures the join has already produced._ It had been
evaluated and unfired **three** times — Stories 5.1, 5.2 and 5.3 — each for the
same reason: a ring-buffer push is storage, and both the five-minute return and
the percentile were computed **on demand for the one security on screen**.

**Task 5.4.2 is the change that fires it.** `Unusual activity` on `/` needs the
price percentile for the **501 equities every applied batch**, which is a figure
derived per security inside the socket callback. **Do not look for a shape that
avoids it** — it fires on every shape that puts this figure on the frame,
including the cheap one, and that was evaluated before the work rather than
after.

**The price, measured on the production artefact** — 501 equities inside the
cutoff with a six-bar window each, 490 rankable (Story 5.3's 11-refusal shape),
400 samples after 300 warm-up, three runs:

| arm                                             | p50          | p95      | n   |
| ----------------------------------------------- | ------------ | -------- | --- |
| the new pass                                    | **0.509 ms** | 1.413 ms | 400 |
| breadth + movers, the work already on that path | 0.177 ms     | 0.434 ms | 400 |
| calibrator, in its **own** loop                 | 0.602 ms     | 1.171 ms | 100 |

Runs 2 and 3: `0.493 / 0.176` and `0.474 / 0.171`. So **0.474–0.509 ms p50 a
batch, 946–1,015 ns a security, 2.8× the breadth-plus-movers work the path
already does** — against Task 4.8.11's 1.521 ms p50 reference for the whole
per-batch path. The **nothing-observed floor** — CI, every gated run, the first
five minutes of every deployment — is **0.001 ms p50, 3 ns a security**.

**No `PRODUCT_SPEC.md` §28 clause is breached**: this is not a 50 ms task, and
the screen's own per-batch cost was measured not in breach with a control in
Story 4.8.

**Four caveats, and they are not optional.** (1) **Tight loop** — a gapped Node
sample on that machine inflates and the calibrator **does not divide out**, so
this bounds the _shape_ and is **not** what the computation costs at
production's measured 6.8–16.1 batches a minute. (2) The **calibrator ran in its
own loop**, never inside the measured one, reading 0.572–0.602 ms standing alone
across three runs with **0 samples discarded** — so Task 5.2.5's **7.2×**
in-loop artefact did not recur. (3) Local, one laptop, synthetic entries, and
**no real feed has ever driven this pass**. (4) **The 1.521 ms reference was not
re-taken**, so the new total is unmeasured and is deliberately **not** reported
by subtraction — this repository's own _re-measure rather than subtract_ rule.

**What is owed to you, and the condition for it.** The per-batch total on `/` has
not been re-measured since this landed, and the three products derived from the
pre-repair 3.72 ms figure are still pre-repair. **Condition: the next story that
changes the per-batch path on `/` at all** — it should re-take the whole arm with
a control rather than add another term to an estimate.

**And Story 5.4.5 added a second arm that does NOT fire this condition**, which
is worth recording so nobody re-prices it: out of hours the region reads a
**nightly persisted row** — one map read and ≤10 rows built, **strictly less**
per-batch work than the observed arm it replaces. That is **reasoned rather than
measured**, and is recorded as the weaker claim.

## The re-take you asked for — 2026-10-28, Task 5.6.7

**Your condition fired** — _the next story that changes the per-batch path on
`/` at all_ — and the arm was re-taken rather than estimated from. Task 5.6.7
re-ranks `Unusual activity` by the **composite score** instead of the price
percentile, which puts a second scored factor on that path: the excess move,
which differences the security's five-minute return against its **sector
benchmark's** over the same five minutes.

**Measured on the production artefact** (`apps/backend/dist`), 501 equities
inside the cutoff with a six-bar window each, all 501 scorable, 400 samples
after 300 warm-up, **three runs, arms rotated and interleaved**, load average
read **before** the run at **3.69**:

| arm                                             | run 1    | run 2    | run 3    |
| ----------------------------------------------- | -------- | -------- | -------- |
| the whole unusual pass, p50                     | 0.300 ms | 0.282 ms | 0.309 ms |
| breadth + movers, the work already on that path | 0.166 ms | 0.156 ms | 0.166 ms |
| calibrator, in its **own** loop, p50            | 1.466 ms | 1.497 ms | 1.462 ms |
| per security                                    | 599 ns   | 564 ns   | 616 ns   |

So **0.282–0.309 ms p50 a batch, 564–616 ns a security, 1.8× the
breadth-plus-movers work the path already does.** The **nothing-observed
floor** — CI, every gated run, the first five minutes of every deployment — is
**0.009 ms p50, 19 ns a security**.

**No `PRODUCT_SPEC.md` §28 clause is breached**: this is not a 50 ms task, and
the screen's own per-batch cost was measured not in breach with a control in
Story 4.8.

### The cross-run comparison is a RATIO, and the absolute is not comparable

Task 5.4.2 reported **0.474–0.509 ms and 946–1,015 ns a security at 2.8×**, so
this reads as the pass getting **cheaper while gaining a factor**. **Do not take
that as a measurement.** The two runs used **different calibrators** — 5.4.2's
read 0.572–0.602 ms standing alone and this one reads 1.462–1.497 ms, a 2.5×
difference in the control itself — so the two absolutes are measurements of two
machine states and the difference between them is not attributable to the code.

What **is** comparable is the ratio to breadth-plus-movers, because that arm is
the same code in both: **2.8× → 1.8×**. Even that is reported as a reading
rather than explained: the plausible causes include a different sample shape
(5.4.2 had 490 rankable of 501 against this run's 501) and an instrument
difference, and nothing here separates them. **Re-measure rather than subtract**
applies to this paragraph as much as to any other.

### Four caveats, and they are not optional

1. **Tight loop.** A gapped Node sample on this machine inflates and the
   calibrator **does not divide out** (Task 4.8.11: 2.29× against 4.38× on the
   same bursts). So this bounds the **shape** and is **not** what the
   computation costs at production's measured 6.8–16.1 batches a minute.
2. **The calibrator ran in its own loop**, never inside the measured one —
   Task 5.2.5's **7.2×** in-loop artefact, which cost two complete runs. It
   read 1.462–1.497 ms across three runs with **0 samples discarded**.
3. **Local, one laptop, synthetic entries**, and no real feed has ever driven
   this pass.
4. **The 1.521 ms reference was still not re-taken**, so the new per-batch
   total for `/` remains unmeasured and is deliberately **not** reported by
   subtraction.

### One caveat from Task 5.6.7's own brief is WITHDRAWN

That task was handed the note _the volume factor refuses on every machine that
exists, so a composite measured locally is a two-of-three composite and the
figure is a **lower** bound on the deployed cost._ **That is no longer true and
the reason is structural rather than local.** Since Task 5.6.4
`volumeFactorAnswer()` takes **no argument at all** and returns
`no-distribution` unconditionally — `0015` stores a median and a dispersion
rather than a distribution, so no security has a rankable volume figure
anywhere, including the deployment. The factor costs the same nothing on every
machine, and the figures above are not a lower bound on that account. They
become one the day a nightly pass stores a distribution of a volume rate, which
fires `ANOMALY_BAND_FLOORS`' own trigger 1 in the same commit.

### Your `/` FRONTEND clause was evaluated and did NOT fire — the fifth consecutive non-firing

The clause, verbatim: _the first surface on `/` that renders one element per
tracked security._ `Unusual activity` renders **ten rows**, bounded by
`UNUSUAL_ROWS`, and this task added **one cell per row** — ten band chips, not
516 elements. The region's DOM is the same shape it was; the row went from four
grid items to five.

Measured rather than asserted: `pnpm probe / --all` at four widths, 2026-10-28,
the region is **491 / 491 / 458 / 458 px** and the list **269 px** in every
state, identical to its pre-change figures. Nothing about the node count moved
with the universe.

**The fifth consecutive non-firing is evidence the wording works**, which is
worth saying in its own sentence: a clause that had to be re-read and re-argued
each time would be a clause doing no work. This one has been applied to a
ranked list, a second ranked list, a re-ranked list and now a re-ranked list
with an extra cell, and the answer has been obvious each time.

## Handed here by Story 5.5's close — 2026-10-20: your backend condition did NOT re-fire, and this story does not owe your `/` re-take

**Said explicitly so the next reader does not assume it was skipped.** Story 5.5
added a volume ratio derived **per security** — which looks like the condition
that fired on Task 5.4.2 — and it **does not re-fire it**.

**Why, and the distinction is the one your condition turns on.** The condition is
_the first computation added to that callback that derives a figure per
security_ **over the universe**. Story 5.5's figure is computed on the
**fifth frame type**, `symbolReturn`, for **the one security a client has in
focus** — synchronously, with no `await`, O(clients) rather than O(516). That is
the same shape Stories 5.1, 5.2 and 5.3 were each evaluated against and found
unfired, and it is why the volume sum rides the **existing** pass that already
walks the trailing window rather than adding a second one.

**ADR 0038's frame-grain trigger does not fire either**: no new frame type, no
new arrival, and the baseline is a **cache map read keyed on the session** —
`lastCloses`' shape, which is Story 5.4.5's precedent.

**And Story 5.5 does NOT owe the re-take this file asks for.** That obligation is
_the next story that changes the per-batch path on `/`_, and this story is
**out of scope for `/`** entirely: it touches `Abnormal-move indicators` on
`/securities/:symbol` and renders nothing on the landing page. **The re-take is
still owed by whichever story next touches that path**, with a control, rather
than by adding another term to an estimate.

**One figure worth having when that re-take comes.** Story 5.5 extended
`GET /diagnostics/baseline-cost`, and the extension is **not** cheap: `elapsedMs`
went **59.86 → 922.34** and `sharedReadBlocks` **332 → 562** with
`sharedHitBlocks` **248 → 21**, because the volume sums touch the **heap** where
`tapeCounts` was index-only. It is an operator surface that answers in under a
second and **`check-deployed.mjs` does not call it** — but it is no longer the
cheap read it was, and anything that starts calling it per security at universe
scale should price that first.

## Handed here by Task 5.7.5 — 2026-10-29, at Epic 5's close: Story 5.2's explicit `Owner: Epic 14` line, unpropagated since 2026-10-14

**This is a hand-off that was written down correctly and still did not arrive.**
`planning/epic-05-anomaly-detection/story-02-the-trailing-window-and-the-five-minute-return/STORY.md`,
under _What shipped open, with an owner and a condition_, carries an explicit
**`Owner: Epic 14.`** line dated **2026-10-14**. It reached this file on
**2026-10-29**, fifteen days later, and only because somebody walked the
recipients deliberately. **It is the worst miss in Task 5.7.5's set precisely
because it is the easiest shape to find** — an `Owner:` line in a `STORY.md`,
which is the first thing the prescribed grep returns.

**The finding, verbatim from that file.** _"Arm 2's calibrator inflation is
non-monotonic in the gap (2.75–3.26× at 8,824 ms against 18.0–19.4× at
3,727 ms) and gap and order were confounded, because the arms always ran
midday-then-close. Not resolved, because the arm is 100% discarded either way."_

**Read the two numbers the right way round.** The **longer** gap inflated
**less** — 2.75–3.26× at 8,824 ms — and the **shorter** gap inflated **more**,
18.0–19.4× at 3,727 ms. That is the opposite of what a gap-driven effect
predicts, and it is a factor of roughly six apart. And the confound is stated
rather than suspected: the arms **always ran midday-then-close**, so _gap_ and
_order_ never varied independently and nothing in that run can separate them.
The arm produced no usable absolute by its own control, which is why Story 5.2
recorded it rather than chasing it.

**Why it matters beyond one discarded arm, which is the part this epic is the
only possible owner of.** `CLAUDE.md` cites a **2.29×-against-4.38×** pair as
its authority for the claim that _a gapped Node sample's calibrator does not
divide out_ — a claim that governs every per-batch backend figure in this
repository, because it is why they are all labelled **tight-loop upper bounds**
rather than measurements of the production cadence. **That pair came from an
instrument which has since been deleted**, and `CLAUDE.md` already records that
whether part of its 2.29× was the in-loop calibrator artefact Task 5.2.5 found
**cannot be settled by reading**. So the standing authority for a
repository-wide caveat rests on a figure nobody can re-examine.

**Story 5.2's non-monotonicity is independent evidence bearing on the same
question**, taken with a calibrator in its own loop rather than in-loop: if
inflation is not monotonic in the gap, then the gap is not the whole mechanism,
and the deleted instrument's 2.29× may have been measuring something else as
well. **The conclusion CLAUDE.md draws is unaffected and if anything stronger**
— Task 5.2.5 saw a calibrator at 2.75–3.26× beside one at 18.0–19.4× in the
same run and discarded **100%** of its samples — **but the mechanism may be
misattributed**, and nobody who copies the calibrator shape afterwards will
know that from the figure alone.

**What this epic owes it.** Re-take the arm with **gap and order crossed** —
close-then-midday as well as midday-then-close — and with the calibrator in its
own loop, which is the only configuration this repository now trusts. That is
the one experiment that can say whether the inflation tracks the gap, the time
of day, the arm's position in the run, or the instrument. **If it tracks
anything but the gap, the caveat on every tight-loop figure in Epics 4 and 5
needs rewording rather than merely repeating** — and this epic is the only one
that will ever be in a position to do it.

## Handed here by Story 6.1's close — 2026-10-30: the topology's 60 FPS figures are local and small-scale, and the instrument that took them is yours to reuse

Story 6.1 built and measured the market-topology renderer: a hand-rolled
Canvas2D module, chosen over Sigma.js/WebGL because the two were
indistinguishable on frame rate and the library cost 334× the gzipped bytes
for a worse picture ([ADR 0048](../epic-06-market-topology/EPIC.md)). Every
frame-rate figure in that decision — zero `longtask` entries, zero gaps over
50 ms, rAF gap p50 16.7 ms — was taken on **one development machine**, against
the **real** tracked universe (518 nodes / 514 edges, not §28's 500/5,000 nor
your own 5,000/25,000 synthetic target), on the built Storybook, **with no
route and no deployed measurement at all**.

**So the shipped renderer's standing against your two §28 lines —
500 nodes / 5,000 edges at 60 FPS, and your own 5,000 / 25,000 at >45 FPS — is
unmeasured.** This story's own Gate 1 settled that the real-universe
measurement was never meant to answer that question; it priced two candidates
against each other at the size this product actually draws today. `docs/GAPS.
md` carries the full entry (_"The topology's 60 FPS and no-task-over-50ms
figures are local, one laptop, and not §28's scale"_), owned by you,
condition: the first synthetic-mode measurement at scale.

**The instrument is built to be reused rather than rebuilt.**
`scripts/topology-instrument.mjs` takes a renderer candidate list and a
universe as separate inputs — deliberately, because Story 6.1 drove two
candidates over one universe and your synthetic mode is the same shape with
one candidate (the shipped renderer) over a different universe. Three things
it already gets right that a new instrument would have to rediscover: the
frame-rate plant lives **inside the render loop** rather than watching the
DOM, because a canvas mutates none and a working graph reads identical to a
dead one on any DOM-based channel; `assertStorybookBuild`
(`scripts/overview-instrument.mjs`) proves the Storybook being driven is the
**built** artefact rather than a dev server serving unminified modules, with
its own negative proof in `scripts/prove-instrument.mjs`; and every figure
records which GPU string drew it, because headless Chromium on this machine
renders WebGL through SwiftShader — a software rasteriser — while a headed run
reaches the real one, and a figure taken headless prices a GPU library against
a CPU without saying so.

**What you will need to build that this story did not**: a synthetic
5,000-node / 25,000-edge universe generator feeding `buildTopologyGraph`'s
same shape (`packages/shared/src/topology-fixture.ts` is the precedent for a
generated-shape fixture, though it is sized for 516 and would need a scale
parameter), and — since this renderer draws through one shared layout — a
layout computed over that synthetic universe will have eleven real sectors
holding ~455 members each rather than 21–83, so `TOPOLOGY_CLUSTER_DENSITY`'s
own ink-percentage argument (currently 2.87–4.3% depending on which model
measures it — `docs/GAPS.md`'s label-collision entry has the discrepancy) is
untested at this scale and may need its own re-derivation before a frame-rate
figure means anything.

## Amended 2026-11-12 by Task 6.9.1, at Epic 6's own close — the universe count is stale, and the "unmeasured against your two §28 lines" claim is now half-true rather than wholly true

**The node/edge count above is dated and the epic has moved twice since.**
`518 nodes / 514 edges` was the universe as it stood before Task 2.3.9
untracked `PSKY`/`WBD` (516 securities, 2026-10-12) and before Story 6.5
shipped `return_correlation` edges (2026-11-07). **The real shipped graph is
516 nodes and ~2,372 edges** — 512 membership edges plus roughly 1,853
correlation edges on the deployed store's own first scored session — not the
514-edge figure quoted above, which predates correlation edges entirely.

**And the standing claim — "the shipped renderer's standing against your two
§28 lines is unmeasured" — is no longer true of the FIRST line.** Story 6.7
built the `--live` arm this hand-off anticipated (`scripts/
topology-instrument.mjs`, route-level, driving the real `/` route rather than
Storybook) and ran it against the real, full 516-node/~2,372-edge graph with
continuous pan and zoom concurrent with real socket bursts: **16.7 ms median
frame time — the 60 FPS line exactly — on every arm of every run**, both the
software-rendered regression floor and a real Apple M3 GPU (clean across the
great majority of frames on three independent runs, with isolated,
non-reproducible single-frame anomalies recorded honestly rather than
smoothed away; `docs/GAPS.md` carries the real-GPU contention caveat this
hand-off's own machine is subject to). **This is a real-scale measurement of
§28's first line (500 nodes / 5,000 edges) at the size this product actually
runs today — not your own 5,000/25,000 synthetic target**, which remains
exactly as unmeasured and exactly as yours as this hand-off originally said.
The condition for your own work is unchanged: **the first synthetic-mode
measurement at scale.**

**One more fact worth carrying into that measurement, from Story 6.8**: the
sector/band filter shipped as a **hide**, not a re-layout — `ADR 0048`'s
Decision 3 (closed-form, weight-blind layout) was extended by this same task
to also be **filter-blind**, so a filtered view costs the renderer nothing
beyond skipping already-laid-out nodes; your synthetic-mode instrument does
not need a filtered arm to answer §28's question, because filtering changes
what is drawn, never what is computed to lay it out.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2), this epic's FIRST Epic-7 hand-off: an unmeasured §28 breach candidate inside a request a reader is watching, and the volume distribution re-owned to you with two travelling constraints

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** Two items, both of them Epic 7's and neither
of them previously recorded on this file.

### 1. The correlation tool's two database reads have never been timed, on any machine

`calculate_rolling_correlation` is the **only** tool in the six-step
`Investigate` pipeline that touches PostgreSQL: **two per-security window reads**
(the subject and `SPY`) through `readWindowCloses` — the same read the nightly
baseline pass issues 516 times, and whose own docblock records that it was
budgeted **for a GitHub runner, not for a 0.25 vCPU container**.

**No machine anyone has run this epic against has had a database reachable, so
the sixth step has never completed anywhere.** Every published figure in
`PRODUCT_SPEC.md` §28's investigation amendment is therefore a **five**-step
figure, stated as such.

**What makes it a breach candidate rather than a worry.** §28's own target is
<500 ms to visible feedback, which the client-seeded first paint settles at
**13.5 ms** whatever the tools do — so the risk is not the target as worded. It
is the **two unmeasured reads landing on the tier `HOSTING.md` describes at 10
MiB/s of disk, inside a request a reader is watching**, where the laptop figure
for one such read is 11.78 s warm / 20.67 s cold **for the whole universe**
(Story 5.3) and the per-security share of that has never been isolated. One
press issues two of them, on demand. `docs/GAPS.md` carries the entry with its
own re-measure; it is here because this epic owns §28.

**It is cheap to take and the wire already carries the answer**: that step's own
`durationMs` is on `TOOL_CALL_COMPLETED` and drawn in the checklist's duration
column, so a populated local store plus one press is the whole instrument.
Want n ≥ 20 and the cold/warm distinction stated, because the first read after a
deploy pays for a cold heap. **A deployed arm is the one that matters** and it
needs a deployed backend and a press.

**Beside it, a related absence with no figure at all**: Story 7.4's highlight
and filter paths added per-live-batch work to `/`'s topology region — the one
region in this product with a published 60 FPS / 16.7 ms median figure (Story
6.7) — and **no performance figure exists anywhere in that story**. Both new
walks are gated on a command being in force and cost exactly zero otherwise,
which is why it is a gap rather than a defect. The instrument is
`scripts/topology-instrument.mjs`' `--live` arm with a command applied.

### 2. The volume distribution is re-owned to this epic, and TWO constraints travel with it

**This is a re-owning rather than a new scope item, and the history matters
because the expensive part is not the code.** Epic 5's close added "store a
volume distribution" to **Epic 7's** scope by name, with two non-optional
travelling constraints. No story in Epic 7's seven-story decomposition ever
built it, and Epic 7's own `EPIC.md` separately says the volume tool "ships as a
structural refusal … until a later nightly pass stores one" — so the item was
assigned and contradicted in the same file. Epic 7's own Gate 1 (2026-12-05)
re-owned it rather than declaring it withdrawn (which would lose the
expensive-to-rediscover part) or holding that epic open for it.

**Why here and not Epic 9, which was the other candidate.** Epic 9's own scope
section is SEC EDGAR, CIK mapping, filing retrieval, metadata, timelines, a
viewer and filing evidence — **there is no nightly derived-aggregate pass in it
at all**, so "Epic 9's nightly passes" describes a capability that epic does not
have. This epic has no such pass built either, but it already carries the
**cost class** such a pass belongs to — _a periodic multi-minute database
pass is a cost class §28 has nothing to say about_ (Story 5.3's close) — and
every per-batch backend figure in the repository, so a nightly derived
aggregate is this epic's own subject to validate rather than a foreign
capability it would need to invent. And the real blocker is a **sampling**
one rather than an implementation one — see below — which is this epic's own
subject too, validating behaviour beyond the deliberately constrained
universe.

**What the product state is today.** `0015_volume_baselines.sql` stores a
**median and a dispersion, not a distribution**, so there is no history of that
quantity to rank a multiple against **for any security, anywhere**.
`calculate_volume_ratio` consequently answers a structured `refused` outcome
with the reason `no-distribution` on every store that exists, for every security,
at every instant — a **permanent structural refusal rather than a coverage gap**.
`PRODUCT_SPEC.md` §17 carries that as a dated note.

**And the blocker is arithmetic, not effort.** On the best case in the universe
(`NVDA`) a same-tape bucket holds **80 samples** at **10.65% relative standard
error** against a 5% target, and needs **132 sessions**; on the better tape at
full depth **38,448 of 40,248 buckets still refuse (95.5%)** and 173 of 516
securities have **no** drawable bucket. So most of the time-of-day space is not
measurable from any store that exists today, and the question _how much history
does a drawable distribution need_ is a scale question before it is a schema one.

**Constraint 1 — `ANOMALY_BAND_FLOORS` must move in the SAME COMMIT.** The band
floors are `elevated: 32, high: 63, extreme: 73`
(`packages/shared/src/composite-score.ts`), and **every quantile behind those
three numbers was measured on a two-factor, max-75 distribution** of 34,318
scores. A third contributing factor changes the distribution those floors
describe, so shipping a distribution store without moving them leaves every
band word on two screens (`/`'s `Unusual activity` heading and the security
page's own chip) describing a population that no longer exists — silently, with
every individual figure still correct. **Not a follow-up task: the same commit.**

**Constraint 2 — the selecting inequality must be RE-DERIVED, not re-applied.**
The floors were not chosen; they were **selected** by the inequality
`elevated ≤ 40 < high`, on the reasoning that a one-factor score caps at 40 and
**less evidence must mean less claim** — which is what rejected p75 = 49, a value
that would have made every reduced-factor score `normal` for ever. That
inequality is a function of **the maximum a reduced-factor score can reach**, and
a third factor changes that maximum: with three factors contributing, the caps
are different numbers and `40` is not one of them. So the constraint is to
**re-run the derivation** with the new arity's own caps and record the new
inequality beside the new floors — **re-applying `elevated ≤ 40 < high` to a
three-factor distribution would be this repository's own _measure rather than
cite_ rule broken on the one figure it was written for.**

---

## Handed here by Story 8.6's close — 2026-12-28 (Task 8.6.5): your backend clause evaluated in writing, and it did NOT fire

**The evaluation is owed whether or not the verdict is interesting**, which is
this epic's own established practice, so it is written down rather than left to
inference. Story 8.6 added a seventh analytical tool and a new lazy accessor on
the one retained overview pass.

**Half 1 — the cadence. Unfired, and unchanged.** `apps/backend/src/alpaca-stream.ts`'s
`subscribe` action still carries `bars:` and `updatedBars:` and nothing else;
this story touched no stream file at all.

**Half 2 — the producer paths. Unfired, and the mechanism is what says so.**
`overviewPassOf` gained one delegating accessor and `index.ts` gained one
injected argument; **no new call site of `buildMarketOverview` or
`overviewMessage` exists**, and `pnpm invariants`'
`the-aggregate-has-three-producer-paths` and
`one-producer-of-the-overview-aggregate` both hold. The tool **reads** the pass
rather than producing one, which is the whole of Story 8.6's Gate-1 decision 2:
zero `market_bars` reads, no second join, no second `asOf`, no second
eligibility predicate, no migration.

**And the cost is a measured comparison rather than an assumed zero** — AC 6b,
taken twice on an all-observed 516-security input against the built artefact,
interleaved one arm per iteration, calibrator in its own loop:

```
perBatchWith     n=400  p50 0.113 ms  p95 0.126  min 0.106  max 0.199
perBatchWithout  n=400  p50 0.113 ms  p95 0.124  min 0.107  max 0.182
   (run 2: 0.107 / 0.107 at p50, calibrator 1.246 → 1.241 ms)
```

`with` is the shipped `overviewPassOf(inputs, industryBreadth)`; `without` is
that function's body with Task 8.6.1's two added lines removed — a
**reconstruction**, because nothing in this tree builds the old shape any more,
and it is labelled as one. **The two arms agree to the instrument's own
resolution at the median in both runs.** What the accessor costs per applied
batch is one `Map` allocation and one closure property that nothing invokes.

**The invocation, which is a PRESS cost rather than a per-batch one**:
`industryBreadthOf` first call **p50 0.008 ms** (n = 400), memoised second call
**p50 0.000 ms**. Every absolute above is a **Node tight-loop upper bound** and
carries that caveat, never the browser ×1.00 one.

**What this hand-off does NOT discharge.** Nothing here re-takes the
`/securities` cold-load breach or the `/` per-batch figure, both of which are
still yours and still pre-repair where this file says so.
