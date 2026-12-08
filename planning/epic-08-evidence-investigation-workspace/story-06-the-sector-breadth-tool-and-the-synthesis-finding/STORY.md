# Story 8.6 — The Sector-Breadth Tool & the Synthesis Finding

**Status:** Not started
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.2
**Epic scope covered:** the exit criterion itself

## Description

**This is the epic's own exit criterion, built rather than approximated.**
"The move is broader than NVDA but concentrated within semiconductors"
needs two things nothing in this product computes today:

1. **Breadth within the subject's own sector** — `get_market_breadth`
   counts over all 501 equities; nothing counts over the ~20–40 members of
   one sector. §20's own `semiconductorBreadth: 82%` is this figure.
2. **A claim built from other claims** — "concentrated within
   semiconductors" is a comparative judgement across the price finding and
   the sector-breadth finding, not a figure any single tool produces.
   `Evidence.rawData` is a reference to one read; there is no
   finding-to-finding edge in the domain model today.

**This story is sequenced after the lighter workspace stories on
purpose.** It is the heaviest single slice in this epic — a new
analytical tool that joins the **six-step pipeline on the security page
too**, not only this epic's own workspace, plus a genuinely new kind of
`Finding`. Building it after 8.1–8.2 have already exercised the route and
the evidence model means the synthesis finding's own shape only has to be
invented once, against a real evidence model rather than a guessed one.

**Two decisions this story's own Gate 1 must settle, deliberately left
open here rather than pre-decided at the epic's decomposition:**

- **Where does the seventh tool's breadth read come from?** A nightly
  aggregate (ADR 0044's shape, keyed by the session it is for, matching
  the rest of this product's derived statistics) versus a live read over
  the sector's current members. The nightly shape is cheaper and
  consistent with every other derived aggregate this product has; a live
  read would be the first investigation tool reading more than the
  subject's own history.
- **What does the synthesis finding's evidence actually point at?** A
  `Finding`'s evidence today is always a read; this is the first claim
  whose "evidence" is one or more other `Finding`s. Does `finding.ts`
  gain a new evidence kind that references a `stepId` rather than a raw
  read, or does the synthesis finding simply carry the two source
  findings' own claims restated? The first is more honest about
  provenance; the second needs no domain-model change at all. This
  decision has a real cost either way and should not be made without the
  Technical Analyst and the Product Owner in the room.

## What the user can see when this story lands

A seventh row appears on the security page's `Investigate` checklist —
breadth within the subject's own sector — and, on the workspace, an eighth
claim synthesizing the other seven into the product's own stated exit
criterion: a sentence naming how broad the move is and where it is
concentrated, with the figures it was built from one click away.

## Acceptance criteria

1. A new analytical tool (name to be settled at this story's own Gate 1,
   e.g. `get_sector_breadth`) measures breadth within the subject's own
   sector and reaches the wire as a seventh step on both
   `/securities/:symbol`'s checklist and `/investigations/:id`.
2. The tool refuses honestly (never fabricates a figure) for a security
   whose sector has too few members to measure meaningfully, following
   this product's existing refusal taxonomy rather than inventing a new
   one.
3. A synthesis finding appears once at least the price finding and the
   sector-breadth finding have both settled (answered or refused), stating
   the move's breadth and concentration in the product's own voice — the
   exact shape of §15's example claim.
4. The synthesis finding carries a `ConfidenceMark` reflecting the
   strength of what it was built from — a thin evidence base (e.g. one or
   both source findings refused) yields `POSSIBLE` or `UNKNOWN` rather
   than a suppressed card, per §5.3's own rule that "not enough evidence"
   is a first-class, successful outcome.
5. Selecting the synthesis finding's own evidence surfaces the source
   findings it was built from, through whatever mechanism this story's
   Gate 1 settles — but it must be navigable, not merely stated in prose.
6. The new tool's cost is measured against the deployed tier before this
   story closes, following this repository's own rule that a new nightly
   or per-request read on `market_bars` is priced before it is written.
7. `PRODUCT_SPEC.md` §17's tool list and §15's own example are reconciled
   with what actually ships, in the same change.

## Design work

The synthesis finding needs its own visual treatment distinct from an
ordinary finding card — it is a claim about claims, and should read as a
summary rather than a eighth identical row. Confirm placement (likely
above the seven individual findings, as the workspace's own headline)
against the canvas before building.

## Out of scope

- Any filing-based or macro evidence (§16's remaining undeclared `kind`
  members) — Epic 9's and later.
- Widening the synthesis pattern to any finding pair beyond price/breadth
  — this story ships the one sentence the exit criterion names, not a
  general synthesis framework.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
