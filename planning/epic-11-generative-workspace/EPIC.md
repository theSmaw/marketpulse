# Epic 11 — Generative Workspace

**Status:** Not started
**Sequence:** 11 of 15 — follows Epic 10 (AI-Assisted Investigations)
**Spec references:** PRODUCT_SPEC.md §5.4 (AI manipulates state, not HTML), §18 (generative UI), §19 (workspace history and undo), §34 (human-in-the-loop controls)

## Goal

Allow the AI to change how evidence is presented, rather than only responding with text.

## Outcome

Natural-language intent dynamically changes the analytical workspace.

## Scope

- Typed workspace-command schema
- Command validation
- `focusSymbols`
- `openChart`
- `compareSymbols`
- `setTimeWindow`
- `highlightGraphNodes`
- `setGraphEncoding`
- `pinEvidence`
- AI-generated workspace commands
- Workspace-command history
- Undo/redo
- User-pinned components

## Exit criteria

A request such as:

> Is this really a semiconductor sell-off or mostly the largest companies?

can cause MarketPulse to:

- change the graph;
- create a comparison;
- alter chart contents;
- focus the relevant securities;

while still using only trusted frontend components.

**Milestone:** by the end of this epic MarketPulse demonstrates the AI/frontend interaction the portfolio is built around.

## One entry condition, inherited rather than invented (added 2026-09-15)

**A listening pass with a real screen reader is owed before this epic starts**,
and until 2026-09-15 the roadmap gave it no home: Epic 2 closed it with the owner
_"a person with a screen reader, **before Epic 11**"_, while the only
accessibility review in fifteen epics is Epic 15's — four epics too late to help
here.

The finding, from `VOLUME-AND-WINDOW.md` §65: the security page's spoken bar
sentence is **25 words against a 1,500 ms pacing floor**, and whether a live
region changing every **477 ms** queues or replaces is a property of a specific
screen reader on a specific platform — **not readable from the DOM, from a
timing, or by an agent**. The repair is designed and unshipped: split the
sentence, do not raise the floor.

**Why it lands here specifically.** This epic is where a model starts driving
that surface: `focusSymbols`, `setTimeWindow` and `compareSymbols` change the
same regions, and they fire faster and less predictably than a person pressing
an arrow key. A live region that queues rather than replaces is a minor
annoyance under human control and an unusable backlog under an agent's. **So the
pass is cheap now and load-bearing the moment this epic ships.**

It needs a person with VoiceOver or NVDA. `e2e/README.md`'s own words: a green
axe run is not an accessibility review — and this epic's gate is not a check
that can be added.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2), this epic's FIRST Epic-7 hand-off: the workspace-command pipeline is REAL and has exactly ONE command type, and the decoder has a quiet defect waiting for your second one

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** Six of this epic's scope items
(`focusSymbols`, `openChart`, `compareSymbols`, `setTimeWindow`,
`setGraphEncoding`, `pinEvidence`) are **second, third and fourth members of a
vocabulary that already exists and already has one** — so this epic does not
build the mechanism, it extends it, and what it extends was built with three
constraints that are now contracts.

**1. Invariant 2's whole pipeline is real, driven by deterministic code.**
`validate → permission-check → execute → record` ships (Story 7.4): a
`WorkspaceCommand` is schema-validated, permission-checked, executed against a
trusted pre-existing component, and recorded as a `WORKSPACE_COMMAND` event
carrying a **`WorkspaceCommandOutcome`** rather than a bare command — so a
**refused** command is a wire fact rather than a log line (ADR 0029's rule
arriving on the permission stage: an observable, countable outcome, never a
silent drop). Your model-driven producer mints the identical command object from
a different step; nothing about the pipeline changes.

**2. `WORKSPACE_COMMAND_TYPES` has exactly ONE member, and a second one is
likely this epic's first act — reconcile that against `docs/GAPS.md`'s own
existing owner before you build it.** `packages/shared/src/workspace-command.ts`
declares `["highlightNodes"]`. **`set_graph_encoding` was never built
anywhere** — Story 7.4's Gate 1 settled it, all four shaping passes
converging, as a narrow wrapper around that one highlight with nothing of its
own to decide; `PRODUCT_SPEC.md` §17 carries the dated amendment. The name
survives in exactly two source files, both comments recording the decision
(`packages/shared/src/workspace-command.ts` and its own test) — no
implementation, no registry entry, no `WorkspaceCommandType` member, anywhere.
So your `setGraphEncoding` scope item starts from nothing, not from a stub.
**One thing to settle, not assume**: `docs/GAPS.md`'s own `readWorkspaceCommand`
entry already names an owner for "the first second `WorkspaceCommandType`" —
Epic 10, by name, per invariant 2's own example list — and this section names
you instead, because your own scope lists `setGraphEncoding` alongside
`focusSymbols`/`pinEvidence`. Two epics are named for one job with nothing
joining them; whichever of you builds it first should correct the other's
record in the same change rather than leave both standing.

**3. And the decoder has a defect that only your second member can reach.**
`readWorkspaceCommand` validates an incoming `type` against the whole shared
vocabulary and then **hard-codes the literal `"highlightNodes"`** in the object
it constructs. Harmless at one member — everything that validates _is_
`highlightNodes`. The day the vocabulary has two, a command that validates as the
new type is **silently relabelled** rather than rejected: a quiet wrong claim in
place of a loud reachable failure. `docs/GAPS.md` carries it with the
re-measure, and its owner is worded as _the story that adds the second
`WorkspaceCommandType`_ — **the repair is a discriminated switch over the
validated `type`, and it must land in the same change that adds the second
member, not before and not after.**

**4. The contract you inherit, held mechanically: a permitted command is minted
only by the permission stage.** `pnpm invariants`'
`a-permitted-command-is-minted-only-by-the-permission-stage` asserts that
`kind: "permitted"` appears in **exactly one** shipped file under
`apps/backend/src` — `workspace-command-permission.ts` — so no producer can mint
a permitted outcome for itself. Read that entry's own comment before you add a
producer: it exists because the claim it replaced was **false**.
`WorkspaceCommandOutcome` is a plain structural union with **no brand**
(correctly — a command has no explanation to protect, ADR 0051 Decision 1), so
`{ kind: "permitted", command }` compiles anywhere with zero error and `tsc` has
never complained about it. **A model-driven producer is exactly the author that
check was written against**, and the gap it closes is the one this repository
names most often: a claimed mechanism reading identically whether the mechanism
is there or not.

## Handed here by Epic 5's close — 2026-10-29 (Task 5.7.5): three new things a listener cannot read from a DOM

`CLAUDE.md`'s standing open item — _a listening pass with a real screen
reader_ — names **this epic** as its deadline: _before Epic 11 hands this
surface to an agent_. Epic 5 added three entries to it, and none is answerable
from a DOM, a timing or by an agent. They are recorded here because the deadline
is this epic's and the item is otherwise a list nobody owns.

- **The score's explanation is a real `<table>` whose last column SUMS to the
  figure above it.** Whether an addition is _read_ — rather than heard as four
  unrelated cells — is a listener's question. The ledger carries one row per
  factor in every state, so a fully-refused security produces four rows of
  reasons and no figure.
- **The band is stated ONCE for ten rows.** On `/`, `TOP 10 · ALL EXTREME` sits
  in the region's heading rather than on each row, measured and deliberate — the
  per-row chip cost 25% of a 308 px row and all ten rows share one band in 35 of
  77 instants. **A listener who arrives at row 7 has no band at all**, which a
  sighted reader does not experience.
- **Six refusal sentences can occur in one region.** Whether that reads as
  thoroughness or as noise is the same question for a listener as for a reader,
  and the answers may differ.

**And the security page acquired a SECOND `<table>` in Epic 5** — the ledger,
beside the tracked universe. `docs/GAPS.md` records what that cost: every bare
`getByRole("table")` on that route became ambiguous, which reached `main` and
**skipped a deploy**. Any agent-driven navigation of this surface needs the same
care: _the table_ is no longer a unique thing to ask for.
