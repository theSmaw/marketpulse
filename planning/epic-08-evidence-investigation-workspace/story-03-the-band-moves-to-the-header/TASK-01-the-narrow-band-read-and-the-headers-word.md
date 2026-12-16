# Task 8.3.1 — The narrow band read and the header's word

**Status:** Complete — 2026-12-16 — **the landmark sentence is REAL, not
deferred**: a landmark subject is detectable from the frame the score already
rides, because `excessMoveReference` branches on `Security.kind` and on nothing
else, so an `inapplicable` clause in the composite's explanation **is** the
fifteen-fund landmark set exactly — no hard-coded ticker list, no second copy of
the curated universe's membership.
**Story:** [8.3 The Band Moves to the Header](STORY.md)
**Depends on:** nothing

## Objective

`/investigations/:id` currently draws no anomaly band at all. This task
gives the workspace route access to the one live-stream mechanism that
already produces a per-security band — the same path `AbnormalMove`
reads on the security page — and draws the subject's current band as a
plain word in the header, never a chip.

## What the user can see when this lands

The workspace header shows the subject's current anomaly band
(`normal` / `elevated` / `high` / `extreme`) beside the ticker, once the
subject is known. Where the subject has never been scored, the header
says so plainly; where the subject is a landmark security (a sector
ETF, a market proxy, or the hub), it says that specifically rather than
implying a wait.

## Work

- Add a narrow read to `apps/frontend/src/market/anomaly-score.ts` (not
  a new file — one home for the composite's words) returning one of
  three arms: `{ band: AnomalyBand }`, `{ absent: string }` (reusing
  `NO_SCORE` verbatim for "never scored"), or a landmark-specific
  sentence (reusing the existing `is-benchmark` fact from
  `INAPPLICABLE_REASONS`'s vocabulary — check whether a landmark
  subject can be detected from the frame itself, e.g. the symbol
  appearing in the universe's own landmark set, and if that set isn't
  already exposed to the frontend, find the cheapest correct way to
  ask the question rather than hard-coding a ticker list). Export it
  from `market/index.ts`. Do **not** call the full `anomalyScoreBand`
  builder — it mints a ledger, a summary and a disclaimer this header
  does not need.
- Unit tests for all arms, including the landmark arm and the
  pre-frame arm (nothing drawn before the subject's symbol has
  resolved and the first `return` frame has arrived).
- `InvestigationRun.tsx` gains three new props (`liveFeed`,
  `onLiveSymbols`, `onLiveFocus`) and two guarded effects mirroring
  `SecurityExplorer`'s shape exactly: register `[subject]`/`subject`
  only once `subject !== undefined`, withdraw on unmount, and —
  critically — do nothing while `subject` is `undefined`, never firing
  an empty/undefined write that could clobber another route's value in
  the same shared `App.tsx` state (there is no actual collision risk
  across routes since only one is mounted at a time, but the guard is
  what keeps the semantics of "this hook has nothing to say" distinct
  from "clear what you are holding").
- `App.tsx`'s route element for `/investigations/:id` passes
  `liveFeed={liveFeed} onLiveSymbols={setLiveSymbols} onLiveFocus={setLiveFocus}`.
- The header markup: a visible micro-label `ANOMALY` (uppercase,
  `--ink-secondary`, the existing `microLabel` composition) followed by
  the value (sentence case, `--ink-primary`, `--font-weight-medium`,
  the same 13px register as the ticker beside it) as a sibling of the
  existing `<Link>` in `Panel`'s `meta` slot, after the ticker. Zero
  reads of `--anomaly-*`/`--feed-stale`/`--service-degraded`/
  `--provenance-synthetic` anywhere in the new CSS — confirm
  `amber-appears-once-in-the-rail` still holds with exactly its two
  existing producers. Reserve the slot's width for the widest state
  (`extreme`, or the longest sentence) so nothing shifts when the
  value arrives. Once a real band has been drawn, never blank it again
  — a later absent frame keeps the last known word rather than erasing
  it.
- No live-region announcement for the band word — it is a state that
  persists, not a fact arriving, and `use-investigation-replay.ts`'s
  one live region stays single-writer.
- No `tabIndex`, no role, no handler on the word itself — plain text,
  no new keyboard stop.

## Done when

1. `pnpm --filter @marketpulse/frontend typecheck` passes.
2. `pnpm --filter @marketpulse/frontend test anomaly-score` (or
   wherever the new read's tests land) passes, covering all arms.
3. `pnpm --filter @marketpulse/frontend test InvestigationRun` passes,
   proving the header draws nothing before the subject is known and
   the correct word/sentence once it is.
4. `pnpm invariants` holds, including `amber-appears-once-in-the-rail`.

## What was done

### The landmark question, settled rather than assumed

The task's own open question was whether a landmark subject's score can be
told apart from _we have never heard from this symbol_ on the wire the
frontend reads **today**. It can, and the answer did not need a new field,
a new frame or a ticker list. Read in this order:

- `packages/shared/src/excess-move.ts`' `excessMoveReference` branches on
  `Security`'s **discriminant** and on nothing else: an `index_etf`
  answers `{ applies: false, because: "no-sector" }`, a `sector_etf`
  answers `{ applies: false, because: "is-benchmark" }`, and **every**
  equity answers `applies: true`.
- `apps/backend/src/market-composite.ts`' `excessFactorAnswer` carries
  that straight across as `{ state: "inapplicable", because }` — "carried
  across as its own arm, because a reader told _unavailable_ reasonably
  waits", in its own words.
- `scoreAnomaly` puts it in the outcome's `absent` list, and
  `toWireAnomalyScore` ships it as a `WireAbsentClause` with
  `state: "inapplicable"` and the reason beside it
  (`packages/shared/src/composite-score.ts`).
- `apps/backend/src/index.ts`' `symbolReturn` calls `compositeAnomaly` for
  the **focused** symbol whatever kind it is, so the clause reaches the
  browser on the `return` frame this task subscribes to.
- The frontend already reads that arm: `anomaly-score.ts`' `reasonFor`
  has handled `state: "inapplicable"` since Task 5.6.5.

So **an `inapplicable` clause in the explanation IS the landmark set,
exactly** — the eleven sector SPDRs under `is-benchmark` and the market
proxies under `no-sector` — published by the one producer that holds the
curated universe, rather than restated by a frontend list that would drift
the first time a fund was added or untracked. `landmarkReason` in
`anomaly-score.ts` is the whole of the detection, and its docblock carries
the argument.

Two consequences worth knowing before building on this:

1. **A landmark can be scored.** A sector ETF whose own price factor
   ranked is scored out of 60 and gets a real band; the sentence is for
   the state where there is none, not for every landmark. The guards are
   ordered accordingly and a test asserts the scored-landmark arm
   explicitly.
2. **`no-sector` is reachable only for an `index_etf`** — `sector: null`
   is unrepresentable on any other kind (`security.ts`' own decision), so
   the sentence cannot be drawn about an equity whose sector happens to be
   missing.

### The narrow read

`anomalyBandWord(symbol, held)` in `apps/frontend/src/market/anomaly-score.ts`
— a sibling of `anomalyScoreBand` in the same module, exported from
`market/index.ts`. It returns `AnomalyBandWord`, which is that builder's
shape narrowed to the two fields a word needs, with four answers:

| State                                                                      | Answer                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| No subject yet, no frame, a frame about another security, or `score: null` | `RESERVED_BAND_WORD` — the room, no ink (ADR 0029's defer rule)          |
| `scored: true`                                                             | the band word                                                            |
| `scored: false` **and** an `inapplicable` clause                           | `Not scored · it is the benchmark` / `Not scored · no sector to compare` |
| `scored: false` otherwise                                                  | `NO_SCORE`, verbatim                                                     |

The landmark sentence's reason half is `INAPPLICABLE_REASONS`' own string
**verbatim** — the same one the security page's factor row already draws —
so the two surfaces cannot come to disagree about why a benchmark has no
relative move. A test asserts that equality against the ledger's own row
rather than against a literal, so a reworded reason moves both together or
fails.

`BAND_WORD_ABSENCES` is exported beside it: every absent sentence this read
can draw, so the **component** reserves room from the **module**'s
vocabulary rather than hard-coding its own widest string, which would stop
fitting the first time a reason was added.

The full builder is not called, as the task required: it would mint a
four-row ledger, a summary, a scale, a disclaimer and a breadth clause per
frame to have one field read off the end of them.

### The route

`InvestigationRun.tsx` takes `liveFeed`, `onLiveSymbols` and `onLiveFocus`
— `SecurityExplorerProps`' own three, same shapes, same reasons, the
argument inherited rather than re-made — and `App.tsx` passes the one
`useLiveFeed()` view and the two `useState` setters it already passes that
route. No second socket, no context: ADR 0023's trigger has not fired here
either, because this route's element is constructed in `App` exactly as
`SecurityExplorer`'s is.

Two effects, each **guarded on `subject !== undefined`**. The guard is the
one real difference from `SecurityExplorer`, which has its symbol off the
address at mount: this route learns its subject from
`INVESTIGATION_STARTED`, so without the guard the `attaching` and `failed`
states would each fire `onLiveSymbols?.([])` / `onLiveFocus?.(undefined)` —
_clear what you are holding_ where the honest statement is _this hook has
nothing to say yet_. Nothing collides today (one route is mounted at a
time); what the guard buys is the semantics, which is the honest reason to
write it. Two tests prove both halves: nothing written on either direction
while the subject is unknown, and `[["NVDA"]] → [["NVDA"], []]` /
`["NVDA"] → ["NVDA", undefined]` once it resolves.

### The header's word

A `<BandWord>` sibling of the existing ticker `<Link>` inside `Panel`'s
`meta` slot. A micro-label (`BAND_LABEL = "Anomaly"`, sentence case in the
DOM and uppercase on screen — `SCORE_LABEL`'s own idiom) and then the value
at `--font-size-dense`/`--font-weight-medium`, the ticker's own register.

**Three things about it:**

- **Not one declaration in `.band`, `.bandLabel`, `.bandValue`,
  `.bandReserve` or `.bandDrawn` reads `--anomaly-*`, `--palette-amber`,
  `--feed-stale`, `--service-degraded` or `--provenance-synthetic`.** The
  word is `--ink-primary` in all four bands and what separates them is the
  word. `amber-appears-once-in-the-rail` still holds with its one CSS
  producer (`AnomalyBadge.module.css`) and its sibling clause's
  `topology/palette.ts` — verified by running it, not by reading.
- **The reservation is measured rather than counted.** Every string in
  `BAND_WORD_ABSENCES` renders `aria-hidden` in the same grid cell as the
  drawn one, so the box is the width of the widest sentence **in the real
  face at the real size**. A `min-width` in `ch` was rejected: `ch` is the
  width of a zero in a proportional face, so a sentence of lowercase
  letters over-reserves by an amount that is not a constant anybody can
  correct for. The widest string is the landmark arm's
  `Not scored · no sector to compare` (33 characters), not `extreme` (7)
  and not `NO_SCORE` (25) — **Task 8.3.2 owns whether that box fits beside
  the ticker at 390 and what gives way if it does not.**
- **A drawn word is never blanked.** `score: null` is _this gateway said
  nothing_ — a browser holding a bundle across a deploy — never _it is no
  longer unusual_, so erasing a drawn word on our own silence would be a
  claim. Held by state adjusted during render, compared on the two fields
  rather than on the object. Both other shapes were tried first and are
  recorded at the call site: a `useRef` written in render is refused
  outright by `react-hooks/refs` (**which fired, exactly as `CLAUDE.md`
  predicts it will on anything holding state**), and an effect lands after
  the paint, so the blanked frame would be drawn and then repaired —
  visibly, under a reader.

No live region, no `role`, no `tabIndex`, no handler: plain text, no new
keyboard stop, and `useInvestigationReplay`'s one live region stays
single-writer.

### Two stale claims corrected in place

`App.tsx`'s own comment said this route "takes no props at all … a fact
about this service's store rather than about the market", which went false
with this change; struck with the correction beside it rather than
rewritten. `InvestigationRun.tsx`'s header gained the section saying it now
reads the live feed, for exactly one word.

## Gates

```
$ pnpm --filter @marketpulse/frontend typecheck
$ tsc -b
  (clean)

$ pnpm --filter @marketpulse/frontend test market/anomaly-score
 Test Files  1 passed (1)
      Tests  33 passed (33)

$ pnpm --filter @marketpulse/frontend test routes/InvestigationRun
 Test Files  1 passed (1)
      Tests  29 passed (29)

$ pnpm invariants
    ⚠ Epic 4's rehearsal row 4.7 is WAIVED 2026-10-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 6's rehearsal row 6.7 is WAIVED 2026-11-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.1 is WAIVED 2026-12-07 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.4 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.5 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
    ⚠ Epic 7's rehearsal row 7.6 is WAIVED 2026-12-08 — a dated, owned waiver rather than a watch.
106 invariants hold.
```

**106, the same count as before this change, and no `pnpm break` entry is
owed**: this task adds no check. The one it had to leave standing —
`amber-appears-once-in-the-rail` — was re-run above with its two existing
producers unchanged.

`pnpm verify` green end to end on its first run (build → lint →
format:check → stories → env:check → links → invariants → coverage:check →
test → test:scripts → test:process). The `Unhandled Errors` block was read
and is absent; `pnpm test`'s no-socket contract is intact, because this
route takes the feed as a prop and the tests furnish the view rather than
opening anything.

**One bout of real machine contention, told apart from a regression by the
documented protocol rather than by assumption.** A second `pnpm verify`
reported `Test Files 6 failed | 116 passed (122)` in the frontend package.
The load average was read **after** the fact, as `CLAUDE.md`'s own rule
says to read it **before** a run: `199.13 146.35 97.58`, with four other
sessions' watchers and at least one busy-wait spin loop on this machine.
Re-run alone on the same checkout, `pnpm --filter @marketpulse/frontend
test` reported `Test Files 122 passed (122)` / `Tests 2397 passed (2397)`
— the contention-versus-regression protocol working as designed, and
recorded here rather than smoothed into a clean pass.

**What was NOT run, and why.** `pnpm probe` and `pnpm e2e` are **Task
8.3.2's by decomposition** — that task is "the probe and the browser pass",
and the two measurements this task would want from a probe (does the
reserved box fit beside the ticker at 390, and does the band's line box
step the panel header's rule) are its acceptance criteria rather than
this one's. Nothing drawn here has been seen by a person or by a browser
yet, and **on this machine it could not be**: there is no local database,
so `/investigations/:id` reaches only its failure state, where there is no
subject and so no band. CI's store has zero bars and no provider, so every
gated run draws `NO_SCORE` for ever and a band word, a landmark sentence
and the `high`/`extreme` arms are structurally unreachable there — the
same permanent limitation every anomaly surface in this product carries.

## For a stakeholder

Open an investigation's own page and the header now says how unusual that
security is today — one word, beside its ticker, in the same plain register
as everything else in that header. There is no badge, no colour and no
meter: the band says how unusual the **security** is, and each finding
below keeps its own confidence mark saying how well evidenced **that one
claim** is, so the two facts sit at the levels of the page that match
instead of competing in one row.

Where we have never been able to score a security, the header says so
rather than showing a default. And where the subject is one of the fifteen
benchmark funds — a sector SPDR or a market proxy — it says _why_ there is
no score, because no amount of waiting will ever produce one for a fund
that **is** the thing its own sector is measured against. That distinction
is read from the data the product already publishes, not from a list of
tickers somebody would have to keep up to date.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
