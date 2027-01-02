# Story 8.8 — The Rehearsal, the Sweep, & Epic 8's Close

**Status:** Not started
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.1–8.7
**Epic scope covered:** the close

## Description

**This story runs every gate once on the final tree**, in the shape
Story 6.9 and Story 7.7 already established for this repository: full
verification, a real figure where one is owed, the upward and sideways
sweeps, the rehearsal-row question, and a clause-by-clause verdict on the
exit criterion, presented for the Product Owner's acceptance of both this
story and the epic.

**The sweep has real candidates to find, named in advance so this story
does not have to rediscover them.** The upward sweep should check:
whether `PRODUCT_SPEC.md` §17's tool list now needs a dated amendment for
the seventh tool Story 8.6 ships; whether §15's own example claim needs
correcting against what actually shipped; whether the
`readWorkspaceCommand` entry in `docs/GAPS.md` and Epic 10's/Epic 11's own
`EPIC.md` files still correctly name who owns the second
`WorkspaceCommandType`, given this epic deliberately declined to add one.
The sideways sweep should check every `Story 8.N` and `Owner:` line this
epic's own documents have written into other epics' files, and confirm
each one landed.

**The rehearsal-row question follows Epic 6's and Epic 7's own
precedent.** Ask the Product Owner whether they want to take a sitting
against the deployed product — this epic's new surfaces need no
particular hour or session state, since an investigation is a fact about
the backend process rather than about the tape, so a sitting could in
principle be taken at any time once something real has been investigated
on the deployed product — or whether to waive it as a dated, owned
decision. Either answer is acceptable; what closes the loop is that
`pnpm invariants`' rehearsal-ledger gate ends this story honestly green or
honestly red, never silently green.

## What Story 8.7 hands this story, in words it can act on — 2027-01-02

Four items, written here rather than linked, because a pointer is what a
reader follows when they already know to look.

1. **Epic 8 is not registered in `REHEARSAL_LEDGER_EPICS`.** The mechanical
   gate that refuses an epic's close over an unwatched rehearsal row does not
   know this epic exists, so AC 4's "honestly green or honestly red, never
   silently green" is **currently silently green**. Epic 6 hit exactly this at
   its own close and fixed it by registering itself. `LIVE-REHEARSAL.md` now
   carries rows for Stories 7.4, 7.5, 7.6 and 8.7, all unwatched.
2. **Row 8.7 is the first row in that ledger whose subject exists on the
   deployment and nowhere else in a form worth looking at.** The developer
   store draws the region but holds one-factor scores only, so every row it
   draws is `normal`; CI's pass has never run. A sitting on `/securities/NVDA`
   against the deployment is the only way to see a real band in this region,
   and it needs no particular hour. One thing a sitting **cannot** return is
   `Weights or band floors changed.` — exactly one policy tuple has ever been
   written, so that sentence is correct and unreachable.
3. **Two routed screen-reader findings from Story 8.7, neither fixed.** A
   history row reads aurally as five unlabelled tokens (`down Sep 11 price 61
elevated`), and the dominant-factor word has no label anywhere — raised
   visually by Task 8.7.3 and strictly worse aurally. `docs/GAPS.md`'s
   nineteenth standing screen-reader entry carries both. They are a listener's
   to answer, not this story's to build.
4. **`CLAUDE.md`'s screen-reader count has now been stale six times**, each
   correction made by whichever task happened to notice. That is a line which
   cannot be kept true by discipline; the repair is a check comparing the
   numeral in `CLAUDE.md` to the entry count in `docs/GAPS.md`, owed by the
   first task willing to write it. This story is a plausible home for it, and
   is not obliged to take it.
5. **Story 8.7's Gate 1 decision 6 rests on an adjacency that does not exist at
   two of the four widths.** Its argument for drawing no "against today"
   comparison inside the region was that `Abnormal-move indicators` is a few
   hundred pixels above it. Measured at this story's acceptance pass: at 1440
   the three regions sit contiguously in one column, and at **1024 and 768**
   `Anomaly history` drops into column 1 with two unrelated regions between it
   and its siblings. The underlying rail defect is already a named, unasserted
   gap; what is new is that a shipped decision now depends on it. Worth a line
   in the epic's own close, as accepted or as owed.

## What the user can see when this story lands

Nothing new — the verification and the close.

## Acceptance criteria

1. `pnpm verify`, `pnpm test:database` and `pnpm e2e` are run on the final
   tree with the load read before each run, and reported with their real
   numbers.
2. Every acceptance criterion across Stories 8.1–8.7 is verdicted with
   evidence, in one table, the way Story 7.7 verdicted Epic 7's.
3. The upward and sideways sweeps are performed and their findings
   recorded, including the specific candidates named in this story's own
   Description.
4. The rehearsal-row question is answered explicitly by the Product
   Owner, and `LIVE-REHEARSAL.md`'s state for this epic reflects that
   answer — watched, or a dated, owned waiver.
5. The exit criterion is verdicted clause by clause: the structured
   finding set, the inspectable evidence, and the milestone ("MarketPulse
   is already a credible non-AI product") — each stated as met, met with
   a named limitation, or open, never rounded up.
6. `CLAUDE.md`'s Current State gains Epic 8's own closing paragraph, and
   `EPIC.md`'s own Status line is updated, only after the Product Owner's
   acceptance.

## Design work

None — this story is verification and documentation.

## Out of scope

Anything that would be new product scope. If the sweep finds a real gap
that needs more than a documentation correction, it is recorded with an
owner and a condition, not built inside this story.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
