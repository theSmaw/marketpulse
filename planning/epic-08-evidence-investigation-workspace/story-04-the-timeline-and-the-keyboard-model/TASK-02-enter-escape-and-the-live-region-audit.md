# Task 8.4.2 — Enter/Escape and the live-region audit

**Status:** Complete — 2026-12-18 — **AC 5 was already true and is now
mechanical, and the one thing this task had to decide rather than copy is where
the key hint HANGS**: `MarketTopology`'s precedent attaches a hidden keyboard
description to the one focusable element it has, and this surface has six, so
the obvious reading of that precedent would have re-read twenty-five words on
every `Up`/`Down` press — the hint is on the list instead, which is a reasoned
trade-off rather than a measured one and is written down as such. Four planted
defects were each caught by their own intended test; `pnpm invariants` caught a
real one nobody planted.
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

## What was done

### 1. The chevron leaves the tab order — `-1`, not removed

`tabIndex={onTimeline ? -1 : undefined}` on the existing `<button>`, where
`onTimeline` is `tabIndex !== undefined` — the one fact `Row` already holds
about which surface is drawing it, rather than a fourth prop answering the same
question. One stop per row, which is `RankedList`'s own _one activatable thing
per row_ arriving on a surface where the row itself is now that thing: six rows
would otherwise be **twelve** stops, half of them a glyph whose target the other
half already reaches.

**`-1` rather than the attribute removed**, and the difference is load-bearing
three times over: the control stays pointer-clickable (the path this task does
not touch at all), it keeps the `aria-expanded`/`aria-controls` pair that tells
a listener the state and names the panel, and it stays **programmatically**
focusable — which is what keeps Task 8.4.1's _a focus inside a row is not this
group's stop to move_ clause a reachable condition rather than dead code.

`/securities/:symbol` is unchanged to the attribute: there the chevron is still
the only thing on the row a key press can reach, and taking it out would leave
that surface's evidence openable by pointer alone.

### 2. `Enter` and `Escape`, on the ROW rather than on the list

A second `onKeyDown`, on the `<li>` and attached only on the timeline.
`useStepStop`'s own handler keeps `ArrowUp`/`ArrowDown` — those move _between_
rows and a group needs one home — and these two deliberately do not go there:
`Enter` drives `open`, which is this row's own state under Story 8.2's settled
per-row-independent model, and the card it focuses is this row's own child. A
list-level handler would have to reach into six rows' state to do either. Both
keys still bubble to that handler afterwards, where they fall through its
`default` arm untouched.

**`event.target !== event.currentTarget` is how _inside_ is told from _on_.**
The card and the chevron are both children of the `<li>`, so a press in either
arrives here having bubbled, and the row's own press wants the opposite thing
from both keys. The target is the only thing that separates them — never a
`ref` comparison, which answers _is it the card_ rather than _is it the row_ and
would silently treat the chevron as the row.

The five behaviours:

- **`Enter` on a row with evidence** — opens the card if shut, then moves focus
  into it. Converges on exactly the visible state a pointer click on the
  chevron already produces: one state, two gestures.
- **`Enter` on a row already open** — moves focus in and changes **no** state.
  (`setOpen(!open)` was planted here and the test caught it: `Enter` is the way
  **in**, never a second toggle.)
- **`Enter` on a row with nothing to disclose** — a silent no-op, and
  `preventDefault` deliberately **not** called: there is no default to prevent,
  and swallowing the key would make an absence feel like a failure. The absence
  is already visible before the press, as `ToggleReserve`'s own empty slot.
- **`Escape` from inside the card** — focus returns to the row and the card
  **stays open**. Closing on exit would make the visible state depend on how
  the reader left, and would discard a card they had opened independently.
- **`Escape` on the row with an open card** — closes it, focus stays put. This
  is now the only keyboard path to shut a card. **With nothing open it is
  unhandled**: neither `preventDefault` nor `stopPropagation`, so it bubbles to
  whatever a surrounding surface may one day answer it with.

### 3. The focus move is a layout effect, and the flag is a REF

`.focus()` on an element still carrying `hidden` focuses nothing at all, and
`setOpen(true)` has rendered nothing by the time the key handler returns — so
the handler sets `entering.current = true` and a layout effect with **no
dependency array** (`useStepStop`'s own shape) reads it, clears it and focuses
the card once the DOM reflects the new state.

**A ref rather than a second piece of state**, for two reasons that both bite:
a state flag would have to be cleared from inside the effect, which is exactly
the shape the React Compiler's `set-state-in-effect` rule refuses at error
severity, and it would cost a second render for a value no renderer reads. The
already-open arm skips the effect entirely and focuses directly, because there
is no state change to wait for.

Planting a no-op in the effect's body went red on **three** tests at once —
`Enter`'s own, `Escape`-from-inside's, and the live-region walk — which is the
shape of a mechanism that three behaviours depend on.

### 4. The card is a named group and a programmatic-only target

`ref`, `tabIndex={-1}`, `role="group"` and
`aria-label={`${EVIDENCE_GROUP_LABEL} ${description}`}` on the element
`aria-controls` already named — `InvestigationRun.tsx`'s own `<p tabIndex={-1}>`
recovery sentence, the same mechanism for the same reason: a place focus can be
**sent**, which `Tab` never finds on its own.

Both attributes are needed and for different halves. Without a role this is a
focusable `<div>` a listener arrives at with nothing announced at all; without
a name the role announces as a bare, unlabelled group — the sixth one on the
page. The ledger inside names each **item** (`Evidence 1 of 2 for …`); this
names the **card**.

`EVIDENCE_GROUP_LABEL = "Evidence for"` rather than reusing the chevron's
`"Show evidence for"`: that one names an action a listener is about to take,
this one names the thing they have arrived at, and a group announcing itself as
_show evidence for_ would be a control's label on a container that does nothing.

**Not gated on `timeline`**, unlike everything else here, because
`showEvidence` already is: `/securities/:symbol` draws no wrapper at all, so
there is nothing there to change.

### 5. The key hint — and the one real decision in this task

`TIMELINE_KEY_HINT`, a visually-hidden paragraph named by the `<ul>`'s own
`aria-describedby`, rendered only when `timeline` is true.
`MarketTopology`'s `TOPOLOGY_KEY_HINT` is the precedent for the mechanism.

**Where it hangs is a trade-off rather than a copy.** That precedent attaches
its hint to the one focusable element the topology has, on `ChartReading.tsx`'s
lesson that _a description on an unfocusable element is a sentence nobody is
ever read_ — and the only focusable elements here are the six rows. Pointing
each row's own `aria-describedby` at this paragraph is therefore the shape that
most **reliably** reaches a listener, and it is rejected: a roving group's whole
purpose is that `Up`/`Down` are cheap, and twenty-five words re-read on every
arrow press is the opposite of cheap. The list carries it instead, where a
browse-mode reader meets it on the way in and a focus-mode reader does not meet
it again on every step.

**Which of those two a real listener actually gets is not readable from a DOM**,
and no person with a screen reader has heard this surface at all — so this is
reasoned, not measured, and the rejected alternative is written into the call
site rather than dropped. `docs/GAPS.md`'s standing screen-reader section
already carries this route (Story 8.1's own entry, the fifteenth); nothing new
is claimed here that it does not already own.

The sentence names `Escape` **twice**, because it genuinely has two levels and
a reader told only one will press it twice expecting the other. It names no key
this list does not answer: `Home`/`End` are absent because this group does not
handle them, and naming them would be the claim-about-a-mechanism this
repository's own standing rule exists to catch.

### 6. AC 5 — confirmed with a test, not with a reading

Both halves were already true: `EvidenceLedger.tsx` has no live region, no role
and no handler of its own (read in full), and
`use-investigation-replay.ts`'s `announcement` docblock argues at length
against a per-step sentence, naming Story 8.4 by comment. What was **missing**
is anything that fails when a second writer appears — which a reading of either
file cannot be for a later author.

Two new tests close it. One walks the whole keyboard model — arrow, `Enter`,
`Escape` out of the card, `Escape` on the row — asserting the `role="status"`
region's text is byte-identical at every step. The other is structural: exactly
one `role="status"` on the whole surface with a card open, **zero**
`[aria-live]`, **zero** `[role="alert"]`, and the one region that exists is not
inside an `<li>`.

**No per-step completion announcement was added**, and that is Gate 1's own
struck decision rather than a gap left open: reversing it would re-introduce the
transcript Task 7.3.3 already replaced with a summary one surface over.

### 7. AC 7 — four tests, because the reordering is a real risk to it

Neither this task nor 8.4.1 touches `describeRunOutcome` or `stepNeverRan`, and
_should be unchanged_ is the claim a test exists to replace. The live risk is
specific: `stepNeverRan` and the dropped-row sentence are both **positional**,
and the timeline draws the rows in a different order from the array they read.

Through the `timeline` arm, over `runShaped`'s own fixtures: a cancelled run
(2 completed, 4 queued) draws `3 ms, 3 ms, not run × 4` and
`Stopped after 2 of 6 steps.`; a cancelled run that also lost a step draws
`3 ms × 3, 12 ms, not run × 2` and `Stopped after 4 of 6 steps, 1 failed.`; a
partially-failed run draws `5 of 6 steps completed, 1 failed.` and **no**
`not run` anywhere; and the sentence is still outside the `<ul>`, outside the
live region and carries no tab stop.

## Gates

```
$ pnpm --filter @marketpulse/frontend typecheck
$ tsc -b
  (clean)

$ pnpm --filter @marketpulse/frontend test InvestigationChecklist
 Test Files  1 passed (1)
      Tests  95 passed (95)

$ pnpm --filter @marketpulse/frontend test
 Test Files  122 passed (122)
      Tests  2427 passed (2427)

$ pnpm invariants
    ⚠ Epic 4's rehearsal row 4.7 is WAIVED 2026-10-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 6's rehearsal row 6.7 is WAIVED 2026-11-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.1 is WAIVED 2026-12-07 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.4 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.5 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.6 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
106 invariants hold.
```

**106, the same count as before this change, which is Done-when 4 exactly**:
`scripts/` is untouched, no check was added and therefore no `pnpm break` entry
is owed.

**`pnpm invariants` found a real defect nobody planted**, on its first run of
this change:

```
  ✗ one-apostrophe-in-the-product-voice
      apps/frontend/src/components/InvestigationChecklist/InvestigationChecklist.tsx:
      Up and Down move between steps. Enter opens a step's evidence and moves
1 of 106 invariants failed.
```

A straight apostrophe in the one new string a reader's screen reader will
speak. Fixed to `step’s`; worth recording because this is a check doing
precisely what its own description says only a person looking at the page could
otherwise see, on a string **no person can see at all**.

`pnpm verify` green end to end (build → lint → format:check → stories →
env:check → links → invariants → coverage:check → test → test:scripts →
test:process). The `Unhandled Errors` block was read and is **absent** —
nothing here opens a socket, so `pnpm test`'s no-socket contract is intact.
`pnpm format:check` went red once on the new test file and was fixed with
`prettier --write`; the scoped suite was re-run after it.

**And then CI's `verify` went red on `format:check` anyway, on the Markdown
table in this very record — a self-inflicted finding with a corollary worth
keeping.** The local `pnpm verify` above was green, and it was green honestly:
this record was written **while that run was in the background**, following
_do not idle while a background job runs_ to the letter, so the run's own
`format:check` passed over this file **before the table existed**. The
corollary the working loop does not state: **do not edit a file the running job
is checking**, or its verdict is about a tree that no longer exists. Prepare
the commit, amend the documents — and then re-run the gate that reads them.
Cost: one red CI job and one extra commit.

### Four planted defects, each caught by its own intended test

A break proves a check works on the code it was written around, so each
mechanism was broken the way a later author would break it:

| Plant                                                   | Red                                        |
| ------------------------------------------------------- | ------------------------------------------ |
| the layout effect focuses nothing                       | 3 tests (`Enter`, `Escape`, the AC 5 walk) |
| `Escape` from inside the card also closes it            | 1 — _leaving it OPEN_                      |
| `Enter` toggles (`setOpen(!open)`) instead of entering  | 1 — _already open_                         |
| the chevron keeps its sequential stop; the hint unnamed | 2 — the chevron's, and the hint's          |

Every one was an **assertion failure with the other tests still collecting**,
never a parse error, which is the only red that proves anything.

## What was NOT run, and why

`pnpm probe` and `pnpm e2e` are **Task 8.4.3's by decomposition** — that task
_is_ the probe and the browser pass, and the measurement this change most wants
from one (the new `-1` chevron's focus ring against the row's own inset ring,
now that `Enter` is the only keyboard path to it) is that task's acceptance
criterion rather than this one's, per Task 8.4.1's own record. **Nothing here
has been seen by a person or by a browser**, and on this machine it cannot be:
there is no local database, so `/investigations/:id` reaches only its failure
state, where there are no step rows at all. The `Timeline` story is the one
place any of it is currently visible.

`expectEveryRegionIsATabStop` (AC 6) is Task 8.4.3's.

## For a stakeholder

A reader on an investigation's own page can now open any step's evidence and
read it **without touching the mouse**. Move to a step with the arrow keys,
press `Enter`, and the card opens with the reader already inside it; press
`Escape` and they are back on the step with the card still open; press it again
and the card closes. A step with nothing to show does nothing at all when
`Enter` is pressed — no error, no message, because the fact that there is
nothing there was already on screen before the press.

The small chevron that opens a card is no longer something `Tab` lands on. It
still works with a mouse exactly as it did, but a keyboard reader moving down
six steps now meets six stops rather than twelve, and `Enter` reaches the same
place the chevron does.

**And the page still has exactly one voice.** Opening a card, moving between
steps and closing a card are all silent to a screen reader — nothing is
announced at them; they go and read it. The one spoken sentence on this page is
still the run's own outcome (`Stopped after 2 of 6 steps.`), which is now
proved by a test that walks the whole keyboard model and checks that sentence
never changes. A step-by-step commentary was considered and deliberately not
built: six claims land at once on this page, and six announcements for them is
noise rather than information.

Nothing changed on the security page, again deliberately.

## Amended by Task 8.4.3 — 2026-12-21: §1's reason names a chevron that does not exist

The shipped expression `tabIndex={onTimeline ? -1 : undefined}` is unchanged
and still right. What is **wrong** is the sentence justifying its `undefined`
arm: _"`/securities/:symbol` is unchanged to the attribute: there the chevron
is still the only thing on the row a key press can reach, and taking it out
would leave that surface's evidence openable by pointer alone."_

There is **no chevron on that surface at all**. `showEvidence` also defaults to
`false` and `SecurityExplorer.tsx` passes neither prop, so Story 8.2 scoped the
disclosure to the workspace route alone and that page has never drawn one.
Measured in a real browser on 2026-12-21: six rows, **zero**
`button[data-step-evidence="toggle"]`.

The `undefined` arm is kept for the reason the sentence should have given — it
is correct for any caller that one day passes `showEvidence` without
`timeline`, which is a surface that does not exist yet — and
`investigation-timeline-keyboard.spec.ts` now asserts the real state, so the
claim cannot drift again. Nothing in the code changed.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
