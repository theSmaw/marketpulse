# Task 7.6.1 — The list reaches the browser

**Status:** In progress — 2026-12-02
**Story:** [7.6 The Landing Page's Last Reserved Region](STORY.md)
**Depends on:** nothing (first task)

## Objective

There is no way for a browser to learn what investigations exist today
— `InvestigationStore.list()` exists only as an internal read for
`POST /investigations`' second-press idempotency scan. This task builds
the whole path from the store to a first, real render of `/`'s
`Current investigations` region: a new route, a narrow wire type, the
selection rule, and the region's own first paint.

## What the user can see when this lands

`/`'s `Current investigations` region draws real rows — ticker, status
word and glyph, each a link to that security's page — on first load,
replacing the `EPIC 7` placeholder for good. No live updates yet (that
is Task 7.6.2); this task's own scope ends at a correct snapshot on
mount.

## Work

- **`Investigation.subjectSymbols` narrows from `readonly Ticker[]` to
  exactly `readonly [Ticker]`** (`packages/shared/src/investigation.ts`)
  — per Gate 1's corrected AC 4. Every construction site (there is one,
  `routes/investigations.ts`) already passes `[symbol]`; this makes the
  single-subject fact structural rather than conventional. Sweep every
  reader for an assumption the old array type forced (e.g. `.includes(`,
  `.length`) and simplify where the new type makes it unnecessary.
- **A new narrow summary wire type**, in `packages/shared/src/investigation.ts`
  beside `toWireInvestigation`, through the same `WireFields`/`toWire`
  idiom — a projection of `Investigation`, never a hand-built parallel
  object. Fields: `id`, the one subject ticker, `status`, `createdAt`.
  No `steps`. (A terminal instant was investigated at Gate 1 shaping and
  found not to exist anywhere on `Investigation` today — do not invent
  one here; the cap-and-recency rule needs only `createdAt`.)
- **The selection rule as a pure function in `packages/shared`**, mirroring
  `moveRankingKey`/`compareByMove`/`selectMovers`'s own precedent:
  `selectCurrentInvestigations(rows, { asOf, limit })` — running before
  any terminal status, then `createdAt` descending within each class,
  tie-broken on `id` so the order is total and stable across renders.
  Takes `asOf` as an argument; never reads a clock (the lint rule already
  forbids `Date.now()`/zero-argument `new Date()` in this package).
  Capped at **5** (Gate 1's decided row count).
- **`GET /investigations`** — new route, `apps/backend/src/routes/investigations.ts`.
  Reads `store.list()` (unchanged — do not add filtering there; a
  separate read keeps the existing second-press-idempotency caller
  untouched), applies the shared selection function, returns an
  **envelope** (`{ investigations: readonly WireInvestigationSummary[] }`),
  never a bare array — so a later field (a cap, a `truncated` flag) is
  additive rather than a wire break. Schema via the established
  `satisfies Record<keyof T, JsonSchemaProperty>` idiom; `500:
apiErrorSchema` only (no path param, no body, no vendor call).
- **A new frontend hook**, `use-investigations-list.ts`, modeled on
  `use-relationships.ts`'s shape (`useState` + one effect +
  `AbortController`), **not** on `use-investigation.ts` (which starts a
  run and owns an SSE channel — the wrong model here). Three states:
  nothing fetched yet (reserve geometry, say nothing), loaded-and-empty,
  loaded-with-rows. Kept deliberately distinct from the overview
  aggregate's own `undefined`-keyed states — this region's data does not
  ride that frame.
- **The region's first render**: replace the `Region` placeholder in
  `MarketOverview.tsx` with real children. Reuse `RankedList`, adding a
  new `figure: "status"` member to its row-anatomy union (a fourth
  track: rank · ticker-as-link · name · status glyph+word) rather than
  overloading the existing `"none"` arm. Status glyph vocabulary, reusing
  the checklist's own shapes so the two granularities never diverge:
  `running` → ring marker, `completed` → check icon, `failed` → alert
  icon, `cancelled` → dashed marker (free at this level — `queued` owns
  it at the step level and has no investigation-level counterpart).
  Word and shape together, never hue alone. Status words come from
  `INVESTIGATION_STATUS_LABEL` verbatim — no synonym spelled in this
  region's own files.
- **Held-row padding** to five, matching `Movers`' own mechanism, so the
  region is one height whether zero, one or five rows are real. Held
  rows: `visibility: hidden` + `aria-hidden`, no destination, out of the
  tab order.
- **The zero-state sentence**: `No investigations yet.` — drawn over the
  held rows (`Movers`' `EmptySide` two-box shape), never a sentence
  pointing at another surface's control.
- **The region states its own denominator** when truncating (`Showing 5
of 9`), silent when showing everything it has.
- **Multiple investigations on one security**: both rows show, keyed on
  the investigation's own id (never deduplicated, never keyed on the
  ticker — two investigations on one security over time are different
  entities, and `RankedList`'s existing roving-group identity currently
  keys on `row.symbol`; this needs a rename to an opaque row key, not a
  new parameter, with no behaviour change at the three existing
  `symbol`-keyed call sites).

## Done when

1. `/` on first load shows up to five real investigation rows (seed one
   via `POST /investigations` against a dev pair and confirm it appears
   with the right ticker, status word and glyph).
2. Zero investigations draws the held rows plus `No investigations
yet.`, at the same height as the five-row state (`pnpm probe`).
3. A unit test on `selectCurrentInvestigations` covers: running-before-
   terminal ordering, `createdAt` descending within a class, the `id`
   tie-break, and the 5-row cap with more than five candidates.
4. `GET /investigations` tested at `app.inject()` level: empty store,
   one investigation, more than five (confirms the cap and the
   denominator sentence's own count).
5. `Investigation.subjectSymbols`'s narrowing compiles cleanly through
   every existing reader; `pnpm verify` green.
6. The row's accessible name is the bare ticker (`NVDA, link`) — the
   status word sits in a sibling cell, never inside the link.
