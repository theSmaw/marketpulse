# Task 8.2.1 — `evidenceId` and the shared domain widening

**Status:** Complete — 2026-12-15: the prediction this task existed to test is
**false in both directions** — a real run on this machine produces **five**
`FINDING_CREATED` frames rather than six (the correlation step throws and emits
none at all), and **one of the five is EVIDENCED** — so AC 3, AC 5 and AC 6 all
have a real, reachable, reproducible case here, and only AC 7's `alpaca:<feed>`
and `trailing-window` families need a fixture.
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** nothing

## Objective

Every `Evidence` item needs a stable identity before anything downstream —
the decoder, the ledger, Story 8.5's chart-linking, Story 8.4's focus model —
can address one. And before any of that is built, this task answers a
question none of Phase 1's shaping passes could settle from reading alone:
**does a real investigation run against this machine's own store ever
produce an evidenced finding at all**, or does every one of the six tools
refuse with no database and no provider? The tester's Phase 1 report
predicted six refusals and zero evidenced findings here; that is a
prediction, not a measurement, and this task measures it first.

## What the user can see when this lands

Nothing new on screen. The wire now carries an `evidenceId` on every
`Evidence` item, and `describeEvidenceSource` exists as a pure function
nothing yet calls from a component.

## Work

- Run the dev pair (`pnpm dev`) and `POST /investigations` for one real
  symbol on this machine's own store. Record all six `FINDING_CREATED`
  frames **verbatim** (per this repo's own rule: a throwaway instrument's
  findings must quote at least one frame, body or row verbatim). State
  plainly which of AC 3/5/6/7 have a real reachable case here and which do
  not — this determines whether later tasks' component fixtures are the
  only way those ACs are ever exercised on this machine.
- Add `EvidenceId` to `packages/shared/src/finding.ts` as a string-literal
  brand (`string & { readonly __brand: "EvidenceId" }`), mirroring
  `FindingId`/`StepId`/`InvestigationId` exactly — not the real-`Symbol`
  convention. Say so in the docblock, with the reason: an opaque identifier
  with no explanation to protect, per `CLAUDE.md`'s own stated distinction.
- Widen `EvidenceFacts` to `Omit<Evidence, "retrievedAt" | "evidenceId">` —
  both are orchestrator-supplied at mint time, never tool-supplied.
- `withStamp(facts, retrievedAt)` mints each item's `evidenceId` as
  `` `${stamp.findingId}:${index}` `` — pure, no clock, no `randomUUID`,
  replay-stable (the same finding mints the same ids for the same answers,
  which matters the moment a page reloads and replays `?from=0`).
  `createUnevidencedFinding` is untouched; it has no evidence member.
- Add `describeEvidenceSource(source: string): string` to
  `packages/shared/src/finding.ts` (or a sibling `evidence-source.ts` if
  `finding.ts`'s length argues for it). Cover the **real** vocabulary — not
  the three AC 7 names, but the five families the shipped tools actually
  emit: `alpaca:iex`, `alpaca:sip`, `trailing-window`, `market-overview-pass`,
  and the interpolated `${provider}:${feed}` family from a real `BarSource`.
  The `alpaca:<feed>` family reads `MARKET_FEED_DESCRIPTIONS` from
  `packages/shared/src/market-provenance.ts` rather than retyping the
  feed's words — invariant 6 has one home for which venues are in a number.
  An unrecognised source renders **verbatim**, never a guessed sentence and
  never dropped (ADR 0029).
- Unit tests for both: the id's derivation (stable across two calls with
  the same inputs, distinct across items in one finding), and the mapper
  (every real source family, plus the verbatim-passthrough fallback).

## Done when

1. The verbatim transcript of a real run's six `FINDING_CREATED` frames is
   in this task's own record, with a plain statement of which ACs it does
   and does not exercise on this machine.
2. `pnpm --filter @marketpulse/shared typecheck && pnpm --filter @marketpulse/shared test` passes, including the new tests for `withStamp`'s id minting and `describeEvidenceSource`'s full vocabulary.
3. `pnpm invariants` is unchanged in count (no new entry is owed by a
   string-literal brand, per `FindingId`'s own precedent).

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## What was done — 2026-12-15

### The measurement first, because it changes what the later tasks have to build

The dev pair was already up on this machine (`pnpm ready`: backend
`up 672027.7s`, frontend's module graph resolving, **database
`ECONNREFUSED — not running`** — which is the condition this task was written to
measure). A real `POST /investigations {"symbol":"NVDA"}` answered `201` with six
`queued`/`running` steps, and `GET /investigations/:id/events?from=0` replayed the
whole log. **The run is reproducible**: a second run on `AAPL` produced the same
five findings with the same one evidenced, at a different instant.

**Only five `FINDING_CREATED` frames exist, not six.** Verbatim, every `data:`
line of every `FINDING_CREATED` event from investigation
`dbe789fc-6a8e-45ff-b566-0f1a73095d45` (2026-12-15T06:39:08Z), unedited:

```
data: {"type":"FINDING_CREATED","seq":5,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","finding":{"evidenced":false,"id":"d5a4057b-7478-461f-8199-2e84cba63f57","stepId":"b752b9f9-b8c8-4dd9-a6d6-325135d588b2","type":"PRICE_OBSERVATION","claim":"Last price — nothing observed to measure","confidence":"UNKNOWN","because":"nothing-observed"}}

data: {"type":"FINDING_CREATED","seq":10,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","finding":{"evidenced":false,"id":"aafe8a58-863e-47eb-b4c3-cf56370894a4","stepId":"0fb63836-1404-428d-9202-3be5f6238a55","type":"PRICE_MOVE","claim":"5-minute move — nothing observed to measure","confidence":"UNKNOWN","because":"nothing-observed"}}

data: {"type":"FINDING_CREATED","seq":15,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","finding":{"evidenced":false,"id":"564d4c9a-db22-4bcc-8faa-312fbf7f249b","stepId":"b8cda727-119a-466b-8eba-92c59c608b9f","type":"VOLUME_RATE","claim":"Volume rate — no stored distribution to rank against","confidence":"UNKNOWN","because":"no-distribution"}}

data: {"type":"FINDING_CREATED","seq":20,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","finding":{"evidenced":false,"id":"a5ec538f-e4ee-4ff5-995a-5cfcf175a3fe","stepId":"66966daf-e8c4-4a59-beea-a38a5d5eead1","type":"RELATIVE_MOVE","claim":"Sector comparison — no five-minute move to compare","confidence":"UNKNOWN","because":"no-subject-move"}}

data: {"type":"FINDING_CREATED","seq":25,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","finding":{"evidenced":true,"id":"f7165368-d06d-45f0-8966-077696d7d6e2","stepId":"eb844826-b705-4264-8ee5-b8654dca4da3","type":"MARKET_BREADTH","claim":"334 up, 165 down, 2 flat of 501 measured on 2026-09-11","confidence":"SUPPORTED","evidence":[{"kind":"market_observation","source":"market-overview-pass","retrievedAt":"2026-12-15T06:39:08.174Z","rawData":"market-overview-pass:breadth"}]}}
```

The sixth step produces **no finding at all**, which is the frame the prediction
did not anticipate:

```
data: {"type":"STEP_FAILED","seq":29,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","stepId":"b17a5e91-047a-4527-bcd3-b3e6d0fe3aad","durationMs":0,"reason":"tool-threw"}

data: {"type":"INVESTIGATION_COMPLETED","seq":30,"investigationId":"dbe789fc-6a8e-45ff-b566-0f1a73095d45","status":"completed","completedAt":"2026-12-15T06:39:08.176Z","stepCount":6}
```

`calculate_rolling_correlation` is the one step that reads `market_bars`, and
with no database reachable it **throws** rather than refusing — Story 7.5's
`STEP_FAILED` path, working exactly as designed, and `INVESTIGATION_COMPLETED`
still reports `stepCount: 6`. So **a reader of this page on this machine meets
five cards and one failed row, not six cards.**

### What each acceptance criterion can and cannot be exercised against here

Stated plainly, because it decides whether Task 8.2.3's component fixtures are
the only instrument an AC is ever proved by on this machine:

| AC                                                                    | Reachable on this machine?                     | How                                                                                                                                                                                                   |
| --------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3 — every field an item carries, and **no** field it does not         | **Yes, and it is the strongest case there is** | The breadth item carries `kind`, `source`, `retrievedAt`, `rawData` and **nothing else** — no `observedAt`, no `method`, no `security`. Three absences in one real item.                              |
| 4 — an unevidenced finding draws no evidence section plus its refusal | **Yes, four times over**                       | `nothing-observed` ×2, `no-distribution`, `no-subject-move` — four distinct refusal words, not one repeated.                                                                                          |
| 5 — the breadth item draws **no** `security` row                      | **Yes, exactly**                               | Verbatim above: the one evidenced item on the one machine, and it has no `security` key.                                                                                                              |
| 6 — `rawData` verbatim, never a link                                  | **Yes**                                        | `market-overview-pass:breadth`.                                                                                                                                                                       |
| 7 — one shared source mapper                                          | **Partly**                                     | Only `market-overview-pass` is produced here. `alpaca:iex`, `alpaca:sip`, `trailing-window` and `<provider>:<feed>` need stored bars/baselines and are **fixture-or-unit-test only** on this machine. |

Two further facts the later tasks should not re-derive:

- **An evidenced finding on a storeless machine was thought impossible and is
  not.** `get_market_breadth` reads the retained overview aggregate out of
  process memory, not the database, so breadth answers `ok` where the other five
  steps cannot. The reading itself is stale (`basis: session`, session
  `2026-09-11`, 501 measured) and that is a separate, already-known fact about
  this machine's store rather than a defect of this run.
- **The breadth item has no `observedAt`**, even though
  `tool-market-breadth.ts` includes one conditionally — so the absent-instant
  branch is the live one here, not the exotic one.

### What shipped in `packages/shared`

- **`EvidenceId`** in `finding.ts` — `string & { readonly __brand: "EvidenceId" }`,
  `FindingId`/`StepId`/`InvestigationId`'s shape, **deliberately not** the
  real-`Symbol` convention `Finding` and `AnomalyScore` use. The docblock states
  the distinction and the reason in `CLAUDE.md`'s own terms: the four
  real-`Symbol` rules exist to stop a **constructed value with an explanation**
  reaching a reader unchecked, and this is an opaque identifier with no
  explanation to protect. It also states the consequence — forgeable by
  assertion, accepted, and **no new `pnpm invariants` entry owed**, for the same
  reason `FindingId` owes none.
- **`Evidence.evidenceId`**, first field, and
  **`EvidenceFacts = Omit<Evidence, "retrievedAt" | "evidenceId">`** — both
  orchestrator-supplied at the mint, never tool-supplied, which is the existing
  argument for `retrievedAt` applied to a second field.
- **`withStamp(facts, stamp, index)`** mints `` `${stamp.findingId}:${index}` ``
  — pure, no clock, no `randomUUID`, nothing this package is forbidden to read.
  `createEvidencedFinding` passes `0` for the destructured head and `index + 1`
  for `rest`, with a comment saying why: the obvious `rest.map((item, index) =>
…)` mints item 1 as `:0` twice and nothing on screen would say so.
  `createUnevidencedFinding` is untouched — it has no evidence member.
- **`evidenceToWire`** carries `evidenceId` as its first field, so the id
  reaches the browser rather than dying at the serialiser.
- **`describeEvidenceSource(source)`** in a new sibling,
  `packages/shared/src/evidence-source.ts` — `finding.ts` is already 600+ lines
  with four vocabularies and two mint sites, and this function's only dependency
  is `market-provenance.ts`, which `finding.ts` does not import.

### The mapper's vocabulary is measured, not taken from AC 7

AC 7 names three sources; the shipped tools emit **five families**, grepped out
of `apps/backend/src/tool-*.ts`:

| Source                 | Written by                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `market-overview-pass` | `tool-market-breadth.ts:274`                                                                                                                                                        |
| `trailing-window`      | `tool-return-percentile.ts:310`, `tool-compare-securities.ts:377`                                                                                                                   |
| `alpaca:${feed}`       | `tool-return-percentile.ts:319`, `tool-compare-securities.ts:384`, `tool-volume-ratio.ts:318`, `tool-rolling-correlation.ts:506` — interpolated from the reading's own `MarketFeed` |
| `${provider}:${feed}`  | `tool-security-snapshot.ts:224`, interpolated from the observation's own `BarSource`                                                                                                |

The last two are **one family, not two** — `alpaca:<feed>` is the general form
with the provider already decided — so one parse covers both and no fifth
literal is owed. Four decisions worth knowing:

- **The feed's words are READ, never retyped.** `MARKET_FEED_DESCRIPTIONS` is
  the one home for which venues are in a figure, so `alpaca:sip` renders
  `All US exchanges, via alpaca` from that record. A test loops the whole of
  `MARKET_FEEDS` against it, so a feed described differently there is described
  differently here with nothing to keep in step.
- **The provider is the slug, verbatim, and that is a stated decision with a
  reversal trigger.** Nothing in this product has ever rendered a provider's
  name — grepped: zero `.provider` reads in `apps/frontend/src` — so there is no
  `PROVIDER_DESCRIPTIONS` to read and inventing one here would be writing
  display words for a vocabulary no surface has asked for. Trigger: _the first
  surface that needs a provider's name as prose rather than as an identifier_,
  at which point the words go beside `PROVIDER_IDS`.
- **The provider is never DROPPED**, which is the load-bearing half rather than
  the tidy one: `fixture:iex` is a real producible source
  (`tool-security-snapshot.test.ts` holds one), and rendering it as plain `IEX`
  would present an invented price as a market observation — exactly the
  self-advertising `market-provenance.ts` says a fixture series must do
  structurally. A test asserts the three `ProviderId`s give three distinct
  strings and that none of them is bare `IEX`.
- **No venue is named where the string does not carry one.**
  `trailing-window` and `market-overview-pass` are both fed by the live socket,
  which on this plan is IEX — and neither sentence says so, because the source
  string carries no feed and naming one would be this mapper asserting a
  coverage fact of its own. `FEED_REACH`'s whole subject is that a screen can
  imply coverage it does not have **without naming a feed at all**.
- **An unrecognised source renders verbatim** (ADR 0029), and the colon is not
  trusted: `foo:bar` splits exactly as `alpaca:sip` does, so **both** halves are
  checked against their own closed vocabulary. `alpaca:nasdaq`, `polygon:sip`
  and `market_bars:NVDA:SPY` all pass straight through.

### Tests

`packages/shared/src/evidence-source.test.ts` is new — six tests: every real
family by literal, the whole `MARKET_FEEDS` loop against
`MARKET_FEED_DESCRIPTIONS`, the provider-never-dropped assertion, the verbatim
fallback (including the empty string), and the don't-trust-the-colon set.
`finding.test.ts` gained three: the ids on a three-item finding
(`finding-1:0/1/2`), **the same ids on a second call with the same inputs**
(replay-stability — the reason the id is derived rather than generated), and
distinctness across items **and** across findings.
`apps/backend/src/tool-security-snapshot.test.ts`'s one `toStrictEqual` over a
whole evidence item was widened with the new field — **it went red first**,
which is the only real-defect-sized check this change had available: that test
is the one place the complete item shape is asserted structurally.

### Gates

- `pnpm --filter @marketpulse/shared build` → clean (`tsc -b`, no output).
- `pnpm --filter @marketpulse/shared typecheck` / `pnpm typecheck` (whole
  workspace) → clean.
- `pnpm --filter @marketpulse/shared test` → **`Test Files 40 passed (40)`,
  `Tests 830 passed (830)`**.
- `pnpm --filter @marketpulse/backend test` → `85 passed (85)`,
  `1597 passed (1597)` (after the widened assertion; `1 failed` before it).
- `pnpm --filter @marketpulse/frontend test` → `121 passed (121)`,
  `2352 passed (2352)` — unchanged, and nothing in `apps/frontend` was touched.
- `pnpm invariants` → **`106 invariants hold.`**, exit 0 — **unchanged in
  count**, as this task's own "done when 3" predicted: a string-literal brand
  owes none.
- `pnpm verify` → **exit 0**, whole chain green.
- `pnpm e2e` **not run, deliberately**: no file under `apps/frontend` or `e2e/`
  changed, no layout and no browser behaviour is in scope, and the decoder that
  would make `evidenceId` visible to a browser is Task 8.2.2's.
- `pnpm test:database` **not run**: no data-layer file changed, and this machine
  has no PostgreSQL — which is the measurement at the top of this record.

## For a stakeholder — a status report, 2026-12-15

Nothing changed on screen. What changed is that every piece of evidence behind
an investigation's findings now has a stable name of its own, so the next two
tasks can draw it, and a reader can later point at one item rather than at the
whole finding. The name is derived from the finding rather than generated, which
means reloading the page gets the same names back — a detail that matters the
first time somebody pins or links to a specific figure.

The more useful outcome was a measurement. Before building anything, a real
investigation was run against this machine and its event log recorded verbatim,
to answer a question that had only been guessed at: **does any investigation
here produce real evidence at all, with no database?** The guess was "no, all six
steps refuse." The truth is better and more awkward than that — **five** of the
six produce a finding, four of them honest refusals, and **one produces real
evidence** (the market-breadth count, which reads from memory rather than the
database). The sixth produces nothing at all: it is the one step that needs the
database, and it fails outright. So the evidence card, the "this gathered
nothing" card, and the group-fact case that deliberately names no security can
all be seen working for real on a developer's own machine — which was not
expected, and means three of the story's acceptance criteria no longer depend on
hand-built test data to be believed.
