# Task 8.6.5 — The spec reconciliation and the seven-step cost

**Status:** In progress — 2026-12-28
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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
