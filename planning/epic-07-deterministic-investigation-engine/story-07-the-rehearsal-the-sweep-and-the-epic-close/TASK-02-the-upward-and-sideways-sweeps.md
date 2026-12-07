# Task 7.7.2 — The upward and sideways sweeps

**Status:** Complete — 2026-12-07. No product code changed. `PRODUCT_SPEC.md`
§13/§14/§17/§41 Phase 2 reconciled with what shipped; 72 sideways mentions
resolved to 9 missing hand-offs, written into six epics' own `EPIC.md` files;
the volume-distribution scope item re-owned to Epic 14. An independent review
found three real defects — an over-claimed grep, a premature "closed" claim
inside the authoritative spec, and a re-owning decision written into the
receiving epic but never propagated to the two documents still assigning the
item to Epic 7 — all fixed before commit.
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

## What was done — 2026-12-07

Documentation only; no product code changed.

### 1. The upward sweep — four dated amendments in `PRODUCT_SPEC.md`

Nothing was deleted or rewritten; each amendment sits directly beneath the
section's own first sentence, above the box it corrects, and the original text
(including the box) is left standing.

- **§13** — four corrections: _persisted_ is false (a 200-entry,
  process-lifetime, in-memory store; `evictOldestSettled` never evicts a
  `running` one; a restart is an empty list, and the "outlives any one AI
  response" sentence **is** true and is the load-bearing half);
  `findings[]`/`evidence[]`/`workspaceState`/`messages[]` do not exist, with
  each fact's real home named (`FINDING_CREATED` with evidence inline; Epic 12;
  Epic 11; Epic 10); `subjectSymbols[]` is `readonly [Ticker]` since Task
  7.6.1, with its reversal trigger quoted verbatim; and the shipped spelling is
  `awaiting_user`, with no producer and possibly never one.
- **§14** — `resultReference` and `error` never shipped (the result is
  `TOOL_CALL_COMPLETED.outcome`, three arms; the failure reason is
  `FailedStep.reason: StepFailureReason`, a closed vocabulary now at **two**
  members after Task 7.7.1 — `tool-threw` / `tool-timed-out`, with why the
  second was minted rather than spelled as the first); `durationMs` is a real
  shipped field the box does not list and is what draws the example's `120 ms`
  column; and `cancelled` has no producer, with `CancelledStep`'s own reversal
  trigger brought here verbatim — §14 being where the step-status vocabulary is
  actually specified, and where it carried no amendment at all.
- **§17** — five reconciliations: `highlight_graph_nodes` shipped as the one
  member of `WORKSPACE_COMMAND_TYPES`, not a tool; `set_graph_encoding` was
  **never built anywhere** (confirmed by `grep -rn "set_graph_encoding"` over
  the whole tree: the name survives in exactly two source files, both
  comments recording the decision — no implementation, no registry entry, no
  `WorkspaceCommandType` member, anywhere); `get_related_securities` ships
  and is deliberately
  **not** an `AnalyticalTool`, with the three structural consequences;
  `get_price_series` and `calculate_return` **recorded as deliberately unbuilt,
  each with a condition** rather than assigned (see the judgement below); and a
  one-sentence note that `calculate_volume_ratio` is a permanent structural
  refusal, so §17's closing line stays literally true without surprising a
  reader.
- **§41 Phase 2** — the phase **spans two epics**, which the list did not say:
  the first three items are Epic 7's and shipped; the evidence model shipped in
  a different shape from the one the word implies (inline on `Finding`, with
  `EVIDENCE_ADDED` having no producer); the investigation workspace is Epic
  8's, and `/investigations` is still a `Placeholder` component (verified in
  `apps/frontend/src/routes/InvestigationWorkspace.tsx`).

**The `get_price_series` / `calculate_return` judgement, stated rather than
implied.** Both were assigned to no epic by any file — Epic 7's own "Explicitly
not this epic's" paragraph names every _other_ §17 tool and omits these two.
They are recorded as deliberately unbuilt because in each case the **quantity
already exists and a tool around it would be a figure with no reader**:
`GET /market-data/bars` already serves a window and nothing in the pipeline
consumes a series (condition: the same one `EVIDENCE_KINDS`' own `price_series`
member already carries — _the first evidence item whose raw-data reference is a
window of bars rather than a single read_ — so the two arrive together or
neither does); and `changeFromClose` already computes a return, consumed
**inside** two existing tools, because this product's shipped pattern is that a
return reaches a reader **ranked or compared**, never bare (condition: _the
first consumer that needs a return over a span the pipeline does not already
measure_ — a model choosing its own window, Epic 10's).

### 2. The sideways sweep — the real count

**72 `Epic 8|9|10|11|12|13|14|15` mentions** across all six stories' own files,
by `grep -rohE "Epic (8|9|10|11|12|13|14|15)\b"` over
`story-0{1,2,3,4,5,6}-*/STORY.md` and every `TASK-*.md` under them — the exact
command, so the next reader's own grep either agrees or tells them this count
has moved. Enumerated by grep rather than by `Owner:`, which Story 7.5's own
close found returns zero in some story's files even where real ownership
claims exist.

Those 72 mentions resolve to **22 distinct ownership or constraint claims**
(the rest are repeats of the same claim across a story and its tasks, or
out-of-scope notes naming an epic with nothing handed to it). Each was checked
against the named epic's own `EPIC.md`:

- **13 were already recorded there** — every Epic 10 claim (the `AgentProvider`
  contract, the hung-tool risk, `Stopping…`'s treatment, the agent as a second
  producer), every Epic 12 claim except one, and four of the Epic 8 claims
  (`subjectSymbols`' trigger, the zero-peers taxonomy, the evidence panel's own
  §15/§16/§8.2 citation, branching). Story 7.5's and Story 7.6's own closes had
  already written these.
- **9 were missing**, and are written in by this task as **six new sections
  across six receiving `EPIC.md` files**, in Task 7.6.4's house style (written
  in, never linked back):

| Recipient | Written in                                                                    | What was missing                                                                                                                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Epic 8    | second hand-off section, beside the existing `subjectSymbols` one (untouched) | no `GET /investigations/:id` route; the SSE event log is the only path back to a finished investigation's findings, bounded three ways; the honest "no longer held" state a `404` needs. Plus AC 5b's unrecorded ownership and `EVIDENCE_ADDED`'s reserved condition                                                                      |
| Epic 9    | first Epic-7 hand-off                                                         | the five coupled costs a filing tool joining `TOOL_NAMES` forces, and that this epic is the **only** producer of `CONFIRMED`                                                                                                                                                                                                              |
| Epic 11   | first Epic-7 hand-off                                                         | the command pipeline is real with one member; `set_graph_encoding` was never built; `readWorkspaceCommand`'s silent-relabel defect that only a second member can reach; the permission-stage mint invariant                                                                                                                               |
| Epic 12   | first Epic-7 hand-off on this subject                                         | `Investigation` has no `findings[]`/`evidence[]`, named by the type's own docblock as this epic's; the three consequences for a schema                                                                                                                                                                                                    |
| Epic 13   | first Epic-7 hand-off                                                         | `asOf`/`currentTime` as invariant 4's hook held by `a-tool-reads-no-clock`; `InvestigationMode: "replay"` reserved with no producer; and `get_security_snapshot` as a **second consumer of the membership leak** this epic already owns, with a sharper failure than the existing two (a wrong refusal word rather than a silent absence) |
| Epic 14   | first Epic-7 hand-off                                                         | the correlation tool's two untimed `market_bars` reads as a named §28 breach candidate; **and the volume-distribution re-owning**                                                                                                                                                                                                         |

**Nine data points in the sequence `1, 6, 3, 6, 2, 8, 10, 1` → `9`.**

**Where the volume distribution went, and why.** Epic 14 rather than Epic 9.
Epic 9's own Scope section is SEC EDGAR, CIK mapping, filing retrieval,
metadata, timelines, a viewer and filing evidence — **there is no nightly
derived-aggregate pass in it at all**, so "Epic 9's nightly passes" names a
capability that epic does not have. Epic 14's scope does carry this class of
work: it already holds _a periodic multi-minute database pass is a cost class
§28 has nothing to say about_ (Story 5.3's close) and every per-batch backend
figure in the repository. And the real blocker is a **sampling** one rather than
an implementation one — `NVDA`, the best case, is 80 samples at 10.65% relative
SE against a 5% target and needs 132 sessions; 95.5% of buckets refuse even on
the better tape at full depth — which is this epic's own subject. Both
travelling constraints are written in: `ANOMALY_BAND_FLOORS` (`32 / 63 / 73`)
must move in the **same commit**, and the selecting inequality
`elevated ≤ 40 < high` must be **re-derived rather than re-applied**, because
`40` is a function of a two-factor score's own cap and a third factor changes
that number.

### 3. Story 7.4's peer-highlight limitation — an owner

Recorded as a dated amendment to the **existing** `docs/GAPS.md` entry (the
thirteenth screen-reader one, which already carried the finding), rather than as
a new entry or a note in Story 7.4's own file — matching how this epic has named
owners elsewhere, and keeping one home for the fact.

The owner is sharpened from _a Product-Owner scope decision_ to **a named
region with a condition: `Connected securities`, on `/securities/:symbol`, owned
by the first story that fills it.** Two things were checked rather than assumed:
the data a textual home needs **now exists** (`RelatedSecuritiesReading` carries
each related security with its own edge kinds, per row); and that region's own
stated condition — _the first reader that asks for one node's edges without
reading the whole generation_ — **has not fired**, because
`related-securities.ts` reads the whole nightly generation through
`generationAsOf(asOf)` and walks it in memory, so `0018` §7's absent
`security_high_id` index is still correctly absent.

### 4. The coherence note and the design-chain walk

- **`INVESTIGATIONS.md` §9** gained one bullet naming the relationship between
  the two homes for _what an investigation is doing_ — the SSE event log
  (per-investigation, replayable, the only home a `Finding` has) and
  `GET /investigations`' list projection (capped, clock-less, five rows) — with
  the three consequences their two separate `docs/GAPS.md` entries each state
  alone and neither joins, and **Epic 8** as owner.
- **`INVESTIGATIONS.md` §19** records the design-chain walk. **It holds, and
  nothing was corrected, because this epic introduced no design token at all**:
  `grep` for `confidence|investigat|lifecycle|step-` in `tokens.css` returns one
  comment and no declaration; `LifecycleGlyph` wraps the existing `Marker`/`Icon`
  and sets no colour in any member; `ConfidenceMark` spends zero colour, held by
  two `pnpm invariants` entries; the cycling control is
  `Button size="small" variant="secondary"`. `VISUAL-LANGUAGE.md`'s silence
  about all three is therefore **correct rather than stale**, and its own _colour
  is never the sole encoding_ rule is quoted and satisfied by each of them with
  room to spare. **Nothing was uploaded to the design canvas and nothing needed
  to be**, with the condition under which that changes stated so a later reader
  can tell _checked_ from _skipped_.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

### A fix-up pass after independent review

Three real defects, all fixed before commit:

1. **An over-claim about a grep.** Both `PRODUCT_SPEC.md`'s §17 amendment and
   the Epic 11 hand-off said `set_graph_encoding` "occurs in no source file" —
   it survives in two comments (`workspace-command.ts` and its own test)
   recording the decision. Corrected to name the real finding (no identifier,
   no implementation, no registry entry, anywhere) in both places and in this
   task's own record above.
2. **A premature close, asserted inside the authoritative spec.** §41 Phase
   2's amendment said Epic 7 "closed on 2026-12-07" — it had not; Task 7.7.3,
   the epic-wide verdict and the close itself, did not exist yet. Corrected to
   "is closing at this date."
3. **The volume-distribution re-owning was written into Epic 14 and never
   propagated to the two documents that still assigned the item to Epic 7** —
   `planning/EPICS.md`'s own Scope blockquote and `planning/epic-07-…/EPIC.md`'s
   own "Added to this epic's scope" section, both of which would have left a
   reader believing Epic 7 owned the work while this epic closed without it.
   Both now carry a dated amendment pointing at Epic 14, leaving the original
   text standing.

Three smaller corrections bundled in: the sideways-mention count corrected
from 71 to 72, with the exact reproducing command now stated beside it; the
Epic 14 fit argument narrowed from a capability claim ("this epic's does")
to the cost-class claim that actually holds, since Epic 14 has no nightly
pass built either; and Epic 13's hand-off corrected to attribute the
`not-tracked` refusal to the tool's own gate (`tool-security-snapshot.ts`)
rather than `current-market-state.ts`, which reads the same membership
predicate but isn't where the refusal word is actually produced.

### Gates

`pnpm verify` — green, exit 0, before and after the fix-up: `104 invariants
hold.`; shared 822, backend 1597, frontend 2270, scripts 21, process 63
tests, all passed. `pnpm links` — 695 documents, 2100 cross-file links, 39
anchor links, 0 broken. `pnpm test:database` and `pnpm e2e` not run —
nothing in this change touches the data layer, a route, or any
browser-visible surface; this changeset is `.md` files only.

## For a stakeholder — a status report, 2026-12-07

This reconciled four sections of the authoritative product spec with what
Epic 7 actually built, and told six later epics what they inherit from it —
four of which had no record of that at all before this task, discovered by
walking every cross-reference this epic's own six stories had made rather
than trusting a quick search for the word "Owner." One dangling scope item
from an earlier epic's close (storing a volume distribution) had never been
built and was quietly re-assigned to the epic that can actually finish it.
An independent review caught one real omission before anything was
committed: a re-ownership decision that was written down in its new home but
left standing, unchanged, in the two places that still claimed the old
owner — exactly the kind of thing that would have let this epic close while
genuinely still owning work it had just handed away. All three real issues
the review found were fixed in the same change.
