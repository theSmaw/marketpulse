# Task 8.6.2 — What the row says: the claim, the refusals, and the ceiling

**Status:** Complete — 2026-12-27 — the row names its group, and the
ceiling moved to **104 on a probe of a drawn line** rather than on an
argument. **The prediction handed to this task was refuted by a factor of
about three, and the diagnosis beside it was wrong too**: a 105-character
claim draws **two** lines at 390, not three, because the confidence mark
is inline at the head of the first line — and the byte-identical probe the
Gate blamed on a stale shared build was really `ClaimsAtTheCeiling`'s
`·c·c·c…` padding being **one unbreakable token** that overflows instead of
wrapping, so that story's row height was independent of the constant it
exists to measure. (A stale build was present too, separately, and needed
`tsc -b --force` plus a Storybook restart.) The ceiling cost **no pixels**:
rows are 65–66 px at 390 with a 104-character claim, identical to the
figure recorded for a 72-character one.

**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** 8.6.1

## Objective

A step that appears and answers is half a feature; what it **says** in each
of its states is the other half, and this is the task where
`CLAIM_CEILING`'s own reversal trigger — _the first claim a tool wants to
mint that this constant refuses_ — actually fires.

Measured at Gate 1 rather than predicted: `breadthClaim`'s shipped grammar
with a **sector** name is **80 characters** at worst case against a ceiling
of **72**, and industry labels are longer still
(`Pharmaceuticals, Biotechnology & Life Sciences` is 45). So either the
grammar changes or the ceiling does, and the ceiling's own wording says
the new figure comes from **a probe of a drawn claim**, not from a number
chosen.

## Settled at this task's own Gate — 2026-12-27

Three decisions, each taken with a measurement in front of the Product
Owner rather than from the task file's predictions. **Two of this task's
own premises were false.**

**1. The claim NAMES the industry, and `CLAIM_CEILING` is raised to a
PROBED figure.** Measured against the real curated labels: **every**
grammar that names the group breaches 72, because industry labels run to
**46 characters** (`Pharmaceuticals, Biotechnology & Life Sciences`) where
sector labels run to 22. The task file's own prediction — that a sector
grammar breaches at 80 — understated it by a third:

```
A  label — figures + tail      103  BREACH
B  figures in label + tail     104  BREACH
C  label — figures, no tail     85  BREACH
D  tightest expressible          77  BREACH
shipped (unlabelled, 8.6.1)     54  fits
```

So the constant moves, and it moves to **the figure `pnpm probe` returns
for a drawn claim**, which is what that constant's own reversal trigger
asks for and what `docs/GAPS.md` records as owed and never taken. **Design
the grammar to the probed budget**, not the other way round: if the budget
is under 103 the full label does not fit and the grammar tightens.

**2. There is NO thinness refusal — AC 2's first bullet is struck, on a
measurement.** See `STORY.md`'s own dated strike. Breadth is a **census of
a group, not a sample estimate**, so no standard error grows as the group
shrinks and there is nothing to derive. The outcome taxonomy is therefore
**already complete as 8.6.1 shipped it** — three arms, not four:
`ok` (+`POSSIBLE` at `measured === 0`), `refused: no-aggregate-yet`, and
`inapplicable: no-industry`. **This task adds no outcome.**

**3. The all-zero collision dissolves for free.** The two breadth rows
only read identically when both are all-zero — with real data the
denominators separate them (`of 501` against `of 20`). Naming the group
fixes it in every state, so there is no second state to design.

### The measurement I attempted, got wrong, and am handing on

I probed `ClaimsAtTheCeiling` (which pads to `CLAIM_CEILING` by
construction, so it self-adjusts when the constant moves — the right probe
target). Baseline at 390: rows **374×65–66**, grid `13 280 49`, row tracks
`18 35` — an 18px description line over a **2-line** claim in a **280px**
column.

Then I raised the constant to 104, rebuilt `@marketpulse/shared`, re-probed
— **and got byte-identical output.** Storybook served a **stale build of
the shared package**, so the probe measured the old constant. That is the
same trap `CLAUDE.md` records for `composes` changes: _restart the dev
server before believing any measurement_. **The figure was discarded
rather than reported**, and the constant was reverted to 72.

**So the probe is still owed, and the method matters:** **restart
`pnpm dev`** after moving the constant, then re-probe. Treat as a
**prediction to falsify**, not a figure: 72 characters drew 2 lines in a
280px column, so ~36 characters a line, which puts a 103-character claim
at **3 lines — about +18px on the one affected row**. Confirm or refute it
with the restart done.

> **Amended 2026-12-27 — BOTH halves of the paragraph above are wrong, and
> the real cause is a better finding than the one I guessed.** Left
> standing as the record of what I did and concluded; corrected here rather
> than rewritten.
>
> **The prediction was refuted by about a factor of three.** The budget at
> 390 is **116 characters in two lines**, not ~72, measured by escalating
> real prose: 105/112/114/116 chars all draw **two** lines (`rows 18 35`,
> `18 36`), and 117 is the first to draw three (`rows 18 52`). The reason
> my arithmetic was out is that **the confidence mark is drawn inline at
> the head of the first line** (`CONFIRMED` is 86 px of the 280 px
> column) — so a 72-character claim was never filling two lines; it was
> ~30 characters on a mark-shortened first line and the rest on a
> mostly-empty second. At 768/1024/1440 every one of these is a **single**
> line.
>
> **And the stale build was not what made the probe byte-identical.** The
> restart was done — Storybook killed, `node_modules/.vite` cleared — and
> the output was **still** identical at 104, with a screenshot showing 38
> padding characters visibly drawn. The real cause is
> `ClaimsAtTheCeiling`'s own `·c·c·c…` padding: **a run with no space in it
> is one unbreakable token**, so it overflows the claim column instead of
> wrapping, and that story's row height was therefore **independent of the
> constant it exists to measure**. Repaired by making the pad unit a space
> plus the level's initial.
>
> **A stale build was real, separately, and is worth keeping:** under a
> running `pnpm dev` (`tsc -b --watch`), a plain
> `pnpm --filter @marketpulse/shared build` does **not** re-emit —
> `dist/` still read 72 seconds later. `tsc -b --force` did. So my
> instinct was right about a stale build existing and wrong about it being
> the cause, which is the worst shape a diagnosis can take: a true
> observation attached to the wrong effect.
>
> **The ceiling cost no pixels at all.** Rows are 65–66 px at 390 with a
> 104-character claim — identical to the figure recorded above for a
> 72-character one.

### The gates I own, and two errors of my own in taking them

**`pnpm verify` green, whole**, on a machine at load **3.76**:
`107 invariants hold.` · shared **852** · backend **1620** · frontend
**2483** · scripts 21 (`fail 0`) · process 64 · `exit=0`. No
`Unhandled Errors` block in any suite.

**The longest producible claim was re-enumerated independently** — over all
25 curated labels × both bases × every reachable partition of every
reachable `measured` — and reproduces the implementer's figure exactly:
**104 characters, with zero headroom**, at
`Pharmaceuticals, Biotechnology & Life Sciences — 0 up, 10 down, 13 flat
of 23 measured in the last 5 min`. So the ceiling is the longest producible
claim and not a character more, and 104 is the next multiple of eight.

**`pnpm e2e` whole: 4 failed · 17 skipped · 369 passed (11.8m)**, begun at
load **3.76** — a genuinely settled machine, unlike the previous run's
41.79. All four pass at one worker:

| Spec                                       | Full run (4 workers) | Scoped (1 worker)                  |
| ------------------------------------------ | -------------------- | ---------------------------------- |
| `overview-degraded-grid` @1440 / 768 / 390 | failed               | **4 passed (1.9m)**, at load 14.16 |
| `investigation-workspace.spec.ts:308`      | failed               | **9 passed (7.3s)**                |

**So the discriminator is worker count, not load** — it failed from 3.76
and passed from 14.16, which is the opposite of what a load explanation
predicts. The degraded grid's own `docs/GAPS.md` entry already names
`--workers=1` isolation, consistent with this.

**One new characterisation worth recording rather than absorbing**:
`investigation-workspace.spec.ts:308` has now failed in **two consecutive
full runs at four workers and passed scoped in both** — a reproducible
concurrency sensitivity rather than a rare flake, and **local-only**, since
CI's own `e2e` passed that spec on PR #780. Routed to **Task 8.6.5**, which
owns the `docs/GAPS.md` sweep, with these figures.

**Two errors of mine in taking these gates, named rather than tidied:**

1. **I destroyed the first full run's diagnostics with my own pipe** —
   `pnpm e2e 2>&1 | tail -8`, so the background job retained eight lines
   and no failure messages. That is this repository's own _read the
   runner's output, not the verdict line_, and I piped the output away.
   The re-runs had to establish by experiment what the log would have
   stated.
2. **One commit landed with its `pnpm links` gate not actually run.** The
   shell's `node` had become **v23.2.0** — Homebrew's default `node` link,
   where `node@24` is keg-only — and pnpm cannot bootstrap under it at all
   (`ERR_UNKNOWN_BUILTIN_MODULE`), exactly as `CLAUDE.md` records. `git
commit` needs no pnpm, so the commit succeeded while the gate had
   silently not executed. Re-run afterwards under
   `/opt/homebrew/opt/node@24/bin`: **728 documents, 2,153 links, 0
   broken.** The lesson is the shape of it — **a gate that cannot start
   and a gate that passes look identical when its output is piped away.**

## What the user can see when this lands

**The seventh row's own sentence, and its confidence mark, in every state
a reader can reach** — a real count against a named industry and a stated
denominator; a refusal for an industry too small to count honestly; a
sentence saying the question does not arise for a security with no
industry; and the all-zero count that is every gated machine's permanent
answer, marked `POSSIBLE` rather than refused.

## Work

**The claim grammar.**

- A sibling of `breadthClaim` in `packages/shared/src/finding-claim.ts`,
  taking the group's name. Its rules are that function's own, read off the
  file rather than guessed: **counts, never percentages** (§9's 2026-10-07
  amendment, and §11's example is a live site of the percentage it
  refused); the denominator **is** the figure; no intensity adjective
  (`high` is a reserved band word); **no verdict adjective**; past tense,
  one clause, no terminal stop; the investigated ticker never named, a
  **reference entity** named instead.
- **Two tails for two bases**, as the market claim already has — the
  observed window and the session — because the basis is inherited from
  the one pass and must be stated rather than assumed.
- **The counted noun must agree with its own count.** This has shipped
  wrong twice already (`1 are high`, in two separate builders, in the one
  topology sentence a listener hears). An industry of **2** members is a
  real, reachable population here, so make the noun **one function keyed
  on the denominator**, test it at 1 and 2, and assert **distinctness**
  rather than a table of expected strings.

**The ceiling.**

- Enumerate the **longest producible** claim across all 25 industry labels
  × both bases × the real count range, by computation rather than by eye.
- Then take the figure the trigger asks for: **`pnpm probe` of a drawn
  claim at 390**, which `docs/GAPS.md` records as owed and never taken
  (`CLAIM_CEILING` is currently a measurement of the producers, not of a
  rendered line). Raise the constant to the measured figure, or constrain
  the grammar to fit — **with the measurement in hand either way**.
- Whichever is chosen, record it as a decision with its alternative. If
  the constant moves, every existing producer's unit test that asserts
  against it moves with it.

**The outcome taxonomy — four arms, each with a producer.**

| Outcome           | Word                                    | Reachable where                                  |
| ----------------- | --------------------------------------- | ------------------------------------------------ |
| `refused`         | an industry too small to count honestly | 5 of 25 groups — 2, 4, 4, 7, 8 members           |
| `refused`         | `no-aggregate-yet`                      | every machine, before the first browser connects |
| `inapplicable`    | `no-sector`                             | the four index ETFs (`SPY`/`QQQ`/`DIA`/`IWM`)    |
| `ok` + `POSSIBLE` | every count zero, stated denominator    | **CI and this laptop, permanently**              |

- **The thin-industry floor is DERIVED, not chosen.** This product derives
  such floors (`n ≥ 2500` from `50/√n ≤ 1`; the band floors from 34,318
  measured scores) and refuses chosen ones. If no honest derivation
  exists, say so plainly and prefer **a stated small denominator over a
  refusal** — which is `get_market_breadth`'s own answer and is the
  strongest reading of AC 2's "following this product's existing refusal
  taxonomy rather than inventing one". **Route the choice to the Product
  Owner rather than picking an integer.**
- **`nothing-observed` must not be used** — `TOOL_REFUSALS`' own docblock
  keeps it apart from `no-aggregate-yet` by name, and _we have an
  aggregate and it counted nothing_ is a real measurement.
- **The eleven sector SPDRs are an open question, not an assumption.** A
  sector ETF is the benchmark _of_ a group rather than a member of it, and
  a count over its own constituents is arguably the most useful read such
  a page could show — but `compare_securities` answers `is-benchmark` for
  the analogous question. Decide it explicitly and record the reasoning;
  the fifteen landmarks are excluded from the count itself either way, by
  the same positive-membership rule `breadth-is-counted-over-the-equities-alone`
  already enforces.

**Confidence.**

- `measured === 0` → `POSSIBLE`, `measured > 0` → `SUPPORTED`, refusal →
  `UNKNOWN` (a type-level literal, not a branch). This is
  `get_market_breadth`'s own floor reused verbatim, and its docblock
  argues at length that it is **not an invented threshold**.

## Boundaries

- **No synthesis** — Tasks 8.6.3 and 8.6.4.
- **No change to `get_market_breadth`'s own claim or floor.** The two
  claims sit two rows apart and must read as siblings; that is a reason to
  match it, not to revisit it.
- **Do not close Story 7.2's AC 2** (every outcome drawing the same
  completed tick). Its residue is narrower than it is quoted and its
  current wording is already false, so it can never fire — re-own it with
  a real condition in Task 8.6.5's sweep instead of fixing a glyph
  vocabulary shared with `/`'s `Current investigations`.

## Done when

1. The seventh row draws a real counted sentence naming its industry and
   its denominator, in both bases, within whatever `CLAIM_CEILING` ends
   this task as.
2. The ceiling decision is recorded with the **probe figure** behind it,
   and the longest producible claim is enumerated rather than estimated.
3. All four outcome arms have a named producer, and each is exercised by a
   test that can tell it from the other three.
4. The counted noun is asserted at a denominator of **1** and **2**, by
   distinctness rather than by expected string.
5. A security with no industry draws the `inapplicable` sentence and **no
   confidence mark** — Task 7.3.5's shipped treatment, reused.
6. `pnpm verify` green; `pnpm probe` output quoted verbatim in this file's
   record.

## What was done

**One thing, as the Gate settled it: the claim names its industry group,
and `CLAIM_CEILING` moved to a probed figure to let it.** No outcome was
added, no refusal was added, and `get_industry_breadth`'s three-arm
taxonomy is untouched.

### The claim

`industryBreadthClaim(industry, counts)` in
`packages/shared/src/finding-claim.ts` — **grammar A**, the group's name,
an em dash, and `breadthClaim`'s own sentence:

```
Semiconductors & Semiconductor Equipment — 18 up, 2 down, 0 flat of 20 measured on 2026-09-11
```

It **delegates** rather than restating, which is the whole design: the
figures are built by the function the market-breadth row already uses, so
the two rows two apart on one checklist cannot drift into two grammars for
one quantity, and **both tails come for free**. What it adds is exactly the
one fact the market claim has no need of — which population.

**Why A rather than C or D.** All four candidates fit the probed budget
(below), so the budget did not force a tightening, and A is the only one
that keeps `breadthClaim`'s own stated rule — _it opens with the POPULATION
and never with a ticker_ — **literally** rather than implicitly, in the
`subject — what about it` em-dash shape `refusalClaim` and
`inapplicableClaim` already spend. C drops the tail, which deletes the
basis a reader needs to know whether they are looking at the last five
minutes or at a session; D drops `measured`, which is the denominator the
three counts partition.

**No counted noun was introduced, deliberately.** `57 up, 57 down, 57 flat
of 57 measured` has no noun to pluralise — `measured` is a participle — so
there is no `1 are high` to ship a third time. Done-when 4 is met in the
form it was asked for: the sentences at a denominator of **1** and of **2**
are asserted **distinct** rather than against a table of expected strings,
plus an assertion that neither contains a noun that would have had to
agree.

### The ceiling: 72 → 104

**Enumerated, not estimated** (Done-when 2), in
`tool-industry-breadth.test.ts` over the real curated file: all 25 industry
labels × both bases × **every reachable partition of every reachable
`measured`**. The longest producible claim is **104 characters**, and 104
is _itself_ the next multiple of eight, so the rounding rule the original
figure used lands exactly on the measurement — the ceiling is the longest
producible claim and not a character more.

**The enumeration earned its keep by refuting the hand arithmetic beside
it, which said 105.** A worst case built from the longest label and the
largest group describes a claim this product cannot produce:
`Pharmaceuticals, Biotechnology & Life Sciences` is 46 characters over
**23** members, while the 57-member group is `Capital Goods` at **13**. The
two maxima are in different rows of the curated file and never meet, and
the long label binds — three two-digit counts cannot sum to 23, so its
figures reach 2+2+1+2 digits rather than 2+2+2+2.

### The probe, which this constant has owed since 2026-11-23

`pnpm probe --story investigations-investigationchecklist--claims-at-the-ceiling`,
at 390 — the binding width; at 768, 1024 and 1440 every one of these claims
is a **single** line (`rows 18 19`/`18 20`). Reading each row's resolved
grid tracks in the 280px claim column, against **real prose** of each
length:

```
105 chars   rows 18 35   two lines
112 chars   rows 18 35   two lines
114 chars   rows 18 36   two lines
116 chars   rows 18 36   two lines
117 chars   rows 18 52   THREE lines
120 chars   rows 18 52   THREE lines
```

**The drawn budget at 390 is 116 characters in two lines.** The ceiling
sits twelve inside it, and so does the longest claim the mint can emit. At
the ceiling, verbatim from the final run:

```
=== 390 × 780   document scrollHeight 780
  checklist             358×450  @16,16  ⚠ scrolls 450/454 (+4)
  row                    374×65  @8,12  flex 0 1 auto  grid 13 280 49  rows 18 35
  row                    374×66  @8,77  flex 0 1 auto  grid 13 280 49  rows 18 36
  row                    374×66  @8,143  flex 0 1 auto  grid 13 280 49  rows 18 36
  row                    374×66  @8,208  flex 0 1 auto  grid 13 280 49  rows 18 36
  row                    374×65  @8,274  flex 0 1 auto  grid 13 280 49  rows 18 35
  row                    374×66  @8,339  flex 0 1 auto  grid 13 280 49  rows 18 36
  row                    374×66  @8,404  flex 0 1 auto  grid 13 280 49  rows 18 36
```

**65–66 px, grid `13 280 49`, tracks `18 35`/`18 36` — byte-identical to
the baseline this task was handed at a 72-character ceiling.** Naming the
industry costs **no height at any width**. The baseline was reproduced
first, before anything moved, exactly as the Gate's hand-off asked.

**A character count is a proxy for a pixel budget**, and the figures above
were taken against prose rather than against padding; a claim of unusually
wide glyphs could break one character earlier, which is part of why the
ceiling sits twelve short of the boundary rather than at it.

### The prediction, refuted — and the diagnosis beside it, also wrong

The Gate handed down _72 characters drew 2 lines in 280px, so ~36
characters a line, so a 103-character claim is 3 lines, about +18px on the
affected row_. **It is wrong by roughly a factor of three**, and the reason
is visible in the screenshot and in nothing else: the **confidence mark is
drawn inline at the head of the first line** (`CONFIRMED` is 86px of the
280px column, `POSSIBLE` 71px). So a 72-character claim was never filling
two lines — it was ~30 characters on a mark-shortened first line and the
rest on a full-width second, with most of line two empty.

**And the byte-identical probe the Gate attributed to a stale build was
really a defect in the probe target.** `ClaimsAtTheCeiling` padded with
`·c·c·c…`, a run with no space in it, which CSS line breaking treats as
**one unbreakable token**: it overflowed the claim column rather than
wrapping, so the row height was _independent of the constant the story
exists to measure_. Proved rather than assumed — the constant was raised,
the package rebuilt, Storybook restarted with its Vite dep cache cleared,
and the screenshot showed the new, visibly longer `·c` tail **drawn** while
the grid tracks did not move by a pixel. The padding is now a **space plus
the level's own initial**, so the story moves when the constant does, with
a dated amendment in its docblock saying why.

**A stale build was ALSO present, separately, and is worth knowing.** Under
a running `pnpm dev` (`tsc -b --watch`), a plain
`pnpm --filter @marketpulse/shared build` did **not** re-emit — `dist/`
still read `CLAIM_CEILING = 72` three seconds later. `tsc -b --force` did.
So the Gate's instinct was right about the mechanism existing and wrong
about it being the cause; both had to be cleared before the figure could be
believed.

### What moving the constant cost, stated rather than passed over

Every tool's suite bounds its claims with
`toBeLessThanOrEqual(CLAIM_CEILING)`, on every arm it can reach. Raising
the constant **loosens that bound for all seven producers at once** — six
of which did not need it and whose longest claim remains **66** characters.
That is a real loss of grip, not a formality. **No producer's test asserts
the exact value**, checked across all seven suites, so nothing else moved.

The compensation is a new assertion beside the enumeration:

```ts
expect(longest.length).toBeLessThanOrEqual(CLAIM_CEILING);
expect(longest.length).toBeGreaterThan(CLAIM_CEILING - 8);
```

which fails the build if this constant is ever raised **further than a real
producer needs**, and keeps it a measurement rather than a headroom
allowance. It has already done real work: it is what refused the first
draft's `112` and forced the enumeration that produced 104.

### Checks, documents and the one instrument repaired

- `packages/shared/src/finding.ts` — the constant, with a **dated
  amendment** carrying the new figure, the probe table and both refutations.
  The 2026-11-23 argument above it is left standing rather than rewritten.
- `packages/shared/src/index.ts` — the export, and a live `72-character
ceiling` comment corrected to carry no figure of its own.
- `apps/backend/src/tool-industry-breadth.ts` — the claim, and the module
  header's _8.6.2 owns that taxonomy_ deferral replaced with the Gate's own
  strike and its reasoning.
- `apps/frontend/src/components/InvestigationChecklist/InvestigationChecklist.stories.tsx`
  — the padding repair, and the seventh illustration row updated to the
  shipped grammar verbatim.
- `docs/GAPS.md` — _`CLAIM_CEILING` is a measurement of the PRODUCERS, not
  the probe figure AC 6 asks for_ is **discharged in full**, with the probe
  table, the padding defect and a re-owned residue (the probe target is
  still a Storybook fixture rather than `/securities/NVDA` after a real
  press against `marketpulse_bare`).

**No `pnpm invariants` check was added, so no `pnpm break` entry was
added.** Stated explicitly rather than left to inference: what this task
adds is a claim grammar and a bound, and the bound is held by a unit
assertion over the real curated file — a grep cannot enumerate 25 labels ×
both bases × every partition, and a `pnpm invariants` entry that only
checked the constant's spelling would be the kind of check this repository
records as green on its own defect. `pnpm invariants` holds **107**,
unchanged.

## Gates

```
$ pnpm lint
$ eslint . --max-warnings 0
   (silent — clean)

$ pnpm format:check
$ prettier --check .
Checking formatting...
All matched files use Prettier code style!

$ pnpm invariants
107 invariants hold.

$ pnpm test
packages/shared test:  Test Files  42 passed (42)
packages/shared test:       Tests  852 passed (852)
apps/backend test:  Test Files  86 passed (86)
apps/backend test:       Tests  1620 passed (1620)
apps/frontend test:  Test Files  124 passed (124)
apps/frontend test:       Tests  2483 passed (2483)

$ pnpm e2e security-investigate.spec.ts
Running 4 tests using 1 worker
  ✓  1 … pressing Investigate paints every row immediately, then reaches complete with a real duration (1.9s)
  ✓  2 … three rapid presses leave exactly one checklist of seven rows, whatever the control said in between (1.3s)
  ✓  3 … a second press after completion keeps the prior claims on screen rather than blanking them (Task 7.3.3, AC 11) (1.3s)
  ✓  4 … the region stays a tab stop with the checklist showing (1.1s)
  4 passed (6.4s)
```

**No `Unhandled Errors` block in any of the three package suites.**

**`pnpm test:database` was not run and is not owed** — this task touches no
query, no migration and no row mapper; its only backend change is one
argument to a pure claim builder, and its one new test reads the curated
universe module rather than a database.

**`pnpm verify` whole and the full `pnpm e2e` were deliberately not run** —
the Product Owner takes those. `pnpm build` ran clean (it is what
`pnpm invariants` reads `dist/` for).

### The claim against a real backend, not only a fixture

Not a story and not a furnished frame — a real `POST /investigations` on
this developer's own running backend, read off the real SSE stream:

```
UNKNOWN   | Last price — nothing observed to measure
UNKNOWN   | 5-minute move — nothing observed to measure
UNKNOWN   | Volume rate — no stored distribution to rank against
UNKNOWN   | Sector comparison — no five-minute move to compare
SUPPORTED | 334 up, 165 down, 2 flat of 501 measured on 2026-09-11
SUPPORTED | Semiconductors & Semiconductor Equipment — 18 up, 2 down, 0 flat of 20 measured on 2026-09-11
SUPPORTED | Positive co-movement with SPY — 4,620 anchors, 60 sessions
```

Then **looked at** on the real route, `/investigations/:id`, at 1440 and
390 — the two breadth rows read as siblings and are visibly different
rows, which is the whole point of the change. The all-zero collision the
Gate named is dissolved in every state rather than only where the data is
thick.

## For a stakeholder

The seventh row of an investigation used to say _18 up, 2 down, 0 flat of
20 measured_ — true, and silent about **which twenty**. It now says
**which**: `Semiconductors & Semiconductor Equipment — 18 up, 2 down, 0
flat of 20 measured`, two rows under the market-wide count it is a subset
of. On a machine with no market data — which is every machine a build runs
on — the two rows were previously the **same sentence twice**; they can no
longer be identical in any state.

Fitting the group's name in needed the one-line limit on a claim to move,
and that limit was moved by **measuring a drawn line** rather than by
choosing a number: 72 → 104, which is exactly the longest sentence this
tool can produce, computed over all 25 industry groups rather than
estimated. It costs no space on screen at any width.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
