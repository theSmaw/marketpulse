# Task 8.5.5 — The handle and the performance proof

**Status:** Complete — 2026-12-22
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** 8.5.4

**The finding:** the 9,750-bar regime AC 7 names is **structurally unreachable
on this route** — the region spells `DEFAULT_WINDOW_SESSIONS` and has no window
control, so its own ceiling is 1,950 bars a series, and the product's named
window form caps the minute regime at 8,190 (`MAX_MINUTE_SESSIONS`) anyway — so
the arm that answers AC 7 at the cap had to synthesise one, and when it did,
**the cap costs nothing measurable**: 9,360 drawn points a path against 1,950
moved the press→paint clock from p50 24.9 ms to p50 25.8 ms, with **0 frames
over 50 ms** in either regime.

## Objective

This task closes the story: the imperative handle this story's own
selection-wiring actually needs, and the measured proof that N series
on a held arrow key doesn't breach this product's main-thread budget.

## What the user can see when this lands

Nothing new visually — this task wires the existing selection-to-chart
behaviour through a named, typed, imperative handle rather than a
direct prop, and proves the whole route's performance for real.

## Work

- Define `ComparisonChartHandle` (mirroring `MarketTopologyHandle`'s
  own discipline: void methods, each a documented no-op while nothing
  is mounted) with a `setSubject(subject: ComparisonSubject | null)`
  method — one nullable argument, `MarketTopologyHandle.setHighlight`'s
  own precedent, because clearing is the path that gets forgotten if
  it's a separate method.
- `ComparisonSubject` is a typed value derived from a finding (its
  kind, the subject ticker, the optional comparator) — never a
  `WireFinding`, never a finding id. A handle taking an id would have
  to reach into the route's own event log to resolve it, which is
  exactly the component-internals reach Gate 1 decision 5 exists to
  prevent.
- Wire this story's own selection effect (the route translating "which
  step is focused" into "what the chart draws," built across Tasks
  8.5.2–8.5.4) through this handle's own setter — confirming, in the
  task record, that this is the handle's real, present caller, not a
  hypothetical one. Document that a later, deterministic producer
  (Epic 10's) inherits the same stable call for free.
- The performance proof (AC 7): extend `scripts/investigation-instrument.mjs`
  (this epic's own kept instrument, per Task 8.3.2's/8.4.3's own
  precedent of extending rather than writing a sixth) with an arm that
  holds an arrow key for a real duration (platform auto-repeat,
  roughly six subject changes across the timeline) while a two-series
  comparison is selected and a live batch arrives. Three channels,
  each proved by a plant: `long-animation-frame`, an rAF-gap recorder,
  a script clock — `longtask` alone is known to report nothing on a
  real-but-under-channel frame.
- Measure at the default window AND at the 9,750-bar cap with both
  comparator series drawn at full length — the cap regime is the one
  this story's own Gate 1 correction flagged as genuinely unmeasured
  by any existing figure in this repository.
- Read the load average before the run, never during; single worker;
  state plainly if the figure breaches and, if so, name the real lever
  (fewer series, a bound on comparator window length) as a Gate-1-style
  question for the Product Owner rather than deciding it unilaterally.
- Run the whole assembled feature once more by hand against both
  `/investigations/:id` and `/securities/:symbol`, confirming the
  security page's own chart and `ChartAxisProvider` are untouched —
  the one regression risk a chain of individually-correct tasks could
  produce together.

## Done when

1. `pnpm --filter @marketpulse/frontend test` passes for the handle
   and its no-op-while-unmounted guarantee.
2. The performance instrument's figures are quoted verbatim for both
   the default window and the 9,750-bar cap, under a held arrow key.
3. `pnpm verify` passes.
4. `pnpm invariants` is unchanged in count, or gains exactly the entry
   named in Task 8.5.3 if that task's own check landed here instead.

## What was done

### The handle, and its one real caller is this story's own wiring

`routes/comparison-subject.ts` is new and holds all three of this task's types:
`ComparisonSubject` (the value), `ComparisonChartHandle` (the two methods) and
`comparisonSubjectFor` (the one derivation). `ComparisonRegion` implements the
handle through `useImperativeHandle`; `InvestigationRun` holds the ref and
pushes on every selection change.

**The present caller is the route's own layout effect, and that is not a
rhetorical point.** Before this task the focused step reached the region as two
props (`step`, `subject`); it now reaches it as one typed value through
`setSubject`, called from `InvestigationRun`'s own effect over four primitives.
Nothing in the application is hypothetical about it: **every one of the 53
tests in this route's suite that focuses a row goes through the handle**, and
the end-to-end look below is a reader's `ArrowDown` reaching a drawn comparator
through that call. A later deterministic producer — Epic 10's agent, driving an
investigation it is running — inherits the same stable call, having had no say
in its signature. That is the Gate-1 correction to this story's own description
honoured rather than restated: the handle is built because this story needs it.

**`ComparisonSubject` is three facts, never a `WireFinding` and never an id.**
A handle taking a finding id would have to resolve it against the route's own
event log, which is the component-internals reach Gate 1 decision 5 exists to
prevent; a handle taking a wire type would make this region a decoder. What
travels is the claim kind, the subject ticker and the comparator — each
**absent rather than `undefined`** under `exactOptionalPropertyTypes`, which is
load-bearing in two of the three cases: a comparing kind with no comparator
**is** the refusal signal, and a focused row with no `kind` at all is the
run's own _no claim yet_ rather than a claim with no chart. A
`@ts-expect-error` test proves the id form does not compile, and it was proved
to **fire** rather than assumed — replacing the bad argument with a legal one
makes `tsc -b` report `Unused '@ts-expect-error' directive` at that line.

**One nullable argument rather than a `setSubject`/`clear` pair**, which is
`MarketTopologyHandle.setHighlight`'s own recorded judgement taken again:
clearing is the path that gets forgotten when it is a second method.

### Three decisions inside the wiring, each with a defect behind it

**The region is now rendered in every state and draws in one**, where before it
was rendered only in `attached`. A conditionally-rendered component has a
`null` ref in the states it is not in, so a subject pushed while an attach is
outstanding would be _dropped_ rather than _held_ — the one thing the handle's
contract promises not to do, and `setHighlight`'s own division one component
over. What a reader sees is unchanged: the panel is still absent in `attaching`
and `failed`, for Task 8.1.1's header-over-nothing reason.

**`useLayoutEffect`, not `useEffect`.** An effect runs after the paint, so the
commit that draws the newly focused row would paint the **previous** claim's
chart beside it and repair it a frame later. At a held arrow key's auto-repeat
that is a picture running a press behind the list. A layout effect's own
`setState` re-renders before the browser paints anything — the same reasoning
the band word above it is adjusted during render for.

**The deps are four primitives and a boolean, never the step.** A
`ChecklistStepView` is a fresh object on every reducer write (Task 8.5.2's own
finding), so an effect keyed on one would fire on every live event of a running
run rather than on a reader's press. A consequence worth stating: two presses
landing on rows the chart cannot tell apart — two `PRICE_MOVE` claims about one
security — push nothing, so an identical picture is not re-mounted.

### `resetView`, which is implemented for real and has no caller

This plot has **no pan and no zoom**; `MarketTopologyHandle.resetView`'s own
meaning does not transfer, and a method claiming to reset a camera that does
not exist would be a mechanism with nothing behind it. What this region does
accumulate is a **held answer** (`bar-series-view.ts`' `stale` idiom keeps the
last real series on screen while a newer request is in flight), so `resetView`
drops that by re-keying the drawn subtree — the next paint shows only what the
current request has actually answered.

**It has no caller in the application, which is said in its own docblock rather
than left for a reader to find.** It is the half of this task's brief that is
built ahead of a caller; its proof is a unit test asserting the drawn element is
a different element afterwards, and its condition is a real one — _the first
control or producer that asks this region to show only what it has been
answered_.

### A stale docblock in the shipped file, found by reading it

`ComparisonRegion`'s own header said _four sentences, and only three of them are
permanent_, naming `COMPARISON_NOT_DRAWN_YET` as the temporary one — a constant
**Task 8.5.4 deleted** in the commit that drew the first comparator, exactly as
its own reversal trigger said it would. Corrected in place with a dated note:
five sentences, all five permanent. A docblock naming a mechanism that is gone
reads identically to one naming a mechanism that is there.

### The instrument, extended rather than replaced

`scripts/investigation-instrument.mjs` gains a **held-arrow arm**, this epic's
own precedent (Tasks 8.3.2, 8.4.3) of extending the kept instrument rather than
writing a sixth throwaway. Four things in it:

- **A third channel with its own plant.** `long-animation-frame` and the rAF-gap
  recorder answer _was a frame long_; the new **press clock** answers _how long
  between a reader's key going down and the paint that answered it_, taken in a
  capture-phase `keydown` listener and stamped on the frame after the one that
  first saw the DOM. `__mpBlockNextKey(ms)` blocks inside that listener, so one
  plant proves all three channels at once and the arm prints which of them
  caught it.
- **A live-frame counter, by type.** `bars: 0` is the same output whether the
  feed is quiet or the wrapper never attached, so the socket is wrapped and
  every frame counted by its own `type`.
- **The bars are served by the instrument**, from the two recorded bodies Task
  8.5.4 drew the pair over (`dense`, `dense-comparator`) — because this store is
  seventy sessions behind and the real route answers an honest `empty` for every
  recent window, so a figure taken that way would be a figure about an empty
  frame. At the real density **nothing is synthesised at all**: the recorded
  body goes out as recorded with only the symbol re-pointed.
- **`--only-held` and `--live-feed`**, the second of which is the either/or
  below made runnable.

**Two instrument defects were found by its own output, not by reading it.**
The first draft laid synthetic bars minute after minute, so 9,750 continuous
wall-clock minutes is 6.8 days of which only ~1,950 fall inside a session —
`placeBars` drops every bar the session-ordinal axis has no slot for, and the
arm reported a 9,750-bar body drawing **780** points a path, a cap measurement
that was really a sub-default one. It now lays 390 bars a weekday. The second:
the frame counters were **cumulative** across drains, so four rounds printed
`7, 7, 7, 7` and pooled to **28** — seven frames counted four times. They are
now drained like every other channel here.

## Gates

All run from the repository root on 2026-12-22. The load average was read
**before** every measured run and never during one; every arm is single-worker,
on a production build the harness fingerprints off the wire.

```
pnpm --filter @marketpulse/frontend typecheck   → $ tsc -b   (clean, no output)
pnpm --filter @marketpulse/frontend lint        → $ eslint . --max-warnings 0 (clean)

pnpm --filter @marketpulse/frontend test InvestigationRun
   Test Files  1 passed (1)
        Tests  53 passed (53)      (4 new: the handle's hold-while-undrawn
                                    contract, its clear, resetView, and the
                                    typed-value negative)

pnpm --filter @marketpulse/frontend test comparison-subject
   Test Files  1 passed (1)
        Tests  5 passed (5)        (all new)
```

**The `@ts-expect-error` negative was proved to fire rather than assumed**, by
making its argument legal and reading the compiler:

```
src/routes/InvestigationRun.test.tsx(1708,7): error TS2578: Unused
  '@ts-expect-error' directive.
```

### `pnpm verify`

```
pnpm verify    → exit 0, end to end (build → lint → format:check → stories →
                 env:check → links → invariants → coverage:check → test →
                 test:scripts → test:process)

   723 documents, 2146 cross-file links, 39 anchor links, 0 broken.
   107 invariants hold.                     (107 before this task — unchanged,
                                              as "Done when" 4 requires)
   packages/shared   42 files   847 passed
   apps/backend      85 files  1601 passed
   apps/frontend    124 files  2483 passed   (123 files / 2474 before)
   apps/backend test:process  3 files  64 passed
```

`pnpm invariants` is **unchanged at 107** — this task adds no check, so it owes
no break. Task 8.5.3's two breaks are untouched and `every-break-can-still-land`
passes inside the run above. The `Unhandled Errors` block was read on every
test run above and is absent.

### The browser suite

```
pnpm e2e investigation-workspace.spec.ts investigation-timeline-keyboard.spec.ts
   12 passed (14.9s)        (the two specs that assert this route's regions,
                             its keyboard model and its tab stops)

pnpm e2e                 (the whole suite, the required check this change is in
                          scope for)
   1 failed, 17 skipped, 372 passed (8.5m)
```

**The one failure is this session's own seeding, told apart from a regression by
the documented protocol rather than by assertion.** It is
`overview-investigations-live.spec.ts` — `/`'s `Current investigations` region,
a surface this task does not touch — and its own diff names the cause: the
region listed `["COST","NVDA","NVDA","NVDA","NVDA"]` where the spec expected
`["NVDA","COST",…]`, because this session seeded a real `POST /investigations`
for `NVDA` by hand (the probe above) into the one in-process store `pnpm e2e`
shares. Task 8.5.3 recorded the identical failure from the identical cause.
Re-run alone:

```
pnpm e2e overview-investigations-live.spec.ts
   ✓ a run started while / is open reaches the region with no navigation (1.2s)
   ✓ the poll carries a running row to its terminal state, and then stops (33.2s)
   2 passed (34.9s)
```

`pnpm test:database` was **not** run and is not in scope: this task changes
three frontend files and one script, and touches no query, no migration and no
row mapping.

## The performance proof (AC 7), verbatim

**The regime, stated before the figures, because it is the finding.** This
region has no window control and spells `DEFAULT_WINDOW_SESSIONS`, so it asks
for **5 sessions = 1,950 minute bars a series** and nothing a reader can do
changes that; the product's own named-window form caps the minute regime at 21
sessions (`MAX_MINUTE_SESSIONS`, 8,190 bars) in any case. **The 9,750-bar cap
AC 7 names is therefore unreachable on this route twice over**, so the arm that
answers it lays the recorded pattern out session by session until each series
carries 9,750 bars — real recorded market data over a window no reader can ask
for, labelled `cap-synthetic` in the instrument and everywhere below.

```
node scripts/investigation-instrument.mjs --only-held
1. Load average 5.63 across 8 cores (ratio 0.704) against a ceiling of 1.00.
   backend  http://127.0.0.1:3100 (dist/index.js, provider=none, store=marketpulse)
   frontend http://localhost:4273 (vite preview, index-DsgWVoQd.js, 524 KiB)

  plants (default): block 120 ms — LoAF [130.6] longtask [122] rAF-gap [116.7]
                    press-clock [123.5] PROVED true
  default hold 1/4 — press-clock {"n":6,"p50":23.8,"p95":28.1,"max":28.1,"min":18.5}
                     worst rAF gap 17.5 worst LoAF 0 over50 []
                     paths 2 ["1px, 4px"] points [1950,1950] legend ["NVDA","SPY"]
  default hold 2/4 — press-clock {"n":6,"p50":25.1,"p95":27.9,"max":27.9,"min":19}
                     worst rAF gap 17.7 worst LoAF 0 over50 []
  default hold 3/4 — press-clock {"n":6,"p50":25.8,"p95":29.1,"max":29.1,"min":19.8}
                     worst rAF gap 17.6 worst LoAF 0 over50 []
  default hold 4/4 — press-clock {"n":6,"p50":27,"p95":30.5,"max":30.5,"min":21.1}
                     worst rAF gap 17.5 worst LoAF 0 over50 []

  plants (cap-synthetic): block 120 ms — LoAF [148.9] longtask [122]
                    rAF-gap [133.3] press-clock [146.5] PROVED true
  cap-synthetic hold 1/4 — press-clock {"n":6,"p50":25.8,"p95":27.9,"max":27.9,"min":20.6}
                     worst rAF gap 17.6 worst LoAF 0 over50 []
                     paths 2 ["1px, 4px"] points [9360,9360] legend ["NVDA","SPY"]
  cap-synthetic hold 2/4 — press-clock {"n":6,"p50":27.4,"p95":27.9,"max":27.9,"min":24.4}
                     worst rAF gap 17.7 worst LoAF 0 over50 []
  cap-synthetic hold 3/4 — press-clock {"n":6,"p50":23.8,"p95":27.9,"max":27.9,"min":19.3}
                     worst rAF gap 17.6 worst LoAF 0 over50 []
  cap-synthetic hold 4/4 — press-clock {"n":6,"p50":26.2,"p95":29.5,"max":29.5,"min":23.5}
                     worst rAF gap 17.7 worst LoAF 0 over50 []

held-arrow (default) — 1950 bars a series, 6 rows, 24 presses
  press clock ms   {"n":24,"p50":24.9,"p95":29.1,"max":30.5,"min":18.5}
  worst rAF gap    17.7 ms; worst LoAF 0 ms; frames over 50 ms []
  bars requested   ["NVDA","SPY"]
  last drawn       {"chartWidth":513,"paths":2,"dasharray":["1px, 4px"],
                    "pointsPerPath":[1950,1950],"legend":["NVDA","SPY"],
                    "absence":null,"focusedRow":"5"}
  live frames      bars 0, other 0 on ["ws://127.0.0.1:3100/market-stream"]
  calibrator       ref {"n":20,"p50":1.2,...} after {"n":20,"p50":1.2,...} discarded 1
  plants proved    true

held-arrow (cap-synthetic) — 9750 bars a series, 6 rows, 24 presses
  press clock ms   {"n":24,"p50":25.8,"p95":28.2,"max":29.5,"min":19.3}
  worst rAF gap    17.7 ms; worst LoAF 0 ms; frames over 50 ms []
  last drawn       {"chartWidth":513,"paths":2,"dasharray":["1px, 4px"],
                    "pointsPerPath":[9360,9360],...}
  plants proved    true

Load 5.63 before, 4.5 after (ceiling 1, 8 cores).
```

**No frame breaches, at either density, on any of the 48 presses.** The worst
rAF gap is **17.7 ms** against a 16.7 ms quantum and the 50 ms ceiling; the
`long-animation-frame` channel reported **no entry at all** (its own 50 ms
threshold), and the press→paint clock's **maximum anywhere is 30.5 ms**. So
there is no breach to take to the Product Owner, and neither of the two levers
this task was told to name without pulling — fewer series, a bound on the
comparator's window — is needed.

**9,360 of 9,750, and the difference is the axis doing its job**: `placeBars`
drops a bar with no slot, and the synthetic layout's last partial session is
what the other 390 are. **4.8× the drawn points costs +0.9 ms at the median**,
which is the shape ADR 0027 predicts — the cost is points in a path string, and
the string is built once per subject change rather than per frame.

### The live batch, which is an either/or on this machine rather than an arm

AC 7's _while a live batch arrives_ cannot be co-observed with a two-series
comparison here, and the reason is structural rather than incidental:

- A **comparator** needs a claim that carries one, which needs tools that read
  real stored bars — so it needs `marketpulse`, the populated store.
- A **live batch** needs a provider, and `startProductionPair` refuses any
  provider against `marketpulse` **by name**, because `index.ts` hangs Story
  3.8's live bar writer off any configured stream and a synthetic stored bar is
  indistinguishable from a real one afterwards.

So the second half was taken separately — `--live-feed`, which drives
`MARKET_DATA_PROVIDER=fixture` against `marketpulse_bare`, where every tool
refuses for want of bars and the chart draws the subject alone or an honest
sentence:

```
node scripts/investigation-instrument.mjs --only-held --live-feed
1. Load average 3.26 across 8 cores (ratio 0.408) against a ceiling of 1.00.
  live channel: first `bars` frame after 53860 ms
  default walk with a live batch — 1480 presses, bars frames during 1
    {"feed":1,"overview":1,"return":1,"bars":1}
    press-clock {"n":1480,"p50":25.5,"p95":32.9,"max":34.7,"min":15.4}
    worst rAF gap 17.8  worst LoAF 0  over50 []
  live channel: first `bars` frame after 57977 ms
  cap-synthetic walk with a live batch — 1500 presses, bars frames during 1
    {"feed":1,"overview":1,"return":1,"bars":1}
    press-clock {"n":1500,"p50":25.5,"p95":33.1,"max":34.5,"min":15.9}
    worst rAF gap 17.8  worst LoAF 0  over50 []
```

**1,480 and 1,500 consecutive arrow presses with a real `bars` frame landing
inside them, and not one frame over 50 ms** — a `feed`, an `overview`, a
`return` and a `bars` frame all arriving while a reader walked the list. The
press clock is **p50 25.5 ms, max 34.7 ms**, indistinguishable from the arm with
no feed at all, which is what this route's single live read (the subject's band
word) predicts and nothing had measured.

**What that arm cannot say**: it drew no comparator, because a bare store
refuses every comparison. So _two series_ and _a live batch_ are each measured
under a held key, at the same press cadence, on the same machine, and never in
the same page. The condition that closes it is a store with recent bars **and**
a feed, which is a deployment.

### The whole feature, looked at rather than only measured

`pnpm probe` cannot press a key, so a throwaway Playwright instrument walked the
real route on the dev pair with the two recorded bodies served to the bar
endpoint (run, recorded, deleted). Every row, at 1440 and at 390:

```
row 0  Measure move                      paths 1  legend ["NVDA"]
row 1  Measure price anomaly             paths 1  legend ["NVDA"]
row 2  Measure volume anomaly            paths 0  "No chart represents this claim —
                                                   this security's volume rate is measured
                                                   against a stored typical minute…"
row 3  Compare against sector benchmark  paths 0  "The comparison was refused…"
row 4  Calculate market breadth          paths 0  "No chart represents this claim —
                                                   market breadth counts the tracked
                                                   equities and has no subject security…"
row 5  Compare against the broad market  paths 2  dash ["1px, 4px"]  legend ["NVDA","SPY"]
       spoken: "Two series are drawn: NVDA, the subject, drawn solid, finishing at
                +5.35%; SPY, drawn dotted, finishing at +1.07%. …"
```

No page errors at either width. **This is the first time anybody has seen this
story's whole chain on a route** — a reader's `ArrowDown` reaching the handle,
reaching two fetches, reaching a drawn pair with a legend and a spoken sentence
— and it reads correctly: the focused row is outlined in the left column, the
`Comparison` panel beside it redraws under the key, and the five non-pair rows
each say their own true thing.

One behaviour worth recording because it is **not** this task's: the **first**
row focused after a page load draws `No step is selected` for one painted frame.
`InvestigationChecklist` reports the focused position from a `useEffect` (Task
8.5.2's wiring), which lands after the paint; the layout effect added here
removes the _second_ hop, not that one.

### The security page is untouched, measured rather than asserted

The one regression risk five individually-correct tasks could produce together.
Probed against the running dev pair:

```
pnpm probe /securities/NVDA --within Price --widths 1440
  chart   889×306  @41,468  flex 0 1 auto  grid 833 56  rows 281 25 0  ⚠ scrolls 306/307 (+1)

pnpm probe /investigations/a8d04bd6-… --within Comparison
  === 1440 × 900   header 545×47 @870,188 · headings 87×22 @886,200 · body 545×68 @870,235
  === 1024 × 900   header 974×47 @25,620  · headings 87×22 @41,632  · body 974×68 @25,667
  === 768 × 800    header 718×47 @25,620  · headings 87×22 @41,632  · body 718×68 @25,667
  === 390 × 780    header 340×47 @25,805  · headings 87×22 @41,817  · body 340×68 @25,852
```

Both are **byte-identical to Task 8.5.3's own recorded figures**, including the
pre-existing `+1` overflow that task measured on the shipped security page in
the same session. `one-chart-axis-per-route` still holds with its two breaks:
the security page renders its own `ChartAxis`, this route renders its own, and
nothing under `routes/` imports the context.

## The judgement Task 8.5.4 left open, taken

**Is 68.6% ink coverage against the subject's 91.0% enough separation for the
dashed comparator at the route's own default window?** Looked at, at 1440, on
`market-comparisonchart--dense-pair` (both rhythms stacked over the same two
1,950-bar bodies) and on the real route above.

**My answer: yes where the two lines are apart, and it is marginal where they
cross.** In the picture the dashed comparator reads plainly as a segmented line
and never as the subject's own — but what makes it easy there is _vertical
separation_, and this plot's whole subject is divergence, so the two lines are
apart in the ordinary case. The case I would not sign off from this picture is
the one it does not contain: a `RELATIVE_MOVE` pair that tracks its benchmark
closely, where the two lines sit in the same few pixels for most of the window.
The dotted rhythm is unmistakable there and `10 4` is the one I would expect a
reader to lose. The shipped rhythm is unchanged — Task 8.5.4's own condition
(_the first person who sees a `RELATIVE_MOVE` comparison drawn against a
populated store_) is exactly the picture this judgement is missing, and it
stands.

## What no machine and no person has seen

**No deployment has drawn any of this.** Every drawn pair in this task, and in
Task 8.5.4 before it, is over **recorded** bodies — this machine's store is
seventy sessions behind with no provider and CI's holds zero bars, so the real
route answers an honest `empty` on both. The one thing this task adds to that
record is that the chain itself is now proved end to end on a real route with
real wiring, with only the bar bodies furnished.

**No `RELATIVE_MOVE` pair has been drawn anywhere.** `compare_securities`
refuses on this store, so the **dashed** rhythm still exists only in the
workshop; the drawn pair on the route is `RETURN_CORRELATION`'s dotted one.

**No real screen reader has heard the two-series sentence**, which this task
read back in the transcript above and nothing more. `docs/GAPS.md`' standing
screen-reader section carries it from Task 8.5.3.

**No figure exists for the two conditions together** — a drawn pair and a live
batch, for the structural reason set out above.

## What nobody has decided

**`resetView` has no caller**, by construction rather than by oversight: it is
the half of this task's brief that is ahead of its own producer, implemented for
real and tested rather than stubbed, with its condition named in its docblock.
Whether a region like this should expose a method nothing calls is a judgement
for Story 8.5's Gate 2 rather than for this task — the alternative was to ship
`setSubject` alone and let a later story add the second method when it has a
reason to.

## For a stakeholder

Nothing on screen changed. What changed is **how** the chart is told what to
draw: the page now hands it one named instruction — _this claim, about this
security, compared against that one_ — instead of handing it a whole row of the
timeline and letting it pick through it. The reason that matters is the next
epic: when an AI agent drives an investigation, it will reach this chart through
the same instruction a reader's arrow key already uses, rather than through a
second mechanism nobody has designed.

And the chart was **measured under a reader's finger held down on the arrow
key**, which is the thing nobody had checked. Walking the whole timeline at
auto-repeat, with two securities drawn at the real density the page asks for,
the longest a press ever took to reach the screen was **30.5 ms** and no frame
anywhere went over the product's own 50 ms line. The same held when both lines
were drawn five times longer than this page can ever ask for (**+0.9 ms at the
median**), and when a live market update arrived in the middle of fifteen
hundred consecutive presses (**max 34.7 ms**). There is no performance decision
owed here.

It was also **looked at**, on the real page, for the first time: standing on the
step that compares the security against the broad market draws NVDA and SPY as
two percentage paths from one zero line, the second dotted, with a key naming
both — and the five other steps each say their own true thing instead.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
