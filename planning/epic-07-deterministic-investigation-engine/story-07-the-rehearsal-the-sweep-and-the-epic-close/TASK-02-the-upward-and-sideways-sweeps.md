# Task 7.7.2 — The upward and sideways sweeps

**Status:** In progress — 2026-12-07
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** nothing (independent of 7.7.1/7.7.3)

## Objective

`PRODUCT_SPEC.md` still describes parts of this epic's own domain as they
were specified rather than as they shipped, and this epic has handed real
constraints to four later epics' own `EPIC.md` files with no record at
all, and to two more with only a partial one. This task is where the spec
and the shipped product are reconciled, and where the next six epics get
told what they actually inherit rather than discovering it the way three
earlier epics' own closes did.

## What the user can see when this lands

Nothing — the record.

## Work

- **The upward sweep (AC 4).** `PRODUCT_SPEC.md` §28 and §33 are already
  swept thoroughly by this epic's own stories; nothing stale was found in
  either during shaping. §13, §14, §17 and §41 Phase 2 have never been
  swept. Dated amendments (never a rewrite) for:
  - **§13**: "persisted" is false today — `Investigation` is a 200-entry,
    process-lifetime, in-memory store; a restart is an empty list. Four of
    the twelve fields in its example box do not exist
    (`findings[]`/`evidence[]`/`workspaceState`/`messages[]`); say where
    each one's fact actually lives (findings travel on `FINDING_CREATED`
    with evidence inline; the arrays arrive with Epic 12's persistence;
    `workspaceState`/`messages` are Epic 10/11's). `subjectSymbols[]` is
    `readonly [Ticker]`, not a list, since Task 7.6.1, with its own
    reversal trigger. The status list's shipped spelling is
    `awaiting_user`, and it has no producer and may never gain one.
  - **§14**: the `Step` box lists `resultReference` and `error`, neither of
    which shipped — the result travels on `TOOL_CALL_COMPLETED.outcome` and
    the failure reason is `FailedStep.reason: StepFailureReason` (a closed
    vocabulary, deliberately never a thrown message, possibly now two
    members after Task 7.7.1); `durationMs` is a real shipped field §14
    doesn't list. `cancelled` has no producer, deliberately, with its own
    reversal trigger already recorded in `packages/shared/src/investigation.ts`
    — bring that same amendment to §14, which is where the step-status
    vocabulary is actually specified and currently is not amended at all.
  - **§17**: `get_price_series` and `calculate_return` are assigned to no
    epic at all — either assign them (the arithmetic exists) or record them
    as deliberately unbuilt with a condition. `highlight_graph_nodes`
    shipped as a `WorkspaceCommand` (`WORKSPACE_COMMAND_TYPES`, one member),
    not a tool; `set_graph_encoding` was never built at all (Story 7.4's
    Gate 1 settled it as unneeded, all four shaping passes converging) —
    §17 currently lists both as tools with equal standing to the six real
    ones. `get_related_securities` ships but is deliberately not an
    `AnalyticalTool`. `calculate_volume_ratio` is a permanent structural
    refusal on every store that exists — §17's closing line ("every
    analytical tool returns structured data") remains literally true but
    worth a one-sentence note so a reader isn't surprised.
  - **§41 Phase 2**: "evidence model; investigation workspace" — the
    evidence model shipped inline on `Finding`; `EVIDENCE_ADDED` has no
    producer at all (reserved for Epic 8); the investigation workspace is
    Epic 8's (`/investigations` stays a placeholder route). Note the phase
    spans two epics, which the phase list doesn't currently say.
- **The sideways sweep (AC 5), continuing the sequence `1, 6, 3, 6, 2, 8,
10, 1`.** Enumerate every `Story N.M`/`Task N.M.P`/`Epic N` claim and
  reversal-trigger phrasing across all six stories' own files (not just a
  grep for `Owner:`, which Story 7.5's own close found returns zero in some
  story's files even where real ownership claims exist). Confirm each
  lands in the sibling document it names; **record the count checked, not
  assumed to be zero.** Known gaps found at shaping, write these in:
  - **Epic 8**: has one hand-off (`subjectSymbols`) and is missing the
    bigger one — there is no `GET /investigations/:id` route; a finished
    investigation's findings can only be reconstructed by replaying the SSE
    event log via `GET /investigations/:id/events?from=0` (or
    `Last-Event-ID`), which works today but is bounded by the 200-entry
    store, is lost on restart, and 404s after eviction. Epic 8's evidence
    panel needs an honest "this investigation is no longer held" state,
    not an error, and needs to know the replay mechanism is the only path
    in before it goes looking for one that doesn't exist.
  - **Epic 9**: no hand-off exists. A filing tool joining `TOOL_NAMES` forces
    a `FINDING_TYPE_FOR_TOOL` entry (total in both directions), a seventh
    checklist row, a refusal/inapplicability word spelled exactly as the
    owning module spells it, and registry membership. Epic 9 is also the
    only producer of `CONFIRMED`.
  - **Epic 11**: no hand-off exists. `WORKSPACE_COMMAND_TYPES` has one
    member and `readWorkspaceCommand` hard-codes it (`docs/GAPS.md`:7610);
    a second command type is Epic 11's first act and lands directly on
    that entry. The permission-stage mint invariant is the contract it
    inherits.
  - **Epic 13**: no hand-off exists. `ToolContext.asOf` +
    `Investigation.currentTime` are invariant 4's hook, held by
    `a-tool-reads-no-clock`; `InvestigationMode: "replay"` exists with no
    producer specifically so Epic 13 has somewhere to land. Against that:
    `get_security_snapshot` reads `currentMarketState`, which is
    `status`-filtered against today's roster — the same membership leak
    Epic 13 already owns, now with a tool as a second consumer.
  - **Epic 14**: no hand-off exists. The correlation tool's two
    `market_bars` reads are an explicitly named §28 breach candidate
    (`docs/GAPS.md`:6977) with no row in Epic 14's own `EPIC.md`.
  - **The volume-distribution re-owning**, per Gate 1: write the two
    travelling constraints (the `32/63/73` band floors must move in the
    same commit; the selecting inequality `elevated ≤ 40 < high` must be
    re-derived, not re-applied) into whichever of Epic 14 or Epic 9 you
    judge the better home, in words that epic can act on.
- **Story 7.4's peer-highlight limitation (Gate 1).** Name an owner for
  giving the peer set a textual home — `Connected securities`'s existing
  unowned placeholder on the security page is the candidate.
- **One genuine coherence gap, found at shaping and not previously named
  anywhere**: the product now has two homes for "what an investigation is
  doing," with different lifetimes and no stated relationship — the SSE
  event log (per-investigation, replayable, the only home for findings)
  and `GET /investigations`'s list projection (capped at five, no clock).
  A hung run (Task 7.7.1's own subject) pins a row at the top of `/`'s
  region for the life of the process, and the existing `docs/GAPS.md`
  entries about each half are filed separately with nothing joining them.
  One sentence in `INVESTIGATIONS.md` naming the relationship is enough.
- **Design work**: confirm the canvas → `VISUAL-LANGUAGE.md` → `tokens.css`
  → components chain holds for this epic's own additions (the checklist's
  status glyphs, the confidence chip, the `Stop`/`Investigate` cycling
  control) — a walk, not a re-audit; correct anything that has drifted with
  a dated note, upload a corrected canvas page only if something is
  actually wrong.

## Done when

1. Every stale `PRODUCT_SPEC.md` claim named above carries a dated
   amendment; nothing is rewritten.
2. Epic 8's `EPIC.md` gains the `GET /investigations/:id` hand-off; Epics
   9, 11, 13 and 14 each gain their first Epic-7 hand-off.
3. The volume-distribution scope item is re-owned with both travelling
   constraints written into the receiving epic's own `EPIC.md`.
4. The sideways-check count is stated as a real number, not assumed zero.
5. The design-chain confirmation is recorded, with any correction made.
6. `pnpm links` and `pnpm verify` green.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
