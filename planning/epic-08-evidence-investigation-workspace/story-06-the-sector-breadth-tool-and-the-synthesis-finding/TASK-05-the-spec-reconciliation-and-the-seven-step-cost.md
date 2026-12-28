# Task 8.6.5 — The spec reconciliation and the seven-step cost

**Status:** Complete — 2026-12-28 — the deployed-cold arm refuted its own
hypothesis: the first press against a freshly-restarted container
(**2,096.5 ms**) was less than half the cost of the first press against a
freshly-opened page on the warm arm (**4,845.8 ms**).
**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** 8.6.1, 8.6.2, 8.6.3, 8.6.4

## Objective

Two obligations the feature tasks cannot discharge: what the spec now says
about a tool it never listed, and what seven steps cost.

AC 7 names §17 and §15. **Two more sections need the same sweep and
neither was ever reached** — §20's `82% of semiconductor group negative`
and §11's `82% of semiconductor securities currently negative` are both
live sites of the percentage §9's own 2026-10-07 amendment refused. That
correction was recorded in one place and propagated to none, which is this
repository's own _recording a correction and propagating it are two
obligations_ landing on its own content, found by going to build the
figure rather than by anyone reading.

## What the user can see when this lands

**Nothing.** This task changes no pixel. It is the record and the figures.

## Work

**The spec reconciliation — four sections, dated amendments, nothing
rewritten.**

- **§17** gains a **sixth and seventh numbered part** beneath the five
  Task 7.7.2 wrote, which stand as Epic 7's own dated close. The
  reconciliation runs the **opposite direction to all five**: each of
  those explained a listed name with nothing behind it; this one records a
  **shipped tool the list never named**. It also corrects the count (six →
  seven, across two epics) and states that the population is the GICS
  industry group on `Security.industry` rather than a `Sector`, quoting
  `universe.ts`' own header reasoning rather than re-deriving it — because
  §17's list and §11's example both read as though a `semiconductors`
  sector exists.
- **§15** gains an amendment with its example left standing. Three
  corrections: its `type: RELATIVE_MOVE` is a **shipped `FindingType`
  meaning something else** — it went to `compare_securities` at Story 7.3,
  having taken the word from §15 verbatim; its `semiconductorMedian` has
  **no producer and is not owed one** (Story 5.6's Gate 1 refused the
  unweighted peer median by name, which is why the shipped tool is
  described as `Compare against sector benchmark`); and its
  `semiconductorBreadth: 82%` is a percentage. **What survives unchanged,
  and is why the example is left standing:** that a finding is a card,
  that selecting one focuses the relevant evidence, and the claim's own
  sentence — all three are what this story was written against.
- **§20** and **§11** each gain their own dated amendment for the
  percentage, naming §9's as the decision that settled it and recording
  that it was never propagated. §11's also notes that its Breadth
  **factor** never shipped as a factor — `COMPOSITE_FACTORS` is `price`,
  `excess`, `volume`, and Story 5.6's Gate 1 refused breadth as a weight
  because it is identical for every member of a group — so a reader should
  not expect this figure inside a score.
- **Consider making it mechanical.** A dated amendment is a claim about a
  mechanism, and a claim about a mechanism reads identically whether the
  mechanism is there or not. A `pnpm invariants` entry that §17's
  shipped-tool count agrees with `investigationTools`' own
  `toRunnableTool(` count — on `the-checklist-seeds-one-row-per-tool`'s
  pattern, with a break — is the gradeable version.

**AC 6a — the press path.**

Extend `scripts/investigation-instrument.mjs`, which is kept rather than
throwaway:

- `STEP_COUNT` 6 → 7 — and **stop it being a third uncounted copy** of
  `INVESTIGATION_STEP_COUNT`, which no invariant reaches.
- **Two new milestones for the synthesis, separately**: painted, and
  carrying a claim. One number for both re-creates exactly the
  `allTerminal`/`allCompleted` conflation this instrument was built to
  make unavailable. The synthesis is not a step, so `li[data-step]` cannot
  see it — it needs its own selector.
- **Read each step's own `durationMs` on EVERY press, not once at the
  end.** This is the single most important change. Story 7.7's deployed
  figure for step 6 is **`n = 1`** — `finalRows` is read once after the
  last press — and `docs/GAPS.md` says so in terms. A seventh step
  published as `n = 1` would repeat it exactly.
- Arms: `local`, a new **`local-bare`** (`marketpulse_bare`, so CI's own
  shape is published rather than inferred), `deployed`, and a new
  **`deployed-cold`** after a deliberate container restart — which is the
  live residue the correlation-tool `docs/GAPS.md` entry explicitly still
  owes, at n ≥ 10 cold presses.
- **The control, unweakened:** the calibrator in **its own loop**, never
  inside the measurement loop (the reproducible 7.2× artefact); a settle
  and discarded warm-ups before the reference, because the plants' own
  120 ms block otherwise inflates it; and **no Node-side timing added to
  this file**, because its browser figures carry no gap-inflation caveat
  and a Node figure wearing the browser caveat is as misleading as the
  reverse.
- **A plant per channel, and an arm counts only when every channel it
  reports caught its own plant** — `long-animation-frame`, `longtask`
  (reported **separately and never substituted**; this pair has already
  disagreed in this repository), the rAF-gap recorder, the press clock,
  the milestone recorder positively **and negatively**, and the new
  synthesis recorder **negatively** — an arm where the synthesis is
  deliberately never produced, or _"it never rendered"_ and _"the recorder
  never attached"_ are one output.

**AC 6b — the per-batch producer path.**

- State it as a **comparison rather than an absolute** — the same arm with
  and without the accessor, interleaved, on Story 7.6's AC 7's precedent.
- **Re-measure rather than subtract.** There is no standing figure to
  compare against: nothing has re-run the join-alone arm since the
  `publishObservations` early-return repair, so breadth's and movers'
  shares of the post-repair **1.521 ms p50** are unmeasured. The figure it
  would be **wrong** to subtract from is Story 4.4's `3.497 ms` — a dated
  pre-repair measurement that this repository already annotates as such,
  three lines above its own _re-measure rather than subtract_ rule.
- Expect **zero** if the accessor is lazy as Task 8.6.1 built it, and say
  so as a measured comparison rather than an assumed one.
- **Evaluate Epic 14's `/` backend clause in writing** whether or not it
  fires — every story on this path has, and the evaluation is owed even
  when the verdict is _unfired_.

**`docs/GAPS.md` — the sweep.**

Entries this story **sharpens**: the no-gated-machine-has-seen-breadth
entry (a second breadth figure inherits the identical state, and a smaller
denominator makes the zero look _more_ confident); the pass-through entry
(a synthesis is the first claim here with **no figure of its own** for a
pass-through to be faithful about); the aggregate-checkable-by-nothing
entry, whose **condition 2 fires** if the industry figure cannot be
reconstructed from the frame the browser received; and the
`Abnormal-move indicators` panel-height entry, whose owner condition is
_the first story that adds anything else to this region_ — **this story,
and the figures want re-taking**.

Entries whose **titles carry a count that goes stale**: _four of the
pipeline's six steps…_, _the six claims have never been produced against a
real store_. A sweep that updates the body and leaves the heading wrong is
the failure to avoid.

**Occurrence counts owed from Task 8.6.1, with the figures to quote.**
That task's own full `pnpm e2e` produced **6 failed · 18 skipped · 366
passed (12.1m)**, begun at load average **41.79** against the same suite's
**8.9m** earlier the same day, and all six passed on a scoped one-worker
re-run (`30 passed (4.8m)`, then `18 passed (3.4m)`) with the machine
**still at 29.33**. It is a new occurrence for at least the **live-mark**,
**degraded-grid** and **burst-absorption** entries, each of which carries a
running count this task must increment rather than leave stale. Task
8.6.1's own Gates section holds the full per-spec list.

> **CORRECTED 2026-12-28, before this task started, and the correction
> changes what the entry may say.** One of the occurrences below —
> `investigation-workspace.spec.ts:308`, the one that recurred in **every**
> four-worker run — was **a real defect, not contention.** CI finally
> caught it on PR #785 and named it: `strict mode violation … resolved to
2 elements`, the drawn sentence and its visually-hidden spoken twin. The
> assertion was unscoped and the live region fills only once
> `pastCoverThreshold` is true at **160 ms**, so it matched **one** element
> before that instant and **two** after it. Concurrency changed the
> timing; **the ambiguity was always there.** Repaired by scoping to the
> drawn sentence, proved in both directions (9 passed; the row's sentence
> planted away → _element(s) not found_).
>
> **So do NOT write a `docs/GAPS.md` entry claiming these were all
> contention.** The honest split is: **a four-worker run exposing a real
> racing assertion is the instrument working**, and the remaining
> occurrences (the degraded grid's three widths, the process suite's socket
> and SIGTERM tests) are still unexplained by anything but concurrency and
> have **not** been shown to be defects. Say which is which, and say that
> one of four was mis-filed by the orchestrator for three tasks before CI
> caught it — a contention verdict is a **hypothesis about a cause**, and
> this story has one worked example of it being wrong.

**And by Task 8.6.4 it is a PATTERN rather than three incidents — four
occurrences, three instruments, one cause.** Recorded here because the
existing contention entries all reason from **load**, and every reading in
this story says load is not the discriminator:

| Instrument                                    | Failed at load     | Passed at load                         |
| --------------------------------------------- | ------------------ | -------------------------------------- |
| `pnpm e2e`, 4 workers                         | 41.79 and **3.76** | scoped, 1 worker, at **14.16**         |
| `pnpm verify` → `test:process`                | 14.10              | alone, at **30.44** (41/41)            |
| `pnpm verify` → `pnpm -r run test` (frontend) | **2.91**           | suite alone ×2, at **12.87** (2502 ×2) |
| `pnpm verify` → `test:process` ×2             | 52.38              | —                                      |

**Three `verify` runs produced three DIFFERENT failure sets** — one
process test, then one frontend test, then two process tests — which is
`docs/GAPS.md`'s own _"a different random set of tests on each run, each
failure carrying a real assertion message… the worst shape a failure can
have, because nothing about it looks like a flake"_, arriving at
`pnpm verify` rather than at the browser suite. The one unambiguous
reading: `closes the market stream on SIGTERM` took **91,700 ms** under
load 52.38, against a test whose whole subject is a shutdown ceiling.

**The cause is concurrency, and `pnpm verify` creates its own**: `pnpm -r
run test` runs the shared, backend and frontend suites **in parallel**, so
2,502 frontend tests execute beside 1,634 backend ones, and `test:process`
spawns real child processes and real sockets after them. Nothing refuses
it — the heavy-job lock covers `pnpm e2e` only.

**And the orchestrator was repeatedly its own plant**: two of the four
occurrences followed runs it had started minutes earlier, which is
`CLAUDE.md`'s own _the suite is its own plant_ with the arrow turned at
whoever is scheduling. **Read `uptime` before the run, and do not re-run a
failed gate into a machine you have just loaded** — the second reading is
worth less than the first, not more.

**A new characterisation owed from Task 8.6.2, and it is not the usual
contention note.** `investigation-workspace.spec.ts:308` ("a stream that
stops mid-run…") failed in **two consecutive full `pnpm e2e` runs at four
workers** — one begun at load 41.79, one at **3.76** — and **passed scoped
at one worker in both cases** (`9 passed (7.3s)` the second time). It is
therefore a **reproducible concurrency sensitivity rather than a rare
flake**, and it is **local-only**: CI's own `e2e` passed that spec on PR
#780. The degraded grid's three widths behaved the same way (`4 passed
(1.9m)` scoped, at load 14.16 — a _higher_ load than the run that failed
them), which is why the discriminator is **worker count and not load**.
This wants an entry of its own rather than another line on an existing
contention note, because the existing notes all reason from load.

Entries to **re-own with a condition rather than a story name**: the
zero-peers/no-sentence gap, arriving a **third** time (a no-industry
subject gets no synthesis and no sentence) — Story 6.9 found two entries
that had each named later stories as the likely fixer, all of which
shipped without acting. And **Story 7.2's AC 2**, re-worded to a condition
that can actually fire, since _"a reader meets no visible difference"_ is
already false.

New entries owed: the **eighteenth** standing screen-reader entry (a
claim-about-claims the block deliberately does not speak, and source
controls whose accessible name is **another element's own text** — a first
in this product); and `SUPPORTED`-on-the-synthesis being **structurally
unreachable on every gated machine, permanently**, worded as a permanent
structural fact rather than a current gap.

**`LIVE-REHEARSAL.md`** gains a row for this story, and it is a row only a
person can clear: whether a synthesis sentence over two refusals reads as
_careful_ or as _broken_ is the question every gated machine is
permanently unable to answer.

## Authorised by the Product Owner — 2026-12-28, BEFORE the run

Both production actions this task needs were put to the Product Owner and
granted **in advance**, which is the correction to Task 7.7.4's own
precedent: that task took the deployed write inside its own scope and
flagged it only afterwards.

1. **The deployed presses.** ~24 presses against the live backend, leaving
   five rows and a `Showing 5 of N` denominator visible to **every
   visitor** of `/`'s `Current investigations` until the container next
   restarts. It clears the standing _production only tells the truth_ rule
   because the rows describe investigations that **genuinely ran** — real
   product data, not synthetic or replayed market data. Without it AC 6a
   has no deployed figure and Story 7.7's six-step one stays the last this
   product has.
2. **A deliberate container restart**, for the `deployed-cold` arm — the
   figure `docs/GAPS.md` names as still owed, and the one Story 7.7's own
   `n = 1` deployed step-6 reading records as its weakness. The restart
   also clears the rows from (1), so one action serves both.

**What is still NOT authorised and must not be assumed from the above:**
any write that is not a real investigation, any change to deployed
configuration, and any second restart. If the run wants one, ask again.

## Boundaries

- **No product change.** If this task wants one, it is a finding to route,
  not a fix to make.
- **The deployed arm writes real investigations** that appear in `/`'s
  `Current investigations` to every visitor until the container restarts.
  It is product data rather than synthetic market data, so it clears the
  standing rule — but **ask before the run, not after**.

## Done when

1. §17, §15, §20 and §11 each carry a dated amendment, nothing above
   rewritten, and `pnpm links` is green.
2. The seven-step press figure exists for `local`, `local-bare`,
   `deployed` and `deployed-cold`, with per-step `durationMs` on **every**
   press and the n stated.
3. Every channel in every reported arm caught its own plant, including
   both negative recorders.
4. AC 6b is published as a comparison, with the baseline **re-taken** and
   the pre-repair figures named as the ones not to subtract from.
5. Epic 14's clause is evaluated in writing.
6. `docs/GAPS.md` is swept: counts in **titles** corrected, two entries
   re-owned by condition, two new entries added.
7. `LIVE-REHEARSAL.md` carries this story's row.

## What was done

**No product code changed.** Not one file under `apps/` or `packages/` is
touched by this task; the diff is four documents, two root scripts and this
record.

### The spec reconciliation — four sections, dated amendments, nothing rewritten

- **§17** gained a **sixth and seventh numbered part** beneath Task 7.7.2's
  five. Part 6 is the **first reconciliation in that section running the
  opposite direction to all five above it** — those explained a listed name
  with nothing behind it; this records a **shipped tool the list never
  named** — and it states the count (`the pipeline runs 7 tools`) rather than
  leaving Epic 7's own dated _"six tools"_ as the live figure. Part 7 states
  the grain, quoting `universe.ts`' own header verbatim rather than
  re-deriving it. The two `text` blocks above are **untouched**: they are a
  dated record naming eighteen things of which several are deliberately
  unbuilt, and rewriting one is what this repository forbids.
- **§15** gained an amendment with its example left standing, three
  corrections (`RELATIVE_MOVE` is a shipped `FindingType` meaning something
  else; `semiconductorMedian` has no producer and is not owed one; the
  percentage is refused) and an explicit statement of **what survives** — a
  finding is a card, selecting one focuses the relevant evidence, and the
  claim's own sentence is figure-free prose, which is the register the shipped
  composed claim keeps.
- **§20** and **§11** each gained their own amendment for the percentage,
  naming §9's 2026-10-07 amendment as the decision and recording plainly that
  it was propagated to nothing for twelve weeks. §11's also records that
  **Breadth never shipped as a factor** — `COMPOSITE_FACTORS` is `price`,
  `excess`, `volume` — so a reader should not expect this figure inside a
  score.

### It was made mechanical, with a break

`pnpm invariants` gained **`the-spec-lists-every-shipped-tool`**: §17's own
stated count against every `toRunnableTool(` inside `investigationTools`' own
balanced brackets. **111 invariants hold** (was 110).

`scripts/breaks.mjs` gained **`the-spec-undercounts-the-pipeline`**, and the
registry entry records why its planted defect is in the **spec** rather than in
the registry: the registry-side defect is already covered by
`a-seventh-tool-the-checklist-never-paints`, and with this check in place that
one goes red on **both** checks at once, which is proof of two things and a
clean read of neither.

### The instrument, `scripts/investigation-instrument.mjs`

- **`STEP_COUNT` is read from `INVESTIGATION_STEP_COUNT`**, with the same
  regex `the-checklist-seeds-one-row-per-tool` anchors on, and **refuses**
  rather than falling back. It was a literal `6`, then a literal `7`, and in
  both spellings a third uncounted copy — Task 8.6.1's own review found this
  file's legend still reading _the SIX-step figure_ three lines from
  `STEP_COUNT = 7`.
- **Two new milestones, separately**: `synthesisPainted` (the block exists)
  and `synthesisClaimed` (it carries a sentence). Two rather than one for
  exactly `allTerminal`/`allCompleted`'s reason. The synthesis is not a step,
  so it has its own selector (`[data-investigation="synthesis"]`) and
  `li[data-step]` cannot see it.
- **Every step's own `durationMs` is read on EVERY press**, off the drawn
  cell (the shipped `<digits> ms` format) rather than a data attribute,
  because this task adds no product change. `null` where a row has not
  reported one — _not yet_ and _zero_ are different facts. Aggregated into one
  distribution per step index, each carrying the description it drew and its
  **own** `n`.
- **Three new arm selectors** — `--bare` (`marketpulse_bare`, labelled
  `local-bare`), `--cold` (labels the deployed arm `deployed-cold`; it
  deliberately **cannot** perform a restart) and `--deployed-only` (skips the
  local pair, which is what makes a deployed arm cheap enough to take twice
  around a restart), plus `--only-press` to skip Story 8.5's held-arrow arm.
- **The two plants were widened, not weakened.** The row plant now appends a
  duration cell per row and a three-paragraph synthesis block in the
  component's own shape, so the per-step reader and both synthesis milestones
  are proved **positively** — which is what makes their `null` on the real
  press path readable as a structural absence. `plants.proved` requires all
  five.

### The sweep

`docs/GAPS.md`: two titles corrected, one entry discharged, one half-discharged
entry closed, two entries re-owned by condition, two new entries, three flake
entries incremented, one fourth-flake entry discharged. `LIVE-REHEARSAL.md`
gained row **8.6**. `WORKSPACE.md` gained **§10**, this story's own account,
written at the story's close rather than deferred to the epic's.
`planning/epic-14-performance-scale-validation/EPIC.md` gained the hand-off
with AC 6b's figures. `CLAUDE.md` gained Story 8.6's paragraph and one
correction to Story 7.2's.

## What was found

### 1. AC 6a — the seven-step press path, four arms, every figure with its own n

All seven rows reached `completed` on **72 of 72** presses across the four
arms. Verbatim, the whole-run milestones:

```
local         (marketpulse, loopback, provider=none)   n=24
  firstRow         {"n":24,"p50":29.6,"p95":31,"max":31,"min":20.3}
  allRowsPainted   {"n":24,"p50":29.6,"p95":31,"max":31,"min":20.3}
  firstComplete    {"n":24,"p50":46,"p95":63.6,"max":69.1,"min":43.7}
  allTerminal      {"n":24,"p50":80.8,"p95":97.6,"max":170.8,"min":78.7}
  allCompleted     {"n":24,"p50":80.8,"p95":97.6,"max":170.8,"min":78.7}

local-bare    (marketpulse_bare — CI's own shape)      n=24
  firstRow         {"n":24,"p50":30.9,"p95":31.1,"max":31.3,"min":27.1}
  allCompleted     {"n":24,"p50":47.6,"p95":48.3,"max":63,"min":45.6}

deployed      (real network, warm container)           n=12
  firstRow         {"n":12,"p50":30.8,"p95":32,"max":32,"min":28.6}
  firstComplete    {"n":12,"p50":781,"p95":1112.2,"max":1112.2,"min":530.8}
  allCompleted     {"n":12,"p50":1414.2,"p95":4845.8,"max":4845.8,"min":1180.8}

deployed-cold (after one deliberate restart)           n=12
  firstRow         {"n":12,"p50":30.9,"p95":31.1,"max":31.1,"min":27.6}
  firstComplete    {"n":12,"p50":780.8,"p95":1061.9,"max":1061.9,"min":479.9}
  allCompleted     {"n":12,"p50":1245.8,"p95":2096.5,"max":2096.5,"min":1014.2}
```

**And the per-step figures, which are the point of the change** — step 6 is
`calculate_rolling_correlation`, the only tool that reads `market_bars`:

```
local         step 6  n=24  {"p50":56,"p95":69,"max":120,"min":44}
local-bare    step 6  n=24  {"p50":2,"p95":4,"max":11,"min":1}
deployed      step 6  n=12  {"p50":944,"p95":3973,"max":3973,"min":876}
deployed-cold step 6  n=12  {"p50":886,"p95":1397,"max":1397,"min":685}

local         steps 0–5  p50  1, 0, 0, 0, 0, 0 ms   (max 1 each)
local-bare    steps 0–5  p50  0, 0, 0, 0, 0, 0 ms
deployed      steps 0–5  p50  2, 0, 0, 0, 0, 0 ms
deployed-cold steps 0–5  p50  1, 0, 0, 0, 0, 0 ms
```

Each step carries the description it drew — step 5 reads
`["Calculate industry breadth"]` and step 6 `["Compare against the broad
market"]` on every arm — so no figure can be attributed to the wrong tool.
**Story 7.7's `n = 1` weakness is gone.**

**Three caveats, each stated rather than implied.** Every absolute is a
**browser** figure and carries the ×1.00 caveat (Task 4.8.4), never the Node
tight-loop one. Both local arms are **loopback**. Every milestone is
**paint-anchored on the frame after the one that first saw it**, so each is an
upper bound.

### 2. The deployed-cold arm refuted its own hypothesis, and that is the finding

`docs/GAPS.md` predicted a cold penalty — Story 7.7's own `5,943.5 ms` first
deployed press, with a `/health` reading taken before the arm rather than at
that press, had been read as cold-start. **It is positively contradicted.**
The genuinely cold press (press 1 of `deployed-cold`, container uptime
**15.1 s** read immediately before the arm) cost **2,096.5 ms** whole-run and
**1,397 ms** at step 6. The **warm** arm's own press 1 cost **4,845.8 ms** and
**3,973 ms**. The cold arm's p50 is _below_ the warm arm's at both the run
level (1,245.8 against 1,414.2) and step 6 (886 against 944).

**The honest reading**: the first press against a freshly-opened page costs
more than the first press against a freshly-restarted container — a
connection-and-bundle effect rather than a heap one. **The honest limit**:
only press 1 of the cold arm is genuinely cold; presses 2–12 are a
post-restart **warm** distribution, so `n ≥ 10 cold presses` is met in letter
and not in spirit.

### 3. AC 6b — the per-batch cost is zero, measured as a comparison and taken twice

```
run 1   perBatchWith     n=400  p50 0.113 ms  p95 0.126  min 0.106  max 0.199
        perBatchWithout  n=400  p50 0.113 ms  p95 0.124  min 0.107  max 0.182
        calibrator       1.252 ms before → 1.244 ms after

run 2   perBatchWith     n=400  p50 0.107 ms  p95 0.116  min 0.100  max 0.171
        perBatchWithout  n=400  p50 0.107 ms  p95 0.117  min 0.100  max 0.167
        calibrator       1.246 ms before → 1.241 ms after

        invocationFirst      n=400  p50 0.008 ms  p95 0.010  max 0.156
        invocationMemoised   n=400  p50 0.000 ms  p95 0.000  max 0.003
```

`with` is the shipped `overviewPassOf(inputs, industryBreadth)`; `without` is
that body with Task 8.6.1's two added lines removed — a **reconstruction**,
labelled as one, because nothing in this tree builds the old shape any more.
Interleaved one arm per iteration, 300 warm-ups, calibrator in **its own
loop**, on an all-observed 516-security input against the built artefact. **The
two arms agree to the instrument's own resolution at the median in both
runs**, which is the expected answer for a lazy accessor and is now measured
rather than assumed.

**Re-measure rather than subtract** was honoured: nothing was subtracted from
Story 4.4's **3.497 ms**, which is a dated **pre-repair** measurement this
repository already annotates as such, nor from the post-repair **1.521 ms**,
whose composition is still unmeasured.

**Epic 14's `/` backend clause, evaluated in writing: UNFIRED, both halves.**
The subscribe action still carries `bars:`/`updatedBars:` and nothing else; no
new call site of `buildMarketOverview` or `overviewMessage` exists, and
`the-aggregate-has-three-producer-paths` and
`one-producer-of-the-overview-aggregate` both hold. The verdict and the figures
are written into that epic's own `EPIC.md`.

### 4. The synthesis milestones are structurally null on the press path, and the plant is what says so

`synthesisPainted` and `synthesisClaimed` came back `null` on **all 72
presses** of all four arms. That is Gate 1 decision 4 — the block draws on
`/investigations/:id` alone — and it is exactly the case where _it never
rendered_ and _the recorder never attached_ are one output. The plant
recovers both at **332.6 / 319.6 / 332.2 ms** against planted delays of
150 + 150 ms, on three of the four arms, so the absence is readable as an
absence. **Recorded as a limitation rather than a result**: this task did not
build a timed arm for the workspace route, so _how long the composed block
takes to paint on its own route_ is still unmeasured anywhere.

### 5. The `docs/GAPS.md` sweep, and the one correction that matters most

**Two titles carried stale counts** and the bodies beneath them were true,
which is the failure shape this sweep exists to avoid — and it had already
happened:

- _Four of the pipeline's six steps…_ → **_Five of the pipeline's seven steps
  can never draw a figure on a gated machine, and the other two draw an `ok`
  whose every count is zero_**, with the measured gated figure added (24
  presses against `marketpulse_bare`, all seven `completed`, `p50 47.6 ms`) and
  the observation that **a smaller denominator makes the zero look _more_
  confident**: `0 of 20` reads as a tidy census where `0 of 501` reads as _we
  heard from nobody_.
- _The six claims have never been produced…_ → **_The claims have never all
  been produced against a real store together, and the pipeline is EIGHT claims
  now rather than six_**, with half of it discharged by Task 8.6.2's own
  real-backend read and the residue moved to the new `SUPPORTED` entry.

**One entry discharged in full**: the correlation tool's two database reads,
now timed at `n = 12` on each side of a deliberate restart, with the cold-start
inference contradicted. **One fourth-flake entry discharged**:
`investigation-workspace.spec.ts`'s strict-mode violation, whose diagnosis in
that entry was right in every particular.

**Two entries re-owned by condition rather than by a story's name.** The
zero-peers/no-sentence gap arrived a **third** time (a no-industry subject gets
an `inapplicable` step, which mints no finding, so the synthesiser composes
nothing and nothing says why) — and the previous re-owning had named _Epic 8's
evidence workspace_ as the likely home, which shipped without acting, exactly
as Story 6.9 found two other entries doing. It is now owned by _the first wire
event in this product that states why something was NOT produced_. And Story
7.2's AC 2 — _"a reader meets no visible difference"_ — was **already false**:
corrected in `CLAUDE.md` with the glyph half left standing, because every
settled row does still draw the same tick and only the sentence beneath differs.

**Two new entries.** `SUPPORTED` on the synthesis, worded as a **permanent
structural fact** rather than a current gap. And the concurrency entry below.

**Condition 2 of _an aggregate is checkable by nothing_ FIRED**, as the brief
predicted it might: the industry figure's three counts **cannot** be
reconstructed from anything the browser received, because the overview frame
carries per-security figures only for the four proxies, the eleven sector
benchmarks and the ten mover rows — never for the twenty members of a group.
What **is** externally checkable is the group's own name, against
`GET /securities`' `industry` field.

### 6. The contention pattern, with the honest split — and one of four was NOT contention

The orchestrator routed a four-occurrence pattern to this task and then
corrected it before the task began. The corrected version is what was written:

- **`investigation-workspace.spec.ts:308` was a REAL racing assertion, not
  contention**, and it was mis-filed for **three consecutive tasks**. CI named
  it on PR #785: `strict mode violation … resolved to 2 elements` — the drawn
  sentence and its visually-hidden twin, with the live region filling only once
  `pastCoverThreshold` is true at **160 ms**, so the locator matched **one**
  element before that instant and **two** after it. **Concurrency changed the
  timing; the ambiguity was always there.** Repaired in Task 8.6.4 by scoping
  to the drawn sentence (verified in the tree: that assertion now reads
  `page.getByRole("list").getByText(CONNECTION_LOST)`), proved in both
  directions.
- **The other three** — the degraded grid's widths, the process suite's socket
  and SIGTERM tests — remain unexplained by anything but concurrency and have
  **not** been shown to be defects.

**So the entry does not claim all four were contention.** What it claims is
that **a four-worker run exposing a real racing assertion is the instrument
working**, and that **a contention verdict is a hypothesis about a cause** —
with this story's own worked example of it being wrong. The discriminator
across all four readings is **worker count, not load**: a `verify` run failed
at load **2.91** and the same suite alone passed twice at **12.87**; a scoped
one-worker browser re-run cleared six failures at **29.33** after a four-worker
run failed them at **41.79** and at **3.76**.

**Three flake entries were incremented rather than left stale**, with the
figures Task 8.6.1's own Gates section holds: a **twelfth** occurrence for
`burst-absorption` (and the first that happened locally rather than on a CI
runner), an **eighth** session for `overview-degraded-grid` (at a new width
pair, 1440 and 390), and a further occurrence for `live-mark` with the note
that its measured one-in-five rate is a **four-worker** rate.

### 7. An honest limit on the panel-height re-take

The `Abnormal-move indicators` entry's owner condition — _the first story that
adds anything else to this region_ — **fired**, and the amendment carries Task
8.6.1's own probe figures (**983.5 px at 1440×900** and **1095.5 px at
390×780** with seven rows, against this entry's own 763/781 px with six). **The
focus-clearance half was NOT re-taken by this task** and the amendment says so;
the two sets of figures are also over different content (claims against
refusals), which is stated rather than smoothed.

## Gates

Verbatim, on Node **v24.20.0** (`/opt/homebrew/opt/node@24/bin` first on
`PATH`; the shell's default is v23.2.0, under which pnpm cannot bootstrap).
`uptime` read **before** each heavy run, never during.

```
$ uptime
12:22  up 39 days, 21:36, 2 users, load averages: 3.43 3.69 3.91

$ pnpm lint
$ eslint . --max-warnings 0
   (no output)                                            exit=0

$ pnpm format:check
All matched files use Prettier code style!                 exit=0

$ pnpm invariants
111 invariants hold.                                      exit=0

$ pnpm links
728 documents, 2153 cross-file links, 39 anchor links, 0 broken.   exit=0

$ pnpm test:scripts
tests 21   pass 21   fail 0                               exit=0

$ pnpm --filter @marketpulse/shared test     Tests  866 passed (866)    exit=0
$ pnpm --filter @marketpulse/backend test    Tests  1634 passed (1634)  exit=0
$ pnpm --filter @marketpulse/frontend test   Tests  2502 passed (2502)  exit=0
```

Each exit code above was captured with `echo "exit=$?"` on the gate itself
rather than through a pipe, since a piped gate reports its tail's status.
**`pnpm format:check` went red first** (four Markdown files) and was repaired
with `prettier --write` on those four, then re-run clean.

**The three package suites were run SEQUENTIALLY rather than through
`pnpm test`**, deliberately: `pnpm -r run test` is the parallelism this task's
own new `docs/GAPS.md` entry is about, and running it would have been the
instrument plant that entry describes. **No `Unhandled Errors` block in any of
the three** — grepped for (`grep -c "Unhandled Errors"` reads `0` on each),
never inferred from the exit code.

`pnpm build` ran clean before the arms — the instrument drives
`dist/index.js` and the built frontend, and `pnpm invariants` reads
`apps/frontend/dist/`. `pnpm store:bare` ran immediately before the
`local-bare` arm (`marketpulse_bare: 516 securities, 0 bars.`), so that figure
is about CI's shape rather than about whatever Task 8.5.5's `--live-feed` arm
last wrote there.

### Which checks were deliberately left to the Product Owner, and the one that is not owed

- **The full `pnpm e2e` and the whole `pnpm verify`** are the Product Owner's
  by this task's own instruction, and were not run here.
- **`pnpm test:database` is not owed.** This task touches no migration, no
  query, no row mapper, no schema and no source file at all; its only
  executable changes are two root scripts and an instrument. Nothing in the
  diff can move a database test.
- **No browser spec was run because none was touched** — and no product file
  was either, so there is nothing in this diff a browser could see.

### The plants, per arm, verbatim — and every arm reported here caught all of them

> **The warm `deployed` arm's row/milestone/duration plant line was missing
> from this block until 2026-12-28, when Task 8.6.6 pasted it back from the run
> log.** It was a transcription omission and nothing more — the flag is set in
> the instrument, the arm ran it, and the restored line below is verbatim from
> that run's own output.
> The figures were never in doubt; their **plant evidence** was, and this
> story's own rule is that _it never rendered_ and _the recorder never
> attached_ must not be one output. The heading's claim now matches all four
> arms rather than three of them.

```
local         plants: rows {"firstRow":182.6,"allRowsPainted":182.6,"firstComplete":332.6,
                            "allTerminal":332.6,"synthesisPainted":332.6,"synthesisClaimed":332.6}
                      (allCompleted null: true, durations recovered 7/7)
              block 120 ms — LoAF [135] longtask [120] rAF-gap [116.7]   PROVED true

local-bare    plants: rows {"firstRow":170,...,"synthesisClaimed":319.6}
                      (allCompleted null: true, durations recovered 7/7)
              block 120 ms — LoAF [135.7] longtask [120] rAF-gap [116.6]  PROVED true

deployed      plants: rows {"firstRow":177.1,"allRowsPainted":177.1,"firstComplete":328.7,
                            "allTerminal":328.7,"synthesisPainted":328.7,"synthesisClaimed":328.7}
                      (allCompleted null: true, durations recovered 7/7)
              block 120 ms — LoAF [136.3] longtask [120] rAF-gap [133]    PROVED true

deployed-cold plants: rows {"firstRow":180.5,...,"synthesisClaimed":332.2}
                      (allCompleted null: true, durations recovered 7/7)
              block 120 ms — LoAF [136.1] longtask [120] rAF-gap [132.1]  PROVED true
```

`longtask` is reported **separately and never substituted** for
`long-animation-frame` — this pair has already disagreed in this repository.
The **negative** halves: `allCompleted` comes back `null` on a plant that
deliberately never reaches it, and the synthesis recorder returns `null` on
every real press while recovering both milestones off the plant.

### The two production actions, both inside the grant

1. **24 deployed presses, split 12 before and 12 after the restart.** The
   grant is _~24 presses_; splitting them is what lets one restart serve both
   arms, as the grant's own wording anticipates. `GET /investigations` read
   `{"investigations":[],"total":0}` after the restart and `total: 12` after
   the cold arm, so **five rows and a `Showing 5 of 12` denominator are
   visible to every visitor of `/` until the container next restarts.**
2. **One container restart**, through `az containerapp revision restart` on
   revision `marketpulse-backend--0000629` → `"Restart succeeded"`.
   `/health`'s own `uptimeSeconds` fell from **10,665 s to 9 s** (polled,
   because the old replica served eleven requests after the command returned)
   and the investigation store was empty, which is how the restart was
   confirmed rather than assumed.

**And the twelve rows were gone 75 minutes later, with no further action from
anybody.** Checked at the end of this task: `{"investigations":[],"total":0}`,
`/health` reporting **2,904 s** of uptime — a process that began roughly 27
minutes **after** the deliberate restart and is not the one that served the
cold arm. `maxReplicas` and `minReplicas` are both **1**, so it is not a
second replica answering. Either the platform recycled the replica on its own
or the restart's rolling replacement completed later than its
`"Restart succeeded"` suggested; **neither reading is asserted**, and the
observable fact is written into `docs/GAPS.md`'s own zero-state entry: the
region's `No investigations yet.` becomes true again at a cadence nobody
controls, not only at a deploy. It also means the visitor-visible window this
task's grant describes **closed on its own, sooner than the grant assumed**.
The warm arm's own figures are unaffected — `/health` read **10,665 s** of
continuous uptime immediately before it.

**No second restart, no configuration change, and no write that is not a real
investigation.** The deployment was confirmed current with `main` before the
arms (`gh run list --workflow=deploy.yml` → `success … 2026-12-28T00:43:44Z`,
matching the container's own uptime), so the deployed arms measure the
seven-step pipeline rather than the six-step one.

### The break, and the harder plant beside it

`pnpm break` refuses a target with uncommitted changes, so both ran against
the committed tree.

```
$ pnpm break the-spec-undercounts-the-pipeline
✓ planning/PRODUCT_SPEC.md broken → red → restored byte-identical.
  matched: the-spec-lists-every-shipped-tool
```

**And the defect the next author actually writes, performed by hand so the
clause could be read rather than the verdict line** — an eighth
`toRunnableTool(` appended inside `investigationTools` with nothing in the
spec moved:

```
  ✗ the-checklist-seeds-one-row-per-tool
  ✗ the-spec-lists-every-shipped-tool
    `planning/PRODUCT_SPEC.md` §17 says the pipeline runs 7 tool(s) while
    `investigationTools` in `apps/backend/src/index.ts` runs 8.
  ✗ the-analytical-tool-registry-is-one-class
3 of 111 invariants failed.
```

**An assertion failure with the other 108 still collecting**, naming the right
two numbers — not a parse error and not a different clause. It also
demonstrates the registry entry's own stated reason for planting on the spec
instead: the registry-side plant turns **three** checks red at once, which is
proof of three things and a clean read of none of them. Restored with
`git checkout -- apps/backend/src/index.ts`; `111 invariants hold.`

## For a stakeholder

The product specification now says what the product does. A seventh
analytical tool shipped five days ago and the spec's own tool list had never
named it; two of its sections still illustrated breadth with a percentage this
product refused in October, in a decision that was written down once and
carried nowhere. All four sections are reconciled, with the original wording
left standing beside each correction, and the tool count now has a build check
behind it — because a note saying something is guarded reads exactly the same
whether it is or not.

Beside that, the first real figures for a seven-step investigation. Pressing
`Investigate` paints every row in about **30 milliseconds** on every machine
tried, including the real deployed one, and finishes in **81 ms** on a
developer's store, **48 ms** on a store with no market data at all, and about
**1.3 seconds** against the deployment — where one step, the correlation
against the broad market, is roughly two-thirds of the wait. That step's cost
had only ever been read once, from a single press; it is now read on every
press of all four runs, and the deployed container was deliberately restarted
to ask whether a cold start is worse. **It is not** — the slowest press of the
whole exercise was the first press against a freshly-opened page on the warm
run, at 4.8 seconds, and the genuinely cold press cost less than half of it.
The new seventh step costs nothing measurable per market update: measured with
it and without it, interleaved, twice, the two answers were identical.

**What is honestly not finished.** The strongest version of the composed
claim — the one that reads `SUPPORTED` — cannot be produced on any machine in
this repository, permanently, and has therefore been drawn nowhere; only the
deployed product during a trading session can show it. And nobody has sat down
and looked at any of this: the rehearsal ledger now carries a row for it,
unwatched, and the question it asks is one no measurement answers — whether a
summary sentence built over two refusals reads as careful or as broken.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
