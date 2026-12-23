# Task 8.6.2 — What the row says: the claim, the refusals, and the ceiling

**Status:** Not started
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

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
