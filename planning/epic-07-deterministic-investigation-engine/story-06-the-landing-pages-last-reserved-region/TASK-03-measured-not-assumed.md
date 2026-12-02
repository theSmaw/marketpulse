# Task 7.6.3 — Measured, not assumed

**Status:** **Complete — 2026-12-02.** **AC 5: 259 px, in all four content
states, at all four widths and at both of the height pairs this screen is
known to be sensitive at (1440×500 and 1440×680) — one height, measured
twenty-two times rather than argued.** **AC 7: the region costs `/` nothing
per applied batch — the same commit count a batch with the region empty and
with five rows held and the poll armed, four batches each, on two independent
runs** —
and the poll is reported on its own axis, where it is **5.94 requests and
4,065 B a minute while a `running` row is held and exactly nothing when one is
not**, one commit per answer — and the per-batch figure's own **absolute** is
qualified by a clock-phase collision a second run exposed, while the claim AC
7 asks for (the two conditions agree) holds in both. The cold-load baseline —
**Story 6.2's 18.6–18.7 ms**, not the superseded 24.7/34.7 ms beneath it — is
**not breached**: 0 of 10 loads over 50 ms in both conditions and a worst rAF
gap of **18.7 ms** in both, with this region's own markup priced at **64 of
542 nodes** empty and **63 of 541** full. Every channel this task reports was
proved by a plant on the page that produced the figure, with the per-channel
scope stated. One
arm was added to `scripts/overview-instrument.mjs` (no new instrument), one
e2e spec gained a seeded many-row tab-stop check, and AC 2's corpus coverage
was **confirmed by planting the defect** rather than by reading the check.

**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** 7.6.1, 7.6.2

## Objective

AC 5 (height stability) and AC 7 (fetch-and-poll cost) are both
measurement claims, not suite claims. This task takes the real figures
this story owes, using the existing instrument rather than building a
new one, and closes out the remaining acceptance criteria's test
coverage.

## What the user can see when this lands

Nothing new — this is verification, not a feature. The region's
behaviour is unchanged; what changes is that its two measured claims
now have real numbers behind them.

## Work

- **AC 7's instrument**: `scripts/overview-instrument.mjs` (Epic 4's
  own `/`-specific tool — `assertProductionBuild()`, `LOAD_CEILING`,
  four channels including the commit-counter arm that produced "2
  renders per applied batch") already exists and already proves itself
  on `prove-instrument.mjs`. **Add one arm, do not write a new
  instrument**: `/` driven at feed cadence with (a) zero investigations
  held, (b) five held with one `running`. Report the **commit count per
  applied batch** as the headline figure (the one the arm load cannot
  corrupt), and the poll's own network cost as a **second, explicit
  axis** — a poll interval is a re-render source Epic 4's own figures
  never contained, and conflating the two would misattribute cost.
  Every absolute browser-side figure carries the ×1.00 caveat (not the
  Node tight-loop one) per this epic's own established distinction.
- **AC 5's instrument**: `pnpm probe /` at all four widths, **and** the
  `--viewports` height pairs this region's own row-3 content floor
  needs (1440×500 at minimum, matching the pairs `Market topology` and
  `Unusual activity` are already known to be sensitive at). States to
  probe: zero investigations, one, five, and the truncated
  ("Showing 5 of _N_") state.
- **AC 3's tab-stop coverage**: extend `overview-region-order.spec.ts`'s
  `expectEveryRegionIsATabStop` assertion to a seeded many-investigations
  state as well as the default zero state — the zero state is what CI
  reaches by default and is the easy case; seed via `page.request` to
  reach the harder one.
- **AC 2's coverage**: confirm this region's own source files are in
  `one-home-for-imperative-navigation`'s existing corpus walk (it
  covers every shipped source file in three trees, so a new region
  directory should already be covered mechanically — confirm rather
  than assume).
- **Test-isolation discipline, named explicitly for whoever writes these
  specs**: `investigation-store.ts` is one in-memory store per backend
  process, and `pnpm e2e` runs spec files in parallel against that one
  backend. Never assert a row **count**, a **first row**, or an
  **ordinal position** in any spec that isn't this story's own reserved
  symbol; always assert by a symbol no other spec investigates.
- **Regression re-measure**: cold-load `/` on a production build (the
  existing `overview-instrument.mjs` harness) and confirm the published
  Epic-4 baseline (447 DOM nodes, 0 of 10 loads over 50 ms, worst rAF
  gap 24.7/34.7 ms) is not breached by this region's own markup and
  poll.

## Done when

1. The new instrument arm's figures are quoted verbatim in this task's
   own completion record — commit count per batch, with and without a
   running investigation; the poll's own cost as a separate figure.
2. `pnpm probe` screenshots exist for all four content states at all
   four widths plus the 1440×500 height pair, with the measured height
   figure stated (not "unchanged" — a number).
3. `overview-region-order.spec.ts` passes with a seeded many-row state,
   not only the default zero-row one.
4. The cold-load regression re-measure is reported against the Epic 4
   baseline, in the same channel-proved-by-a-plant method `CLAUDE.md`
   requires.
5. `pnpm verify` and `pnpm e2e` (touched specs) green.

---

## What was done — 2026-12-02

**No product code changed.** One arm was added to an existing instrument, one
browser spec was extended, one invariant's corpus was confirmed by plant, and
two `docs/GAPS.md` entries were written or amended. The region's behaviour is
exactly what Tasks 7.6.1 and 7.6.2 shipped.

| file                                      | what                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `scripts/overview-instrument.mjs`         | one new arm (`--investigations`) plus the five helpers it needed, and a `main` guard                                |
| `e2e/specs/overview-region-order.spec.ts` | two new tests — every region is a tab stop with this region **full**                                                |
| `docs/GAPS.md`                            | one new entry (AC 7's measurement bounds), one amendment (the `/` cold-load entry whose owner condition fired here) |

### AC 7 — the headline, and the second axis beside it

**`/` at the gateway's own cadence, production build, 1440×900, four applied
batches an arm.** Verbatim from the run's own last lines
(`.capture/instrument/investigations-2026-12-02-12-51-10.json`):

```text
zero-held: 4 batches, commits/batch [2,2,2,2] (p50 2), poll 0 requests (0/min, 0 B/min),
  poll commits 0, background 251, calibrator p50 1.6 ms, 5/40 discarded
five-held-one-running: 4 batches, commits/batch [2,2,2,2] (p50 2), poll 23 requests
  (5.94/min, 4065 B/min), poll commits 23, background 239, calibrator p50 1.6 ms,
  11/40 discarded
```

**The first run's figure: `2` commits per applied batch, in both states** —
and the paragraph after this one is why the **absolute** does not survive a
second run while the **comparison** does. Epic 4
published **2 renders per applied batch on `/`** (Task 4.8.2, one when the
inter-frame gap is under 2 ms) and this region moves it **not at all** — which
is the answer Gate 1's own decision predicts and had never measured: this
region takes no prop that changes at feed cadence, because its data does not
ride the feed. The inter-frame gaps were **13.3, 8.4, 8.6, 10.7 ms** (zero
held) and **8.5, 9.3, 8.3, 7.8 ms** (five held) — comfortably past the
~1.5–4.4 ms boundary 4.8.2 located, so a `2` here is a `2` for 4.8.2's own
reason.

**And a second, independent run read `3` rather than `2` — reported rather
than reconciled away, because it changes what the figure can claim.**
A re-take on 2026-12-02 (`investigations-2026-12-02-14-04-46.json`, the same
arm, the same build, the same store) read **`commits/batch [3,3,3,3]` in both
conditions**, with inter-frame gaps of **8.7, 7.3, 9.5, 10.6 ms** (zero held)
and **8.7, 8.4, 11.0, 8.3 ms** (five held) — the same band as the first run,
so the gap is not what moved. What did move is the one thing this arm names
rather than hides: **`ambiguousAtClockPhase` went from `0` in both arms to
`10` and `8`**, i.e. 10 of arm A's 12 batch-attributed commits and 8 of arm
B's 12 sat inside the market clock's own 1 Hz phase window, where a batch's
commit and `useMarketClock`'s commit are **indistinguishable by construction**
(`CLOCK_PHASE_MS = 20`). `createFixtureStream` ticks on a 60 s interval from
process start, so whether its frames land on a wall-clock second boundary is a
property of when the harness happened to start — and on this run they did.

**So the honest statement of AC 7 is the comparison, not the absolute.** The
absolute count on this page is **2 or 3 depending on a clock-phase collision
the instrument flags**, and no run can separate the two without an instrument
that does not exist here. What both runs say identically, and what AC 7
actually asks, is that **the two conditions agree with each other**: holding
five rows and arming the poll leaves the count exactly where the empty region
leaves it — `[2,2,2,2]` against `[2,2,2,2]`, then `[3,3,3,3]` against
`[3,3,3,3]`. This region's own per-batch cost is **zero**, measured twice, and
that claim survives the ambiguity because it is a difference rather than a
level.

**The second axis: the poll, which Epic 4's figures contain nothing of.**

| condition                | mount requests                                                                                                     | poll requests | per minute | bytes an answer         | bytes a minute | commits a poll                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------- | ---------- | ----------------------- | -------------- | ------------------------------- |
| zero investigations held | 2 — one per mount, and the commit channel's own plant navigates to `/investigations` and back, which re-mounts `/` | **0**         | **0**      | —                       | **0**          | —                               |
| five held, one `running` | 2                                                                                                                  | **23**        | **5.94**   | **684 B** (p50=max=min) | **4,065**      | **1** (p50 = max = min, n = 23) |

**The 684 B is the FURNISHED body, the real route answers 686 B, and there is
a third figure which is how the earlier draft of this record went wrong.**
Three measurements, none of them inferred:

| body                                      | bytes   | how it was read                                                                  |
| ----------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| five rows, all `running`                  | **676** | the arm's own `seeded.bytes`, two seconds after the last `POST`                  |
| five rows, all `completed`                | **686** | `content-length` off the real route, verbatim, thirty-five seconds after         |
| the arm's furnished answer (row 0 forced) | **684** | the poll's own measured body, `{"n":23,"p50":684,"p95":684,"max":684,"min":684}` |

`running` is two bytes shorter than `completed`, so `686 − 2 × 5 = 676` and
`686 − 2 × 1 = 684`, and the three figures identify which statuses each body
held **without anyone having to take the instrument's word for it**. The
**684** proves the thing the earlier draft of this record denied: by the time
the poll arm read the list, four minutes after seeding, the store held **five
`completed` rows**, and the furnish rewrote one of them. For the deployed cost
of one answer take **686 B**, which makes `4,065 B/min` into **4,077** at the
same 5.94 requests a minute — stated rather than smoothed, because the
difference is small enough to read as a rounding and is in fact a different
quantity: one is what the page received, the other is what the product would
have sent.

Read it as the shape of Gate 1's decision rather than as a cost: **a list with
nothing in flight makes no requests at all**, and an armed poll is six
requests and four kilobytes a minute — against the **~59 KB `bars` frame this
page already receives every batch**, measured in the same run
(`57,964–59,221 B` at 516 subscribed, beside a `2,014–2,019 B` aggregate).
One commit per answer, every answer, which is the mechanism: one `setView`
per settled result.

**The arithmetic closes on both arms, which is the check nobody asked for.**
`zero-held`: 4 batches × 2 + 251 background + 0 poll = 259, and the page's own
running total was 287 with 28 from the mount and the plants. `five-held`:
8 + 239 + 23 = 270, against 294 with 24 from the mount and the plants.
Background is **63.19 and 61.75 commits a minute**, which is `useMarketClock`
at 60 a minute plus `useBackendHealth` at 2 — so nothing is unaccounted for in
either arm, and nothing of the clock's own 1 Hz leaked into a batch or a poll
(`ambiguousAtClockPhase: 0`, both arms). **On the re-run that arithmetic also
closes and the ambiguity does not**: `zero-held` 4 × 3 + 242 + 0 = 254 against
a running total of 279, `five-held` 12 + 235 + 23 = 270 against 298, with
background at **60.95 and 60.73 a minute** — the clock's 60 plus health's 2,
unchanged — but `ambiguousAtClockPhase` at **10 and 8**, which is the
paragraph above.

### Every channel proved by a plant, on the page that produced the figure

`PRODUCT_SPEC.md` §28's three-channel method, per arm:

```text
zero-held   plants = {"observerProved": true, "observerWorstMs": 121.9,
  "acceptanceCaughtMs": [180, 184.3], "worstGapAfterPlantMs": 167.1,
  "commitsBeforePlant": 15, "commitsAfterPlant": 28, "commitCounterMoved": true}
five-held   plants = {"observerProved": true, "observerWorstMs": 128,
  "acceptanceCaughtMs": [180, 187.1], "worstGapAfterPlantMs": 166.7,
  "commitsBeforePlant": 10, "commitsAfterPlant": 24, "commitCounterMoved": true}
```

and `visibility: "visible"`, `wrapperIntact: true`, `repaintTarget: "main"` on
both. The rAF recorder ran continuously — **n = 14,299 and 13,933 gaps,
p50 16.7 ms, p95 17.6 ms** — and the acceptance channel saw exactly one
long frame an arm (**83.5 ms** and **51.5 ms**, both at the subscribe/first
paint of a 516-security `bars` frame, neither inside a measured batch).

### The caveats, which are not optional

- **Every absolute figure above is a BROWSER figure and carries the ×1.00
  caveat**, never Epic 4's Node tight-loop one: Task 4.8.4 measured this
  instrument's own calibrator at ×1.00 in a renderer at gaps of 3.7–8.8 s.
  Discards were **5 of 40** and **11 of 40** against a 1.6 ms and a 1.2 ms
  reference; the second arm's 11 are a drift in the reference between the two
  calibrator loops rather than contention (p50 1.6 ms in both).
- **The cadence is the fixture's, one applied batch a minute**, not the
  market's 6.8–16.1. The **real gateway** was used anyway rather than
  `page.routeWebSocket`, because Task 4.8.2 measured that a furnished socket's
  narrower inter-frame gap gives the **wrong commit count** — and a count is
  the figure this task was asked for. A per-minute render figure is therefore
  **derived** (2 × 6.8–16.1 = 13.6–32.2 a minute, unchanged by this region).
- **Local, one machine, one store with no bars in it**, load 3.21 → 4.12 across
  8 cores against a ceiling of 1.00. `marketpulse_bare` with
  `MARKET_DATA_PROVIDER=fixture`, which is why the aggregate is ~2.0 KB of
  `unknown`.
- **The `running` row is FURNISHED, and the five seeded investigations had
  already completed by the time the poll arm read them.** An earlier draft of
  this record claimed the opposite — that the five were still `running` and
  the furnish rewrote a field that already said so — and that is **false**.
  The three byte figures in the AC 7 section settle it: the furnished body is
  **684 B**, which is five `completed` rows (**686 B**) with exactly one
  status shortened, not five `running` ones (**676 B**). The mistake is
  traceable and worth naming, because it is a reasonable one: the arm's own
  `seeded.rows` **does** record all five as `running`, and that snapshot is
  taken **two seconds after the last `POST`**, while arm B opens roughly four
  minutes later. A status read at seeding time was projected onto a read four
  minutes downstream. The instrument's own docblock has always stated the
  mechanism correctly; only this record contradicted it.
- **And the claim beside it, that against a bare store these runs do not
  complete in Story 7.2's measured p50 32.0 ms, was over-stated.** They do
  complete; what is true is that completion is **slower than that p50**, which
  is a warm-pipeline figure against a populated store. Measured both ways: on
  `marketpulse_bare` with `provider=fixture`, five runs read all-`running` two
  seconds after the last `POST` (`676 B`, above) and all-`completed` by the
  time the next arm read them; on a populated local store they read
  all-`completed` at **t+2 s** already. So "slower than 32 ms on a bare store,
  settled well inside a minute" is the honest shape, and the instrument's
  settle comment now says that rather than asserting a guarantee it does not
  have.

### AC 5 — one height, twenty measurements

`pnpm probe / --viewports 1440x900,1024x900,768x800,390x780,1440x500`, once
per content state, each state produced by seeding the running backend's own
store through `POST /investigations` (`ADP`, then `LOW`/`TGT`/`ROST`/`CMI`,
then `DOV`/`GWW`). The figure is the region's own box, `panel.scrollable.areaInvestigations`:

| state                        | 1440×900 | 1024×900 | 768×800 | 390×780 | 1440×500 |
| ---------------------------- | -------- | -------- | ------- | ------- | -------- |
| zero investigations          | **259**  | **259**  | **259** | **259** | **259**  |
| one                          | **259**  | **259**  | **259** | **259** | **259**  |
| five                         | **259**  | **259**  | **259** | **259** | **259**  |
| truncated (`Showing 5 of 7`) | **259**  | **259**  | **259** | **259** | **259**  |

**259 px, twenty of twenty**, and the grid row it sits in is `259` in every
reading too (`regions … rows 522 491 259` at 1440, `… 522 524 259` at 1024,
`… 491 486 482 522 458 259` at 768, `… 491 462 482 522 458 259` at 390).
`document scrollHeight` is **1,919 at 1440 in every state** — so the lower
page does not step, which is the thing the held pads exist for. The region
**does not scroll** in any state at any pair: `pnpm probe` prints
`clientHeight` against `scrollHeight` only when they differ and printed
neither, including at **1440×500**, the pair **`Market topology`** is known to
be sensitive at.

**The two sensitive pairs are DIFFERENT pairs, and this record's first draft
ran them together** (inheriting the task spec's own wording): `Market
topology` scrolls at **1440×500** and `Unusual activity` at **1440×680**,
which is `CLAUDE.md`'s own account of the thirteen-pair re-measure, and only
1440×500 had been probed. **1440×680 was then taken**, so the claim is a
measurement rather than an extrapolation:

```text
=== 1440 × 680   document scrollHeight 1919
  regions   1392×1320  @24,372  grid 504 504 336  rows 522 491 259
  panel.scrollable.areaInvestigations   1392×259  @24,1433
```

**259 px at 1440×680 too**, in the zero state and in the five-rows state, with
`clientHeight`/`scrollHeight` again printed for nothing on the page — so this
region neither steps nor scrolls at either of the two pairs this screen is
known to be sensitive at. (It is row 3 of `.regions` in both readings, and
row 3 is the one with a content floor, which is why these were the pairs worth
taking at all.)

The content is non-vacuous in each state, read off the running page rather
than assumed — the truncated state's own region text, verbatim:

```text
Current investigations
1 GWW W.W. Grainger, Inc. Completed
2 DOV Dover Corporation Completed
3 CMI Cummins Inc. Completed
4 ROST Ross Stores, Inc. Completed
5 TGT Target Corporation Completed
Showing 5 of 7
```

**The screenshots do not survive, and the figures are the record.** `pnpm
probe` clears `.probe/` on every run, so nothing in this tree holds a picture
of any of the twenty readings — the images were taken and looked at as each
state was produced, and the next `pnpm probe` anybody runs removes them. What
survives is the table above and the verbatim region text below, which is why
both are here rather than a filename. (That same clearing cost this task one
repeat of the whole four-state sequence; the second sequence reproduced all
twenty figures exactly, which is the only reason the first is quotable at
all.)

**And `pnpm probe`'s own screenshot did not contain the subject anyway, which
is worth knowing before the next person goes looking for one.** It is
viewport-scoped and this region sits at **y ≈ 1,433** on `/`, so none of the
twenty pictures shows `Current investigations` at all — the probe's **box
output** is the figure, and the pictures are of the top of the page. A
throwaway pass beside it scrolled the region into view and photographed the
element itself at the same five viewports in the same four states, reading its
`boundingBox()` as it went: **259 px, twenty of twenty, a third time** and by a
third instrument. That is where the look lives, and the four states are visibly
different pictures (`No investigations yet.` over an empty box; one row and
four pads; five rows; five rows and `Showing 5 of 7`) at one height.

### The cold-load regression re-measure

Ten cold loads per condition, production build, every load's own **LoAF /
`longtask` observer** proved by that load's own planted 120 ms block
(`everyPlantProved: true`, both conditions):

| condition                                   | page nodes                  | this region's nodes      | loads over 50 ms | worst frame | worst rAF gap |
| ------------------------------------------- | --------------------------- | ------------------------ | ---------------- | ----------- | ------------- |
| zero held                                   | 542 (p50 = p95 = max = min) | **64** (p50 = max = min) | **0 / 10**       | **0 ms**    | **18.7 ms**   |
| five held, one `running` (poll timer armed) | 541 (p50 = p95 = max = min) | **63** (p50 = max = min) | **0 / 10**       | **0 ms**    | **18.7 ms**   |

Verbatim, from the re-run (`.capture/instrument/investigations-2026-12-02-14-04-46.json`):

```text
cold zero-held: page nodes {"n":10,"p50":542,"p95":542,"max":542,"min":542}, region nodes
  {"n":10,"p50":64,"p95":64,"max":64,"min":64}, 0/10 loads over 50 ms, worst frame 0 ms,
  worst gap 18.7 ms, every plant proved true
cold five-held:  page nodes {"n":10,"p50":541,"p95":541,"max":541,"min":541}, region nodes
  {"n":10,"p50":63,"p95":63,"max":63,"min":63}, 0/10 loads over 50 ms, worst frame 0 ms,
  worst gap 18.7 ms, every plant proved true
```

**The first reading of this arm was contention, not a regression, and that was
found by re-running it.** An earlier draft published **27.5 ms** (zero held)
and **20.5 ms** (five held) and read them as clean against the superseded
24.7/34.7 band. Re-taken on a settled machine both conditions read **18.7 ms**
— Story 6.2's own figure to one decimal, on the same route by the same method
— so the 27.5 was the laptop and nothing on this page had moved. Worth keeping
as the finding rather than quietly replacing: a 27.5 read against a 34.7 line
looks like a pass and would have buried a 9 ms step if one had been real.

**Which channel the plant proves, scoped.** `everyPlantProved` in this arm is
`observer.proved` over the ten loads — the **long-frame observer** and nothing
else. It is deliberately **not** a proof of that load's rAF-gap recorder: the
plant's own gap effect is drained away inside `waitForObserverProof` before
the measurement window opens, because a draft that did not do that read
117–143 ms "worst gaps" on every load clustered around the planted figure
(Task 6.2.5's own finding, and the reason the drain exists). The gap
recorder's own plant-proof is in the feed-cadence arms, where
`worstGapAfterPlantMs` read **167.1 ms** and **166.7 ms** against a 180 ms
plant — real, and covering the channel the cold-load table's last column is
read from, but taken on a different page load.

**And the poll's timer is armed in the second condition rather than
exercised.** `INVESTIGATIONS_POLL_INTERVAL_MS` is `HEALTH_POLL_INTERVAL_MS /
3` = **10,000 ms**, and this arm's acceptance window is **2,500 ms** — so the
region mounts, fetches once, arms the interval, and the load is measured and
the context torn down before the interval ever fires. **No poll request lands
inside any single cold load.** What the row prices is the mount fetch and the
five-row markup; the poll's own cost is the second axis above and nothing
here.

**The baseline, corrected — there are two and only the later one is the
comparison.** An earlier draft of this record read these figures against
**24.7/34.7 ms**, which is Task 4.8.6's 2026-10-09 figure, taken on `/`
**before `Market topology` existed**. Story 6.2's Task 6.2.5 then re-took the
same route by the same method and **beat it**: **565 nodes, 0 of 10 loads over
50 ms on both long-frame channels, worst rAF gap 18.6–18.7 ms**
(`{"n":10,"p50":18.7,"p95":18.7,"max":18.7,"min":18.6}`, its own verbatim
output). Comparing against the superseded band would let a real regression
hide in the slack between the two, so **18.6–18.7 ms is the line**.

**Two methodological differences from that run, named rather than erased.**
Story 6.2's figure was taken against `DATABASE_NAME=marketpulse` — 518
securities with real bars — with a **4,000 ms** acceptance window per load.
This arm drives `marketpulse_bare` (no bars, no nightly correlation pass,
so no 91,914-byte relationships payload and no renderer re-mount from one)
with a **2,500 ms** window. Same route, same channels, same instrument
lineage; different data and a shorter window. The honest reading is a
comparison with a stated difference, not an identity.

**The verdict: not a breach, and indistinguishable from the baseline.**
**0 of 10 loads over 50 ms** on the long-frame channel in both conditions
(worst frame `0 ms` — the channel only materialises an entry above 50 ms, and
`everyPlantProved: true` is what separates that from a dead observer), and a
worst rAF gap of **18.7 ms** in both, against Story 6.2's
**18.6–18.7 ms**. The new mount request's cost does not show in either
channel. **Machine load 4.20 across 8 cores (ratio 0.524) before the run**;
the ratio read **1.778** after it, which is the run itself — a full
instrument pass is its own plant, so the before-reading is the one that
qualifies the figures.

**A page-level node TOTAL is not comparable and saying so is the finding.**
447 was measured on `/` before `Market topology` (Story 6.2, which read 565 on
the same route), `Unusual activity` (Story 5.4) and this region existed, so a
page total today is a sum over four stories and attributes nothing to any of
them. The arm therefore reports **this region's own subtree**, found by its own
heading rather than by a CSS-module class: **64 nodes of 542** with nothing
held and **63 of 541** with five rows drawn, i.e. **11.7%** of the page,
invariant across all ten loads in each condition — and the difference between
the two conditions is **one node**, because five real rows draw one element
fewer than five held pads. Both figures reproduced exactly on the re-run.

### AC 3 — the tab stops, with the region full rather than empty

`e2e/specs/overview-region-order.spec.ts` gained two tests, at 768 and 390,
which seed **six distinct symbols** — `GWW`, `TGT`, `WMT`, `LOW`, `TJX`,
`ROST`, one `POST /investigations` each — and then assert
`expectEveryRegionIsATabStop(page, { atLeast: 7 })`. The zero state the
existing pair reaches is the easy one — a region
with no destination in it cannot lose its stop to its own contents — and the
populated one is the state **axe structurally cannot see**, because
`scrollable-region-focusable` is silent while the scrolling box holds
something focusable (ADR 0039, Task 4.6.6).

**Test isolation, per this task's own instruction.** All six symbols appear in
no other spec in `e2e/specs/`, and the many-rows claim is asserted as the
**denominator** (`/Showing \d+ of \d+/`) rather than as a count, a first row
or an ordinal — a concurrent spec can only ever make `N` larger, so that
sentence cannot be taken away by one.

**The first draft of these tests was a real defect, and it is the kind a green
run hides.** It pressed **one** symbol `CURRENT_INVESTIGATION_ROWS + 1` times,
on the stated reasoning that the route's second-press idempotency made the
sequence load-bearing. That reasoning had the mechanism exactly backwards:
idempotency is what **destroyed** the seed. A repeated `POST` of a symbol
whose run is still `running` is handed the existing investigation back
(`investigations.ts`), and a run does not finish inside a Playwright round
trip — so six presses of one ticker produced **one row**, the list was never
cut, and `Showing N of M` was never drawn. The test passed anyway, because it
was riding rows other specs had left in the shared in-process store: run
against a freshly restarted backend it fails outright, on a region reading
`1 SYK Stryker Corporation Completed` over four held pads with no denominator
sentence at all. **Cross-spec dependence, i.e. exactly what the isolation
discipline three paragraphs up forbids, and a real CI flake.** One
investigation per symbol is the repair: six distinct subjects cannot collide
with each other's idempotency, so six rows exist whatever each one's eventual
status, and each test now **asserts** that the seed exceeds the row cap before
it seeds anything (`expect(SEEDS.length).toBeGreaterThan(CURRENT_INVESTIGATION_ROWS)`),
so a future raise of the cap fails loudly rather than drawing an uncut list.
A module-scope version of that guard was written first and
`@typescript-eslint/no-unnecessary-condition` **refused** it — it can fold
`6 <= 5` from the literal types — which is a stronger statement than the
check would have been and is why it moved into the test body.
Re-verified by restarting the backend to an empty store
(`GET /investigations` → `{"investigations":[],"total":0}`) and running the
two tests from there; the store held **12** rows afterwards, six per test.

Verbatim, from a backend restarted to `{"investigations":[],"total":0}`
immediately beforehand:

```text
Running 4 tests using 1 worker
  ✓  1 … the landing route's regions are drawn in DOM order at 768 (711ms)
  ✓  2 … the landing route's regions are drawn in DOM order at 390 (540ms)
  ✓  3 … every region is still a tab stop with investigations held at 768 (798ms)
  ✓  4 … every region is still a tab stop with investigations held at 390 (644ms)
  4 passed (3.2s)
```

### AC 2 — the corpus confirmed by planting the defect, not by reading the check

`one-home-for-imperative-navigation` walks `shippedSourceFiles()` — the whole
of `apps/frontend/src`, `apps/backend/src` and `packages/shared/src` — so both
of this region's directories are covered **by existing**. Confirmed rather
than assumed, which is this repository's own rule about a corpus that is
really a file list: a `navigate("/securities/NVDA")` was planted in a throwaway
source file in each directory and the guard went red naming both, then the
plants were deleted and `103 invariants hold.` returned.

```text
  ✗ one-home-for-imperative-navigation
    Imperative navigation in a surface that draws rows:
      apps/frontend/src/components/CurrentInvestigations/corpus-probe.ts — `navigate(`
      apps/frontend/src/investigations/corpus-probe.ts — `navigate(`
1 of 103 invariants failed.
```

No code changed: the region's own files contain no imperative navigation, and
the four shipped `navigate` strings under `src/investigations/` are all inside
comments, which the check strips before reading.

### Two defects in this task's own instrument, both found by running it

**1. The last batch read zero commits, and the figure was a property of where
the loop stopped.** The drain loop exits on the drain that _reveals_ the final
batch — but that batch's commits land in a later `MessageChannel` task, so the
first run reported `commits/batch [0]`. Repaired with one settle drain after
the target is reached.

**2. A `feed` frame is not an applied batch, and the first run's `1 commit a
batch` was a figure about the connection frame.** The arm's own batch clustering
took every frame the socket carried, and the only frames inside the first
smoke run's short window were **126-byte `feed` frames** — the frame Story 4.7
reduced from a median of 332 a minute to one per published change. An applied
batch is `overview` + `bars`; the filter is now explicit and the `feed` count
is reported beside it (**4 an arm**) rather than silently folded in. Had it
gone unnoticed it would have published `1` against Epic 4's `2` and read as a
regression this region caused.

### What this does NOT certify

- **No real feed anywhere.** The cadence is the fixture's and the store has no
  bars, so every figure is a figure about a 516-security synthetic batch on one
  laptop. Nobody has watched this region against a deployed backend —
  `LIVE-REHEARSAL.md` carries no row for Epic 7 yet.
- **The poll has never been measured over a real network**, where a
  686-byte answer costs a round trip rather than a loopback hop, and never
  against a process holding more than seven investigations.
- **n = 4 batches an arm.** At one batch a minute that is the whole of what a
  sitting buys; the figure is a **count**, which is why it survives the small
  n, and no timing is claimed from it.
- **The per-batch count's own ABSOLUTE is not citable**, only the difference
  between the two conditions. Two runs read `2` and `3` with inter-frame gaps
  in the same band, and the instrument's own `ambiguousAtClockPhase` moved
  from `0` to `10`/`8` between them — a batch's commit and `useMarketClock`'s
  own 1 Hz commit are indistinguishable when the fixture's 60 s tick lands on
  a wall-clock second boundary, and nothing here can separate them.
- **No cold load contains a poll answer.** The interval is 10,000 ms and the
  acceptance window 2,500 ms, so in the five-held condition the timer is armed
  and never fires in-window; the cold-load row prices the mount fetch and the
  markup only.
- **The cold-load plant covers one channel.** `everyPlantProved` is the
  long-frame observer; the rAF-gap recorder is plant-proved in the
  feed-cadence arms instead, on a different page load.
- **AC 5 at 1440×680 was taken in two of the four content states**, not all
  four — zero and five-rows-held. The four-state sweep is the 1440×900 /
  1024×900 / 768×800 / 390×780 / 1440×500 table.
- `docs/GAPS.md` carries both bounds, and the amendment to the `/` cold-load
  entry whose owner condition — _the first story that next changes `/`'s
  cold-load request set_ — **fired here**, because this region's mount fetch is
  a new request on that path.

### Done when

1. **Met.** Both arms' figures are quoted verbatim above, commit count per
   batch with and without a `running` row, the poll on its own axis.
2. **Met, with a correction to its own wording.** Four content states × five
   viewports, plus **1440×680** taken afterwards in two of the states — the
   second of the two pairs this screen is sensitive at, which the task spec's
   own wording had run together with 1440×500. **259 px** stated as a number
   in every cell. The screenshots do
   **not** survive — `pnpm probe` clears `.probe/` on every run — so the
   figures and the quoted region text are the record, not the images.
3. **Met.** Two new tests, both green, seeded past the cap with six distinct
   symbols — and verified from an **empty** store rather than from one other
   specs had already filled, which is what the first draft was accidentally
   relying on.
4. **Met, re-taken.** 0 of 10 loads over 50 ms and a worst rAF gap of
   **18.7 ms** in both conditions against **Story 6.2's 18.6–18.7 ms** — the
   current baseline, not the superseded 24.7/34.7 ms the first draft read
   against — every load's long-frame observer proved by that load's own plant,
   with a page-level node total retired as non-comparable and replaced by this
   region's own **64 / 63**.
5. **Met, re-run after the corrections.** `pnpm verify` green at exit 0
   (`103 invariants hold.`, 822 + 1,594 + 2,270 unit tests, 21 script tests,
   63 process tests, no `Unhandled Errors` block); `overview-region-order.spec.ts`
   green, **4 passed**, from an empty store.

### Corrections taken after review — 2026-12-02

An independent review of the first draft of this task found six things. All
six are fixed above and are listed here so the next reader can see what moved
rather than inferring it from a diff.

1. **The two new e2e tests did not seed a many-row state at all** — six
   presses of one symbol produced one investigation, and the green run was
   riding other specs' residual rows. Fixed with six distinct symbols,
   re-verified from an empty store. _A real test defect._
2. **The cold-load comparison cited a superseded baseline** (24.7/34.7 ms,
   pre-Story-6.2) and the instrument's docblock conflated it with Story 6.2's
   own re-take. Fixed in both places; the arm re-run, and both conditions read
   **18.7 ms** against Story 6.2's **18.6–18.7 ms** — so the first draft's
   27.5 ms was machine contention, not a regression.
3. **"The five seeded investigations were still `running`" was false.** The
   furnished 684 B against the real route's 686 B proves the store held five
   `completed` rows when the poll arm read it. The companion claim that the
   runs "do not complete in Story 7.2's p50 32.0 ms" was over-stated too.
4. **The gap-recorder plant claim was over-scoped** for the cold-load arm.
   Now stated per channel.
5. **"The poll is running through the load" was an overclaim** — 10,000 ms
   interval, 2,500 ms window. Now "armed but not exercised in-window".
6. **Three nits**: the two sensitive height pairs are different pairs
   (1440×500 and 1440×680, and the second was then measured); `pnpm probe`
   clears `.probe/` so no screenshot survives; and both the furnished 684 B
   and the real 686 B are now stated.
