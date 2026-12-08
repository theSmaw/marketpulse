# Story 8.8 — The Rehearsal, the Sweep, & Epic 8's Close

**Status:** Not started
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7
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
