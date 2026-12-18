# Task 8.4.1 — Ordering and the roving list

**Status:** Complete — 2026-12-18 — **the latent key defect is REAL and was
reproduced rather than reasoned about**: against the old `key={step.id ??
index}`, a focused row's own `queued → running` transition drops
`document.activeElement` to `<body>`, asserted in this task's own test before
the fix was asserted beside it. And the roving group is keyed on the **queue
position** rather than on `stepId`, which is `STORY.md`'s rule honoured rather
than relaxed — see _What was done_ §2, because `stepId` does not exist on a
queued row and comes into existence at the exact transition the stop has to
survive.
**Story:** [8.4 The Timeline & the Keyboard Model](STORY.md)
**Depends on:** nothing

## Objective

Steps currently draw in their fixed queue position, and nothing on the
row is part of a keyboard model at all beyond the evidence chevron. This
task gives the checklist a real ordering rule and the first real
keyboard stop on each row — the foundation Tasks 8.4.2 and 8.4.3 build
on.

## What the user can see when this lands

On `/investigations/:id`, steps draw in the order they actually started
rather than their queue position (a step that started out of order draws
later; queued steps draw after every started step, in their original
order). Pressing Tab reaches one stop for the whole list, then `Up`/`Down`
move between steps, clamped at the first and last.

## Work

- Render-time sort of `ChecklistState.steps` by `startedAt` for the
  `timeline` arm only (`/securities/:symbol`'s existing checklist is
  untouched) — steps with no `startedAt` (queued) sort after every
  started step, in their original relative order. Do this as a pure
  derivation at render, never a reducer-level reorder — the underlying
  `ChecklistState.steps` array stays in queue order for every other
  reader of it.
- Fix the real latent defect found at Gate 1: `Row`'s current
  `key={step.id ?? index}` changes identity exactly at `queued→running`
  (`step.id` arrives from `undefined`), which is currently invisible
  only because a queued row has no focusable element. Re-key on each
  step's own stable queue position so React's reconciliation keeps the
  same DOM node — and therefore the same focus — across every ordinary
  status transition. Add a test that reproduces the old defect (a
  focused row, a status transition, `document.activeElement` dropping
  to `<body>`) failing against the old key and passing against the new
  one.
- Add a `timeline?: boolean` prop to `InvestigationChecklist`, following
  `showEvidence`/`suppressWorkspaceLink`'s own convention exactly —
  default `false`, security page's call site unchanged. Gate the sort
  and the roving list behind it.
- A new, local roving-tabIndex hook (`useStepStop` or similar), citing
  `RankedList.tsx`'s `useRovingStop` as its precedent rather than
  extracting a shared one — the two are close in spirit and
  incompatible in shape (anchors vs. `<li>`s, rank-based recovery vs.
  `stepId`-based recovery). State is `stepId | undefined`, written from
  a `focus` event on the list (so a pointer click moves the stop too);
  falls back to the first step when the remembered id is no longer a
  member. `tabIndexFor(stepId): 0 | -1`. `ArrowUp`/`ArrowDown` clamped
  via `Math.min(Math.max(to, 0), n - 1)`, never wrapped.
- The roving `tabIndex` goes on the `<li>` itself — no new wrapper
  element around `glyph|description|duration`, per Gate 1's settled
  reasoning (an inner focusable group would need its own accessible
  name and compound the row's existing text into one control's label,
  the same objection Task 8.2.3 already raised against wrapping the
  three shipped areas in a button).
- The row's own focus ring: an inset variant of the existing
  `--focus-width`/`--focus-offset` tokens with the offset sign flipped
  (`outline-offset: calc(var(--focus-offset) * -1)`), landing inside the
  row's own padding — adjacent rows' border-boxes touch at a measured
  0px gap (`--space-8` row gap minus `.row`'s own `-4px` vertical
  margin on each side), so an outward ring would bleed into both
  neighbours. No ground wash — `--surface-sunken` is already one arm of
  `.running`'s own breathing animation on this element.
- Narrow dropped-row backstop: the `droppedSentence !== undefined` row
  returns a different `<li>` subtree with no focusable element at all,
  which the key fix above does not cover. Recover focus to the nearest
  surviving step by queue position, then to the panel box, mirroring
  `InvestigationRun.tsx`'s own `useLayoutEffect` backstop shape but
  scoped to this hook rather than the route.

## Done when

1. ✅ `pnpm --filter @marketpulse/frontend test InvestigationChecklist`
   passes, including the reproduced-then-fixed focus-drop test and the
   roving-list clamp behaviour at both ends.
2. ✅ `pnpm typecheck` passes.
3. ✅ `pnpm invariants` is unchanged in count (no new check is owed by
   this task — the row's own ring is tokens, not a new rule).

## What was done

### 1. The ordering, as a pure derivation

`orderRows(steps, timeline)` in `InvestigationChecklist.tsx` pairs every step
with its own **queue position** and, for the timeline arm only, sorts that
pairing by `startedAt`. `ChecklistState.steps` is untouched — no reducer
change, no new field, nothing in `investigation-checklist-state.ts` edited at
all — and the reason is four readers rather than tidiness: `updateStep` finds a
first-time step by taking **the earliest row still holding room**,
`stepNeverRan` and the dropped-connection sentence are both positional, and
`the-checklist-seeds-one-row-per-tool` counts that array. A sorted reducer
would have made all four read a moving target.

Queued steps have no instant to sort by and land last, in their own original
order. Stability is **written out** rather than relied on — the comparator
falls back to the queue position explicitly — partly so two steps sharing one
instant have a stated answer rather than an implementation's (this product's own
six-step p50 is 32.0 ms, so a sub-millisecond pair is not hypothetical), and
partly because `Infinity - Infinity` is `NaN`, which a bare subtraction would
hand `sort` as an opinion it cannot use. An unparseable `startedAt` sorts with
the queued group rather than throwing — the same silent no-op shape the event
decoder already spends on a confidence level it does not recognise.

### 2. The key fix, and why the roving group is keyed on the queue position

`key={step.id ?? index}` → `key={queuePosition}`. The defect Gate 1 found is
real and is now reproduced: `step.id` arrives from `undefined` at
`queued → running` (`updateStep`'s own `STEP_STARTED` clause), so the key
**changes** at exactly that transition, React unmounts the `<li>` and mounts a
new one, and the focus the old node held goes with it. It was invisible for
three stories only because no row had anything focusable on it.

**The roving group is keyed on the same queue position, which is a divergence
from this task's own wording (`State is stepId | undefined`) and is `STORY.md`'s
rule honoured rather than relaxed.** That rule is _keyed on `stepId`, never on
index or on `status`_, and what it is protecting against is the **rendered**
index (which moves as the timeline re-orders) and the **status** (which changes
under a reader's stationary hands). The queue position is neither, and it is
strictly better than the id in the two places they differ:

- **A queued row has no `stepId` at all.** Six seeded rows are a reader's first
  paint on press, and an id-keyed group would have no identity for any of them
  — the rows this task is adding a stop to.
- **`stepId` comes into existence at exactly the transition the stop has to
  survive.** A stop remembered by id would be lost at `queued → running` for
  precisely the reason the DOM node was, one layer up. Measured consequence had
  it been keyed on the id: the reader's row keeps focus (the key fix sees to
  that) while the group's single `tabIndex={0}` silently jumps to row 1, so a
  `Tab` away and back lands six rows from where they were reading.

It is published as `data-step-key`, deliberately **not** reusing `data-step`,
which is the row's own **status** and changes on every transition —
`RankedList`'s own note about `data-row-key` beside `data-ticker`, in the same
words: a selector asserting one must never be able to read the other.

### 3. The `timeline` prop

`timeline?: boolean`, default `false`, following `showEvidence`'s and
`suppressWorkspaceLink`'s convention to the letter — the third prop on this
component answering _which surface am I_, and one a caller can only get wrong
by being the wrong surface. `/securities/:symbol`'s call site is unchanged and
its markup is unchanged **to the attribute**: no `tabindex` is rendered there
at all (`undefined`, not `-1`), so no row is focusable, none carries a step key,
and the three grid areas are still byte-identical. `InvestigationRun.tsx` opts
in with a bare flag beside `showEvidence`.

**The two behaviours travel on one prop rather than two, which is a decision.**
A roving list is only worth a reader's tab stop where the rows are the page's
subject, and that is the same surface where the running order is worth drawing.
Two props would let a caller ask for a re-ordered list nobody can reach, or a
reachable list drawn in an order it does not announce.

### 4. `useStepStop`, local and NOT an extraction of `useRovingStop`

Local to `InvestigationChecklist.tsx`, unexported, with `RankedList.tsx`'s
`useRovingStop` cited in its header as the precedent. They are close in spirit
and incompatible in shape: that hook walks `a[data-row-key]` because a ranked
row's stop **is** its destination anchor, and recovers by **rank** read off
printed ordinals that are meant to disagree with the vertical order under a
hold; this one walks `li[data-step-key]` because a step row has no destination
and must not grow one, and recovers by **queue position**. A shared hook would
take both selectors, both identity attributes and both recovery rules as
parameters — three arguments to say _these are two hooks_.

State is one `number | undefined`, written from a `focus` event on the `<ul>`
(so a pointer moves the stop too) and falling back to the first row whenever the
remembered position is no longer a member. `tabIndexFor(queuePosition): 0 | -1`.
`ArrowUp`/`ArrowDown` clamp via `Math.min(Math.max(to, 0), n - 1)` and never
wrap — a sequence of steps is not a ring, the same distinction the topology's
own walk draws between its clusters and its eleven-sector ring. `Home`/`End` are
deliberately absent (this list is six rows; `RankedList`'s pair exist for
eleven), as are the horizontal arrows, and `Enter`/`Escape` are Task 8.4.2's.
Every other key — `Tab` and `Space` especially — is left to the browser.

A focus inside a row that is not the row itself (the evidence chevron, or
anything in its card) does **not** move the stop, and an arrow pressed from
there is not this group's business. That is what makes `Tab` out of a disclosure
return to the list rather than to the top of it, and it is asserted.

### 5. The stop is on the `<li>`, with an inset ring

No wrapper around `glyph | description | duration`, per Gate 1 — an inner
focusable group would need an accessible name and the only one available is the
row's three strings run together, which is the identical objection Task 8.2.3
raised against wrapping those three areas in a button, plus the identical
geometry risk.

`.rowTimeline:focus-visible` declares **one property**: the offset's sign.
Width, colour and the `:focus-visible` condition are all `base.css`' single
global rule, still applying — the same three tokens in the same combination with
only the geometry moved, which is what `a11y.module.css`' `.focusRingHost`
already does one surface over, rather than a second focus treatment.

**The 0px gap was confirmed from the stylesheet before the arithmetic was
trusted**, as instructed: `.checklist` sets `gap: var(--space-8)` and `.row`
sets `margin: calc(var(--space-4) * -1) calc(var(--space-8) * -1)`. The vertical
margin is `--space-4` on **each** side, so 4 + 4 cancels the 8px row gap
exactly and adjacent rows' border-boxes touch. An outward ring at
`--focus-offset` would therefore not sit in a gap at all — it would draw over
the row above **and** the row below, on both of them. Turned inward it lands
inside `.row`'s own `var(--space-4) var(--space-8)` padding.

No ground wash, for the reason the task file names: `--surface-sunken` is
already one arm of `.running`'s own breathing keyframes **on this very
element**, so a focus ground would be one tone meaning two things on one row. No
border either — that would move the row's box, which is `.rowDisclosable`'s own
stated reason for adding a track rather than a wrapper.

**The chevron-collision risk is not resolved here and is not obviously wrong.**
The chevron keeps the global outward ring in the fourth column and the row's
own ring is now inset, so the two draw on opposite sides of the row's right
padding rather than on top of each other — which is the shape that makes a
collision unlikely rather than a measurement that it does not occur. Task
8.4.3's probe owns the real figure, at 8×.

### 6. The narrow backstop

Scoped inside `useStepStop`, not the route. Most of the shape `useRovingStop`
was written for **does not arise here**, and saying why is the useful part: the
key fix means React keeps the same `<li>` node across every ordinary
`queued → running → completed/failed` transition, so the node is patched rather
than replaced and there is nothing to recover.

The one swap that is still a real removal is the **dropped-connection row** —
`connectionLost` replaces the last row's subtree with one carrying no
`tabIndex` and no step key, so the element a reader is standing on stops being a
stop **while staying connected**. That is why the first condition is
`InvestigationRun.tsx`'s two-part reading (_gone, or still there and no longer
in the tab order_) rather than `Region`'s `isConnected` alone, and why three
`activeElement` readings are admitted rather than two: a browser blurs an
element the instant `tabindex` leaves it, jsdom does not, and treating only the
browser's reading as a dropped focus would make the recovery untestable below a
browser. That whole paragraph is that route's own measured finding, cited rather
than rediscovered.

The landing is the nearest surviving step **by queue position**, then the panel
box (`closest("section")`, which `Panel`'s own `scrollable` states make
focusable — `InvestigationRun.tsx`'s call site passes it). Both arms are
asserted. **Focus moves; nothing is activated** — a step row has no destination
and no handler, so a recovered focus can never be a navigation a reader did not
ask for.

### 7. One silent-failure guard, paid for cheaply

A CSS-Modules class-name typo is completely silent — it typechecks, lints,
builds and renders unstyled, and nothing in `pnpm verify` can see it. So the
test that counts the three stops also asserts `styles.rowTimeline` lands on all
three rows; it resolves to a real class in the test environment, so the
assertion is real insurance rather than a tautology.

### 8. A story, so the new arm is reviewable

`Timeline` in the stories file, with a fixture whose third and fourth steps
deliberately started out of queue order, so the drawn order and the queue order
visibly disagree. It is where Task 8.4.3's photograph of the inset ring is taken
from.

## Gates

```
$ pnpm --filter @marketpulse/frontend typecheck
$ tsc -b
  (clean)

$ pnpm --filter @marketpulse/frontend test InvestigationChecklist
 Test Files  1 passed (1)
      Tests  78 passed (78)

$ pnpm --filter @marketpulse/frontend test
 Test Files  122 passed (122)
      Tests  2410 passed (2410)

$ pnpm invariants
    ⚠ Epic 4's rehearsal row 4.7 is WAIVED 2026-10-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 6's rehearsal row 6.7 is WAIVED 2026-11-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.1 is WAIVED 2026-12-07 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.4 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.5 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.6 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
106 invariants hold.
```

**106, the same count as before this change, which is Done-when 3 exactly**: no
check is owed and therefore no `pnpm break` entry is owed either — the row's own
ring is tokens, not a new rule, and `scripts/` is untouched.

`pnpm verify` green end to end (build → lint → format:check → stories →
env:check → links → invariants → coverage:check → test → test:scripts →
test:process), on two consecutive runs. The `Unhandled Errors` block was read
and is **absent**: `pnpm test`'s no-socket contract is intact, because nothing
here opens anything.

**Eleven new tests, and one of them went red on its first run for a reason
worth recording.** `moves the stop with the reader` reported
`AssertionError: expected [ '0', '-1', '-1' ] to strictly equal [ '-1', '0',
'-1' ]` — a bare `.focus()`
outside `act` leaves this hook's own `setFocused` unflushed, so the DOM a test
then reads is the one from **before** the stop moved. `fireEvent` flushes and a
bare focus does not, which is why the arrow-walk tests passed while the focus
test did not. Repaired with one `focusRow` helper wrapping `.focus()` in `act`,
and worth recording because the failure mode is a roving-`tabIndex` assertion
that looks like a broken hook and is a broken test.

**What was NOT run, and why.** `pnpm probe` and `pnpm e2e` are **Task 8.4.3's
by decomposition** — that task _is_ "the probe and the browser pass", and the
two measurements this task would want from one (the inset ring's real clearance
inside the row's padding, and whether it collides with the chevron's own outward
ring in the fourth column) are its acceptance criteria rather than this one's.
**Nothing here has been seen by a person or by a browser.** On this machine it
could not be: there is no local database, so `/investigations/:id` reaches only
its failure state, where there are no step rows at all. The `Timeline` story is
the one place any of it is currently visible.

`Enter`, `Escape` and the evidence-focus wiring are Task 8.4.2's and were not
touched; the live-region audit (AC 5) and the `expectEveryRegionIsATabStop`
coverage (AC 6) are that task's and 8.4.3's respectively — what this task
contributes to AC 6 is the thing it needs to be true, which is that this region
now contains something focusable.

## For a stakeholder

An investigation's own page now draws its steps in the order they **actually
ran** rather than in the order they were queued, so a reader can see which part
of the pipeline took the time and which ran first. Steps that never started
draw last, where _we have not reached this yet_ belongs.

And the list is now something a keyboard reader can move through: one `Tab`
reaches it, then `Up` and `Down` walk the steps, stopping at the first and last
rather than wrapping round. A reader standing on a step while the investigation
is still running stays on that step as it changes from waiting to running to
finished — which sounds like nothing and was not true before today. The old
behaviour dropped them to the top of the page at the exact moment a step
started, and the only reason nobody had ever hit it is that until this story
there was nothing on a row to stand on.

Nothing changed on the security page, deliberately: the same six rows there are
a progress readout beside a score rather than the subject of the screen, so
they keep their queue order and add no new tab stops to a panel that is already
tight on a phone.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
