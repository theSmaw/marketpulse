# Task 8.1.4 — The Browser Pass & the Layout Proof

**Status:** Not started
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
- A new component/unit test proving AC 9 directly: the parameterised
  route renders exactly one `<h1>`, it names the subject ticker once an
  event has arrived, and it differs from `/investigations`' own heading
  and from every entry `App.test.tsx`'s existing exhaustive check already
  walks. This is a new test, not an extension of that check — a pattern
  route is deliberately outside `PATHS`, by that file's own rule.
- `pnpm probe /investigations/<a real id>` at 1440/1024/768/390, plus a
  height pair if the page can scroll at any of them, confirming the
  two-column-collapsing-to-one-column shape holds and nothing steps.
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
