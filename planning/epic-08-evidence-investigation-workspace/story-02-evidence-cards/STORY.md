# Story 8.2 — Evidence Cards

**Status:** **Complete — 2026-12-16, accepted by the Product Owner at
Gate 2.** All four tasks shipped (8.2.1–8.2.4, PRs #753–#756), plus the
Phase 3 sweep (#757). 9 of 9
acceptance criteria met — AC 2 met as a judgement rather than as
literally worded (a string-literal `EvidenceId` brand, Product-Owner
confirmed at Gate 1, means "never a cast" holds in spirit, not
literally); AC 7's own three named source families corrected to the
real five the shipped tools emit. Task 8.2.4 found the governing
premise behind Tasks 8.2.1–8.2.3 — "this development machine has no
local database" — was false (the Docker daemon was down, not the
database), which let a real browser draw a second evidence kind and
source family every earlier task record calls unreachable. One real
gap was found only by looking at three tasks together: `EvidenceLedger`'s
`stale` rendering has no reachable call site on any route today,
recorded in `docs/GAPS.md` with a condition rather than an owner.
[`WORKSPACE.md`](../WORKSPACE.md) §6 is this story's own account; §5
carries the machine correction.
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** 8.1
**Epic scope covered:** Evidence domain model, Evidence cards, Evidence provenance, Findings-to-evidence linking

## Description

**The backend has always sent `Evidence`; the frontend has always thrown
it away.** `FINDING_CREATED`'s wire decoder
(`apps/frontend/src/investigations/investigation-event.ts`) keeps exactly
three fields — `stepId`, `claim`, `confidence?` — while the backend's
`toWireFinding` sends the whole `Finding`, evidence inline, every time.
This story is the "single unblocking change" every later story in this
epic depends on: widen the decoder to keep `Evidence[]` (or the `because`
word for an unevidenced finding), and nothing downstream has to wait for a
wire change again.

**`Evidence` needs one thing it does not have: an identity.**
`FindingStamp`'s own docblock says so in as many words — there is
deliberately no `evidenceId` generator today, because nothing before this
epic has needed to address, select, or link to one evidence item rather
than the finding that carries it. Minting one here, under the same
branded-domain-object convention `two-mint-sites-for-a-finding` already
holds, is what Story 8.4's focus model and Story 8.5's chart-linking both
build on.

**A card is a rendering of the domain model's own two-arm shape, not a box
with a list inside it.** `EvidencedFinding.evidence` is a non-empty tuple
of `Evidence`; `UnevidencedFinding` has no evidence member at all. So the
evidenced and unevidenced cases are two different renderings, never one
component drawing "0 evidence items" for a refusal that gathered nothing.
Each `Evidence` item is a **ledger row with fixed arity and visibly absent
cells** — kind, source, `observedAt` (present or genuinely absent, never
fabricated), `retrievedAt`, `method` (absent for a plain read), `security`
(absent for a breadth figure — a group fact, correctly), `rawData` (the
reference, shown verbatim, never a link — nothing in this product resolves
it yet, and drawing it as a link would repeat the "a row with nothing
behind it is not a link at all" defect this repository has already paid
for once). `AbnormalMove`'s factor ledger is the precedent for fixed
arity reserving a variable account.

## What the user can see when this story lands

Expanding any of the six findings on `/investigations/:id` reveals its
real evidence for the first time anywhere in this product — where each
figure came from (the feed, the pass, or the store that produced it), when
it was observed and when it was read, and the exact reference it traces
to. A refused step's card states plainly that it gathered nothing, rather
than drawing an empty list. This is the moment the exit criterion's own
closing clause — "the user can inspect the exact calculations" — starts
being literally true rather than aspirational.

## Acceptance criteria

1. `FINDING_CREATED`'s frontend decoder keeps every `Evidence` field
   `finding.ts` declares, for every evidenced finding, and the `because`
   word for every unevidenced one.
2. `Evidence` (or `FindingStamp`) gains a minted `evidenceId`, held by the
   existing `two-mint-sites-for-a-finding` invariant's own pattern — a
   compile error about which module minted it, never a cast.
3. Expanding an evidenced finding draws one row per `Evidence` item with
   every field it carries, and **no field it does not carry** — an absent
   `observedAt` or `method` or `security` draws nothing, never a dash or a
   zero.
4. Expanding an unevidenced finding (e.g. the volume-anomaly step, which
   refuses on every store that exists) draws no evidence section at all,
   plus the refusal's own sentence.
5. The breadth finding's evidence item draws no `security` row — a group
   fact correctly has none.
6. `rawData` is shown verbatim in a monospace face and is never rendered
   as an `<a>` or otherwise implies it can be followed.
7. `source` reaches the reader through one shared label mapper
   (`alpaca:iex` / `alpaca:sip` / `market-overview-pass` → a stated,
   human sentence), not per-card prose duplicating the mapping.
8. Expanding a card reserves its room so the lower page does not step —
   measured with `pnpm probe`, not argued.
9. A CSS Module class-name typo or layout regression in the new card is
   caught by `pnpm probe` output, not asserted as a snapshot.

## Design work

The card is this epic's first new visual primitive and should look
designed rather than defaulted: a labelled field grid inside the
checklist's own existing row geometry grown into a disclosure (list, not
card-grid — six findings in a fixed order have no third axis of meaning a
grid would serve), weight-and-hierarchy only, zero new colour. Check the
existing `InvestigationChecklist` row rhythm (`glyph | description |
duration`, `--space-8`) before inventing a second one.

## Out of scope

- Pinning an evidence item (`pinEvidence`) — unowned until Gate 1 decides
  who produces one; see Epic 8's own Gate 1 record.
- A resolver that dereferences `rawData` into the figure it names —
  deliberately unbuilt, condition stated in `finding.ts`'s own docblock.
- The keyboard/focus model for moving between cards (Story 8.4).

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
