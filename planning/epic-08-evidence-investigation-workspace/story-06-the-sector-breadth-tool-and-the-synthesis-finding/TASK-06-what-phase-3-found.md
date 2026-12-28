# Task 8.6.6 — What Phase 3 found

**Status:** In progress — 2026-12-28
**Story:** [8.6 The Industry-Breadth Tool & the Synthesis Finding](STORY.md)
**Depends on:** 8.6.1–8.6.5 (all shipped)

## Why this task exists

**It was not in the plan, and that is the point.** Story 8.6's Phase 3
acceptance pass — an independent read of all seven criteria against the
shipped tree — found **a real defect in the headline claim of this epic's
own exit criterion**, plus two smaller product facts nothing records and
three stale documents. None of it was visible to the five tasks that built
the feature, because each was checking its own slice.

The Product Owner took all three product decisions. This task is the
repair, before Gate 2 rather than after it.

## What the user can see when this lands

**The composed claim says what it actually compared** — the span is named
rather than implied — and it stops saying `POSSIBLE` over a sentence whose
content is an absence. On a thin industry group it degrades to the honest
_not measured_ form rather than comparing a security with itself.

On every machine in this repository the visible change is the **confidence
word**: `UNKNOWN` where it read `POSSIBLE`. The rest is only reachable on
the deployment, in session.

## Work

### 1. Name the spans in the claim — the defect, and it is ADR 0043's

**What is wrong.** The composed claim compares two signs that are **not
the same quantity over the same span**:

| side     | quantity                           | source                                                                          |
| -------- | ---------------------------------- | ------------------------------------------------------------------------------- |
| subject  | **five-minute return**             | `directionOf(reading.percent)`, `tool-return-percentile.ts:298`                 |
| industry | **change from the previous close** | `moves.push({ entry, percent: entry.change.percent })`, `market-breadth.ts:262` |

`market-breadth.ts:84–91` states the rule this breaks, verbatim: _"This is
an ELIGIBILITY CUTOFF, and the product spells `5` twice — ADR 0043. The
other one is `RETURN_SPAN_MINUTES` … a **measurement span between two
endpoints of one security**, and the two are uncoupled on purpose … **Never
reuse this constant there**."_ The claim does not reuse the constant. It
does something the ADR did not anticipate: **prints one comparison across
both**.

**Why it is invisible, which is why it must be fixed rather than
recorded.** A reader following AC 5's navigation to the two source rows
meets `−0.30% over 5 min` and `… of 20 measured in the last 5 min`. **Both
say "5 min" and they mean different things** — the row's is an observation
window, not the span of each member's move. So the mismatch cannot be seen
from the two rows the claim points at. That is Story 5.6's own found
defect exactly: _nothing compared the numerator's span to the baseline's_,
which survived a review, a migration, a nightly pass and two merges.

**The decision: name the spans.** The only option that makes the sentence
literally true. **It is not free, and the figure is measured**: the obvious
wording fits three of four forms and **breaches at 119 against the 104
ceiling** for the `neither` case —

```
 99 fits    … — the five-minute move ran with the group on the day
102 fits    … — the five-minute move ran against the group on the day
119 BREACH  … — the five-minute move ran neither with nor against the group on the day
104 fits    … — the five-minute move was not measured against the group
```

So this needs **a tighter grammar, not the obvious one**. Design to the
ceiling rather than moving it a second time — `CLAIM_CEILING` already went
72 → 104 in this story and that loosened the bound for all seven producers,
six of which still top out at 66. **If no wording fits, stop and say so**
rather than raising it again.

Constraints unchanged: no digit, no verdict adjective, industry before the
pronoun, one clause, no terminal stop. Re-enumerate the longest producible
string over all 25 labels × 4 relations and assert it as an **equality**,
which is this story's own idiom.

### 2. `UNKNOWN` when the relation is `unmeasured`

A `ConfidenceMark` grades the claim beside it. `POSSIBLE` says _there is
some evidence for this_; the `unmeasured` claim's content is an **absence**,
and `UNKNOWN` is this product's own reserved word for exactly that.

Add the rule **as a fifth clause over the relation**, not by editing
`SYNTHESIS_CONFIDENCE`'s 4×4 pair table — that record is correct about the
_pair_ and is symmetric and total; what is being added is a statement about
the _sentence_. Keep both and say which answers what.

**This is the permanent state of every gated machine and of the deployment
out of hours**, so it is what nearly every reader will ever see.

### 3. No `direction` below a `measured` floor

`industryLean` takes a direction at any `measured > 0`. Two facts combine
badly, and neither is recorded anywhere:

- **the subject is counted inside its own group** (`industryMemberships`,
  `universe.ts:1123–1154`) — 1 of 20 for `NVDA`;
- `Real Estate Management & Development` is **2 members**, `{CBRE, CSGP}`.

So at `/securities/CBRE`, if `CBRE` is the only member heard from inside
the window, the group's lean **is** `CBRE`'s own sign and the claim
compares a security with itself across two time spans.

Set **no `direction`** below a stated floor so the claim degrades to the
honest `unmeasured` form. **2 is the minimum that can disagree; 3 stops the
subject's own vote being decisive** — pick one, state which and why, and
make it a **named constant with its reasoning**, not a literal.

**This refuses only the INFERENCE, never a drawn figure.** The counts and
the denominator are a census and stay exactly as they are — which is what
makes this compatible with AC 2's strike rather than a reversal of it: that
strike established there is no _statistical_ case for a floor on
membership, and this is a _conceptual_ one about the lean.

### 4. Three stale records, all cheap

- **`WORKSPACE.md` §10.1** quotes the composed sentence as
  `… — the price move set against its breadth`. That string was **struck at
  Task 8.6.3's own review** as a label rather than a claim.
  `CLAUDE.md` says `WORKSPACE.md` **wins** where a task file disagrees, so
  the document of record currently asserts a sentence the product never
  draws.
- **`docs/GAPS.md`**'s pass-through entry quotes it again — written on
  2026-12-28, a day **after** the string was replaced. The entry's argument
  survives; only the example is stale.
- **`CLAUDE.md`** says a gated run is _"seven refusals and two
  confident-looking zeroes"_ — **nine outcomes for a seven-step pipeline**.
  `docs/GAPS.md`'s own title, corrected by Task 8.6.5 in the same sweep,
  has it right: **five** refusals and two zero-counts.

All three are _recording a correction and propagating it are two
obligations_, landing inside the story that lists eleven falsified
premises.

### 5. AC 6a's plant transcript for one arm

The record's heading claims **every arm** caught every plant; the
transcript shows the row/milestone/duration plant for **three of four** —
the warm `deployed` arm prints only the 120 ms frame-block line. The flag
is set in the instrument, so this is most likely a transcription omission.
**Either paste the missing line from the run log, or amend the heading to
say three of four and name the fourth.** The figures are not in doubt; their
plant evidence is. This story's own rule: _it never rendered_ and _the
recorder never attached_ must not be one output.

## Boundaries

- **No new production action.** The deployed presses and the one restart
  are spent. If a figure wants re-taking on the deployment, **stop and
  ask** — the previous grant does not extend.
- **Do not raise `CLAIM_CEILING` again.** Design to 104.
- **Do not change the drawn counts or the denominator** — §3 refuses an
  inference, not a figure.
- No new `FINDING_TYPES` member and no wire change: `direction` stays
  backend-only, with its existing stated condition.

## Done when

1. The composed claim names what it compared, with the longest producible
   string re-enumerated and asserted as an equality inside **104**.
2. `UNKNOWN` is drawn wherever the relation is `unmeasured`, by a rule over
   the relation rather than an edit to the pair table.
3. A named `measured` floor refuses the lean, with its reasoning recorded,
   and no drawn figure changes.
4. The three stale records are corrected; `WORKSPACE.md` and the product
   agree about the sentence.
5. AC 6a's plant claim and its transcript agree.
6. `pnpm lint`, `pnpm invariants`, `pnpm links` and the three package
   suites green, exit codes read from the command rather than a pipe.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
