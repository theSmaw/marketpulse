# Task 8.6.6 — What Phase 3 found

**Status:** Complete — 2026-12-28 — the claim names its two spans at **102
characters** inside an **unmoved** `CLAIM_CEILING`, bought by a 55-character
clause budget rather than by raising it a second time; and the block's drawn
height is **64 / 64 / 64 / 100 px**, byte-identical to Task 8.6.4's own probe,
so seven more characters cost no height at any width.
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

## What was done

### 1. The claim names its two spans, at a clause budget rather than a raised ceiling

The four clauses in `packages/shared/src/synthesis-claim.ts` now name both
quantities. `CLAIM_CEILING` is **untouched at 104**.

| relation     | clause                                                  | chars  |
| ------------ | ------------------------------------------------------- | ------ |
| `with`       | `the five-minute move ran with its day`                 | 37     |
| `against`    | `the five-minute move ran against its day`              | 40     |
| `neither`    | `either the five-minute move or its day pointed no way` | **53** |
| `unmeasured` | `the five-minute move was not measured against its day` | **53** |

**The budget is what designed this, not taste.** The longest curated label is
46 characters and the em-dash joint is three, so a clause has **55**. The
frame-preserving `neither` — `the five-minute move ran neither with nor against
its day` — is **57 against 55**, and the fully spelled version this task's own
brief measured is **119 against 104**. Two things buy the fit: **`its day`**
rather than `its move on the day` / `the day's breadth` / `the group on the
day`, with the possessive's antecedent the label printed in front of it; and
**`either … or …`** for `neither`, which is also the more exact of the two —
that relation is reached when **at least one** side was measured and bucketed
`unchanged`, which is what the `either`/`or` says and what _ran neither way_
only implies. `against` was deliberately **not** reused in the `neither` clause
(`ran … against` already means _opposite direction_ in this vocabulary; a
second sense in the same four-member family is one word with two meanings).

**The longest producible claim is 102**, enumerated over the real curated file
in `finding-synthesiser.test.ts` and asserted as an **equality** (`toBe(102)`),
with that file's existing `> CLAIM_CEILING - 8` compensation still green. The
two 53-character clauses tie, which is why the assertion is on the length.
A new test asserts **all four** clauses contain `five-minute` **and** `its day`
— the regression is dropping either half, and that reads as a tightening.

### 2. `UNKNOWN` over the relation, and the pair table unchanged

`composedConfidence(relation, paired)` — a fifth clause, in the claim's own
module, beside the sentence it grades. `SYNTHESIS_CONFIDENCE`'s 4×4 record is
**byte-identical** and gained a dated amendment saying which answers what:
**the table answers _what are these two sources worth together_, the new
function answers _what is this sentence worth_.** It takes the pair's answer as
an argument rather than importing it, because
`the-synthesis-claim-states-no-figure` forbids that module a value import.

**It is not expressible in the table**, which is the sharper reason than the
"two records" one: `unmeasured` is a fact about a missing `direction`, and two
sources can be `SUPPORTED`/`SUPPORTED` with one of them carrying none — the
same cell as a fully-measured run.

### 3. `LEAN_MINIMUM_MEASURED = 3`, and it refuses an inference

Three, not two, with the reasoning in the constant's own docblock: **two is the
minimum that can disagree, three is the minimum at which the subject's own vote
is not decisive.** At `measured === 2` the only reachable answers are `with`
(the other member agrees) and `neither` (they tie) — **`against` is
structurally unreachable**, so the sentence would come from a comparison that
could never have come out the other way. The floor is derived from _which
claims the arithmetic can produce_.

**No drawn figure moved.** The counts and the denominator are published
unchanged at every `measured`, asserted directly: at one measured member the
row still reads `1 up, 0 down, 0 flat of 1 measured` and carries no
`direction`; at three it carries one; and with the other two members disagreeing
the group answers `negative` against a positive subject, which is the whole
reason the floor is three. That is what keeps AC 2's strike intact — that strike
is about the **census**, this is a conceptual floor on the **lean**, whose only
reader is the synthesiser.

### 4. The three stale records, and a fourth found in the same sweep

- **`WORKSPACE.md` §10.1** quoted `… the price move set against its breadth`, a
  string struck at Task 8.6.3's own review — and that file **wins** where a task
  file disagrees, so the document of record asserted a sentence with no
  producer. Corrected, with a dated block carrying all three of this task's
  product changes. §10.4's `POSSIBLE is what every gate and every laptop meets`
  is now `UNKNOWN`.
- **`docs/GAPS.md`**'s pass-through entry quoted it again (written a day after
  it was struck) and its plant example quoted the old wording. Both corrected;
  the entry's argument is untouched.
- **`CLAUDE.md`** said a gated run is _seven refusals and two confident-looking
  zeroes_ — **nine outcomes for a seven-step pipeline**. Corrected to `five`,
  and a paragraph added recording this task's three product changes.
- **A FOURTH site nobody had named**: `docs/GAPS.md`'s own body carried
  `seven refusals and two empty counts` **directly beneath its own title**,
  which reads `Five of the pipeline's seven steps …`. `WORKSPACE.md` had it
  too. Both corrected — the brief named one site and there were three.

### 5. AC 6a's plant transcript — the line was in the run log

Pasted back verbatim rather than the heading weakened: the warm `deployed`
arm's row/milestone/duration plant read
`{"firstRow":177.1,"allRowsPainted":177.1,"firstComplete":328.7,"allTerminal":328.7,"synthesisPainted":328.7,"synthesisClaimed":328.7}`
with `allCompleted null: true, durations recovered 7/7`. It was a transcription
omission exactly as the brief predicted; the heading's _every arm_ claim is now
true of all four.

## What was found

**The repair draws on a real route, on this machine, not only in Storybook.**
A real press against the running pair (`POST /investigations {"symbol":"GIS"}`,
then `GET /investigations/:id/events`) returned the composed finding verbatim:

```
{"composed":true,"id":"3d1bd08e-…","claim":"Food, Beverage & Tobacco — the
 five-minute move was not measured against its day","confidence":"UNKNOWN",
 "sourceFindingIds":["936ec077-…","1a989524-…"]}
```

with its industry row reading `Food, Beverage & Tobacco — 9 up, 10 down, 0 flat
of 19 measured on 2026-09-11` beside it — **19 measured, so the lean was
inferred and the floor is not what produced `unmeasured` here**; the price step
refused (this store is 71 sessions behind), which is the real permanent cause on
every machine in this repository.

**The block's reservation did not move, measured rather than assumed.** The
claim grew 95 → 102 characters and `.synthesisRoom`'s `min-height` is keyed on
a line count Task 8.6.4 probed against the 95-character string, so this is the
_a chip taller than the row's line box steps the whole lower page_ shape.
Re-probed on `SynthesisAtTheCeiling` with the new longest string:

```
1440 × 900   synthesis  1416×64 @8,16
1024 × 900   synthesis  1000×64 @8,16
 768 × 800   synthesis   744×64 @8,16
 390 × 780   synthesis   366×100 @8,16
```

**64 / 64 / 64 / 100 px — byte-identical to Task 8.6.4's own figures.** Seven
characters cost no height at any of the four widths, the claim is still one line
at 768 and two at 390, and the reservation stays exact. Had it stepped, nothing
below `pnpm probe` could have seen it.

**No new check, so no break is owed.** The four clauses' span-naming is held by
a unit test over the literals; the existing
`the-synthesis-claim-states-no-figure` (four clauses) and
`a-finding-names-a-step-that-was-started` still cover the module, and every
`pnpm break` `find` anchor in the four files touched survives unchanged —
`every-break-can-still-land` is green inside the `111 invariants hold.` below.

## Gates

Each exit code read with `echo "exit=$?"` on the command itself, never through a
pipe. `uptime` before the heavy runs: **load averages 4.69 8.37 7.23** before
`pnpm build`, **11.79 10.23 8.21** before the scoped browser run (noted rather
than acted on — the run was clean and nothing in it is a timing assertion).

```
pnpm build         exit=0   Storybook build completed successfully
pnpm lint          exit=0   eslint . --max-warnings 0
pnpm format:check  exit=1 → repaired → exit=0
                            three Markdown files (docs/GAPS.md, WORKSPACE.md,
                            TASK-05), `prettier --write` on those three, re-run
                            clean: `All matched files use Prettier code style!`
pnpm invariants    exit=0   111 invariants hold.
pnpm links         exit=0   729 documents, 2154 cross-file links, 39 anchor
                            links, 0 broken.
pnpm stories       exit=0   54 components, 54 stories files.
shared  test       exit=0   43 files, 868 tests passed
backend test       exit=0   87 files, 1636 tests passed
frontend test      exit=0   124 files, 2502 tests passed
pnpm e2e investigation-synthesis.spec.ts
                   exit=0   4 passed (3.7s)
```

**No `Unhandled Errors` block in any of the three suites** —
`grep -c "Unhandled Errors"` reads `0` on each, never inferred from the exit
code. The three were run **sequentially**, not through `pnpm test`.

**`pnpm test:database` is NOT owed**: this task touches no migration, no query,
no row mapper and no schema. The executable changes are one shared module, one
shared constant's docblock, one tool file, one synthesiser, their tests, one
stories file and one spec comment. `pnpm test:scripts` is not owed either — no
root script changed.

**The full `pnpm e2e` and the whole `pnpm verify` are the Product Owner's** by
this task's own instruction and were not run here. The one scoped spec whose
subject this task changes was run and is green.

**No production action was taken.** The deployed presses and the one restart
remain spent; AC 6a's missing line came out of the run log rather than out of a
new arm.

## For a stakeholder

The sentence the product composes at the top of an investigation now **says what
it actually compared**. It had been setting a security's last five minutes
against its industry's move for the whole day and naming neither span — true of
two different things, and impossible to catch from the two rows it points at,
because both of those say "5 min" and mean different things by it. Each of the
four forms now names both, and it was made to fit the existing line budget
rather than by loosening the limit for the other six claims on the screen.

Two smaller honesty repairs went with it. Where no comparison was made, the
grade beside the sentence reads **"unknown"** rather than **"possible"** — a
sentence whose content is _we could not compare these_ is an absence, not weak
evidence, and that is the permanent state of every machine a gate runs on and of
the deployed product out of hours, so it is what nearly every reader will ever
see. And the product no longer infers which way an industry leaned from fewer
than three of its members: the security being investigated is counted inside its
own group, and one group has only two members, so the "industry" could have been
the security itself. **No count and no denominator changed** — only the
inference drawn from them.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
