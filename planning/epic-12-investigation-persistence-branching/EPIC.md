# Epic 12 — Investigation Persistence & Branching

**Status:** Not started
**Sequence:** 12 of 15 — follows Epic 11 (Generative Workspace)
**Spec references:** PRODUCT_SPEC.md §13 (investigation model), §19 (workspace history), §30 (storage), §34 (human-in-the-loop controls)

## Goal

Make investigations durable rather than ephemeral AI conversations.

## Outcome

Users can leave, return to, continue, and branch previous investigations.

## Scope

- Investigation persistence
- Persisted steps
- Persisted findings/evidence
- Persisted workspace state
- Investigation history
- Resume investigation
- Rename investigation
- Investigation status
- Branch from existing investigation
- Restore workspace
- Investigation audit trail

## Exit criteria

A user can reopen yesterday's investigation, restore its evidence and workspace, and continue investigating from that point.

## Handed here by Epic 5's close — 2026-10-29 (Task 5.7.5): five derived tables now exist, and they are a CACHE OF A POLICY rather than a record of an observation

This epic persists investigations. Epic 5 added **five** tables to this schema
and they do not behave like the ones that came before, which is worth knowing
before anything here is designed around them.

`0013_return_baselines`, `0014_session_return_percentiles`,
`0015_volume_baselines`, `0016_excess_move_baselines` and
`0017_session_composite_scores` are **derived aggregates computed nightly and
keyed by the session they are FOR**
([ADR 0044](../../docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md)).
Three consequences:

- **A stored score is a cache of a POLICY, not a record of an observation.**
  When a factor's definition changes, every stored row silently means something
  else. Epic 5 proved this the expensive way: a live defect in the excess factor
  left **485 persisted rows** carrying a figure computed the wrong way, and the
  repair had to be proved **persisted** rather than merely fixed. Anything in
  this epic that pins, branches or reproduces an investigation will want to know
  _which policy produced this number_, and **no row records that**.
- **One of the five keys on the TAPE as well as the session.**
  `0015_volume_baselines` is `unique (security_id, observed_at, feed)`, the only
  one in the family that does, because a tape choice carrying a reversal trigger
  can flip and a flip against a session-only key would rewrite what every row
  means with nothing recording the change.
- **A refused security gets NO ROW**, which is why `0014` and `0017` are each
  paired with a pass table: the populations a surface states have to come from
  somewhere when the per-security rows are absent. A persistence layer that
  joins only the row table will under-report and look correct.

## Handed here by Story 7.6's close — 2026-12-02 (Task 7.6.4): a shipped sentence on `/` is honest only about THIS PROCESS, and you are the first thing that can make a truer one

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** `/`'s `Current investigations` region draws
`No investigations yet.` when the list is empty
(`NO_INVESTIGATIONS`, `apps/frontend/src/investigations/current-investigations.ts`).
`InvestigationStore` is a **200-entry in-memory map with process lifetime**
(`apps/backend/src/investigation-store.ts`), so a deploy, a crash-loop restart
or a scale event empties it and `GET /investigations` answers
`{"investigations":[],"total":0}`.

**The sentence is then correct about the only thing the product knows and wrong
about what a reader takes from it.** _Yet_ is a word about history: it says
nobody has started one. What is true is that **this process has no memory of
one** — five real runs a reader watched complete half an hour ago can have been
started, drawn and read, and the sentence still says `yet`. The region's own
denominator (`Showing 5 of 9`) resets with it.

**Today there is no third state to draw, and that is why this is yours.** A
restarted process cannot tell _nothing was ever started_ from _I have
forgotten_: the distinction needs a store that outlives it. The honest
alternative without one would be a sentence hedged about a mechanism
(_"nothing since this backend started"_), which would be noise on the great
majority of loads where the two readings agree and which this screen's own
register — short, noun-first, no connection word, no second clock — refuses.
`docs/GAPS.md` carries it under _the region's zero-state sentence is honest
about THIS PROCESS and reads as a claim about history_.

**Owner condition, stated so it can fire rather than be remembered**: _the
first store that holds an investigation across a process restart_. When it
does, three things are decidable that are not decidable now.

1. **A truer empty sentence exists** — and only then. Whether it is still
   `No investigations yet.` becomes a real choice rather than the only option.
2. **The cap and the recency rule acquire a horizon they do not have.** Story
   7.6's Gate 1 decided `recently completed` as **cap and recency only** — the
   list is sorted running-first then `createdAt` descending, capped at five,
   with **no time window and no clock read anywhere in the region** — precisely
   because `Investigation` has **no settled timestamp**:
   `completedAt`/`failedAt`/`cancelledAt` exist only on the transient wire
   events and are never stored on the investigation object. A durable store is
   the first place storing one is worth doing, and the first place a window
   would be a measured duration rather than an invented one.
3. **A per-visitor scoping has somewhere to live, and still will not be
   enough.** `docs/GAPS.md` also carries _`GET /investigations` is not scoped
   to a visitor_ — every visitor sees every investigation this process holds.
   That entry is deliberately **not** owned by this epic: persistence gives an
   owner column somewhere to sit, but what it needs is an **identity**, and
   this product has none. Do not read the two entries as one job.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2): `Investigation` has NO `findings[]` and NO `evidence[]`, and you are named by the type itself as the epic that adds them

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look** — and this one was named in three of Epic 7's
own files and in none of yours until this date, which is exactly the
sideways-sweep failure `CLAUDE.md` describes.

**`PRODUCT_SPEC.md` §13's own box lists `findings[]` and `evidence[]` and
neither field exists** (that section carries a dated amendment, same date). They
were omitted rather than shipped empty, per ADR 0029 — a fully-formed record
about nothing is a false impression — and `Investigation`'s own docblock
(`packages/shared/src/investigation.ts`) names the condition in as many words:

> The arrays on _this_ type are a property of an investigation that **outlives
> its own run**, and nothing in this epic re-reads a finished investigation's
> claims: `investigation-store.ts` is a 200-entry process-lifetime cache, so a
> field here would be populated, evicted and never read. They arrive with
> **Epic 12's persistence**, which is the story that gives them a reader.

**Where a finding actually lives today, and what that means for a schema.** A
`Finding` travels on the event stream as `FINDING_CREATED`, **with its evidence
inline** (`packages/shared/src/finding.ts`) — Story 7.3's Gate 1 decision, taken
over an evidence-first-and-reference-by-id shape, because it keeps the guarantee
that **an evidenced finding cannot be constructed without its evidence** and
therefore cannot be _sent_ before it either. Three consequences for a
persistence layer:

1. **There is no normalised evidence table to mirror.** Evidence is not a
   separately-identified record with findings pointing at it; it is a non-empty
   tuple on the finding. If you normalise it, you are choosing a shape this
   product deliberately rejected — the rejection's reasoning is in that
   module's own header and is about a type-level guarantee, not storage cost.
2. **`EVIDENCE_ADDED` is a name in the event vocabulary with no producer at
   all.** It is reserved for evidence **pinned with no attached finding**, which
   is Epic 8's workspace. A persisted event log that assumes every evidence item
   arrived with a finding will be wrong the day that producer exists.
3. **The brand dies at `JSON.parse` and `finding.ts` deliberately has no
   reader.** Unlike `AnomalyScore`, which re-mints after re-adding its published
   contributions, nothing reconstitutes a `Finding` from a wire frame — the
   browser declares its own wire shape. So **the guarantee is a backend
   guarantee**, and a persistence layer that reads findings back out of storage
   is the first thing in this product that will need a reader for them. Writing
   one means deciding what it checks before it re-mints, which is the same
   decision `readAnomalyScore` already took and the same one Epic 10's own
   hand-off on this subject describes.

**And the only path back to a finished investigation's findings today is to
replay its SSE event log** — there is no `GET /investigations/:id`, and the log
is bounded by the same 200-entry in-memory store this file's section above
describes. Epic 8's own `EPIC.md` carries that hand-off in full; it is noted here
because _the store that outlives a restart_ is the condition that discharges it.
