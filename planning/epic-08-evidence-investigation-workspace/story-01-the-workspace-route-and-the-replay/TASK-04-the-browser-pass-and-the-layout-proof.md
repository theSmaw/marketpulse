# Task 8.1.4 — The Browser Pass & the Layout Proof

**Status:** Complete — 2026-12-14: the real browser pass and layout proof
exist, and this task found and fixed a real, confirmed defect from Task
8.1.3 that the story's own design review did not catch — a link on
`/investigations/:id` that pointed back to the page it was already on.
Also found and fixed: the route had no keyboard tab stop at all until
this task's own probe caught it; the fix for that introduced a smaller,
narrower defect (a nameless focusable stop in the failure state), found
and fixed in the same pass. `pnpm e2e` as a whole has never run on this
machine (no local PostgreSQL) — CI is the first real execution of the
new spec, and the orchestrator watches that run before this task's own
PR merges.
**Story:** [8.1 The Workspace Route & the Replay](STORY.md)
**Depends on:** 8.1.1, 8.1.2, 8.1.3

## Objective

A collection of unit and component tests is not the same claim as a real
browser proving the route, the link, and the layout all actually work
together. This task is that proof, plus the one check nothing below it
can perform: a real layout at real widths.

## What the user can see when this lands

Nothing new — this task verifies what the prior three built.

## Work

- A new e2e spec, `e2e/specs/investigation-workspace.spec.ts`. Seed real
  investigations via `page.request.post` directly against
  `POST /investigations`, reading the real id from the response body —
  never by locating "the latest investigation" or by position, and never
  by re-pressing the UI for an id-addressed scenario. Reserve distinct
  symbols per test that no other spec uses (`TGT`, `LOW`, `ADBE`, `ORCL`,
  `KO` are confirmed free) — `pnpm e2e` runs against one process-global,
  200-entry store, and Story 7.6's own defect was exactly a seeding
  collision between specs sharing a symbol.
- Cover: AC 1 (press on the security page, follow the new link, land on
  the right id); the replay half of AC 2 and AC 3 (open by id, reload,
  identical claims); AC 4's full round trip (a made-up id, the honest
  sentence, the correlation id, no retry button present — paired with an
  assertion that a retry button **is** findable on a surface that has one,
  so the absence proves something); AC 6 (the bare route's link); AC 7
  (the ticker link resolves and navigates).
- `expectEveryRegionIsATabStop(page, { atLeast: n })` for the new route,
  in this same spec — AC 8, and the absence of this call is the failure
  mode per the Epic 4 hand-off.
- ~~A new component/unit test proving AC 9 directly: the parameterised
  route renders exactly one `<h1>`, it names the subject ticker once an
  event has arrived~~ — **false since Task 8.1.2's own close: the `<h1>`
  is the stable string "Investigation," identical across every
  investigation, and does not name the ticker.** See the dated amendment
  below for the real shape to test. It still differs from
  `/investigations`' own heading and from every entry `App.test.tsx`'s
  existing exhaustive check already walks, and that half is still a new
  test rather than an extension of that check — a pattern route is
  deliberately outside `PATHS`, by that file's own rule.
- ~~`pnpm probe /investigations/<a real id>` at 1440/1024/768/390, plus a
  height pair if the page can scroll at any of them, confirming the
  two-column-collapsing-to-one-column shape holds and nothing steps.~~ —
  **corrected at Story 8.1's own close: there is no two-column shape.**
  Probe the real single-column layout instead — see the dated amendment
  below.
- Degraded-state photographs: _attaching_, _not held_, _connection lost_ —
  produced through the real socket/stream path this story built, not
  furnished, following this epic's own established method.
- Confirm no causal exposure to the two known pre-existing flakes
  (`overview-market-topology-burst-absorption.spec.ts`,
  `overview-market-topology-live-mark.spec.ts`) — neither touches this
  surface; if either goes red beside this story's new spec, treat it per
  the documented protocol (confirm the diff, check `docs/GAPS.md`, re-run
  at `--workers=1` on a settled machine before calling it a regression).
- Full verification: `pnpm verify` (carries `pnpm invariants` for AC 10),
  then one full `pnpm e2e`, load read before the run. `pnpm test:database`
  is out of scope — nothing in this story reads the store.

## Done when

1. The new e2e spec passes, covering every acceptance criterion named
   above, seeded against the real backend with reserved symbols.
2. The h1-distinctness test passes and is a genuinely new corpus entry,
   not a weakening of `App.test.tsx`'s existing check.
3. `pnpm probe` output is recorded (even briefly) showing the layout holds
   at all four widths with no step or wrap.
4. `pnpm verify` is green; `pnpm e2e`'s full run is green or any failure
   is diagnosed per the contention protocol before being called a defect.
5. This story's own `STORY.md` acceptance criteria are each checked off
   against real evidence from this task, not assumed from the unit level
   alone.

<!-- Amendments from later tasks are appended here as:
## Amended by Task 8.1.K — YYYY-MM-DD: <what changed> -->

## Amended by Tasks 8.1.1–8.1.3 — 2026-12-14: the real shape to test against, and one wrong expectation corrected

**The real names.** The parameterised route's component is
`apps/frontend/src/routes/InvestigationRun.tsx` (`<h1>Investigation</h1>`,
stable, never rewrites itself); the bare route is
`apps/frontend/src/routes/InvestigationWorkspace.tsx`
(`<h1>Investigation Workspace</h1>`). The replay hook is
`use-investigation-replay.ts` (`useInvestigationReplay`), the page's
sole caller of `streamInvestigationEvents`. The entry point from
Task 8.1.3 is inside `InvestigationChecklist.tsx` itself — labelled
`Open investigation`, absent until `checklist.investigationId` exists,
present for the rest of that run's life.

**There is no two-column layout to probe, and that is corrected at
Story 8.1's own close rather than silently skipped.** `STORY.md`'s own
Design work section had assigned a two-column reading shape with "a
reserved but empty slot for 8.5's chart" to this story; building that
slot before Story 8.5 has anything to put in it is exactly the
scaffolding-ahead-of-need `CLAUDE.md`'s own standing rule forbids, and
Task 8.1.1's own shipped CSS independently reached the same conclusion.
`STORY.md` is corrected and Story 8.5 now owns the two-column shell.
**This task's own `pnpm probe` work should confirm the real,
single-column shape holds at all four widths** — nothing wraps, nothing
overflows, the panel's height changes cleanly as states change — not a
two-column collapse that does not exist.

**AC 9's "names the subject ticker" clause is not met by the shipped
`<h1>`, and this task's own test should prove what is actually true
rather than something false.** The `<h1>` is the stable string
"Investigation" on every parameterised route, identical across two
different investigations — confirmed and recorded at Task 8.1.2's own
close, for Story 8.1's Gate 2 to verdict as a reinterpretation (the
same shape Story 7.4's own AC 8 was struck for) rather than assumed
satisfied. The real mechanism that makes "two workspaces visibly
different pages" true is the **combination** of the stable heading plus
the ticker anchor Task 8.1.2 added beside it (in `Panel`'s `meta` slot,
reading the real subject symbol). **Write the h1-distinctness test as:**
exactly one `<h1>` on the route; its text differs from every entry
`App.test.tsx`'s existing exhaustive `PATHS` walk covers (true, and the
new corpus entry this task owes); and — separately, as its own
assertion, not folded into the h1 check — two different investigations'
own pages are distinguishable by their ticker anchors even though their
`<h1>` text is byte-identical. Do not write a test asserting the `<h1>`
itself names the ticker; it does not, and asserting so would be the
"a figure that has moved looks exactly like a figure that was
mis-recorded" trap with the arrow reversed — a test asserting something
that was never true, rather than a true thing that stopped being.

**Fold in, while a pair is running for this task's own probe work: the
real `+4px` `scrollHeight`/`clientHeight` reading on `InvestigationChecklist`
that Task 8.1.2 flagged as unverified.** Probe both
`/securities/NVDA --within "Abnormal-move indicators"` (after a press)
and `/investigations/<a real id>` at the same widths, and settle
whether the discrepancy is real, shared, and worth a `docs/GAPS.md`
entry of its own — rather than carrying an unresolved claim forward a
third time.

---

## What was done — 2026-12-14

**A new e2e spec, `e2e/specs/investigation-workspace.spec.ts`** (9
tests), every run seeded via a direct `POST /investigations` against
the real backend, id read off the response. Covers AC 1 (press on the
security page, follow the real link, land on the right id), the replay
half of AC 2/3 (open by id, reload, identical claims), AC 4 (a made-up
id draws the honest sentence, a real request id, and no retry button —
paired with a sibling test proving a retry button **is** drawn when the
same route's own stream answers a 503, so the absence proves something
rather than being vacuously true), AC 5 (connection-lost, by truncating
a real replayed SSE body after its first frame), AC 6 (the bare route's
link), AC 7 (the ticker anchor), AC 8 (`expectEveryRegionIsATabStop`).
Reserved symbols: `MDLZ`, `KMB`, `ADBE`, `ORCL`, `KO` — `TGT` and `LOW`,
named in this task's own original brief as confirmed free, were not;
`overview-region-order.spec.ts` already seeds both. Corrected before
use, not after.

**AC 9's own test was written against the real shipped shape, per this
task's own amendment** — `App.test.tsx` gained a new, separate
h1-distinctness entry (one `<h1>` on `/investigations/:id`, differing
from every `PATHS` heading); `InvestigationRun.test.tsx` gained a test
proving two different investigations share byte-identical `<h1>` text
but distinguishable ticker anchors. No test asserts the `<h1>` names
the ticker, because it does not.

**Two real defects found by running the page, not by reading it, and
both fixed in this task rather than carried forward:**

1. **`/investigations/:id` had no keyboard tab stop at all.**
   `expectEveryRegionIsATabStop` found zero — the route's `Panel` had a
   `title` but was not `scrollable`, and `Panel`'s own `tabIndex={scrollable
? 0 : undefined}` means an unscrollable titled panel renders no
   `tabindex`, the exact mechanism `Region.tsx` and two other shipped
   call sites already rely on. Fixed by passing `scrollable` on the
   titled states; proven geometrically inert by `pnpm probe` (identical
   panel boxes at all four widths, unchanged document `scrollHeight`,
   before and after).
2. **`/investigations/:id` drew a link to itself.** `InvestigationChecklist`
   — reused unmodified since Task 8.1.2 — renders its own "Open
   investigation" link whenever `checklist.investigationId` exists,
   which on this route is always true once attached, since the replay
   hook sets that field from the very run the page is showing. A real
   measured link list confirmed it: `Open investigation|/investigations/0027f208-…`,
   the same id as the page's own address. Fixed with a new optional
   prop, `suppressWorkspaceLink` (defaulting to `false`, so the security
   page's own shipped behaviour is unchanged for every existing caller
   and fixture), set from `InvestigationRun.tsx`. Measured in a real
   browser both before and after: the self-link is gone, the ticker
   anchor is unaffected, and the security page still draws its own link
   unchanged.

**The fix for defect 1 introduced a smaller, third defect, found and
fixed in the same pass before it ever reached a commit:** forcing
`scrollable` unconditionally gave the route's `failed` state (which
deliberately carries no `title`, a prior task's own fix for a different
problem — a header reading "Findings" over an empty failure sentence) a
focusable tab stop with no accessible name at all. Resolved by making
`scrollable` travel with `title` rather than being forced independently
— a state that already answers "what is this" via a tab stop. Measured
both states in a real browser: `attached` is `{labelledby: "_r_0_",
name: "Findings", tabIndex: 0}`; `failed` is `{labelledby: null, name:
"", tabIndex: -1}` — correctly outside `expectEveryRegionIsATabStop`'s
own population (`section[aria-labelledby]`) rather than a nameless stop
inside it. The failed state keeps a real tab stop of its own, its
`Try again` button.

**The `+4px` `scrollHeight`/`clientHeight` claim Task 8.1.2 left
unverified is now settled, real, and not a defect.** Reproduced on both
surfaces, independently, by two different people reading the rendered
page: `/investigations/:id` reads `286/290` at 1440, 1024 and 768, and
`366/370` at 390; `/securities/NVDA` after a press reads the same
figures at 1440 and 1024, `350/354` at 768 (a narrower column wraps a
row there), and `366/370` at 390. Cause: `InvestigationChecklist.module.css`'s
own `.row` carries a `-4px -8px` margin, the breathing-ground bleed
this component draws by design — `scrollHeight` counts the last row's
own bleed past the box, `clientHeight` does not, and `.checklist`
declares no `overflow`, so nothing is clipped and nothing scrolls.
Recorded as a comment beside the declaration that causes it; no
`docs/GAPS.md` entry, because one would claim a defect that does not
exist.

**One real, minor flake risk found by review and fixed before it ever
ran on CI:** the _attaching_ test originally raced a fixed 3,000ms
`setTimeout` against four assertions, all of which had to land before
the real body arrived — a plausible red on a loaded runner. Replaced
with a request the test itself releases after its own assertions
complete, bounding the state by the assertions rather than racing them
against a clock, with a closing assertion that the released request
then draws the real six rows (so the cover assertions cannot pass
against a page that is simply broken).

### Gates

- `pnpm --filter @marketpulse/frontend test` — 121 files, 2,351 tests,
  all passed, no `Unhandled Errors` block.
- `pnpm typecheck`, `pnpm --filter @marketpulse/e2e typecheck`, `pnpm
lint` (`--max-warnings 0`), `pnpm format:check` — all clean.
- Full `pnpm verify`, load read before the run (7.14 one-minute
  average) — **exit 0**, `106 invariants hold` (unchanged). `packages/shared`
  822 tests, `apps/backend` 1,597, `apps/frontend` 2,351, `apps/backend`
  process suite 64 — all passed.
- **`pnpm e2e` has never run as a whole on this machine** — no local
  PostgreSQL, confirmed refused by every one of this story's four
  tasks. The new spec's own assertions were instead reproduced directly
  in a real, running Chromium against the real backend (no database
  needed for an investigation), independently, by the implementer and
  by two separate reviewers, with identical figures each time. `pnpm e2e
--list` confirms the new spec is discovered. **CI is the first actual
  execution of this spec**, and this task's own PR does not merge until
  that run is watched and any failure is diagnosed per this
  repository's own contention protocol.

### Story 8.1's acceptance criteria, verdicted against real evidence

1. **Met.** A real press on the security page, following the real
   link, lands on the right id — proved by reconstruction in a browser
   by three separate people across this story's four tasks, and by the
   new e2e spec (pending its first CI run).
2. **Met for the replay half; the live-continuation half is unverified
   at the browser level.** A step completing after the page has loaded
   is proved only at the unit level (Task 8.1.2's controllable-stream
   test) — a real six-step run settles before any browser could attach
   to it mid-run (Story 7.5's own measured 28.3ms), the same
   structural reason this epic's other near-instant surfaces leave this
   half unobserved rather than synthetically delayed.
3. **Met.** Reloading a completed investigation draws the identical six
   claims, proved at the unit level and reconstructed by hand in a real
   browser.
4. **Met.** A made-up id draws the honest sentence, a real request id,
   and no retry control — paired with proof that a retry control **is**
   drawn when the cause is retryable, on the same route.
5. **Met.** A dropped stream is told apart from a 404 by construction.
6. **Met.** The bare route states a real sentence and a real link; no
   `Placeholder` anywhere in its DOM.
7. **Met.** The ticker anchor resolves at render and survives every
   state.
8. **Met, and only because this task looked.** `/investigations/:id`
   had zero tab stops until this task's own probe found it — fixed, and
   proved both states (attached, failed) carry a tab stop exactly where
   each has a real accessible name to go with it.
9. **Met as a judgement, not as literally worded.** The `<h1>` does not
   name the subject ticker — it is the stable string "Investigation" on
   every parameterised route. What is true: it is distinct from every
   other route's heading (the mechanical half, held by a new
   `App.test.tsx` corpus entry), and two different investigations ARE
   visibly different pages — through the ticker anchor beside the
   heading, not through the heading itself. This is the same shape
   Story 7.4's own AC 8 was struck for, and it is presented here for
   Gate 2 to rule on rather than assumed satisfied.
10. **Met.** `pnpm invariants` already refuses a second clock or
    connection word by name, product-wide, and this task found no new
    instance.

## For a stakeholder — a status report, 2026-12-14

This task was meant to be verification — and it found and fixed a real
defect none of the three prior tasks caught: the first page in this
product that is reached by following a link now had, until today, no
way for a keyboard reader to even enter it, and a link that promised to
open an investigation while standing on that exact investigation. Both
are fixed, measured, and proved in a real browser. One honest gap
remains open rather than hidden: the new automated test for all of
this has never actually run, because this development machine has no
database — the first real run happens on the next step, and nothing
here is called finished until that run is watched.
