# Task 7.6.4 — The sweep and the close

**Status:** **Work complete — 2026-12-02; the story's own close commit waits on
the Product Owner's Gate 2 acceptance (`Done when` item 5).** Every AC has a
stated verdict with evidence, the two remaining `docs/GAPS.md` entries are
written, ADR 0050 carries its dated amendment, `EPIC.md`'s hand-off from Epic
4's close is checked back into with a verdict per constraint, `CLAUDE.md`,
`MARKET-OVERVIEW.md` and `LIVE-REHEARSAL.md` are swept, and the sideways check
is **17 claims examined, 3 genuine misses, all 3 fixed** — plus one false live
claim found in `docs/GAPS.md` twice over and corrected. See the Gate 2 report
at the foot of `STORY.md`.
**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** 7.6.1, 7.6.2, 7.6.3

## Note: two of the three `docs/GAPS.md` entries already exist

Pulled forward during Tasks 7.6.1 and 7.6.2's own fix-up passes, for the same
reason the degraded-topology spec's positive control was pulled forward: a
route docblock made a claim about a `docs/GAPS.md` entry before this task
existed to write it. Already present: the no-auth visibility limitation
(`GET /investigations` is not scoped to a visitor...`) and the degraded-region
entry (`Panel`'s `reserved` state is no longer reachable on any real route...`).
This task's own remaining `docs/GAPS.md` work is the other two: AC 5's
person's-own-look entry, and the process-lifetime-store honesty question.

## Objective

A collection of completed tasks is not automatically a completed
story. This task verifies the integrated behaviour end to end, sweeps
every document this story's own measurements and decisions fall on,
and closes the story at Gate 2.

## What the user can see when this lands

Nothing new — this is the record, not the product, the same shape as
Stories 7.4 and 7.5's own documentation sweeps.

## Work

- **End-to-end verification**: all 8 corrected acceptance criteria
  checked against the shipped code with evidence; `pnpm verify`,
  `pnpm invariants`, `pnpm e2e` on every touched spec.
- **`docs/GAPS.md` entries** for: AC 5 (a person's-own-look claim,
  `pnpm probe` is the evidence, not a green suite); the "whose
  investigations" no-auth limitation named at Gate 1 (every visitor
  sees every other visitor's investigations; this product has no
  authentication in V1 scope, so this is accepted rather than decided
  differently); the process-lifetime-store honesty question (a deploy
  or restart empties the list, and the region's own zero-state
  sentence must not overclaim about what a restarted process can
  honestly assert — name the condition, Epic 12's persistence, that
  discharges it).
- **`ADR 0050`'s dated amendment**, recording the data-transport
  decision from Gate 1 (a new `GET /investigations` route and summary
  type; the self-terminating poll; the explicit rejection of tying this
  region to the market-feed cadence or to a new SSE stream) in the
  decision record that already owns "how investigation state reaches a
  browser."
- **`EPIC.md`'s own hand-off from Epic 4's close**, which this story
  was built against, gets a dated note confirming each of the four
  named constraints was honoured (or, if measurement found otherwise,
  corrected with the real figure) — the same discipline Story 7.5's own
  sweep applied to its Epic-10 hand-off, but checking INTO a hand-off
  this time rather than writing one out.
- **`CLAUDE.md`'s Current State** gains Story 7.6's own paragraph — what
  shipped (the last of `/`'s seven regions filled; "every region on `/`
  now holds something" as the headline fact this completes), what was
  corrected from the original ACs (AC 4 struck as vacuous, AC 8 struck
  to one direction, the cadence-coupling paragraph struck), what
  shipped open with owners (the no-auth visibility gap, the
  process-restart honesty question).
- **`LIVE-REHEARSAL.md`** gains a row for Story 7.6, unwatched, naming
  what a sitting would check (whether a reader notices a row update
  without a reload; whether the "every visitor sees every investigation"
  reality reads as surprising or broken to someone who has not read
  this story; whether five rows feels like enough or like a region
  that's hiding something behind "Showing 5 of 9").
- **Sideways check**: grep this story's own documents for every `Story
N.M`/`Epic N`/`Owner:` line written during Tasks 7.6.1–7.6.3 and
  confirm each lands in the sibling document it names — the same
  discipline Story 7.5's own close applied, which found a real miss
  that time. State the count checked, not assumed to be zero.

## Done when

1. Every one of the 8 (corrected) acceptance criteria has a stated
   verdict with evidence in the Gate 2 report.
2. `docs/GAPS.md` carries the three named entries, each with a
   condition rather than a story number where applicable.
3. ADR 0050's dated amendment, `CLAUDE.md` and `LIVE-REHEARSAL.md` are
   updated.
4. The sideways-hand-off count is stated, not assumed to be zero.
5. The Product Owner has accepted the story at Gate 2, and the close
   commit is made only after that acceptance.

## What was done — 2026-12-02

**No product code changed.** This task is the record.

| file                                                                         | what                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `STORY.md`                                                                   | the Gate 2 report — all 8 ACs verdicted with evidence, what was measured, what shipped open with owners, what the four tasks changed about the plan, the sideways-check count, the PR links; `Status:` corrected from the pre-existing `Not started` |
| `docs/GAPS.md`                                                               | two new entries (AC 5's person's-own-look; the process-lifetime-store honesty question) and **two corrections** to a false live claim about `LIVE-REHEARSAL.md`                                                                                      |
| `docs/adr/0050-*.md`                                                         | a dated amendment — the `GET /investigations` route, the summary wire type, the self-terminating poll, and the two transports rejected by name                                                                                                       |
| `planning/epic-07-.../EPIC.md`                                               | Epic 4's hand-off checked back into: a verdict per constraint, plus the two superseded figures and the one cadence sentence Story 7.6 declined                                                                                                       |
| `CLAUDE.md`                                                                  | Story 7.6's own Current-State paragraph, plus **four** stale-claim corrections flagged by the tasks' own reviews                                                                                                                                     |
| `planning/epic-04-market-overview/MARKET-OVERVIEW.md`                        | §1.1's table row and a dated amendment (seven of seven, none `reserved`), plus a correction to §'s own now-false claim that the degraded spec uses the deferred hatch as its positive control                                                        |
| `planning/epic-03-live-market-data/LIVE-REHEARSAL.md`                        | row 7.6, unwatched, naming the three things only a sitting returns                                                                                                                                                                                   |
| `planning/epic-08-.../EPIC.md`, `epic-10-.../EPIC.md`, `epic-12-.../EPIC.md` | the three sideways misses — hand-off sections for the `[Ticker]` narrowing, the poll's blindness to a producer this epic lacks, and the zero-state sentence                                                                                          |

### The sideways check, stated rather than assumed

**17 forward-pointing claims examined; 14 landed; 3 did not, and all 3 were
fixed in this change.** `Owner:` appears **zero** times in this story's own
five files — every ownership claim here is phrased as a reversal trigger or an
out-of-scope note, so a grep for `Owner:` alone would have reported nothing to
check, which is the method note worth keeping. The three misses and the one
false live claim are set out in the Gate 2 report's own section.

### Gates

`pnpm verify` **green, exit 0** — `103 invariants hold.`, 822 + 1,594 + 2,270 +
63 tests, no `Unhandled Errors` block. `pnpm links`: **691 documents, 2,095
cross-file links, 39 anchor links, 0 broken.** The six specs this story touched,
run **together** rather than one at a time, twice — see the Gate 2 report for
the flake this found and the control that identified it as one.
