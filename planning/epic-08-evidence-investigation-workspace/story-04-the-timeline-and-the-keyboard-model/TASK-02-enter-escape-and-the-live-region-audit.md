# Task 8.4.2 — Enter/Escape and the live-region audit

**Status:** Not started
**Story:** [8.4 The Timeline & the Keyboard Model](STORY.md)
**Depends on:** 8.4.1

## Objective

A reader can now move between steps by keyboard, but has no way to
reach a step's own evidence without finding the chevron — which, once
8.4.1 lands, is no longer in the sequential tab order at all. This task
wires `Enter`/`Escape` as the way in and the way back, and confirms the
page's live region stays a single, silent-on-evidence writer rather
than growing a second voice.

## What the user can see when this lands

Pressing `Enter` on a focused step with evidence opens its card (if
shut) and moves focus into it — converging on the same visible state a
pointer click on the chevron produces. `Escape` from inside the card
returns focus to the step without closing the card; a second `Escape`
on the step closes it. `Enter` on a step with no evidence is a silent,
unremarkable no-op. The chevron itself is no longer reachable by Tab —
pointer and `Enter` are now its only two paths.

## Work

- The chevron's own `tabIndex` becomes `-1` — pointer-clickable,
  programmatically focusable, no longer a sequential stop. One tab stop
  per row, matching `RankedList`'s own "one activatable thing per row."
- `Enter` on a focused row: if the row has evidence and the card is
  shut, open it (reuse the existing `open`/`setOpen`, the same state a
  pointer click on the chevron drives — one visible state, two
  gestures). Then move focus to the evidence wrapper. If the card is
  already open, `Enter` just moves focus in.
- Give the `.evidence` disclosure wrapper (the element `aria-controls`
  already names, staying in the DOM while `hidden`) `tabIndex={-1}`,
  `role="group"`, and an `aria-label` built from the step's own
  description — mirroring `InvestigationRun.tsx`'s own `<p
tabIndex={-1}>` recovery-sentence pattern. Focus must move there
  **after** `hidden` is cleared (a layout effect keyed on `open`, not
  inside the key handler, which fires before the DOM reflects the new
  state).
- `Enter` on a step with no evidence: silent no-op, nothing drawn,
  nothing announced. The absence is already visible before the press
  (`ToggleReserve`'s own reserved, empty chevron slot).
- `Escape`, two levels: from inside the card, focus returns to the row
  and the card **stays open** (closing on exit would make the visible
  state depend on how the reader left, and would discard an
  independently-opened card against Story 8.2's own settled
  per-row-independent model); from the row with an open card, `Escape`
  closes it and focus stays on the row (the only keyboard path to shut
  a card once the chevron has left the tab order); from the row with
  nothing open, `Escape` is unhandled and bubbles.
- A visually-hidden description on the list naming the keys (`Up`/`Down`
  move between steps, `Enter` opens evidence, `Escape` closes it) —
  `MarketTopology`'s own keyboard-hint constant is the precedent.
- Confirm, rather than build: AC 5's two already-true halves — this
  component's `role="status"` is still the page's only live region,
  and nothing in `EvidenceLedger` gained a role, a live region, or a
  handler that would speak on selection or expansion. Add the
  regression test if one doesn't already cover it. Do **not** add a
  per-step completion announcement — struck at Gate 1, reversing it
  would re-introduce the per-step speech `use-investigation.ts`'s own
  comment already argues against by name.
- Confirm AC 7 (the `not run` word and the reused run-outcome sentence)
  survive the reordering and the new keyboard model unchanged — they
  should, since neither touches `describeRunOutcome`/`stepNeverRan`,
  but prove it with a test on a cancelled/partially-failed run through
  the new `timeline` arm.

## Done when

1. `pnpm --filter @marketpulse/frontend test InvestigationChecklist`
   passes: Enter opens-then-focuses, Enter on an evidence-less step is
   a no-op, Escape's two levels, the chevron's `tabIndex={-1}`.
2. A test proves the live region speaks only the run's own outcome
   sentence across a full keyboard walk including evidence open/close.
3. `pnpm typecheck` passes.
4. `pnpm invariants` is unchanged in count.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
