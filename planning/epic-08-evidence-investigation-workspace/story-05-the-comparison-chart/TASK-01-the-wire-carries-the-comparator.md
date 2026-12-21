# Task 8.5.1 — The wire carries the comparator

**Status:** Complete — 2026-12-21: the comparator reaches the browser as a typed
field on a real frame (`"comparedWith":"SPY"`, quoted verbatim below), and the
finding it arrives on is the **only** one of the six a machine with no live feed
can produce one for — `RELATIVE_MOVE` refuses on this store, and a refusal mints
no comparator **by decision**, which is the shape every later task in this story
inherits.
**Story:** [8.5 The Comparison Chart](STORY.md)
**Depends on:** nothing

## Objective

Nothing on the wire names which security a `RELATIVE_MOVE` or
`RETURN_CORRELATION` finding compared the subject against — the ticker
exists only in `claim` prose and in `Evidence.rawData`, neither of
which this product reads as data. Every later task in this story needs
that ticker as a typed field, and the finding's own `type` (to know
which kind of chart, if any, applies) is sent by the backend today but
thrown away by the frontend decoder. This task is the one real backend
change in the story plus the decoder widening it licenses.

## What the user can see when this lands

Nothing visible — this is the wire and decoder layer only. The task
ends with a real `FINDING_CREATED` frame, quoted verbatim, carrying
`type`, `id` and (for the two comparison kinds) `comparedWith`.

## Work

- `packages/shared/src/finding.ts`: add `readonly comparedWith?: Ticker`
  to `FindingFacts`. Absent for the four kinds that have no comparator
  — never `undefined`-as-present, which is a different type under
  `exactOptionalPropertyTypes`.
- The two comparison tools mint it: `tool-compare-securities.ts` sets
  it from `referenceSymbol` (confirmed: typed `string`, not `Ticker`,
  in that tool today — check whether a cast or a re-validation is the
  right way to narrow it, since the value is already a tracked
  security by construction there); `tool-rolling-correlation.ts` sets
  it from `against: Ticker` (already the right type). Both tools
  already have this value in hand for their own claim text; this task
  gives it a typed home rather than a second, informal spelling.
- `toWireFinding` carries `comparedWith` across on both the evidenced
  and unevidenced arms, following the same pattern `type`/`id` already
  use.
- `apps/frontend/src/investigations/investigation-event.ts`: widen
  `WireFindingFacts` with `type` and `id` (both already on the wire,
  both currently dropped at the decoder per Task 8.2.1's own docblock)
  and the new `comparedWith`. `type` follows the **drop-the-field,
  keep-the-row** rule (mirroring `isConfidence`'s own precedent) rather
  than the evidence-widening's refuse-the-arm rule — a finding kind a
  newer backend knows and this bundle does not must still draw its
  claim, with the chart stating an absence rather than the whole row
  vanishing. Add `isFindingType()` reading `FINDING_TYPES` from
  `@marketpulse/shared`.
- Thread `type`/`id`/`comparedWith` through
  `apps/frontend/src/investigations/investigation-checklist-state.ts`'s
  `ChecklistStepView`, following the same path `evidence` already took
  in Task 8.2.2 — including the same stale-clearing sites that story
  found needed covering (`resetForNewRun`, `STEP_COMPLETED`/`STEP_FAILED`'s
  `stale` branches, `TOOL_CALL_COMPLETED`'s `inapplicable` branch).
- Unit tests: the two tools' own `toFinding`-shaped tests proving
  `comparedWith` is minted correctly; the decoder's own tests for all
  three new fields, including the drop-not-refuse behaviour for an
  unrecognised `type` and the absent-not-undefined behaviour for
  `comparedWith` on the four non-comparison kinds.
- Run a real investigation against the dev pair and quote the real
  `FINDING_CREATED` frames verbatim in this task's record — confirming
  what Task 8.2.1's own transcript already found (which kinds are
  reachable on this machine) still holds, and recording the real
  `comparedWith` value for whichever comparison kind is reachable.

## Done when

1. `pnpm --filter @marketpulse/backend test` passes, including the two
   tools' new `comparedWith`-minting tests.
2. `pnpm --filter @marketpulse/frontend test investigation-event` and
   `investigation-checklist-state` pass, including the stale-clearing
   coverage for all three new fields.
3. A real frame is quoted verbatim in this task's record.
4. `pnpm typecheck` passes.
5. `pnpm invariants` is unchanged in count.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## What was done — 2026-12-21

### 1. `FindingFacts` gains `comparedWith?: Ticker`, absent rather than undefined

`packages/shared/src/finding.ts`'s `FindingFacts` carries one new optional
field. Four decisions travel with it, each in the type's own docblock rather
than here:

- **Absent, never `undefined`-as-present**, which under
  `exactOptionalPropertyTypes` are different types — `Evidence.observedAt`'s own
  shape rule, so _no comparator_ stays a difference in **shape** rather than a
  sentinel value a reader has to know to test for. Both mint sites and both wire
  arms use the two-branch `...(x === undefined ? {} : { x })` idiom `withStamp`
  already uses, never a spread of a possibly-`undefined` value.
- **It is not a second home for the ticker the claim already prints.** The claim
  is a sentence for a reader; this is the machine-readable half, exactly as
  `UnevidencedFinding.because` is the machine-readable half of a refusal's own
  claim. Until now the ticker existed **only** in `claim` prose and in an
  `Evidence.rawData` reference, and parsing either is refused by name.
- **No third mint site.** `createEvidencedFinding` takes the field as an
  optional member of its existing `facts` argument;
  `two-mint-sites-for-a-finding` is unchanged and green.
- **`createUnevidencedFinding` takes no comparator at all, and that is the rule
  rather than an omission.** Both producers reach that function holding a
  `ToolRefusal` and **no reading** — the comparison was refused before a
  benchmark or a pair was ever differenced — so naming one from the tool's own
  input would be a fully-formed statement about a comparison nobody made. The
  consequence is deliberate and is the chart's to state: **a refused comparison
  finding carries no comparator**, so the surface draws the refusal rather than
  a pair of lines with nothing behind one of them. Written into the mint's own
  docblock, because this is the state every machine in this repository is
  permanently in for `RELATIVE_MOVE` (see §5).

`toWireFinding` carries it on **both** arms, not only the one with a producer —
`evidenced`'s own reason: this mapper describes the type, and an arm that
silently could not express a field is where the next producer's value goes
missing with nothing on the wire saying so.

### 2. The two tools mint it — and `compare_securities` needed no cast

`tool-rolling-correlation.ts` was the easy half: `against` is already a
`Ticker`, arriving as a validated input rather than derived, so
`comparedWith: reading.against` needs neither a cast nor a re-validation.

`tool-compare-securities.ts` is the half the task flagged, and the answer turned
out to be **neither a cast nor a re-validation**. `CompareSecuritiesReading.referenceSymbol`
was typed `string` because it was read off `ExcessMoveScored.referenceSymbol`,
which widens to `string` one layer down — but `excess-move-factor.ts`'s scored
arm sets that field to **exactly** `referenceOf.symbol`, and
`ExcessMoveReference`'s applicable arm is the **only** arm carrying a symbol and
carries it as a `Ticker` (`SECTOR_ETFS[sector]`). So `run` now reads the narrow
home rather than the widened copy of the same value, the reading's field is
`Ticker`, and the brand comes from **where the fund was chosen** — which this
tool's own module comment already names as the one home for that choice. The
two cannot disagree, for the reason the two `applies` guards above it already
state. No `as`, no second validation, and `toWireCompareSecurities` is unchanged
(a `Ticker` is a `string` on the wire).

### 3. The decoder: `id` required, `type` dropped-not-refused, `comparedWith` absent-not-empty

`investigation-event.ts`'s `WireFindingFacts` gains three fields, and they are
**not** governed by one rule:

- **`id` is required.** The backend has sent one on both arms of every finding
  it has ever minted, so a frame without one is malformed from a server this
  product wrote — and a surface addressing a selected finding cannot fall back
  to a position in a list that re-orders.
- **`type` follows the drop-the-field, keep-the-row rule** — `isConfidence`'s
  own shipped precedent, via a new `isFindingType()` reading the shared
  `FINDING_TYPES`. Deliberately **not** `isEvidenceKind`'s neighbouring
  refuse-the-arm treatment, which looks identical in that file and is not: a
  malformed evidence **item** is a provenance record with no provenance in it,
  so the arm goes; a claim kind a newer backend knows and this bundle does not
  leaves a measured figure, a real confidence level, a real claim **and a real
  comparator** entirely intact, and refusing the frame would delete all of that
  over a label whose only consequence is a chart stating an absence. Both halves
  are asserted, including that `comparedWith` survives an unrecognised `type`.
- **`id` and `comparedWith` are plain `string`s**, never `FindingId`/`Ticker` —
  `CLAUDE.md`'s own stated convention for a fact that arrived over the wire,
  confirmed against it rather than assumed: this layer only ever **compares**
  these values and never constructs one, so importing a branded type would
  claim a guarantee it cannot make. `WireHighlightNodesCommand.symbols` is the
  shipped precedent.

The `FINDING_CREATED` member's own docblock sentence — _"`id` and `type` stay
undeclared: nothing in this bundle reads either"_ — is struck with a dated
amendment rather than deleted, because the condition it named is exactly what
fired.

### 4. The reducer: three fields, four clearing sites

`ChecklistStepView` gains `findingId`, `findingType` and `comparedWith`.
**`findingId`, never `id`** — `id` on that view is the STEP's, has been since
Story 7.1, and is what `updateStep` matches rows on; two fields called `id` one
object apart is a collision a reader resolves wrongly once and never notices.

All four of Task 8.2.2's sites are covered, and each has its own test:

- `resetForNewRun` **carries** all three forward with the dimmed claim. This is
  the one that would have been easiest to get wrong in the quiet direction: a
  carried `RETURN_CORRELATION` claim with its comparator reset reads as a
  comparison against nothing, and one carrying the claim beside a **fresh**
  run's comparator would be worse — a drawn chart about one pair under a
  sentence about another.
- `STEP_COMPLETED` and `STEP_FAILED` **clear** all three inside the existing
  `step.stale` clause, never one statement later, which is the whole of the
  defect Task 8.2.2 closed.
- `TOOL_CALL_COMPLETED`'s `inapplicable` branch **clears** all three
  explicitly: that outcome mints no finding at all, so the row has no id, no
  kind and no comparator of its own.

### 5. The real frame, verbatim

A real `POST /investigations {"symbol":"NVDA"}` against this machine's own dev
pair (investigation `3117fb71-30c4-4031-8d60-d8c2b989eede`,
2026-12-21T05:39:48.431Z, real database reachable), read back off
`GET /investigations/:id/events?from=0`:

```
data: {"type":"FINDING_CREATED","seq":31,"investigationId":"3117fb71-30c4-4031-8d60-d8c2b989eede","finding":{"evidenced":true,"id":"a34cda99-92db-4490-b965-aca1b708cc1a","stepId":"2f8b0607-cd6e-4dfb-96c8-1583d2b74638","type":"RETURN_CORRELATION","comparedWith":"SPY","claim":"Positive co-movement with SPY — 4,620 anchors, 60 sessions","confidence":"SUPPORTED","evidence":[{"evidenceId":"a34cda99-92db-4490-b965-aca1b708cc1a:0","kind":"calculated_metric","source":"alpaca:sip","retrievedAt":"2026-12-21T05:39:48.616Z","method":"pearsonCorrelation","security":"NVDA","rawData":"market_bars:NVDA+SPY"}]}}
```

**What the other five frames say, which is the finding of this task.** All six
steps produced a finding on this run — unlike Task 8.2.1's own storeless
transcript, which reached five and a `STEP_FAILED`, because that machine had no
database and this one does. Their `type`/`comparedWith`/`because` triples,
read off the same stream:

| `type`               | `comparedWith` | outcome                                  |
| -------------------- | -------------- | ---------------------------------------- |
| `PRICE_OBSERVATION`  | absent         | refused, `nothing-observed`              |
| `PRICE_MOVE`         | absent         | refused, `nothing-observed`              |
| `VOLUME_RATE`        | absent         | refused, `no-distribution`               |
| `RELATIVE_MOVE`      | **absent**     | refused, `no-subject-move`               |
| `MARKET_BREADTH`     | absent         | evidenced, `SUPPORTED`                   |
| `RETURN_CORRELATION` | **`"SPY"`**    | evidenced, `SUPPORTED` — the frame above |

So **`RETURN_CORRELATION` is the only kind a machine without a live feed can
produce a comparator for.** `RELATIVE_MOVE` needs a five-minute move in the
trailing window, which is process memory fed by the live socket — empty on CI,
empty on every laptop out of hours, and empty here — so it refuses, and a
refusal carries no comparator by §1's decision. The deployed product mid-session
is the only place `comparedWith: "XLK"` has ever been producible, and **nobody
has seen one**: the three absent-comparator assertions in this task's suites are
the only proof that half of the field works, and they are furnished.

## Gates

Every command run from the repository root, output verbatim:

```
pnpm --filter @marketpulse/backend test
 Test Files  85 passed (85)
      Tests  1601 passed (1601)

pnpm --filter @marketpulse/frontend test investigation-event
 Test Files  1 passed (1)
      Tests  42 passed (42)

pnpm --filter @marketpulse/frontend test investigation-checklist-state
 Test Files  1 passed (1)
      Tests  45 passed (45)

pnpm typecheck
$ tsc -b

pnpm invariants
106 invariants hold.
```

`pnpm verify` is green end to end (exit 0, the same 106). The count is
**unchanged**: this task adds and removes no check, and `scripts/` is untouched
by the diff — so Done-when 5 is satisfied by construction rather than by a
comparison of two numbers.

**`Unhandled Errors` read rather than the exit code**, on every run above: none
reported. Worth stating for the frontend runs in particular, because the
mechanism by which this change could have broken them silently is exactly the
one `use-investigation.test.ts`' own Task 8.2.2 comment records — a furnished
frame missing a newly-required field decodes as `unreadable`, the hook's claims
vanish, and a _terminal announcement_ test fails several assertions downstream
rather than where the cause is. It happened: requiring `id` turned 16 tests red
across three files, every one of them a furnished frame with no `id` on it, and
the repair was to furnish one with the note beside it.

Also run, unasked but in scope for a shared-type change:
`pnpm --filter @marketpulse/shared test` (41 files, 835 tests) and
`pnpm --filter @marketpulse/frontend test` (122 files, 2,427 tests) — both
green. `pnpm test:database` was **not** run: no query, migration or store read
is touched by this diff.

## For a stakeholder

**Nothing visible, by design.** This is the wire and decoder layer Story 8.5's
chart stands on: a finding that compares one security against another now says
which one **as data** rather than only inside its own English sentence, so the
next task can draw the pair without reading prose or a diagnostic reference.
Task 8.5.2 is the first task that puts anything on screen.

What is worth knowing before that task runs: **on this machine, and on CI, and
on any machine out of market hours, only the broad-market correlation finding
carries a comparator.** The sector-benchmark comparison refuses, because it
needs a live five-minute move, and a refused comparison deliberately names no
benchmark at all — so the chart's very first real state is a stated absence
rather than two lines, and that is the honest state rather than a gap to fill
in.
