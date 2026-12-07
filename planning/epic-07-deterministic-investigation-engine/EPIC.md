# Epic 7 — Deterministic Investigation Engine

**Status:** **Complete — closed 2026-12-08 at Story 7.7's own Gate 2.** All
seven stories shipped. The exit criterion above is met as a judgement rather
than a literal match, with three named divergences presented at Gate 2 rather
than hidden: the shipped workflow is **six** steps, not five (a snapshot
tool is row 1); "compare peers" shipped as "Compare against sector
benchmark"; "measure volume anomaly" is a **permanent structural refusal**
on every store that exists, because `0015` stores a median and a dispersion
rather than a distribution. The criterion's own "such as" is the hedge that
makes this a judgement. "Streams the results into the UI" is proved in
full: Story 7.7's own instrument (`scripts/investigation-instrument.mjs`,
kept) is the first in this epic to take a real **six-step** figure rather
than a five-step floor — all six steps reached `completed` on 24 of 24
presses on both a local store and the real deployed backend, with
`calculate_rolling_correlation` answering with a real figure for the first
time on any machine. "No LLM is involved yet" is mechanical and currently
vacuous, held by `no-model-sdk-inside-the-investigation-seam`.
[`INVESTIGATIONS.md`](INVESTIGATIONS.md) is the maintained account and
carries every figure; nothing here restates them. **The rehearsal row is a
dated, owned waiver** rather than a sitting taken — `LIVE-REHEARSAL.md` row
7.1, narrowed to its real residue at Story 7.7's own close. What ships open
carries an owner and a condition: Story 7.3's AC 5b (Epic 8's evidence
panel), the zero-peers taxonomy gap (Epic 8, likely), the volume-distribution
scope item re-owned from this epic to Epic 14, `producer.propose`'s own
absent timeout (Epic 10), and Story 7.4's peer-highlight readability gap,
ratified as a measured limitation with a reversal trigger rather than fixed
here.
**Sequence:** 7 of 15 — follows Epic 6 (Market Topology)
**Spec references:** PRODUCT_SPEC.md §13 (investigation model), §14 (investigation steps), §17 (agent toolset), §33 (agent event protocol), §41 Phase 2

## Goal

Create the investigation system before introducing an LLM.

## Outcome

Users can launch a structured investigation into an anomalous security and see deterministic analytical steps execute.

## Scope

- Investigation domain model (`Investigation`, `Step`, `Finding`, `Evidence`)
- Investigation lifecycle (`running` / `awaiting user` / `completed` /
  `failed` / `cancelled`)
- Investigation steps, streamed via `PRODUCT_SPEC.md` §33's full ten-event
  protocol
- Analytical tool interfaces — one shared contract every tool below
  implements
- Security snapshot tool (`get_security_snapshot`)
- Return-percentile tool (`calculate_return_percentile` — wraps the
  already-shipped `returnPercentileOf`)
- Volume-anomaly tool (`calculate_volume_ratio` — ships as a structural
  refusal; `0015_volume_baselines.sql` stores no distribution to rank
  against on any store, so this tool always answers "not enough evidence"
  until a later nightly pass stores one)
- Peer-comparison tool (`compare_securities` — wraps `excessMoveReference`)
- Market-breadth tool (`get_market_breadth` — wraps the already-shipped
  `marketBreadth`)
- Correlation tool (`calculate_rolling_correlation` — an on-demand
  calculation between two named securities, distinct from Story 6.5's own
  nightly, fixed-universe batch; confirmed against the real code at this
  tool's own shaping, not assumed here)
- Three graph-interaction tools §17 names with no further description,
  handed to this epic explicitly by Epic 6's own close rather than listed
  in this epic's original scope: `get_related_securities`,
  `highlight_graph_nodes`, `set_graph_encoding`
- Investigation orchestration — a deterministic, scripted implementation of
  §32's `AgentProvider` interface (`runInvestigation` / `streamEvents` /
  `cancel`), with no model behind it, so Epic 10 can later swap in a real
  one against the same contract (invariant 7)
- Cancellation
- Partial failure handling, following Story 3.10's own established
  pattern (an honest, specific sentence per failure, degrading
  incrementally rather than collapsing the whole investigation)

**Explicitly not this epic's, named so the gap is a decision rather than an
oversight.** §17's remaining tools belong elsewhere by name:
`get_recent_filings`, `get_filing_metadata`, `search_filing` and
`extract_filing_fact` are Epic 9's (Corporate Filing Evidence);
`focus_symbols`, `open_chart`, `compare_on_chart`, `set_time_window` and
`pin_evidence` are `WorkspaceCommand`-shaped and need a model deciding when
to fire them, so they are Epic 10/11's; `get_macro_series`,
`find_similar_historical_events` and `compare_historical_events` are §17's
own "later tools," deferred past this product's first release of
investigations. The full evidence-panel and finding-card workspace UI
(§15, §16, §8.2) is Epic 8's, confirmed by that epic's own citation of
those sections — this epic's UI is the step checklist on the security page
and the landing page's own reserved region, not the dedicated
`/investigations` route, which stays Epic 8's placeholder. And investigation
state lives in backend memory for the process's lifetime, the same shape
`currentMarketState` already established — persistence across a restart,
and branching, are Epic 12's by name.

## Exit criteria

Selecting:

> Investigate NVDA

runs a structured workflow such as:

- measure price anomaly;
- measure volume anomaly;
- compare peers;
- compare market;
- calculate breadth;

and streams the results into the UI.

No LLM is involved yet.

## Stories — split 2026-11-14

> 7.1 → 7.2 → 7.3 → 7.4 → 7.5 → 7.6 → 7.7

| #   | Story                                                                                                                               | Depends on                   | Visible?                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| 7.1 | [The Investigation Shell, & One Tool Running End to End](story-01-the-investigation-shell-and-one-tool-running-end-to-end/STORY.md) | nothing                      | **Yes** — a real `Investigate` control runs one real tool, shown live              |
| 7.2 | [The Five-Step Pipeline](story-02-the-five-step-pipeline/STORY.md)                                                                  | 7.1                          | **Yes** — the full checklist from this epic's own exit criterion, running for real |
| 7.3 | [Findings, Evidence, & Confidence](story-03-findings-evidence-and-confidence/STORY.md)                                              | 7.2                          | **Yes** — each step shows a one-line finding with a confidence chip                |
| 7.4 | [The Graph Lights Up](story-04-the-graph-lights-up/STORY.md)                                                                        | 7.2                          | **Yes** — peer comparison highlights real nodes on Epic 6's topology               |
| 7.5 | [Cancellation & Partial Failure](story-05-cancellation-and-partial-failure/STORY.md)                                                | 7.2                          | **Yes** — `Stop` actually works; a failed tool degrades rather than aborting       |
| 7.6 | [The Landing Page's Last Reserved Region](story-06-the-landing-pages-last-reserved-region/STORY.md)                                 | 7.3, 7.5                     | **Yes** — `Current investigations` fills in                                        |
| 7.7 | [The Rehearsal, the Sweep, & Epic 7's Close](story-07-the-rehearsal-the-sweep-and-the-epic-close/STORY.md)                          | 7.1, 7.2, 7.3, 7.4, 7.5, 7.6 | no — the record, not the product                                                   |

### Why this order

**7.1 proves the whole pipe end to end at the smallest possible scope,
before any breadth is added.** The domain model, the lifecycle, the
`AgentProvider` stub, the event protocol and a security-page UI all have to
exist before a second tool is worth adding — and proving all of them at
once, on one tool, is cheaper than building any of them twice. This is the
same reasoning Story 6.1 used to justify a workshop-only first story: a
foundation that has never carried real traffic is a guess, and the
cheapest real traffic is one tool.

**7.2 is next because it is this epic's own exit criterion, verbatim.** The
five-step pipeline this story ships is not an example of what the epic can
do — it is the literal sentence the epic is accepted against. Everything
after 7.2 adds a capability on top of a pipeline that already satisfies the
exit criterion's letter, which means the epic is demonstrably "done enough"
after 7.2 and every later story is a stated improvement rather than a
missing piece.

**7.3 before 7.4 because a tool's result is not a finding until a reader
can see one.** Every step 7.2 ships already produces a value; 7.3 is what
turns that value into the domain object `PRODUCT_SPEC.md` §15 names and
gives it a minimal, correctly-scoped rendering — careful not to collide
with the anomaly-band chip, per the explicit warning this epic inherited at
its own decomposition.

**7.4 and 7.5 are independent of each other and both depend only on 7.2**,
so they could ship in either order; graph integration is sequenced first
because it is the more visible, cross-epic moment, and stakeholders seeing
two epics' work connect is worth more than risk-reduction work landing a
day earlier.

**7.6 is last among the "real" stories because it needs 7.3's findings and
7.5's failure handling to have something honest to show** — a reserved
region that fills in with investigations that have no findings to display
or no way to fail would be a regression dressed as progress.

**7.7 closes the epic**, in the same shape Epic 5 and Epic 6 each closed:
an epic-wide acceptance-criterion verdict table, the subject document this
epic has been writing from Story 7.1 rather than deferring (see the note
below), sideways hand-offs to every epic this one hands constraints to,
and the exit criterion verdicted against a real measurement rather than a
demonstration.

**One discipline carried forward from Epic 6's own close, rather than
rediscovered**: write `INVESTIGATIONS.md` starting at Story 7.1, amended by
each later story, so this is not the third consecutive epic caught writing
its subject document only at the close.

**Story 3.5 built `currentMarketState` for the three epics outside Epic 3 that
want the latest observation per security** — this one among them — **and none of
you wants to subscribe to a socket to get it.** Written into this file rather
than left in Epic 3's documents, because a constraint one story measures for
another lives where the owner does not read.

`apps/backend/src/current-market-state.ts` — one `Map<Ticker, LiveObservation>`
in the backend process, **0.2 MB** at universe scale. `snapshotOf(state)` gives
the whole thing; a read by symbol gives the bar, its `source`, and an `ageMs`
computed **at read time** rather than stored. Reading it costs nothing and opens
nothing.

**Five properties that will shape what you build on it:**

1. **It is LATEST-ONLY. There is no series in memory.** 518 latest values, not
   518 × 390 minute bars — decided in Story 3.5 as the cheap option because
   Story 3.8 makes the **store** hold today's session. Anything wanting a series
   assembles it from the store plus what has arrived since.
2. **It is `status`-filtered** to the 518 `active` securities
   (`UNIVERSE.md` §12.2 — a computation over _the market we track now_ filters;
   a read of something we **stored** does not). Story 3.8's read path is
   deliberately unfiltered, and that asymmetry must not be "fixed".
3. **An absent entry is normal, not an error.** Median minute coverage on the
   IEX feed is **65.1%**, and `ERIE` is **2.1%** — a security can be legitimately
   silent for a long stretch. A gap of **187 minutes** was measured. Treat
   "no current observation" as a first-class answer with its own words, never as
   a failure.
4. **It is in memory and dies with the process.** After a restart the true
   answer is an empty map, and an empty map is a **legitimate value rather than a
   degraded one** — which is exactly the trap `docs/GAPS.md` records: a
   placeholder indistinguishable from a real answer hides whatever was built on
   top of it until the day it stops being empty.
5. **It never walks backwards.** A revision for a minute already superseded is
   discarded by the live path entirely (**0.1062% of bars, 37.6% of them
   changing the close** — a whole session on 2026-09-24; the spike's 0.064% /
   35.3% is `LIVE-DATA.md` §14.1's first figure and its amendment carries
   both), so the live figure and the stored figure can legitimately disagree
   for a small fraction of bars.

**And the feed it comes from is IEX, not the consolidated tape the stored bars
carry** — invariant 6 in `CLAUDE.md`. A number from this object and a number
from the store do not have the same provenance, and the UI must not imply they
do.

**For this epic specifically:** an analytical tool reads this object directly —
no socket, no subscription, no `await` on a stream. But invariant 5 makes
provenance part of the domain model, so a `Finding` built on a live observation
carries a **different feed and a different age** from one built on stored bars,
and property 3 means `UNKNOWN` — "this security has not been observed recently
enough to say" — is a correct outcome a tool must be able to return.

## Handed to this epic by Epic 4's close — 2026-10-12 (Task 4.9.4): the landing page already draws your region, names you on screen, and constrains what you may put in it

**`/` has seven named regions and one of them is yours.** `Current
investigations` is drawn today in `Panel`'s `reserved` state with the words
`EPIC 7` and the sentence _"Investigations in flight — running, awaiting input
and completed. Epic 10 lets the agent start them."_ —
`apps/frontend/src/routes/MarketOverview.tsx`. A reader of the deployed product
can see your epic's name. You do not have to invent the region, its heading or
its position.

**Four things that constrain what you put there, each measured or mechanical.**

1. **Your region is a tab stop unconditionally** (ADR 0039), and it keeps its
   name, its order and its landmark across being filled — so nothing a screen
   reader or a deep link depends on moves when you replace the placeholder.
   At ≥861 the six regions' focus order deliberately runs column-major across
   the grid; read `MarketOverview.tsx`'s comment before changing DOM order.
2. **Your region sits on grid row 3**, which is `minmax(min-content, 1fr)` and
   therefore has a content floor. Rows 2 and 3 do; row 1 (the topology and
   unusual activity) does not. Measured at thirteen width/height pairs
   (Task 4.6.6): no row-3 region scrolls at any pair, including 1440×500.
3. **The screen must not grow a second clock or a second connection word.**
   `pnpm invariants` holds `one-caller-of-the-market-clock` and
   `one-home-for-the-feed-words`, and an investigations surface that states the
   feed's state will fail the build by name. The connection has one home, the
   status bar.
4. **A row with nothing behind it must not be a link at all.** `visibility:
hidden` and `aria-hidden` do nothing to an `href`; an investigation row with
   no destination renders as text, not as an anchor. Every destination on `/`
   is resolved at render from the row's own identity through
   `<Link to={…}>`, and `one-home-for-imperative-navigation` refuses a second
   file that moves the address in a handler, over every shipped source file in
   three trees.

**And `/`'s cost is measured, so your region arrives with a stated budget.**
Production build, 1440×900, 40 interleaved cold loads, every observer proved by
a plant on the page that produced the figure: `/` draws **447 DOM nodes and
zero `<tr>` at 518 securities**, 0 tasks over 50 ms on 10 of 10 loads, worst
rAF gap **24.7 ms p50 / 34.7 p95** against a 16.7 ms quantum — so it is **not**
in breach of `PRODUCT_SPEC.md` §28 and `/securities` is. The page also commits
**2 renders per applied batch** at **6.8–16.1 batches a minute**, so a region
holding live investigation state re-renders at that rate whether or not any
investigation changed.

### Checked back into 2026-12-02 by Task 7.6.4, at Story 7.6's close — all four constraints honoured, and two figures in the paragraph above are now superseded

**The region is built.** `Current investigations` draws real rows as of Task
7.6.1, so this hand-off is discharged and each of its four constraints gets a
verdict rather than a promise. **Nothing here was found violated**; two
measurements the section volunteered beside the constraints have since been
re-taken and are no longer the right comparison, and one sentence it wrote
about cadence was **rejected at Story 7.6's own Gate 1** rather than honoured.

1. **Tab stop unconditionally — honoured, and tested in the state axe cannot
   see.** `expectEveryRegionIsATabStop` passes on both routes, unmodified, and
   `overview-region-order.spec.ts` gained two tests (768 and 390) that seed
   **six distinct symbols** through `POST /investigations` and assert
   `{ atLeast: 7 }` with the region **full** — the zero state is the easy case,
   because a region with no destination in it cannot lose its stop to its own
   contents. The populated state is the one `scrollable-region-focusable` is
   structurally silent about (ADR 0039, Task 4.6.6). The region's name, order
   and landmark did not move: `overview-region-order.spec.ts`' own DOM-order
   assertion is unchanged. `scripts/breaks.mjs`'
   `a-region-stops-being-a-tab-stop` needed **no repoint** — established by
   running it, not by reading it: `Region.tsx` passes `scrollable`
   unconditionally, so the break is indifferent to how many regions are
   `reserved` (`matched: tabIndex -1`, red then restored byte-identical).
2. **Grid row 3's content floor, and no scrolling — honoured, measured
   twenty-two times.** The region is **259 px** in all four content states
   (zero, one, five, truncated) at 1440×900 / 1024×900 / 768×800 / 390×780 /
   1440×500, and **259 px** again at **1440×680** in two of them. It sits on
   row 3 in every reading (`rows 522 491 259` at 1440) and **does not scroll at
   any pair** — `pnpm probe` prints `clientHeight` against `scrollHeight` only
   when they differ and printed neither. `document scrollHeight` is **1,919 at
   1440 in every state**, so filling this region did not step the lower page,
   which is what the held-row padding exists for. **One correction to this
   constraint's own wording**: it names 1440×500 as the pair to watch, and
   there are **two** — `Market topology` scrolls at 1440×500 and `Unusual
activity` at 1440×680 (`CLAUDE.md`'s thirteen-pair re-measure). Both were
   taken.
3. **No second clock, no second connection word — honoured, by the two
   invariants continuing to pass unmodified.** `one-caller-of-the-market-clock`
   and `one-home-for-the-feed-words` are green at `103 invariants hold.` with
   neither check edited. This region states no instant and no connection word
   at all: it has **no clock read anywhere**, which is stronger than the
   constraint asked for and is Gate 1's own doing — "recently completed" was
   decided as **cap and recency only**, with the list sorted
   running-first-then-`createdAt`-descending and capped at five, so no time
   window and therefore no clock. `selectCurrentInvestigations` takes `asOf` as
   an argument it does not in fact need and the lint rule forbidding
   `Date.now()` in `packages/shared/src` covers the rest.
4. **No link with nothing behind it — honoured, and the criterion that asked
   for the fallback was struck as vacuous.** Every row's destination resolves
   at render through `<Link to={…}>` from the row's own identity; there are
   **zero** `navigate()` calls in either of this region's two directories,
   confirmed **by planting the defect** rather than by reading the check — a
   `navigate("/securities/NVDA")` in a throwaway file in each directory made
   `one-home-for-imperative-navigation` go red naming both, and deleting them
   returned `103 invariants hold.` The state this constraint was written
   against **does not exist**: every investigation has exactly one subject
   security and every ticker has a real page, so AC 4 was struck at Gate 1 and
   `Investigation.subjectSymbols` narrowed from `readonly Ticker[]` to exactly
   `readonly [Ticker]` — making the single-subject fact structural, with its own
   reversal trigger (_the first investigation with more than one subject
   symbol_, Epic 8's workspace). The **held pads** are the case the constraint
   describes and they are handled as it requires: `visibility: hidden` plus
   `aria-hidden` **and no destination at all**, which is the only part that
   matters, because neither of those attributes does anything to an `href`
   (Story 4.6's own two-site repair).

**And the budget paragraph above is superseded on both of its figures, stated
here rather than rewritten in place.**

- **`447 DOM nodes` is not comparable to anything today and should not be
  cited.** It was measured on `/` before `Market topology` (Story 6.2 read
  **565** on the same route), `Unusual activity` (Story 5.4) and this region
  existed, so a page total now is a sum over four stories and attributes
  nothing to any of them. Task 7.6.3 therefore priced **this region's own
  subtree**: **64 nodes of 542** with nothing held, **63 of 541** with five
  rows drawn (five real rows draw one element fewer than five held pads) —
  **11.7%** of the page, invariant across all ten loads in each condition.
- **`24.7 ms p50 / 34.7 p95` is superseded by Story 6.2's own re-take on the
  same route by the same method: 18.6–18.7 ms.** Comparing against the older
  band would let a real regression hide in the slack between the two. Measured
  against the current line: **0 of 10 loads over 50 ms** and a worst rAF gap of
  **18.7 ms** in both conditions (zero held, and five held with the poll timer
  armed), every load's long-frame observer proved by that load's own planted
  120 ms block. **Not a breach, and indistinguishable from the baseline.** Two
  stated methodological differences from Story 6.2's run: a bare store rather
  than a populated one, and a 2,500 ms acceptance window rather than 4,000 ms.
- **The cadence sentence — _"a region holding live investigation state
  re-renders at that rate whether or not any investigation changed"_ — was
  REJECTED rather than honoured, and it is the one thing in this hand-off Story
  7.6 declined.** It is true of a region whose data rides the overview frame,
  and that is exactly the coupling Gate 1 refused: three independent shaping
  passes found it would make this region silent out of hours and **permanently
  silent on CI**. The region's data comes from its own `GET /investigations`
  and a self-terminating 10-second poll (ADR 0050's 2026-12-02 amendment), so
  **it takes no prop that changes at feed cadence** and its own per-batch cost
  is **zero** — measured as a difference rather than argued: the same commit
  count per applied batch with the region empty and with five rows held and the
  poll armed, `[2,2,2,2]` against `[2,2,2,2]` on one run and `[3,3,3,3]`
  against `[3,3,3,3]` on an independent re-take. The **absolute** is not
  citable (the instrument's own `ambiguousAtClockPhase` moved from 0 to 10/8
  between the runs, where a batch's commit and `useMarketClock`'s 1 Hz commit
  are indistinguishable by construction); the **difference** is, and it is the
  figure this constraint's successor needs. The poll's own axis, which Epic 4's
  figures contain nothing of: **5.94 requests and ~4 KB a minute while a
  `running` row is held, and exactly nothing when one is not** — against the
  **~59 KB `bars` frame this page already receives every batch**.

### And the overview aggregate is reachable by a browser only, which is a trigger worded against this epic's tools

**ADR 0038's narrower reversal trigger is _the first consumer of the overview
aggregate that is not a browser_, and it names this epic's tools as the likely
first one** — because a tool cannot attach a WebSocket to call a function. The
aggregate (`buildMarketOverview`) is computed once in the backend, beside
`currentMarketState`, and delivered as a broadcast-identical `overview` frame on
the market-stream socket. There is no HTTP route for it.

**What that costs you, concretely.** `pnpm invariants` holds
`one-producer-of-the-overview-aggregate`: _"`buildMarketOverview` has at most
one call site in shipped backend code"_. An analytical tool that calls the join
a second time **fails the build by name**. So an investigation tool that wants
breadth, sector means or the movers' cut has two honest options, and the choice
is a design decision rather than a detail:

- **Re-wire the one call site** so the single producer's answer is readable by
  both the gateway and a tool, and keep the invariant true; or
- **take ADR 0038's trigger as fired** and move the aggregate behind a
  request/response shape, at which point `one-producer-of-the-overview-aggregate`
  stops being the right claim (it becomes one producer per request) and
  `computedAt` acquires a per-client meaning the screen's single `COMPUTED` line
  cannot state.

Decide which before writing the tool, and record it — the trigger exists so
this is a decision rather than a discovery.

## Handed here by Epic 5's decomposition — 2026-10-13: `Investigate` is yours, it has a place reserved for it, and §17's tool names are already Epic 5's factor functions

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** These are decisions taken at Epic 5's Gate 1
that constrain this epic, and Epic 5's files are not where this epic reads.

**1. `Investigate` does not ship in Epic 5, in any form — not disabled, not a
tooltip, not a "coming soon" affordance — and it is reserved for you.**
`PRODUCT_SPEC.md` §12 compresses the journey into _the user sees `NVDA — anomaly
91` and selects **Investigate**_, but Investigation is this epic's object and
the agent is Epic 10's. Three reasons it was refused rather than stubbed, each
one this repository's own rule:

- **A natively `disabled` control is not focusable**, so anything
  `aria-describedby` hangs off it is unreachable. This product shipped that
  defect for two tasks — search's unavailable states carried a correct,
  attached, visible sentence that no key press could reach — which is why
  `TextField` renders `aria-disabled` + `readOnly` product-wide.
- It would be **the second sentence in the product pointing at another
  surface's control**, which is a retired-and-still-live reversal trigger.
- `PRODUCT_SPEC.md` §5.5 and invariant 3: **every analytical capability is
  reachable without the AI.** So Epic 5's correct deliverable is the _non-AI
  version of the investigation_ — §11's factors computed deterministically and
  laid out as figures a person reads — and this epic adds orchestration,
  streaming and cancellation **on top of a surface that already draws every
  number.**

**2. When it ships, it belongs on the security page's `Abnormal-move
indicators` region, beside the factors it automates — not on a row of `/`'s
`Unusual activity` list.** A row there has exactly **one** activatable thing,
its ticker (Story 4.6's settled rule), and the roving stops are keyed on symbol
with arrows that clamp rather than wrap. **A second activatable thing in one
roving stop is two answers to _what does Enter do_.**

**3. §17's tool names are Epic 5's factor functions, and you should expect to
find them already written.** `calculate_return_percentile`,
`calculate_volume_ratio`, `get_market_breadth` and `compare_securities` are the
quantities Epic 5 computes for its own surfaces — invariant 1 wants the tool to
exist before the model does, so Epic 5 names its functions for §17 deliberately.
What you add is the **orchestration**, not the arithmetic.

**4. Four things about the score you will be orchestrating, each decided with
its alternatives at Epic 5's Gate 1:**

- **It is absolutely calibrated** against each security's own history, not a
  cross-sectional rank against the day's universe. ~~So **a quiet day produces no
  high scores**, and an investigation triggered by a score cannot be
  manufactured for a demo.~~

  **The struck half is FALSE and was falsified by measurement — amended
  2026-10-29 by Task 5.7.3 at Epic 5's close, on the owner's decision to amend
  the promise rather than the score.** The calibration sentence above the strike
  is unchanged and correct; what does not follow from it is the consequence this
  file drew.

  **The reason is arithmetic rather than empirical: a percentile is uniform on
  its own sample by construction.** So at every instant of every session, calm
  or violent, about 1% of securities sit at their own 99th. Measured over 484
  scored securities per instant: `normal` **219.2**, `elevated` **179.4**,
  `high` **39.3**, `extreme` **7.74**. A quiet day produces `high` about forty
  times and `extreme` about eight times, and **that is the correct answer** to
  the question the score asks — _how unusual is this **for this security**_ —
  rather than a calibration fault. The only thing that would make a quiet day
  quiet in the cross-section is a **cross-sectional reference**, which Epic 5's
  Gate 1 decision 5 refused in terms and which ADR 0046's whole family argument
  rests on not having.

  **So the second half is false too, and it is the half that matters to you: an
  investigation triggered by a score CAN be manufactured for a demo**, on any
  day including a dead one. Plan for that rather than discovering it — if an
  investigation needs a genuinely unusual market to be worth watching, the
  trigger cannot be _the score is high_ alone. `packages/shared/src/composite-score.ts`
  carries the measurement and names this as a product claim routed to the owner;
  `PRODUCT_SPEC.md` §11 carries its own dated amendment of the same prediction
  from 2026-10-22, which this file did not receive for a week.

- **`AnomalyScore` cannot be constructed without its explanation**, and the
  explanation cannot hold a figure that was not produced by a named
  calculation — a type rather than a test. Your findings inherit a structure
  that already carries its provenance.
- **Breadth is a stated clause rather than a weighted factor**, because it is
  identical for every member of a group and so cannot order securities within
  one. If an investigation reasons about breadth it is reasoning about a
  _group_, and `PRODUCT_SPEC.md` §11 carries a dated amendment saying so.
- **An anomaly score's bands are `normal / elevated / high / extreme`** —
  `unusual` was renamed at Epic 5's Gate 1 because it collided with the region
  name `Unusual activity`.

**5. And one collision to avoid before you draw your first finding.** A
**confidence** level (`CONFIRMED / SUPPORTED / POSSIBLE / UNKNOWN`) and an
**anomaly band** are both four-member ordered vocabularies rendered as chips,
and from Epic 8 they will be on one screen. **They must not share a component,
and confidence must never be rendered as four amber fills** — the amber ramp is
anomaly intensity, and a band says _how unusual the behaviour is_ while
confidence says _how well evidenced an explanation is_. A band and a confidence
chip must never sit in one row without their labels.

## Handed here by Story 5.6's close — 2026-10-29: the score's explanation is complete only BESIDE its factors, and a seam is waiting for you with no consumer

**Story 5.6 shipped the composite anomaly score and its explanation**, and two
things about it are this epic's to inherit rather than rediscover.

**1. The ledger is a complete explanation ONLY where the factor bands are.** The
score draws as the first band of `Abnormal-move indicators`, and its explanation
is a **ledger** — the weight, the contribution, and a ≤24-character reason for an
absence — **not** a paragraph. That is deliberate: the factor figures, their
definitions, their counted samples and their tapes are already drawn ~100 px
below, and restating them would be **two homes for one fact**, which ADR 0029
forbids by name and `pnpm invariants` has failed a build over.

**So any surface that draws this score WITHOUT those bands owes its own
account.** An investigation panel showing `61 / 100` beside a ledger reading
`Price 40 → 38` gives a reader a contribution with no figure to check it against.
Either draw the factors too, or write the fuller explanation — but do not assume
the ledger travels.

**2. `Popover` is yours, deferred by name rather than orphaned by accident.**
Story 5.6 deleted `SecurityRow`, which was `Popover`'s only shipped consumer, so
**the component now has none.** It was kept rather than deleted because it is
probably the right primitive for **this epic's dense surfaces**, and its own
docblock argues the case: a popover rather than a tooltip, because its content is
in the accessibility tree and it opens on Enter or Space rather than on hover.

**Why the score did NOT use it, which is the part that matters to you.**
`PRODUCT_SPEC.md` §11 requires every score to **carry** its explanation, not to
be _askable_ for one — and AC 6's nine required elements **cannot be audited by
walking a DOM that does not contain them until a click**. So a popover is right
for a dense table row and wrong for a figure whose explanation is the point.
**That distinction is the test to apply when you reach for it.**

## Handed here by Task 5.7.5 — 2026-10-29, at Epic 5's close: §17's four tool names do NOT exist, here are the six that do, and one of them has no implementation at all

**This section corrects point 3 of _Handed here by Epic 5's decomposition_
above, which is wrong in a way that costs this epic a search rather than a
read.** That point tells you to **expect to find already written**
`calculate_return_percentile`, `calculate_volume_ratio`, `get_market_breadth`
and `compare_securities`. **Verified 2026-10-29 by `grep -rl` over `apps/` and
`packages/`: none of the four exists.** `calculate_return_percentile` matches
exactly two files and **both matches are comments quoting `PRODUCT_SPEC.md`**
(`packages/shared/src/market-calendar.ts:137` and
`packages/shared/src/return-baseline.ts:33`); the other three return **nothing
at all** from any source file. The arithmetic was built — Epic 5 just never
named it for §17.

**The real surface, with each function's module and signature, so this epic can
call rather than hunt.** Verified against the tree on 2026-10-29.

| §17's name                    | What actually ships                                                                                                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `calculate_return_percentile` | `returnPercentileOf(percent: number, baseline: ReturnBaselineDistribution): ReturnPercentile \| undefined` — `apps/backend/src/return-percentile.ts`                                                                                                                                       |
| `calculate_volume_ratio`      | **nothing that produces a rankable ratio** — see below                                                                                                                                                                                                                                     |
| `get_market_breadth`          | `marketBreadth(eligible: EligibleMoves): WireMarketBreadth` — `apps/backend/src/market-breadth.ts`                                                                                                                                                                                         |
| `compare_securities`          | `excessMoveReference(security: Security): ExcessMoveReference` — `packages/shared/src/excess-move.ts` — picks the sector benchmark; the rendered comparison is `relativePerformance(...)` in `apps/frontend/src/market/relative-performance.ts` and is a **frontend** function, not a tool |

And the three the decomposition section did not name, which are the ones an
investigation actually wants:

- **`scoreAnomaly(answers: Readonly<Record<CompositeFactor, FactorAnswer>>): AnomalyOutcome`**
  — `packages/shared/src/composite-score.ts`. **The only mint for a score**, and
  the one place invariant 1 is enforced structurally.
- **`compositeAnomaly(input: CompositeInput): AnomalyOutcome`** —
  `apps/backend/src/market-composite.ts`. The pair in front of the mint:
  `compositeAnswers` translates, `scoreAnomaly` mints. **`CompositeInput` has
  two members for three factors** (`price: PriceFactorInput`,
  `excess: ExcessMoveFactor`) — which is the volume absence arriving in a type.
- **`excessFactorAnswer(factor: ExcessMoveFactor): FactorAnswer`** and
  **`volumeFactorAnswer(): FactorAnswer`** — same module. These map a factor's
  own three arms onto the scorer's vocabulary.

**The one that is not a naming difference at all: `calculate_volume_ratio` has
no implementation producing a rankable ratio for ANY security, and that is
structural rather than unfinished.** `apps/backend/migrations/0015_volume_baselines.sql`
stores a **median and a dispersion**, not a distribution — so there is nothing
to rank a volume figure against anywhere in this product.
**`volumeFactorAnswer()` takes NO PARAMETERS** and returns
`{ state: "no-distribution" }` **unconditionally**. An investigation tool
written on the assumption that it can ask for a security's volume percentile has
nothing to call, and no argument it could pass would change the answer.

**Two consequences for this epic.** A tool named `calculate_volume_ratio` in an
investigation's tool list would be a tool that always refuses — so either do not
publish it, or publish it as an explicit refusal with the reason, which is
invariant 5's _"not enough evidence"_ as a first-class outcome rather than a
failure. And the reversal is written where the absence is: that arm is
**deleted rather than widened** the day a nightly pass stores a distribution of
this quantity, and `volumeFactorAnswer`'s own docblock says the deletion fires
in the same commit as `ANOMALY_BAND_FLOORS`' trigger 1. **Until then, a
composite is at most 2 of 3 factors to a maximum of 75**, and any tool that
reports a score has to carry that maximum rather than imply 100 was reachable.

## Added to this epic's scope — 2026-10-30, by the owner at Epic 5's close: you own storing a volume DISTRIBUTION, because your own tool list needs one

**This is a scope addition rather than a hand-off.** The section above tells you
which six functions exist; this one tells you about a **seventh that does not and
is yours to build**.

**`Volume-anomaly tool` cannot be built on what Epic 5 shipped.** Migration
`0015_volume_baselines.sql` stores a **median and a dispersion**, not a
distribution — so there are **no breakpoints to rank a volume rate against, for
any security, on any store**. `volumeFactorAnswer()` takes **no parameters** and
returns `{ state: "no-distribution" }` unconditionally. The consequences are
larger than one tool:

- **A quarter of the composite's weight is dead** — `price 40 · excess 35 ·
volume 25`, and the volume term never scores.
- **The score's ceiling is 75**, not 100. `PRODUCT_SPEC.md` §9's and §12's own
  example figures (`91`, `84`, `79`) are **above it** and unreachable by any
  security on any day.
- **A three-factor score is structurally unreachable**, so the cohort machinery
  has never separated anything: `{price, excess}` is the sole cohort on every
  machine that exists, 485 of 485 rows.

**What to build.** One nightly-pass story: breakpoints per
`(security, bucket, tape)` rather than a median and a dispersion, keyed as
`0015` already is — **with the tape in the key**, because a tape choice carrying
a reversal trigger can flip and a flip against a session-only key would rewrite
what every stored row means with nothing recording that the meaning changed.

**Two things travel with it and are not optional.**

**The band floors move in the same commit.** `ANOMALY_BAND_FLOORS` is
`32 / 63 / 73`, measured quantiles of a **two-factor, max-75** distribution of
34,318 scores. Its own reversal trigger is _the first score computed over a
factor set this derivation did not measure_ — which is exactly what you are
building. Shipping the distribution without re-deriving the floors leaves three
boundaries describing a scale that no longer exists.

**And the selecting inequality must be re-derived, not re-applied.**
`elevated ≤ 40 < high` was chosen because **a one-factor score caps at 40** and
_less evidence must mean less claim_. That premise stops holding when the third
factor can score. Note what the inequality already rejected: the measured
**p75 = 49**, which would have made every reduced-factor score `normal` for ever.

**The hard part is depth, and it is arithmetic rather than effort.** `NVDA` — the
best case in the universe — has **80 samples** a bucket at **10.65%** relative
standard error against a **5%** target, and **39,924 of 39,928 buckets
(99.990%)** refuse today for too few sessions. **A distribution needs more
samples than a median, not fewer**, so the honest first question is whether a
distribution is drawable at all before it is storable.
[`ANOMALY.md`](../epic-05-anomaly-detection/ANOMALY.md) §3.3 has the figures and
ADR 0045 has the tape rule; read both before scoping this.

**One thing this does NOT reopen.** The `no-distribution` arm is **deleted**
rather than re-purposed when it fires — it is not a refusal and not an absence of
data, and its payload-free shape exists precisely so there is no invented bound
to carry forward.

**Re-owned 2026-12-07 at this epic's own close (Task 7.7.2): nothing above was
ever built, and this section's own heading is wrong as of this date.** No story
in this epic's seven-story decomposition built the nightly pass this section
assigns — Epic 7 is closing without it, and the Scope section above already
says the volume tool "ships as a structural refusal … until a later nightly
pass stores one" with no author named for that pass, which is this document
contradicting itself. The work above is correct and complete as a **spec** for
the nightly pass still to be built; what moves is **who builds it**: **Epic 14**,
re-owned rather than withdrawn (most of the depth question above is arithmetic
this product's own measured buckets cannot clear today, so holding this epic
open for it would stall on unmeasured work) and rather than Epic 9 (no nightly
derived-aggregate pass exists anywhere in that epic's own scope). Both
constraints above — the band floors moving in the same commit, the selecting
inequality re-derived rather than re-applied — are written into
[Epic 14's own `EPIC.md`](../epic-14-performance-scale-validation/EPIC.md) in
words that epic can act on; read this section first for the full depth
arithmetic, which is not repeated there.

## Handed here by Story 6.3's close — 2026-11-03: a THIRD consumer of `ANOMALY_BAND_FLOORS`, beyond the score and the chip

**The two consequences already written above — the dead weight and the
ceiling — are about the SCORE. Story 6.3 added a consumer that reads the
BAND, visually, over the whole universe at once, and it is not covered by
anything above.** `apps/frontend/src/topology/renderer-canvas.ts` draws
every scored equity's `elevated`/`high`/`extreme` band as a ring — thin,
achromatic for `elevated`; thicker, `--anomaly-high`, for `high`; thickest,
`--anomaly-extreme` plus the node's own fill recoloured, for `extreme` —
across up to 485 nodes on one screen. That treatment's own weight ladder
and `extreme`'s fill-recolour decision were both taken against the
**measured, real** distribution the current floors produce (Task 6.3.1,
2026-09-11, 485 scored equities): `normal` 33.4%, `elevated` 41.4%, `high`
21.9%, `extreme` 3.3%.

**When the floors move, that distribution moves with them, and nobody has
checked by how much.** A derivation from 34,318 three-factor scores could
put a materially different share of the universe into `high`/`extreme` than
today's two-factor one does — and `high`/`extreme` are **the only two bands
this screen spends any colour on at all** (STORY.md's own Decision 2:
`elevated` is deliberately achromatic so as not to put colour on ~41% of
the graph). A redistribution that doubled the `extreme` share, for
instance, would put the deep-amber recolour on proportionally more of the
516-node picture than the design work's own "ink over the frame" budget
(`The graph at rest.dc.html` §08, 4.3%) was ever measured against — not
a correctness bug (the ring would still draw the RIGHT band for each
security), but a legibility question nobody has looked at with the new
floors' own real shares.

**What this means for you, concretely: re-take Task 6.3.1's own
measurement — real counts per band, over the real post-redistribution
population — before assuming the topology's ring treatment still reads the
way it was designed to.** If the `high`/`extreme` share has moved
materially, that is a design conversation (STORY.md's own Decision 2 and
its reversal trigger), not a code change this epic owes by itself — but it
is a conversation nobody can have without the number, and this is the one
place that number is written down.

## Handed here by Story 6.1's close — 2026-10-30: the graph model `get_related_securities` and `highlight_graph_nodes` read already exists

`PRODUCT_SPEC.md`'s tool list names `get_related_securities` and
`highlight_graph_nodes` with no further description. Story 6.1 built the
domain data both will read, in `packages/shared`, consumed as built output
exactly as `market-time.ts` is — **two processes read this graph**, and that
is why it lives where it does rather than in `apps/frontend`.

**The real exports, so this epic implements against them rather than against a
guess.** `packages/shared/src/topology.ts`: `buildTopologyGraph(securities:
readonly Security[]): TopologyGraph`, pure and total, filtering on `status ===
"active"` — a `TopologyGraph` is `{ nodes: readonly TopologyNode[]; edges:
readonly TopologyEdge[]; clusters: readonly TopologyCluster[] }`, every array
sorted. A `TopologyNode` carries `symbol`, `label`, `kind`
(`"equity" | "sector_etf" | "index_etf"`) and `cluster` (a `Sector | null`,
`null` for the four market proxies — there is no twelfth pseudo-sector).
`TopologyEdge` carries `from`, `to` and `kind`
(`"sector_membership" | "index_membership"`) and **no `weight`** — see its own
reversal trigger below. `packages/shared/src/topology-layout.ts`:
`buildTopologyLayout(graph: TopologyGraph): TopologyLayout`, closed form, no
simulation, no random seed — a `TopologyLayout` is `{ placements: readonly
TopologyPlacement[]; bounds: {...} }`, a **sorted array, not a `Map`**,
because `JSON.stringify(new Map())` is `{}` and a layout answer that silently
serialises to nothing is exactly the failure a tool response must not have.
Coordinates are **abstract units**, not pixels — `TOPOLOGY_NODE_FOOTPRINT` (16)
is the one figure to know before writing a `highlight_graph_nodes` response
that has to say how close is close.

**`get_related_securities` is answerable today, directly from `TopologyGraph`**
— a node's sector membership, its cluster's other members, and the hub-and-
spoke relationship to `SPY` are all already graph edges; no new computation is
needed, only a tool wrapper that walks `graph.edges` from a given symbol.
**`highlight_graph_nodes` needs `TopologyLayout` too**, because "highlight
these nodes" is meaningless without knowing where they are — read `layout.
placements`, never invent a second coordinate system.

**The model holds no renderer type, and that is mechanical rather than a
convention** — `pnpm invariants`' `no-renderer-type-in-the-graph-model` walks
this package's own import closure and refuses `sigma`, `graphology`, a canvas
or DOM type, a colour literal or a `var(--token)` read, with a `pnpm break`
behind it. **Its reversal trigger is this epic arriving**: _"the first
consumer of the graph model that is not a browser."_ When you write the first
server-side import of `topology.ts`, ~~re-read that invariant's corpus-walk and
confirm it still reaches your new file~~ — the check is what makes this
decision true, and a stated invariant nothing checks quietly stops being true.

**Amended 2026-11-26 by Task 7.4.1: the struck instruction rests on a
misreading of that check's own scope, and it would have produced a false
all-clear.** `no-renderer-type-in-the-graph-model`'s corpus is its own `CORPUS`
constant in `scripts/check-invariants.mjs` — `packages/shared/src` and that
module's import **closure** — so it **cannot** reach a file under
`apps/backend/src`, and "confirm it still reaches your new file" has no
affirmative answer to find. Confirmed by reading that constant rather than
inferred from the claim. What the backend's first server-side reader needed was
a **new** check, which Task 7.4.1 wrote:
**`the-server-places-a-node-only-through-the-shared-layout`** — no file under
`apps/backend/src` names a topology layout constant
(`TOPOLOGY_RING_RADIUS_X`/`_Y`, `TOPOLOGY_NODE_FOOTPRINT`,
`TOPOLOGY_CLUSTER_DENSITY`, `TOPOLOGY_GOLDEN_ANGLE`) or rolls its own
trigonometry, so the server's one answer about where a node is comes from
`buildTopologyLayout`. Two `pnpm break` entries behind it, one per clause,
because a constant respelled locally and a bearing re-derived from scratch are
written by different authors. The sentence above is otherwise unchanged and its
reasoning is why the repair happened at all.

**No edge carries a strength today, by design.** `TopologyEdge` has no
`weight` field, because a membership is not a measurement — if
`highlight_graph_nodes` or `set_graph_encoding` wants to rank or weight a
relationship, that is Story 6.5's correlation edges arriving
(`PRODUCT_SPEC.md` §10's _"strong historical return correlation"_), not
something to approximate from today's model.

[ADR 0048](../../docs/adr/0048-the-topology-renderer-chosen-by-measurement-where-the-graph-model-lives-and-why-the-layout-is-closed-form.md)'s
Decision 2 is the full account and its own reversal trigger; `TOPOLOGY.md` is
where this epic's own subject-document chain continues.

## Amended 2026-11-12 by Task 6.9.1, at Epic 6's own close — the hand-off above is stale on exactly the point it called out as a future arrival, and one more fact is owed that was never yours to read

**"No edge carries a strength today, by design" is now false, and the hand-off
above named the condition under which it would become so.** Story 6.5 shipped
`return_correlation` edges, and `packages/shared/src/topology.ts`'s own
`TopologyEdge` is now a union:

```ts
export type TopologyEdge = TopologyMembershipEdge | TopologyCorrelationEdge;
```

`TopologyMembershipEdge` carries no weight, exactly as before — a membership
still has no strength. `TopologyCorrelationEdge` carries a **required**
`weight: number` (a signed Pearson `r`, Fisher-z significance-tested before
being retained) — required rather than optional, because a correlation edge
that exists at all is one this product has already decided is worth drawing,
and an optional field would let a caller forget to ask the question rather
than being handed an answer. **So `highlight_graph_nodes` or
`set_graph_encoding` reading an edge's own `kind` field can now tell a
membership from a measurement, and only the second carries a `weight` to
rank or threshold by** — read `kind` first, never assume every edge in
`graph.edges` is one shape.

**One thing this epic's own model still does NOT carry, and it is not an
oversight**: a node's current anomaly band. `TopologyAnomalyTreatment`
(`AnomalyBand | "unscored"`) lives in `apps/frontend/src/topology/renderer.ts`
and nowhere in `packages/shared` — it is **live application state**, pushed
to a running browser on the overview aggregate's own `anomalyBands` wire
section (Story 6.3), re-partitioned on every batch (Story 6.7's `setBands`),
never a property `buildTopologyGraph` or `buildTopologyLayout` computes or
returns. **If `set_graph_encoding` or `highlight_graph_nodes` needs to act
on a security's current band, that is a read of the same composite-score
source the frontend already reads — `session_composite_scores` via the
overview aggregate, or its own backend route — never an addition to the
graph model.** Treating the model as if it already carried this would be
inventing a second, server-side copy of a fact the frontend owns live, and
the two would disagree the moment a batch landed between the two reads.

**A further fact, new since the original hand-off, and purely positional**:
a reader's own sector/band filter (Story 6.8) lives in the URL and in
component state, never in the shared model either — `packages/shared`'s own
graph and layout are, and stay, a function of the curated universe alone
(`ADR 0048`'s Decision 3, now also **filter-blind**, per this same task's own
amendment to that ADR). An agent acting on "what the reader currently sees"
would need the address bar's own query string, not anything this epic's
model can answer by itself.

## Amended 2026-11-25 at Story 7.4's Gate 1 — line 599's own instruction rests on a misreading, and the check it describes does not exist yet

**The instruction above — "confirm it still reaches your new file" — is
wrong about what `no-renderer-type-in-the-graph-model` checks.** Its own
corpus is `CORPUS = "packages/shared/src"` (`scripts/check-invariants.mjs`),
which walks that package's own import closure. A server-side file importing
`topology.ts` from `apps/backend/src/` is **outside that corpus by
construction** — the check was never going to see it, reach it, or fail on
it, whatever the new file does. Following the instruction literally produces
a confident "confirmed" against something that was never true, which is
exactly this file's own standing rule about a claim reading identically
whether the mechanism is there or not.

The invariant itself is unchanged and still correct — it protects the
**model** from naming a renderer, which matters more now that a server
consumer exists, not less. What does not exist, and what Story 7.4's Task
7.4.1 is building, is a **different** check: that the server's own answer
about where a node is comes from `buildTopologyLayout` and nowhere else — a
corpus clause over `apps/backend/src/**` refusing any arithmetic on a
topology layout constant outside a call to the shared builder. That is the
check this epic's own no-coordinates design (§ "Handed here by Story 6.1's
close") actually needs, and it did not exist until this story wrote it.
