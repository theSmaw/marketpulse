# Task 7.6.1 — The list reaches the browser

**Status:** Complete — 2026-12-02 — an independent review of the finished
implementation found a CI-red regression and three documentation/correctness
defects before anything was committed; all four were fixed in the same change,
plus two cheap items bundled with them and one high-rate e2e race found by
running the touched specs.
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

## What was done — 2026-12-02

`/`'s last `reserved` region draws. The whole path from the store to the
screen exists: `Investigation.subjectSymbols` narrowed to `readonly [Ticker]`,
a narrow summary wire type and its envelope, the selection rule as a pure
function in `packages/shared`, `GET /investigations`, a fetching hook, a fourth
`RankedList` track, and the region's own first paint. `LifecycleGlyph` was
**extracted** from `InvestigationChecklist`'s own `StepGlyph` rather than
copied, on `DirectionGlyph`'s precedent.

**Diff**: 21 modified files and 8 new paths, `1610 insertions(+), 127
deletions(-)` over the tracked files (`git diff --stat`), the new
`CurrentInvestigations/`, `LifecycleGlyph/`, `current-investigations.ts` ×2,
`use-investigations-list.ts` and their tests besides.

**Measured on the running pair, not argued** — `pnpm probe / --within "Current
investigations"`, with five real investigations in the dev backend's store: the
region's `body` is **210 px at all four widths** (1440×900, 1024×900, 768×800,
390×780) over a 47 px `header`, with the row grid resolving `15 64 129 76` at
390 and five `.row`s at `27 27 27 27 26`. Every row carries a
`ticker.tickerLink`, so all five are real rather than held pads. The zero-row
height was **not** probed — no empty-store pair was built for it; the padding is
held by `withHeldInvestigationRows`' own unit tests and by
`overview-nothing-to-open.spec.ts`, which serves `{ investigations: [], total: 0
}`.

### What the review found, and what was changed for it

**1. A CI-red regression, which is why this fix-up ran at all.**
`e2e/specs/overview-market-topology-degraded.spec.ts`' test _"a degraded
topology and a deferred region are two different pictures"_ used `Current
investigations` drawing `dashed hatched` plus the text `"Epic 7"` as its own
**positive control**, and filling this region left **zero** `reserved` regions
anywhere on `/`. The decision `TASK-02`'s own _regression casualties_ bullet
reserves was pulled forward and taken in the first of the two forms it names:
the `reserved`-state assertion is retired, the surviving assertions are the
degraded region's own treatment in absolute terms (`solid plain`, four buttons,
a named `Try again`, no `Epic \d`), `docs/GAPS.md` carries the retired half
owned by the condition **the next region deferred on this screen**, and
`TASK-02` carries a dated amendment saying this casualty was closed here so its
own remaining work is the `scripts/breaks.mjs` repoint and the
`overview-degraded-grid.spec.ts` sibling spec. The spec's own
`ENUMERATED_AND_NOT_PRODUCED` prose, which asserted the same now-false claim in
its printed report, was corrected in the same change.

**2. A documented mechanism that did not exist.** `GET /investigations`'
docblock said _"`docs/GAPS.md` carries it as a named, accepted limitation"_ about
the route not being scoped to a visitor, and no such entry existed —
`CLAUDE.md`'s own _a claim about a mechanism reads identically whether the
mechanism is there or not_. The entry was written: every visitor sees every
investigation the process holds, including the region's own denominator counting
other visitors' runs, accepted because V1 has no authentication to scope a read
to, owned by _the first story that gives this product a real identity_.

**3. `isCurrentInvestigationOrder` was dead, and three comments said otherwise.**
It had no production consumer, and its own docblock claimed it _"can be checked
against the wire row a browser holds"_, which was false: `RankableInvestigation.
createdAt` is a `Date` and `WireInvestigationSummary.createdAt` is a `string`.
It is now wired into `isInvestigationListResponse` on `readMovers`' own
precedent — every validated row is converted to a `RankableInvestigation` and a
`false` **refuses the whole body**, matching that predicate's existing
malformed-row rule. An unparseable instant refuses too, since an order cannot be
vouched for over a `NaN`. Three new tests: a misordered body refuses and its
reverse is accepted, a terminal row above a running one refuses (the order's
first clause), and `"not an instant"` refuses. The three stale comments
(`routes/investigations.ts`, `apps/frontend/src/investigations/current-
investigations.ts`, and the function's own docblock) now describe the real
wiring.

**4. `StepGlyph`'s totality guarantee had been silently weakened.** The rewritten
function delegated straight to `LifecycleGlyph({ state: status })`, relying on
`ChecklistStepStatus` being assignable to `LifecycleState` — and `LifecycleState`
is a **strict superset** (it carries `cancelled`), so a new `ChecklistStepStatus`
spelled like a lifecycle state would have compiled clean and drawn that state's
silhouette with no decision taken: exactly the defect the deleted
`switch`/`never` existed to catch. Restored as an explicit `STEP_GLYPH_STATE`
map `satisfies Record<ChecklistStepStatus, LifecycleState>` at the call site;
the rendering stays delegated, only the mapping's totality came back. The
docblock now describes the map rather than the delegation alone.

**5. (bundled) The schema did not pin the tuple.**
`investigationSummaryProperties.subjectSymbols` was an unbounded
`{ type: "array", items: { type: "string" } }` while the frontend predicate
refuses any row whose `subjectSymbols.length !== 1`. `minItems: 1, maxItems: 1`
added, which required widening `JsonSchemaProperty` — taken as that type's own
documented kind of decision, with its trigger named and with the honest
statement that `fast-json-stringify` serialises rather than validates, so this is
the declared contract and not enforcement.

**6. (bundled) A stale duplicate comment.** `RankedList.tsx` carried _"What the
key handler reads this row's identity off"_ verbatim twice — above `data-ticker`,
where it is now false, and above `data-row-key`, where it is true. The first now
says what that attribute is actually for (which security the row opens, read by
specs addressing a row by its subject).

**7. Found by running the touched specs, not by the review.**
`overview-nothing-to-open.spec.ts`' _"the UN-PINNABLE hold state…"_ failed **2 of
3** whole-file runs at one worker, and `1 of 1` in the first full-file run of the
session, while passing **6/6** in isolation. Its `expect(await tickersIn(ranked))
.toEqual([…])` is the one non-retrying read in that file with no retrying barrier
in front of it, and it sits on the region's **first** frame rather than a
re-render — the failure snapshot shows all nine rows present, so the page was
right and the read was early. Changed to `await expect.poll(() =>
tickersIn(ranked))`, the file's own idiom four specs over. **4 of 4** whole-file
runs at one worker green afterwards.

### Gates

`pnpm verify` **green, exit 0**:

```
103 invariants hold.
packages/shared test:  Test Files  39 passed (39)
packages/shared test:       Tests  822 passed (822)
apps/backend test:  Test Files  85 passed (85)
apps/backend test:       Tests  1594 passed (1594)
apps/frontend test:  Test Files  116 passed (116)
apps/frontend test:       Tests  2249 passed (2249)
apps/backend test:process:  Test Files  3 passed (3)
apps/backend test:process:       Tests  63 passed (63)
```

No `Unhandled Errors` block in any package's run.

The touched browser specs, against a pair started with `pnpm dev`:

```
pnpm e2e overview-market-topology-degraded.spec.ts
  12 passed (44.1s)

pnpm e2e overview-market-topology-degraded.spec.ts -g "two different pictures"
  ✓ 1 … at 1440 (679ms)   ✓ 2 … at 1024 (592ms)
  ✓ 3 … at 768  (576ms)   ✓ 4 … at 390  (576ms)
  4 passed (2.9s)

pnpm e2e security-investigate.spec.ts overview-investigation-highlight.spec.ts \
        overview-nothing-to-open.spec.ts overview-ranked-keyboard.spec.ts \
        overview-market-topology-degraded.spec.ts
  39 passed (53.3s)
```

`pnpm test:database` was **not** run: nothing in this change touches the data
layer — the only backend files are a route, its schema type and its tests, all
over an in-process `InvestigationStore`.

## For a stakeholder — a status report, 2026-12-02

`/`'s last placeholder is gone. The landing page's `Current investigations`
region now lists the investigations this backend holds — up to five, running
ones first, each a link straight to that security's page with a status word and a
glyph beside it — where it had said `EPIC 7` since the screen was built. Live
updating is the next task; this one ends at a correct list on load.

Seven things were found and fixed before any of it was committed, and the first
was going to turn CI red: filling this region took away the one hatched
placeholder another browser test was using to prove that _a region that broke_
and _a region nobody has built yet_ do not look the same. That comparison can no
longer be made from any real screen, because there is nothing left on `/` that
has not been built — recorded as such, with the condition under which it becomes
answerable again rather than quietly dropped. Two of the others were claims the
code made about itself that were not true (a documented limitation nobody had
written down; a check described as wired in that nothing called), and one was a
safety net that had been silently removed while looking intact.
