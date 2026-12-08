# Story 8.7 — Anomaly History

**Status:** Not started
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** nothing (independent of 8.1–8.6)
**Epic scope covered:** `Anomaly history` (added to this epic's scope 2026-10-30, at Epic 5's close)

## Description

**This story shares no data path with the rest of this epic.** It fills
`Anomaly history`, one of `PRODUCT_SPEC.md` §8.3's seven regions on
`/securities/:symbol` — a security's own past unusual days, against
today — and was handed to Epic 8 at Epic 5's close because this epic
already owns the two surfaces the band/confidence collision sits beside.
It is not workspace work: it reads a history of stored composite scores,
not an investigation's own findings.

**Its shape is already drawn.** Story 5.1's canvas, `The rail that says
how unusual.dc.html` §07, is the idiom to inherit rather than invent a
third one — the band word beside every entry, the rail's own anchoring.

**Three things this story inherits, and must not re-derive from
scratch.**

- **The read is a range scan nothing asks for yet.**
  `0017_session_composite_scores` keys one row per security per session,
  and the index such a read would want is **deliberately absent**, with
  its condition stated in the migration. Building the index
  (`pnpm index:prepare`, its own deploy step) is part of this story, per
  `apps/backend/migrations/README.md` §9's convention — never an inline
  migration on a table this size.
- **A refused security gets no row.** `0014` and `0017` are each paired
  with a **pass** table for exactly this reason; a history that joins only
  the row table will under-report and look correct, because the sessions a
  security was refused in are simply absent rather than marked. The read
  must join both.
- **A stored score is a cache of a policy, not a record of an
  observation.** Epic 5 proved this the expensive way — 485 persisted
  rows carrying a figure computed the wrong way after a factor's
  definition turned out to be wrong, discovered only because a later
  story went looking.

**The decision this story's own Gate 1 must settle before the read is
written**, left open here rather than pre-decided: **what does a history
row say when the scoring policy that produced it has changed?** `0017`
records no policy identity today. Three live alternatives, each with a
real cost: refuse rows whose policy is unknown; stamp a policy version
going forward and show history only from that date (`security_memberships`'
own precedent — a history that begins the day somebody starts writing it);
or draw history unqualified and accept that a reader may compare scores
computed two different ways without knowing it. This likely wants its own
ADR, not a sentence in a task file.

## What the user can see when this story lands

The security page's last placeholder region fills: a reader sees a
security's own past unusual days — when, how unusual, and in which
direction — against today's own figure, with the band word drawn the same
way `Unusual activity`'s ranked rows already draw it.

## Acceptance criteria

1. `Anomaly history` draws real rows from `0017_session_composite_scores`,
   joined with its pass table so a refused session is distinguishable
   from one that was never scored, not silently absent.
2. The region states its own population and reach — how many sessions of
   history it holds for this security, and through when — following this
   product's own "state the denominator" idiom.
3. The policy-change question is answered explicitly by this story's own
   Gate 1 (see Description) and the region's own sentence reflects
   whichever answer is chosen, rather than silently assuming one.
4. The deliberately-absent index on `0017` is built via
   `pnpm index:prepare` before this story ships a range-scanning read
   against it on the deployed tier, with the real cost measured rather
   than assumed.
5. `RegionPlaceholder`'s call site for `Anomaly history` is removed, and
   `Region`'s `reserved` hatch has no reachable call site left on
   `/securities/:symbol` once this story and nothing else is missing.
6. A security with no scoring history at all (CI's and every fresh
   store's permanent state) draws an honest absence, not an empty list
   with no explanation.

## Design work

Follow the existing rail idiom from Story 5.1's canvas; this is a reuse
story, not a new visual language.

## Out of scope

- Anything about the investigation workspace — this story is fully
  independent of 8.1–8.6 and can ship before, during, or after them.
- A UI for choosing or comparing scoring policies — the policy decision
  this story makes is about what a row _says_, not a reader-facing
  control.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
