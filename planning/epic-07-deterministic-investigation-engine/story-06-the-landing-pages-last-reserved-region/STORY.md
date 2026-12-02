# Story 7.6 — The Landing Page's Last Reserved Region

**Status:** Complete — 2026-12-02, accepted by the Product Owner at Gate 2.
All four tasks shipped 2026-12-02: 7.6.1 (PR #728), 7.6.2 (PR #729), 7.6.3
(PR #730), 7.6.4 (PR #731). `/`'s seventh and last reserved region now holds
real content — every region on `/` holds something.
**Epic:** [Epic 7 — Deterministic Investigation Engine](../EPIC.md)
**Depends on:** 7.3, 7.5
**Epic scope covered:** `/`'s `Current investigations` region.

## Description

**`/` has drawn this region's placeholder since Epic 4's own close, and
this is the story that fills it — the same pattern every other epic that
touched this landing page has followed, now completing the set.**
`apps/frontend/src/routes/MarketOverview.tsx` already draws `Region
name="Current investigations" awaiting="Epic 7" filledBy="Investigations
in flight — running, awaiting input and completed. Epic 10 lets the agent
start them."` — this story replaces that reserved state with real
content, the same mechanical trigger every prior region's own story fired
on (`Region`'s reserved state is keyed structurally on `children ===
undefined`, so passing any children at all is what flips it).

**This is sequenced after findings and failure handling rather than
before them, deliberately.** A list of investigations with no findings to
summarise and no way to show one has failed would be a region that looks
filled and reads as broken the first time a reader opens it during a
real investigation — exactly the kind of regression-dressed-as-progress
this epic's own "Why this order" reasoning was written to avoid.

**The region is a cross-security list, not a second place to run an
investigation from.** Each row names the security under investigation,
the investigation's own status (running / completed / failed /
cancelled — `awaiting user` has no producer in this epic, per Story 7.1's
own stated boundary, and will not appear here unless a later epic
produces it), and opens that security's own page, where the real
checklist and findings already live. **This region is a destination list,
not a duplicate of the checklist** — nothing here re-implements the
step-by-step UI Stories 7.1–7.5 already built.

**Every constraint `EPIC.md`'s own hand-off from Epic 4's close named for
this region applies here, unchanged.** It is a tab stop unconditionally
(ADR 0039); it sits on grid row 3, which has a content floor and must not
scroll at any of the thirteen measured width/height pairs; the screen
must not grow a second clock or a second connection word
(`one-caller-of-the-market-clock`/`one-home-for-the-feed-words`); and a
row with nothing behind it must not be a link at all — every destination
here resolves through `<Link to={…}>` at render, never through
`navigate()` in a handler, matching `one-home-for-imperative-navigation`'s
own corpus-walk over every shipped source file in three trees.

~~**And this region re-renders at the market feed's own cadence whether or
not any investigation changed**, per `EPIC.md`'s own measured cost
hand-off (`/` commits 2 renders per applied batch at 6.8–16.1 batches a
minute) — this story measures what holding live investigation state in
this region actually costs on top of that existing rate, rather than
assuming it is free.~~ — **corrected at Gate 1, 2026-12-02**: this
region's data does **not** ride the market-feed frame and is deliberately
**not** tied to its cadence (three independent shaping passes found that
coupling would make this region silent out of hours and permanently
silent on CI). It fetches on mount/route-entry and polls on its own
short, self-terminating interval — running only while the list holds a
`running` row, stopping once nothing is in flight. AC 7's own measurement
is therefore of this new, independent fetch path, not of an addition to
the existing per-batch render — see "Resolved at Gate 1."

## What the user can see when this story lands

`/`'s `Current investigations` region draws a real, ranked list of up
to five investigations in flight or recently started, each naming its
security and its status, each opening that security's own page.

## Acceptance criteria

**Two of these were corrected at Gate 1 on 2026-12-02, after five
parallel shaping passes found a vacuous criterion (AC 4) and an
unbuildable clause (half of AC 8). See "Resolved at Gate 1" below.**

1. The region renders real content, replacing `Panel`'s `reserved` state
   — confirmed by the mechanical trigger (`children !== undefined`)
   rather than a new prop.
2. Each row names its security, its investigation's status, and opens
   that security's page via `<Link to={…}>` resolved at render — no
   `navigate()` call anywhere in this region's own source files.
3. The region is a tab stop unconditionally, at every width, in every
   content state (including zero investigations in flight).
4. ~~No row renders as a link with nothing behind it; a row with no
   destination (if any such state exists) renders as text, matching the
   established `Movers`/`Sector performance` precedent.~~ — **struck at
   Gate 1**: every investigation today has exactly one subject security,
   and every ticker has a real page to link to, so no such state exists.
   `Investigation.subjectSymbols` narrows from `readonly Ticker[]` to
   exactly `readonly [Ticker]` — not merely a non-empty tuple, which
   would leave "which security does a two-subject row link to"
   unanswered — with a reversal trigger: _the first investigation with
   more than one subject symbol_ (Epic 8's workspace).
5. The region holds the same height across its own states (zero, one,
   many investigations) at all four widths this product tests, measured
   rather than argued. **This is a person's own look (`pnpm probe`,
   height viewports included), verified by nothing below it.**
6. No second clock and no second connection word appear anywhere in this
   region, confirmed by the two existing invariants continuing to pass
   unmodified.
7. The region's own fetch-and-poll cost is measured and reported — not
   assumed to be negligible. **Corrected at Gate 1**: this is not an
   addition to the existing per-batch render (see the struck paragraph
   in "Description"); it is the cost of a new, independent,
   self-terminating fetch path, measured on its own terms.
8. ~~Closing or completing an investigation on its own security page is
   reflected in this region without a reload, and vice versa — the two
   surfaces read one underlying state rather than two copies of it.~~ —
   **corrected at Gate 1**: one-directional only. A security page's
   investigation reaching a terminal state (or being cancelled) is
   reflected in this region without a reload. The reverse has no
   producer — this story gives the region no mechanism to close, cancel
   or complete an investigation (see "Out of scope"), so nothing on this
   region could ever cause a change for a security page to reflect.

## Out of scope

Starting an investigation from this region (every investigation starts
from a security page, per Story 7.1's own settled decision). Any AI
starting an investigation on its own (Epic 10, per the placeholder's own
retired sentence — "Epic 10 lets the agent start them"). A `Stop`/cancel
control on this region (struck at Gate 1 alongside AC 8's reverse
direction — adding one would duplicate control surface Story 7.1
deliberately kept on the security page only). A time window for
"recently completed" (struck at Gate 1 — see "Resolved at Gate 1"; the
list is ordered and capped, never clock-filtered). Scoping the list to
"my" investigations (there is no authentication anywhere in this
product — V1 scope explicitly excludes it — so this region shows every
investigation the backend process holds, from any visitor; `docs/GAPS.md`
carries this as a named, accepted limitation rather than a decision this
story can make differently).

## Resolved at Gate 1 — 2026-12-02

Five parallel shaping passes (business-analyst, technical-analyst,
technical-architect, ux-architect, tester), followed by four
Product-Owner decisions, batched and answered together.

**Data transport (AC 7/8).** Three independent passes found that this
story introduces the first piece of state two features (a security page,
this region) must agree about that neither owns — `ADR 0023`'s own
pre-committed reversal trigger, firing exactly as worded. **Decided: a
new `GET /investigations` route**, answering a narrow summary wire type
(not the full `Investigation` object, which would ship roughly nine
times the bytes per row for fields this row never draws) — a dated
amendment to ADR 0050 rather than a new ADR. The landing region fetches
on mount/route-entry and polls on its own short interval **only while
the list holds a `running` row**, stopping once nothing is in flight —
deliberately **not** tied to the market-feed's own batch cadence, which
would make this region silent out of hours and permanently silent on
CI. Reversal trigger: _the first producer of an investigation that is
not a press on the surface currently on screen_ (Epic 10's agent).

**AC 8's reverse direction, struck.** The tester found it is not merely
hard but unbuildable as scoped: this region has no mechanism to close,
cancel or complete an investigation, so there is no producer for a
signal travelling the other way. Struck rather than built around.

**"Recently completed," decided as no time window.** `Investigation` has
no settled timestamp today — `completedAt`/`failedAt`/`cancelledAt`
exist only on the transient events, never stored on the investigation
object itself — so a time window needs a new shared-type field and an
invented (not measured) duration. **Decided: cap and recency only.** The
list is sorted running-first, then by creation time descending, capped
at five rows (`Movers`' own halved geometry — five rows fit a grid-row-3
region without the scrolling risk ten would carry at the measured
1440×500 pair) and the region states its own denominator ("Showing 5 of
_N_"). A finished run falls off the list as newer ones arrive,
deterministically, with no clock read anywhere in this region.
`docs/adr/0040`'s five-minute market-data window was considered and
rejected as a borrowed constant — that number measures IEX's own reach,
not a reader's attention span, and reusing it would silently re-time
this region if that constant ever moves.

**AC 4, struck as vacuous — see the struck clause above**, confirmed by
the BA's own walkthrough: no state exists today where an investigation
row has nothing to link to.

**Converged without a formal question, from strong agreement across the
shaping passes — recorded here rather than re-litigated per task:**
multiple investigations on the same security (including the common
Story-7.5-enabled case of a cancelled run immediately followed by a
retry) **both show**, keyed on the investigation's own id, never
deduplicated by security; the zero-state sentence is `No investigations
yet.` (matching this screen's own short, noun-first, no-connection-word
register, never a sentence pointing at another surface's control); the
region owns its own fetch failure (a sentence, `Try again`, a
correlation id) rather than staying quiet, matching `Market topology`'s
own precedent as the only other region on this screen independently
fetching its own data rather than reading the shared overview frame.

---

## Gate 2 report — 2026-12-02

Written by Task 7.6.4. Nothing here is a re-argument of a task's own record;
where a figure matters it is quoted from the task that took it, and where this
task had genuine doubt it re-ran the instrument rather than citing one.

### The acceptance criteria, one at a time

| AC  | Verdict                                            | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Met**                                            | `MarketOverview.tsx` passes real children to `Region name="Current investigations"`, and `Panel`'s `reserved` state is keyed structurally on `children === undefined` — no new prop. The mechanical confirmation is stronger than an assertion: filling the region made `overview-market-topology-degraded.spec.ts`' **positive control** go red at all four widths, because that control was the hatch. Positively, `overview-current-investigations-degraded.spec.ts` asserts the `solid plain` treatment — never `dashed hatched` — per row across **7 states × 4 widths**. Task 7.6.1.                                                                                                                                 |
| 2   | **Met**, confirmed by planting the defect          | **Zero** `navigate()` calls in either of this region's directories; every destination is a `<Link to={…}>` resolved at render from the row's own identity. `one-home-for-imperative-navigation` walks `shippedSourceFiles()` (all of `apps/frontend/src`, `apps/backend/src`, `packages/shared/src`), so both directories are covered **by existing** — and that was proved rather than assumed: a `navigate("/securities/NVDA")` planted in a throwaway file in each directory made the guard go red naming both, and deleting them returned `103 invariants hold.` The row's accessible name is the bare ticker; the status word sits in a sibling cell, never inside the link. Task 7.6.3.                              |
| 3   | **Met**, in the hard state as well as the easy one | `expectEveryRegionIsATabStop` passes unmodified on both routes, and `overview-region-order.spec.ts` gained two tests (768 and 390) that seed **six distinct symbols** through `POST /investigations` and assert `{ atLeast: 7 }` with the region **full** — the state `scrollable-region-focusable` is structurally silent about (ADR 0039). Verified from a backend restarted to `{"investigations":[],"total":0}`: **4 passed**, and re-confirmed green in this task's own two combined runs. Task 7.6.3.                                                                                                                                                                                                                |
| 4   | **Not applicable — struck at Gate 1 as vacuous**   | No state exists where an investigation row has nothing to link to: every investigation has exactly one subject security and every ticker has a real page. `Investigation.subjectSymbols` narrowed to exactly `readonly [Ticker]` so the fact is structural, with the reversal trigger _the first investigation with more than one subject symbol_. **Not left as a dangling name**: Task 7.6.4 wrote that constraint into `epic-08`'s own `EPIC.md`, in words that epic can act on, because it was named there and recorded nowhere. The held pads — the nearest real case — carry `visibility: hidden`, `aria-hidden` **and no destination at all**, which is the only part that matters to an `href`. Tasks 7.6.1/7.6.4. |
| 5   | **Met with a named limitation** — see below        | **259 px**, in the zero, one, five and truncated (`Showing 5 of 7`) states, at 1440×900 / 1024×900 / 768×800 / 390×780 / 1440×500 — **twenty of twenty** — and **259 px** again at **1440×680** in two of the four states. `document scrollHeight` **1,919 at 1440 in every state**, so the lower page does not step; `pnpm probe` prints `clientHeight` against `scrollHeight` only when they differ and printed neither, at either of the two height pairs this screen is known to be sensitive at. Each state was produced by seeding the running backend, and the figure reproduced a third time through an independent `boundingBox()` pass. Task 7.6.3.                                                              |
| 6   | **Met**                                            | `one-caller-of-the-market-clock` and `one-home-for-the-feed-words` both pass **unmodified**, at `103 invariants hold.` This region is stronger than the criterion asks: it reads **no clock at all**, because Gate 1 decided "recently completed" as cap-and-recency with no time window, so there is no instant to draw and nothing to collide with the masthead or the status bar.                                                                                                                                                                                                                                                                                                                                       |
| 7   | **Met with a named limitation** — see below        | The region's own per-batch cost is **zero**, stated as a **difference** rather than a level: the same commits per applied batch empty and with five rows held and the poll armed — `[2,2,2,2]` against `[2,2,2,2]` on one run, `[3,3,3,3]` against `[3,3,3,3]` on an independent re-take. The poll on its own axis: **5.94 requests and 4,065 B a minute while a `running` row is held, exactly nothing when one is not**, one commit per answer (n = 23) — against the **57,964–59,221 B `bars` frame this page already receives every batch**. Cold load **not in breach**: 0 of 10 loads over 50 ms and a worst rAF gap of **18.7 ms** in both conditions. Task 7.6.3.                                                  |
| 8   | **Met in the one direction Gate 1 left standing**  | `overview-investigations-live.spec.ts`, two tests: _a run started while `/` is open reaches the region with no navigation_ and _the poll carries a running row to its terminal state, and then stops_. Both are grounded **outside the page** — a `page.request` read of `GET /investigations` proving this run's own id is among the rows the route answers and that the region drew that answer's tickers in the route's own order — which is this suite's rule about pass-through specs. The **reverse** direction was struck at Gate 1 as unbuildable: this region has no mechanism to close, cancel or complete an investigation, so there is no producer for a signal travelling the other way. Task 7.6.2.          |

**Two criteria are Met with a limitation rather than Met flat, and the
limitations are the useful part.**

**AC 5's instrument is a person, and the criterion says so on its own face.**
The 259 px is twenty-two readings a person produced and read; **nothing
mechanical re-confirms it on any future change.** jsdom applies no stylesheet,
so every unit and component test is blind to it; the two degraded grids
photograph this region's **states** against each other, never its **height**
against a number. The defect shape is already in this repository's record —
Task 5.6.7 put a 24 px chip in an 18 px line box on a neighbouring region and
stepped the whole lower page, **green on all 3,652 unit tests**. `docs/GAPS.md`
now carries it with its `pnpm probe` re-measure and an owner condition: _the
next change to `CurrentInvestigations.module.css` or to
`RankedList.module.css`'s own `.investigations` track list_. Two smaller bounds
from the same task: **1440×680 was taken in two of the four content states**,
not all four, and **no screenshot survives** — `pnpm probe` clears `.probe/` on
every run, and its viewport-scoped picture never contained this region anyway
(it sits at y ≈ 1,433 on `/`).

**AC 7's absolute is not citable; its difference is.** Two independent runs of
the same arm on the same build and the same store read `2` and `3` commits per
applied batch, with inter-frame gaps in the same 7–11 ms band. What moved is the
instrument's own `ambiguousAtClockPhase`, from **0** in both arms to **10** and
**8**: `createFixtureStream` ticks on a 60 s interval from process start, and
when its frames land on a wall-clock second boundary a batch's commit and
`useMarketClock`'s own 1 Hz commit are **indistinguishable by construction**
(`CLOCK_PHASE_MS = 20`). Nothing in this repository separates them. The claim
AC 7 actually asks — that holding five rows and arming the poll leaves the count
where the empty region leaves it — holds in **both** runs, because it is a
difference. Four further bounds, all in `docs/GAPS.md`: the cadence is the
**fixture's** (one batch a minute, n = 4 an arm) and not the market's 6.8–16.1,
so every per-minute render figure stays **derived**; the poll has only ever
answered over **loopback** from a store holding at most seven investigations;
the `4,065 B/min` is read off a **furnished** 684-byte body where the real
route answers **686 B** (→ 4,077 B/min deployed), stated rather than smoothed
because it is a different quantity; and **no cold load contains a poll answer**
— the interval is 10,000 ms and the acceptance window 2,500 ms, so that row
prices the mount fetch and the markup only.

### What was measured, in figures rather than adjectives

- **Height**: 259 px × 22 readings (4 content states × 5 viewports, plus
  1440×680 × 2 states). `document scrollHeight` 1,919 at 1440 in every state.
  Grid row 3 resolves to 259 in every reading. No scroll at any pair.
- **Per-batch cost**: `[2,2,2,2]` vs `[2,2,2,2]`, then `[3,3,3,3]` vs
  `[3,3,3,3]` — zero difference, twice. Background 63.19 / 61.75 commits a
  minute (`useMarketClock` 60 + `useBackendHealth` 2), and the arithmetic
  closes on both arms.
- **Poll**: 0 requests with nothing running; 23 requests → 5.94/min, 684 B
  furnished (686 B real), 4,065 B/min (4,077 deployed), 1 commit per answer
  (p50 = max = min, n = 23). Interval 10,000 ms = `HEALTH_POLL_INTERVAL_MS / 3`,
  with the 5,000 ms request deadline asserted as its floor.
- **Cold load**: 0 / 10 over 50 ms in both conditions, worst rAF gap 18.7 ms
  against Story 6.2's 18.6–18.7 ms baseline; this region's own subtree 64 of
  542 nodes empty, 63 of 541 full — 11.7% of the page, invariant across all
  ten loads. A page-level node **total** is retired as non-comparable (447 was
  measured before three of the seven regions existed).
- **Wire**: 686 B for five rows (`content-length`, verbatim). Roughly a ninth
  of what a full `WireInvestigation` row would have shipped for fields the row
  never draws.
- **Gates**: `pnpm verify` exit 0, **103 invariants hold.**, 822 + 1,594 +
  2,270 + 63 tests, no `Unhandled Errors` block in any package's run.

### What this does NOT certify

- **No real feed, no deployed backend, no person.** Every figure is a bare
  store (`marketpulse_bare`, `MARKET_DATA_PROVIDER=fixture`) on one laptop at a
  furnished cadence, so the aggregate is ~2.0 KB of `unknown` for ever.
  `LIVE-REHEARSAL.md` carries a new **unwatched** row 7.6 — and it is the first
  row in that ledger whose subject needs **no market at all**, because an
  investigation is a fact about this process rather than about the tape, so this
  is the rare row a sitting could clear at any hour.
- **`Panel`'s `reserved` state is no longer reachable from any route**, so Task
  4.7.11's _a degraded region reads as one nobody has built_ is now
  **undischargeable** rather than open.
- **The browser suite is not a claim about this region's height**, per AC 5
  above.

### What shipped open, and who owns it

| Open item                                                                                                          | Owner, as a condition                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every visitor sees every other visitor's investigations, denominator included                                      | _The first story that gives this product a real identity_ — explicitly **not** Epic 12, which supplies durability and not identity. Task 7.6.1 wrote the entry.      |
| A run started after the list settles all-terminal does not appear until the next page load                         | _The first producer of an investigation that is not a press on the surface currently on screen_ — Epic 10's agent. Now also written into `epic-10`'s own `EPIC.md`.  |
| `No investigations yet.` is honest about this process and reads as a claim about history                           | **Epic 12's persistence**, as the condition _the first store that holds an investigation across a process restart_. Now also written into `epic-12`'s own `EPIC.md`. |
| 259 px is a person's reading with nothing re-checking it                                                           | _The next change to `CurrentInvestigations.module.css` or `RankedList.module.css`'s `.investigations` tracks._                                                       |
| The cost figures are a count on one laptop at a furnished cadence, never over a network                            | _The first story that gives this region a producer it does not have today._                                                                                          |
| `Panel`'s `reserved` state unreachable, so the degraded-vs-deferred comparison is unprovable from a real screen    | _The next region deferred on this screen_ — a condition that may never fire, which is the honest status.                                                             |
| The region draws **no arrival mark, no transition and no announcement** when a row changes status, up to 10 s late | Nobody has looked. `LIVE-REHEARSAL.md` row 7.6 names it as the first of the three things only a sitting returns.                                                     |

### What the four tasks changed about the original plan

1. **A CI-red regression was pulled forward into Task 7.6.1 rather than left
   for 7.6.2.** `pnpm e2e` is a required check, so the moment the region was
   filled `overview-market-topology-degraded.spec.ts`' positive control went red
   at all four widths and could not wait a task. The decision Task 7.6.2's own
   bullet reserved was taken there, in the first of the two forms it named
   (retire the control, record the loss), and 7.6.2 carries a dated amendment
   saying so.
2. **Two of the three `docs/GAPS.md` entries this task was to write already
   existed**, pulled forward for the same reason: a route docblock claimed an
   entry before this task existed to write it, which is `CLAUDE.md`'s own _a
   claim about a mechanism reads identically whether the mechanism is there or
   not_. This task wrote the remaining two (AC 5's person's-own-look entry, and
   the process-lifetime-store honesty question).
3. **Task 7.6.2 found the break repoint was needed on a different entry than
   the task file named**, by running it rather than reading it:
   `a-region-stops-being-a-tab-stop` needed **none** (it targets `scrollable`,
   which `Region.tsx` passes unconditionally), while
   `a-row-per-security-on-the-landing-page` **did** — its plant sits beside this
   region's own call site, which gained an `onRetry` prop.
4. **Task 7.6.3's own first draft shipped a test that seeded nothing**, found
   by that task's independent review: six presses of one symbol produced one
   row, because `POST /investigations`' second-press idempotency **destroyed**
   the seed rather than making it load-bearing, and the green run was riding
   rows other specs had left in the shared in-process store. Six distinct
   symbols is the repair, re-verified from an empty store, with each test now
   asserting its seed exceeds the row cap. Four other corrections in the same
   review: a superseded cold-load baseline (24.7/34.7 → Story 6.2's
   18.6–18.7 ms, which turned a "clean" 27.5 ms read into machine contention),
   a false claim that the seeded runs were still `running`, an over-scoped
   plant-proof claim, and an over-claimed "the poll is running through the
   load".
5. **Three Gate-1 corrections, taken before any code was written**: AC 4 struck
   as vacuous, AC 8 narrowed to one direction, and the description's
   cadence-coupling paragraph struck — the one constraint in `EPIC.md`'s
   hand-off from Epic 4's close that this story deliberately declined.

### The sideways check — 17 forward-pointing claims examined, 3 genuine misses, all 3 fixed

Enumerated by grepping this story's own `STORY.md` and four task files for every
`Story N.M`, `Task N.M.P`, `Epic N` and `Owner:` line, then checking each claim
that names a **sibling document or a future story/epic as the owner of
something** against that document itself. **17 such claims; 14 landed; 3 did
not.** (`Owner:` appears zero times in this story's own files — every ownership
claim here is phrased as a reversal trigger or an out-of-scope note, which is
why a grep for `Owner:` alone would have reported nothing to check.)

**The three misses, each a constraint named for another document and recorded
nowhere in it:**

1. **`epic-08`'s `EPIC.md` said nothing about `subjectSymbols`.** AC 4's
   reversal trigger names _Epic 8's workspace_ as the likely first
   multi-subject investigation, and `grep` over that file returned **no match
   for `subjectSymbols`, `subject symbol` or `7.6`**. Fixed: a hand-off section
   naming the `readonly [Ticker]` narrowing, why it is not a non-empty tuple,
   and the three things widening it costs — the row's single activatable thing,
   the schema's `minItems: 1, maxItems: 1` **and** the shared predicate that
   refuses a row with any other arity (widen the type without both and the
   route serialises correctly while the browser silently drops the row), and
   the zero-peers taxonomy question Story 7.4 already handed that epic.
2. **`epic-10`'s `EPIC.md` said nothing about the poll.** Gate 1's recorded
   reversal trigger for this transport is _the first producer of an
   investigation that is not a press on the surface currently on screen_, and
   that is Epic 10's agent by name — yet that file had **no match for
   `Current investigations` or `poll`**. Fixed: a hand-off naming the
   transport, the 10,000 ms derivation, the measured p50 32.0 ms that makes
   every reader's list all-terminal within seconds, and the two things that
   become product decisions when the trigger fires.
3. **`epic-12`'s `EPIC.md` said nothing about the zero-state sentence.** This
   task's own new `docs/GAPS.md` entry names **Epic 12's persistence** as its
   owner, and that file had **no match for `7.6`, `process lifetime` or the
   sentence itself**. Fixed: a hand-off naming the sentence, why there is no
   third state to draw without a durable store, the absent settled timestamp
   (`completedAt`/`failedAt`/`cancelledAt` live only on the transient events)
   that makes a time window un-measurable today, and the explicit warning not
   to read this entry and the no-auth one as one job.

**And the check found one false live claim in `docs/GAPS.md`, twice over,
corrected in the same change.** Two entries asserted that
_`LIVE-REHEARSAL.md` carries no row for Epic 7 at all_ — one of them written
by Task 7.6.3 **today**. That ledger has carried an Epic 7 row since
2026-11-27 and now carries three (7.4, 7.5, 7.6), all unwatched. What Story 7.7
actually still owes is **registering Epic 7 in `REHEARSAL_LEDGER_EPICS`** so
the gate that refuses an epic's close over an unwatched row can see this epic
at all — which is recorded in Story 7.7's own `STORY.md`, checked and present.
Both entries now say that instead. The identical sentence in Task 7.6.3's
completion record is left standing as the historical record it is.

### Gates run by this task

| command                                               | result                                                                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify`                                         | **green, exit 0** — `103 invariants hold.`, 822 + 1,594 + 2,270 + 63 tests, no `Unhandled Errors` block in any package's run |
| `pnpm links`                                          | **691 documents, 2,095 cross-file links, 39 anchor links, 0 broken**                                                         |
| the six specs together, default workers, three runs   | **38 passed** each time, after the repair below                                                                              |
| `overview-market-topology-degraded.spec.ts` **alone** | **12 passed**, three separate runs                                                                                           |
| the six specs together, `--workers=1`                 | **38 passed**                                                                                                                |

**A real race was found by the first combined run, root-caused, and repaired
in this same change — not left for the Product Owner.** Running the six
together at default workers,
`overview-market-topology-degraded.spec.ts`' _nine states … at 390_ failed on
its own declared collision class:

```text
Error: 03-a-store-with-no-bars and 04-no-provider share the class
one-region-three-thin-stores and no longer read identically at 390 —
the documented exception has stopped holding
```

**It was a read-too-early race, not a disagreement between the two states.**
The `04-no-provider` row's recorded text was the chrome alone —
`Market topology SECTOR ALL SECTORS BAND ALL BANDS RESET VIEW` — with the
graph's whole accessible sentence missing, and its own plant line read
`relationships served=1` where every neighbouring row read `2`: the page was
read before the second answer landed, so the harness compared a complete
state against a half-rendered one. Traced to the shared `settledRead` helper,
which declares a region settled on the first pair of reads 300 ms apart that
agree — and `MarketTopology`'s `loading` branch returns a bare, empty frame,
so two reads taken while the universe request is still in flight agree
perfectly. That is the identical shape Task 7.6.1 found and fixed in
`overview-nothing-to-open.spec.ts` (a non-retrying read sitting on a region's
first frame with no retrying barrier in front of it), one spec over.

**Repaired with a retrying wait for arrival, placed in front of the existing
stability loop rather than replacing it.** `awaitTerminalShape` polls for
either of the region's two true terminal shapes — the drawn canvas or the
`failed` state's own `Try again` control — before `settledRead` begins
reading. It asserts nothing about what either shape contains, so every
existing assertion in the file (`settled`, the text, `treatment === "solid
plain"`, the pairwise collision partition) is unchanged. This is Story 6.8's
spec and not Story 7.6's own subject, so the fix is recorded here as an
incidental repair found while verifying this story's own changes don't
collide with anything, not as part of this story's own acceptance criteria.

**Both controls were taken, and three clean combined runs followed the
repair.** `uptime` before the first combined run read **load 7.68 across 8
cores** against a ceiling of 1.00 — the suite is its own plant, and that run
had six spec files in flight. The spec alone, both before and after the fix:
**12 passed**, three times. The whole six together at **one worker**, which
this repository has measured at a 0% flake rate: **38 passed**. So the
original failure was not an interaction between this story's specs and the
others — confirming what running them together was meant to find — and after
the repair, three further combined runs at default (contended) workers each
read **38 passed**, with zero occurrences of the failure string across all
three. This is confidence rather than proof for a contention-dependent flake
that was never reproduced a second time on this machine, but the specific
premise it exploited — a read landing inside `MarketTopology`'s `loading`
branch — is now structurally closed: that branch renders neither of the two
shapes `awaitTerminalShape` waits for.

### The four tasks' pull requests

| Task                 | PR                                                      |
| -------------------- | ------------------------------------------------------- |
| Gate 1 decomposition | [#727](https://github.com/theSmaw/marketpulse/pull/727) |
| 7.6.1                | [#728](https://github.com/theSmaw/marketpulse/pull/728) |
| 7.6.2                | [#729](https://github.com/theSmaw/marketpulse/pull/729) |
| 7.6.3                | [#730](https://github.com/theSmaw/marketpulse/pull/730) |
| 7.6.4                | this change — not yet opened                            |
