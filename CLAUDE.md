# CLAUDE.md

Guidance for Claude Code working in this repository.

This file holds **rules, traps and pointers** — things that are true across
sessions and expensive to rediscover. It deliberately does **not** hold
measurements, task histories or figures: those live in `docs/adr/`, in the
subject documents listed under _Where the record lives_, and in the task files
under `planning/`. If you want a number, take it; do not cite one from here.

## What MarketPulse is

An AI-assisted situational-awareness tool for US equities. It detects statistically unusual market behaviour and lets a human or an AI agent investigate it against primary-source evidence. [`planning/PRODUCT_SPEC.md`](planning/PRODUCT_SPEC.md) is the authoritative product definition — read the relevant section before implementing a feature. Each `planning/epic-NN-*/EPIC.md` states that epic's goal, scope, exit criteria and the spec sections behind it; read the current epic's file before starting work on it.

It is explicitly **not** a trading system. It never predicts prices, recommends trades, or produces target prices.

## Non-negotiable architectural invariants

These are the load-bearing decisions. They are cheap to honour up front and very expensive to retrofit — treat a change to any of them as a design discussion, not an implementation detail.

**1. The LLM never calculates.** Every number a user sees comes from deterministic code (an analytical tool or service). The model chooses _what_ to investigate and explains results; it must not produce figures from its own reasoning. If a feature needs a number the tool layer can't produce, add the tool — don't let the model estimate it.

**2. The AI manipulates typed application state, never markup or code.** Agent-driven UI changes are schema-validated `WorkspaceCommand` objects (`focusSymbols`, `openPriceChart`, `compareSymbols`, `setTimeWindow`, `pinEvidence`, …) executed against trusted, pre-existing components. No LLM-generated HTML, JSX, or executable frontend code, ever. Validate → permission-check → execute → record in investigation history.

**3. The product works with the AI switched off.** Every analytical capability must be reachable through direct user interaction. AI accelerates investigation; it is never the only path to a feature.

**4. Temporal isolation is enforced in the data/tool layer, not the prompt.** In replay mode, no component may read data timestamped after the replay clock. This constraint belongs in the data-access and tool implementations so future-information leakage is structurally impossible — never rely on instructing the model to behave. Design data access with this in mind from the first query, even before replay exists.

**Qualified 2026-10-12 (Task 4.9.10), and the invariant's own wording above is
unchanged.** _Structurally impossible_ is the right bar and it is not met yet
in one named place: **an aggregate over the tracked universe**. Nothing in a
bar's own timestamp is the problem — the problem is **membership**.
`currentMarketState` filters on `status = 'active'`, against the universe as it
stands **now**, and the store records **no point-in-time membership**. So a
replayed breadth count, sector mean or anomaly score would compute over
**today's** roster of securities while claiming to describe a past session:
present information reaching a replayed past, in the one place this invariant
promises it cannot. `UNIVERSE.md` §12.2 already states the rule it breaks — a
computation over the market we track _now_ filters, a read of something we
_stored_ does not, and a replayed aggregate is the second behaving like the
first.

**Discharged in part on 2026-10-13 by Task 5.1.5, and the part that is NOT
discharged is the part that matters.** `security_memberships` exists —
`0012_security_memberships.sql`, append-only, one row per transition, with
`effective_from` carrying the curated file's own date and **no default on that
column**, which is the leak `0002`'s decision 3 forbids. `pnpm universe` writes
it inside the transaction it already runs, by a **state diff against the
history** rather than from the transitions a run performed: the obvious
implementation — write what this run changed — would have shipped an **empty
table**, because a run over an unchanged universe changes nothing and none of the
516 existing securities would ever have got an opening interval. Measured on a
populated store: the first run after the migration wrote **518 rows**, the second
wrote **nothing**.

**What is still true is the sentence below about history.** The table begins at
**2026-10-12** and says nothing whatever about any session before it, so a replay
of an earlier date must **refuse** rather than fall back to today's roster —
written into Epic 13's `EPIC.md` in words that epic can act on, along with two
constraints it inherits: the read takes the replay clock **explicitly**, because
the column is deliberately not `observed_at` and a generic temporal plugin will
not cover this table; and the index it will want is deliberately absent, with its
condition stated.

**The bound is known, named and owned by Epic 13**, whose `EPIC.md` carries it
in words that epic can act on. The condition is **the first replayed aggregate
this product renders**. Two things make it worth a line here rather than only
there. **This is the second epic to find it by walking into it** — Story 4.2
recorded it as a consequence of ADR 0038 and said it was written down in
`docs/GAPS.md`, where it was not, which Task 4.9.4 discovered by going to use
it. And **the data to answer _which securities were tracked on that date_ does
not exist and cannot be reconstructed**: it can only be written from the day
somebody starts writing it, so the cost of deferring is not effort, it is
**history that is never recoverable**. The join's purity means the repair has
somewhere to land — `symbols` and `closesAsOf` are arguments — and what it
needs is a row.

**5. Confidence and provenance are part of the domain model, not prose.** Findings carry an explicit confidence level — `CONFIRMED` / `SUPPORTED` / `POSSIBLE` / `UNKNOWN`. Evidence records source, event timestamp, retrieval timestamp, calculation method, and a raw-data reference. "Not enough evidence to explain this move" is a correct, first-class outcome, not a failure.

**6. Market-data provenance is displayed, never implied.** The UI must label the feed and must not suggest coverage the plan does not have. (The free Alpaca plan is asymmetric: stored historical bars are consolidated SIP, the live stream is IEX only — so the honest label differs between the two, and Epic 3's live feed must not inherit Epic 2's word.)

**7. Provider abstractions at the edges.** Market data sits behind a provider interface; the LLM sits behind an `AgentProvider` interface (`runInvestigation` / `streamEvents` / `cancel`). No vendor SDK types leak into the domain model.

## Domain model

The core objects, in dependency order — `Investigation` → `Step` → `Finding` → `Evidence`. An **Investigation is a persisted, first-class, long-running object**, not a chat session: it outlives any single AI response and has explicit status (`running` / `awaiting user` / `completed` / `failed` / `cancelled`). Steps have observable status so the UI shows real progress rather than a generic spinner.

The frontend renders investigation state from an ordered stream of typed backend events (`STEP_STARTED`, `TOOL_CALL_COMPLETED`, `FINDING_CREATED`, `WORKSPACE_COMMAND`, `INVESTIGATION_COMPLETED`, …) — never by parsing unstructured model text. This is what makes streaming, cancellation, retries, replay and testing tractable.

Anomaly detection is deterministic and deliberately interpretable: price percentile, volume ratio, relative move vs. sector and market, and breadth, normalised into a 0–100 score. **Every score must carry its explanation.** The score measures "how unusual is this?" — never risk or opportunity.

## Current state

**Epic 1 (Application Foundation): complete, 13 stories.** A pnpm workspace with
three packages plus a browser-test package, a Fastify backend and a React/Vite
frontend that both run, build, deploy and are verified in CI, logging with a
correlation id, an error contract, configuration, testing at six levels, a CI
pipeline, and both halves deployed to Azure.

**Epic 3 (Live Market Data): complete, 11 stories, closed 2026-09-25.** The
product is live: one socket upstream carries 518 securities (**516 since
2026-10-12** — Task 2.3.9 untracked `PSKY` and `WBD`), the table and the
charts move on their own, the session is written down, the chrome says whether
the feed is arriving, and a **person** has watched all of it working against
the real IEX socket during a real session. Eight ADRs — 0030–0037 — and seven
subject documents, of which [`LIVE-DATA.md`](planning/epic-03-live-market-data/story-01-live-data-decisions-and-the-streaming-spike/LIVE-DATA.md)
is the maintained account and **wins** where a task file disagrees. What ships
open is in that epic's own close: eight performance figures needing a live
session, the 390 question from a real phone, and a screen-reader pass.

**Epic 2 (Security Universe & Historical Data): complete, 14 stories, closed
2026-09-15.** A managed PostgreSQL instance, a
migration mechanism, a curated universe of 518 securities (**516 since
2026-10-12**), a trading calendar and
market-time module, a provider seam, a real Alpaca client, a bar store of roughly
48 million minute bars with a ledger and nightly backfill, the market-data wire
(2.9), the frontend's state and fetch layer (2.10), search and selection (2.11),
the price chart (2.12), the volume chart with time-window selection (2.13), and
the provenance surface, the partial states and the close (2.14).

**The universe is 516 securities — 501 equities, the eleven sector SPDRs and
the four market proxies — since 2026-10-12.** Task 2.3.9 ran `pnpm universe:check`
against the vendor, the first whole-list re-check since the file was written on
2026-09-08, and `PSKY` and `WBD` came back unknown to the vendor entirely; they
are `untracked` rather than deleted, so their rows and their stored bars survive
and nothing computed over the market we track **now** counts them. `KHC`'s
listing venue was corrected to `NYSE` in the same change. **The two stores
disagree about the row count and both are right**: CI builds its store into an
empty database, so the two symbols are never inserted there and `/securities`
serves **516**; the deployed store already held them, so it serves **518 rows of
which 516 are active**. Every `518` and `503` surviving below this line is a
dated measurement left standing on purpose — take the count from
`UNIVERSE.md` §17, which is printed from the file.

**Epic 4 (Market Overview): complete, nine stories, closed 2026-10-13.** The
landing page is the product's front door rather than a placeholder: **seven
named regions, four of them holding live figures** (**five since 2026-10-17** —
Story 5.4 filled `Unusual activity`, and ~~only **two** are now `reserved`~~ —
**false since 2026-12-02: Story 7.6 filled `Current investigations`, and NONE
is `reserved`. All seven hold content, and `Region`'s own `reserved` hatch —
keyed on `children === undefined` — has no call site left on any route;
`/securities` still defers three regions, through a different component**)
computed by **one join** over
the whole tracked universe, and **twenty-four destinations** a reader can leave
from. Two ADRs — **0040** (what _current_ means: the five-minute observation
window and one shared eligibility pass) and **0041** (a ranked surface re-orders
under live data, and what an order owes the reader holding it) — plus
[`MARKET-OVERVIEW.md`](planning/epic-04-market-overview/MARKET-OVERVIEW.md), the
subject document, which is where to start on this screen.

**Its exit criterion is met with one stated limit, and the limit is the useful
part.** A person watched the deployed product during the 2026-10-12 session and
reported that everything looked good — and **four of those surfaces had never
been seen working by any machine or any person**, because CI's store has zero
bars and the aggregate is `928 B` of `unknown` for ever. What that sitting
returned is an **impression of coherence**, not a verification of any figure:
**the one check that can catch a quietly wrong aggregate — ten tickers against
any public market screen, fifteen seconds — was not taken.** `docs/GAPS.md`
carries it with an owner and a condition.

**And one rehearsal row is a dated WAIVER rather than a watch** — the 390
question from a real phone, Story 4.7's AC 5b, owned by **Epic 5**. The close's
own gate refused the close until that waiver was made explicit, which is the
first thing that gate has ever caught; a waived row carries a date, a reason and
an `Owner:`, **a waiver with no owner fails the build**, and every
`pnpm invariants` run prints the waiver until somebody clears it.

**Epic 6 (Market Topology): complete, nine stories, closed 2026-11-13.**
Story 6.1 decided and built the market-as-a-graph
model (`packages/shared`, 516 nodes, 512 edges, a closed-form deterministic
layout) and measured two real renderer candidates against each other —
Sigma.js/WebGL, which `PRODUCT_SPEC.md` §27 had named, and a hand-rolled
Canvas2D module, zero dependencies. **The library lost**, on 334× the gzipped
cost for a frame rate indistinguishable from the one that shipped, and §27
carries a dated amendment recording that its own measurement clause overruled
its stated intent. ~~The whole graph draws correctly in Storybook, reviewed by
nobody but the people who built it — **nothing is on any route**~~ — **false
since 2026-11-01: Story 6.2 shipped.** [ADR 0048](docs/adr/0048-the-topology-renderer-chosen-by-measurement-where-the-graph-model-lives-and-why-the-layout-is-closed-form.md)
and [`TOPOLOGY.md`](planning/epic-06-market-topology/TOPOLOGY.md) are where
this epic's record starts.

**And since 2026-11-01 `/`'s second region is the real graph, which is the
largest visible change to this screen since it stopped being a placeholder.**
`Market topology` draws 516 securities clustered by sector around their
benchmark ETFs, with the broad market at the centre — full width of the
primary column, sector performance and movers dropped into a 2-up row
beneath it in that same column, `Market breadth` moved to the right column
(a design-system reconciliation, `PRODUCT_SPEC.md` §9's own dated
amendment). **The ring is elliptical, re-derived rather than taken from the
design canvas's stale figures**: `TOPOLOGY_RING_RADIUS_X = 800,
TOPOLOGY_RING_RADIUS_Y = 340` with arc-length-proportional wedge allocation
— the canvas's own circular-to-elliptical recommendation would have
produced a **−53.2-unit** cluster overlap, measured and rejected. A sector
label no longer collides with a neighbouring cluster: the renderer draws no
label at all below a derived fit-scale threshold
(`TOPOLOGY_SECTOR_LABEL_MIN_SCALE = 0.38`), closing a defect two earlier
tasks had found and left open. **Pan and zoom are clamped and reversible** —
`ctrl`/`⌘` + wheel zooms, drag pans, a plain wheel scrolls the page, and a
`Reset view` control is the way back with no reload — and **the region owns
its own failure for real**: a failed universe request shows a sentence, a
`Try again` where retrying is worth offering, and a correlation id, because
this is the one region on `/` whose entire subject is the tracked universe
itself.

**And it is the first region on this screen a gated machine can actually
verify.** Every other region on `/` needs stored bars to hold a figure, and
CI's store has 516 securities and zero bars; the topology needs only the
universe request, which succeeds everywhere. `overview-degraded-grid.spec.ts`
grew a second axis for it (17 states × 4 widths × 9 surfaces now), and
`overview-market-topology.spec.ts` fetches `GET /securities` independently
and recomputes the real graph over it, checking the canvas's dimensions,
its drawn sector count and the absence of its refusal sentence against that
independent answer. The route's cold load was re-measured for real and is
not in breach: **0 of 10 loads over 50ms**, worst rAF gap **18.6–18.7ms**
against a 24.7/34.7ms baseline taken before this story landed.
`MARKET-OVERVIEW.md` §1.1, §1.4 and §9 and `TOPOLOGY.md` carry the fuller
account; what remains Storybook-only or unbuilt is everything the next four
stories still own — ~~node size~~ and live updates. ~~correlation edges~~
shipped 2026-11-07, Story 6.5. ~~node size~~ refused rather than shipped,
2026-11-09, Story 6.6 — a decision rather than an omission, with its own
reversal trigger.

**And since 2026-11-03 the graph's nodes carry what the market is doing,
not only how it is organised — Story 6.3, the half of this epic's exit
criterion that reads _unusual securities are visually obvious_.** Each of
the 501 equities draws one of five treatments: `normal` (unchanged — the
node Story 6.2 shipped), `unscored` (hollow, an achromatic outline — "we
don't know", never calm), or `elevated`/`high`/`extreme` as a ring growing
in weight in the node's own reserved 4px annulus, with `extreme` the only
band that also recolours the body. `elevated` spends no hue at all (Gate
1's own decision — the ring survives in greyscale on weight alone, and
colouring ~41% of the graph amber would read as an alarm); `high`/`extreme`
read `--anomaly-high`/`--anomaly-extreme`, the same ramp `AnomalyBadge`
spends, now with a SECOND, documented reader
(`a-var-read-resolves-to-a-declared-token`'s sibling check,
`amber-appears-once-in-the-rail`, was widened rather than relaxed to admit
it). The fifteen landmark nodes — the eleven sector SPDRs, the four
proxies, the hub — are excluded from the encoding entirely, confirmed
unchanged across every live batch. The accessible sentence states the
band vocabulary and a `high`/`extreme` count (never `elevated`'s own,
never a raw score), and a static legend — `normal · elevated · high ·
extreme` — sits beside `Reset view` at three of the four widths this
product tests; at 390 it measurably does not fit beside the title and is
hidden there, the shortfall and its condition recorded rather than
silently dropped.

**Watched working against a real backend, not only Storybook** — this
developer's own running copy, with real stored composite scores (Task
6.3.1's own measured session: 485 scored equities, `normal` 33.4%,
`elevated` 41.4%, `high` 21.9%, `extreme` 3.3%, one instant on one local
store rather than a distribution, `docs/GAPS.md` carries the re-measure).
A live band update redraws the canvas without re-mounting it — a reader's
pan survived a 28-second hold through a background re-render — reached
through `MarketTopologyHandle.setBands`, an imperative call rather than a
re-passed prop, which is what keeps the declined `React.memo` boundary
(Story 6.2's own decision) closed by construction rather than reopened:
this region still takes no prop that changes at feed cadence. **What no
gated machine will ever see**: CI's store has zero bars and no provider,
so composite generation never runs there and every equity draws `unscored`
for ever — a `high` ring, an `extreme` ring and the recoloured fill are
structurally unreachable on CI, the only machine that has drawn any of
them is the one developer's store above. `TOPOLOGY.md` §4 carries the
fuller account, including a real, substantive test-suite fix this story's
own change required: `overview-degraded-grid.spec.ts`'s Task 6.2.4-era
claim that the topology never varies with the overview aggregate went
false the moment the sentence started reading live data, and was corrected
to the real, current boundary rather than the feature being held back to
avoid disturbing an outdated check.

**And since 2026-11-06 every node is something a reader can interrogate and
leave from, by pointer and by keyboard — Story 6.4, which makes the graph
the twenty-fifth-plus destination on this screen rather than a picture.**
Point at a node and a plate reads its ticker, name, sector and band in the
same vocabulary `Unusual activity`'s own row uses (one shared builder, and
for the band one shared TypeScript type, so a second spelling is a compile
error rather than a review finding). Click to select it: a dark ground
disc persists under the node (survives the pointer leaving, survives a
pan), and the plate's ticker becomes the one real, render-resolved anchor
on this surface — `one-home-for-imperative-navigation` is unchanged, with
zero `navigate()` calls anywhere in the topology's own files, because the
anchor's `href` is derived from the selection rather than moved
imperatively. Click the anchor (or press Enter once Tab has reached it)
and the security's own page opens; click empty canvas, or press Escape,
and the selection clears. **The keyboard model is a tree walk, Gate-1
approved and measured rather than defaulted**: `Down` enters a cluster
from its sector ETF, `Up` exits the opposite way, `Left`/`Right` move among
siblings — clamped within a cluster, keyed on ticker never on an index or
on the band (which updates at feed cadence and must never move a reader's
position under their stationary hands) — and wrapped around the eleven-
sector ring, which is drawn as a closed ellipse. A visible focus ring sits
outside the 16-unit footprint Story 6.3's own annulus reserved, measured
by difference (snapshot the canvas, change one thing, read the pixels that
moved) rather than argued: **9.7 → 12.1 CSS px at every width**, clearing
Story 6.3's own `high` ring by **≈5 px** on three of the four widths this
product tests, with the fourth left as an honest, unexplained absence
rather than a guessed pass.

**A screen-reader user gets the identical path, not a degraded one** — the
first region on this screen to announce on purpose rather than stay
deliberately silent. A second, persistent, visually-hidden `role="status"`
paragraph speaks one sentence on a real selection change (never on hover,
never on a live band update re-reporting the same selection, which would
otherwise speak at a listener 6.8–16.1 times a minute), separate from the
graph's own static structural sentence so the two writers never collide.
**What no person has verified is the one thing that matters most**: no
one with a real screen reader has heard any of this, which `docs/GAPS.md`
carries as its eleventh screen-reader-listening entry, with an owner and a
concrete method, before Epic 11 hands this surface to an agent.

**One real accessibility defect was found and fixed while building this,
the kind every later story in this repository is asked to look for rather
than assume away.** `Region`'s existing dropped-focus backstop does not
fire for this surface, because the selected anchor's removal is driven by
the topology's own component state rather than by `Region` re-rendering —
an ordinary mouse movement across a different node could silently drop a
keyboard reader to `<body>`. Repaired with a narrow recovery path back to
the canvas (continuity with where `Escape` already returns a reader,
rather than one level out to `Region`'s own section), independently
reproduced by a second developer before merge: `document.activeElement`
read `BODY` with the fix removed, `CANVAS` with it restored. A narrower,
pre-existing asymmetry in that same recovery guard was found on the same
review and left as a named, owned `docs/GAPS.md` entry rather than risk an
unreviewed late change to a focus-management effect.

**And since 2026-11-07 the graph's edges are no longer only curated
memberships — some of them are measurements.** `/`'s topology draws a
dashed line between any two of the 501 active equities whose 5-minute
returns moved together strongly enough over the last 60 trading sessions,
computed nightly (ADR 0049) and significance-tested per pair via a
Fisher-z interval rather than a chosen threshold — Story 6.5, which makes
`return_correlation` the first edge kind in this product whose strength
**is** a measurement, the reversal trigger `packages/shared/src/topology.ts`'s
own docblock had pre-committed to since Story 6.1, firing exactly as
worded. `buildTopologyGraph` itself is unchanged; the measured set merges
in through a separate pure function, `withCorrelationEdges`, so the
builder stays a function of the curated universe alone.

**Measured before it shipped, not estimated**: the pairwise phase rides
the existing nightly pass's own per-security read (no second pass over
`market_bars`), costing +21.81 s and +426.1 MB on a laptop — 21–43× over
the shaping's own estimate — and, on the real deployed `baselines` job
that ran it for the first time on 2026-11-07, the added cost sat **below
that job's own run-to-run spread** (1,351 s against a 1,195–1,536 s prior
range, 25% of its 5,400 s budget). `N` — how many correlations each node
keeps — settled at **5** after a real frame-rate re-take at the shipped
edge count (rAF-gap p50 unchanged) and a new edge-attribution probe arm
that found zero misattributed endpoints in the one genuinely crowded
cluster this product has drawn.

**A real rendering defect was found and fixed before anyone saw it**: the
renderer's existing short-edge clearance rule — correct for long membership
spokes — was silently dropping up to 35% of retained correlation edges at
390px, because the shortest segments in the whole layout are exactly the
same-sector pairs this layer draws most of. A clamp scoped to the
correlation batch alone brought that to zero at every width. **A second
visual-quality issue was found and fixed at this story's own close**: below
the same fit-scale threshold that already suppresses sector labels (1024/
768/390px), the correlation mesh was making the screen look worse than it
did before this story shipped — unlabelled clusters, now also obscured by
unreadable density. The correlation layer is suppressed below that same
threshold; at 1440px it is unchanged.

**What is measured and reported rather than acted on: four in five of the
drawn edges join two securities already in the same visible cluster**
(82.4% on the one developer store measured first, 83.6% on the deployed
store's own first scored session) — real, not near-100%, so the layer does
add cross-cluster information a reader could not previously see, but the
majority of it restates a grouping the membership edges already draw.
Deliberately left for the Product Owner rather than decided by any task —
Story 6.6, which owns edge strength as a **visible** property, is where
this is next on the table, alongside ADR 0048's own Decision-3 reversal
trigger (a measured-strength edge kind existing) firing with its layout
half still unanswered.

**What no gated machine will ever see, and what no person has yet
checked**: CI has zero bars and no provider, so the correlation route
answers an honest, permanent absence there, for ever — the only machine
that can draw one of these edges is a real deployment or a developer's
own populated store. The deployed store has been serving 1,853 real edges
to every visitor since 2026-11-07T00:26Z, and nobody has sat down and
looked at them, nor checked a single coefficient against an outside
source — both named in `docs/GAPS.md` with an owner (Story 6.9, which is
where Epic 6's own rehearsal sitting lives, the way `LIVE-REHEARSAL.md`
is Epic 3's).

**And since 2026-11-10 a correlation edge's own measured strength reaches
the picture, and §10's five node encodings are each closed by a named
story.** A stronger relationship now draws as a visibly heavier dashed
line than a weaker one — three quantised stroke widths, derived from the
real retained generation's own tertiles (|r| 0.4139 and 0.5496), floored
at the stroke every edge already drew at so nothing fades below what
shipped. **Node size is refused, explicitly, with a reversal trigger**:
every candidate quantity either omits securities or actively inverts the
hierarchy it would claim to show (`iex` volume runs inversely with
liquidity), and a node has exactly one radius — it cannot say "we don't
know" the way the anomaly ring's hollow state can. Six shaping roles
converged on that recommendation independently. §10's `shape/icon`
encoding (the circle/square/diamond ladder) turns out to have shipped
with Story 6.2 and never been recorded as answering that spec item until
now; ~~`intensity` (current price movement) is undecided and handed to
Story 6.7 by name, whose own subject — live movement — is the natural
owner.~~ — **settled 2026-11-10 at Story 6.7's own Gate 1: the signed
direction alone, in the plate, for a selected node — never node ink, the
same reasoning that refused `size`.** `PRODUCT_SPEC.md` §10's fifth and
last node encoding is now closed by a named story. **ADR 0048's Decision-3
trigger, which fired at Story 6.5's close
and sat half-evaluated, is now fully discharged**: the layout stays
closed-form and weight-blind, for reasons that are not "determinism" (a
weight-keyed offset would be deterministic too) but the server/browser
coordinate agreement Epic 7's tools need and a measured zero spatial
budget at 390. Two pre-existing defects were found and fixed along the
way, independent of anything this story decided: a docblock claiming a
1.25 px focus-ring clearance where the renderer's own code produces
0.00 px, and the eleven sector ETFs drawing as unlabelled squares at
three of the four widths this product tests. What no gated machine will
ever see: the stroke encoding, for the same reason no gated machine has
ever seen a correlation edge at all.

**And since 2026-11-10 the graph moves on its own, and `PRODUCT_SPEC.md`
§28's 60 FPS target has a real figure against it for the first time —
Story 6.7.** `/`'s subscription widened to the full 516-security tracked
universe (Task 6.7.1, against the unanimous recommendation of five
independent shaping reports, taken with the real cost named rather than
assumed); a graph-level mark decays on each burst, keyed on the
aggregate's own observation instant rather than a per-node signal (Task
6.7.2, because ~340 nodes marking in the same instant once a minute would
read as the graph flashing); and the readout plate carries a selected
node's own staleness instant and move direction, with no threshold and no
status word (Task 6.7.3). **The missing measurement infrastructure this
file has named twice without closing (`TOPOLOGY.md` §4, Stories 6.3 and
6.6) now exists**: `scripts/topology-instrument.mjs` gained a route-level
`--live` arm driving the real `/` route, continuous pan and zoom running
concurrently with real burst arrivals, rather than the Storybook-only
fixed path every earlier figure in this epic was taken against.
**The figure: 16.7 ms median frame time — the 60 FPS line exactly — on
every arm of every run, both the software-rendered regression floor
(perfectly clean across two full runs) and a real Apple M3 GPU** (clean
on the great majority of frames across three independent runs, with a
small number of isolated, non-reproducible single-frame anomalies that
moved between different arms and populations each run and never recurred
in the same place twice — recorded honestly in `docs/GAPS.md`, alongside
this specific development machine's own measured real contention, rather
than smoothed into a clean pass). **A new permanent e2e spec proves a
burst is absorbed** — zero frames over the 50 ms ceiling across 3
consecutive bursts, at both the real subscribed population and a smaller
furnished comparison arm — and it is the one live-topology feature a
gated machine can actually exercise despite CI's permanent zero-bar
store, because it is driven by the socket rather than by stored data, a
genuine exception to this epic's own recurring limitation
(`docs/GAPS.md` carries the contrast). Two mechanical guards close the
story's remaining acceptance criteria: the arrival-mark invariant widened
to see the renderer's own call site, and a new invariant refusing any
read of an arrival key or a bar's own instant inside the layout-to-screen
transform — `pnpm invariants` now holds **84**. `TOPOLOGY.md` §7 carries
the fuller account.

**And since 2026-11-11 a reader can narrow the graph by sector and by band,
and the topology is honest in every state where the data is thin — Story
6.8.** A `Sector` control and a `Band` control sit in the region's own
chrome, each a disclosure of destinations rather than a second home for
imperative navigation (`<Link>`s resolved at render, never
`setSearchParams` in a handler); `?sector=<slug>` and `?band=high,extreme`
make a narrowed picture shareable and reloadable. **Filtering is a draw-time
mask, never a second layout**: `buildTopologyLayout` keeps running over the
whole 516-node universe on every call, held by a new invariant
(`the-topology-layout-is-built-from-the-whole-universe`, two breaks,
because its call-site clause and its narrowing clause catch different
authors) — a filtered sector draws small inside the unchanged full frame,
with the reader's own pan, zoom and selection surviving every press.
Excluded equities draw no ink and are not hit-testable or walkable; the
fifteen landmarks are never excluded, and one whose own sector is filtered
out draws a new, de-emphasized treatment, structurally unconfusable with
the existing hollow `unscored` state.

**Sector is curated, a band is a live measurement, and every decision
about the second axis falls out of that one difference.** A band filter's
criterion changes at reader cadence; the DATA it is applied against — each
node's current band — changes at feed cadence, up to sixteen times a
minute, so `setFilter` and `setBands` share one re-partition and
`MarketTopology` takes no new prop that moves on a live batch — the
declined `React.memo` boundary's own reversal trigger, evaluated a fourth
time, stays unfired. A live band update never drops a reader's own
selection and never re-speaks the announcement region; only a reader-driven
press does either. **Where nothing has been scored — CI's and every fresh
store's permanent state — a band filter refuses with a stated reason**
rather than silently drawing an empty market, which would be a fully-formed
claim about zero scored securities on the one state every gated machine is
permanently in. A new invariant, `the-topology-walk-reads-no-band`, holds
the keyboard walk's membership independent of anything that changes at
feed cadence; `pnpm invariants` now holds **86**.

**The degraded set is produced through the real socket, decoder and store,
not furnished, with one state named unproducible.** A new sibling e2e spec
asserts nine states as distinct or, for three of them (no bars, no
provider, the aggregate carrying nothing), as one **declared collision
class** — the real differentiators (the connection word, the provider
line) live in the status bar and the source note, which `pnpm invariants`
already gives one home each, so this region does not restate them. Two
real, previously-undiscovered defects were found and fixed along the way:
the correlation-edge accessible sentence was **width-blind**, claiming
edges were drawn at three of the four widths this product tests where the
layer is actually suppressed below the fit-scale threshold; and a counted
noun disagreed with its own count (`1 are high`) in the one sentence on
this surface a listener hears, in two separate builders, both repaired.
Task 4.7.11's routed "a degraded region reads as one nobody has built"
finding is **discharged for this region, by measurement** — `MarketTopology`
always renders children, so `Panel`'s `reserved` hatch structurally cannot
engage here — and found **sharper** for the rest of the screen: with this
region and `Unusual activity` both filled, ~~`Current investigations` is now
the only badged hatch left on `/`~~ — **false since 2026-12-02: Story 7.6
filled it, so there is NO badged hatch on `/` and the finding is
undischargeable rather than sharper** — which is itself the condition the
original finding was watching for. The native context-menu question Story
6.4 left open is closed: the menu is left alone, because filtering added no
third kind of press to the canvas; the real bug beside it (a right-click
also moving the selection) is fixed. `TOPOLOGY.md` §8–§10 carry the fuller
account.

**And Story 6.9 closed the epic on 2026-11-13, leaving no new product
capability and an exit criterion met in half.** `/`'s topology is
unchanged by this story — it is the record Epic 6 leaves behind: all 63
acceptance criteria across Stories 6.1–6.8 verdicted in one table (62
Met, 1 vacuous by correct design — node size, refused rather than
shipped); both of §28's topology targets published (60 FPS **met**, at
Story 6.7's own 16.7 ms median figure against the real 516-node/~2,372-
edge graph; the synthetic 5,000-node target confirmed Epic 14's and
unattempted); and the exit criterion's own two halves stated separately
rather than rounded into one verdict — _smoothly_ **met**, _visually
obvious_ **owed rather than met**, because the one instrument that could
answer it is a person watching the graph against a real session, and
that sitting is waived rather than taken, as a dated, Product-Owner-owned
decision (`LIVE-REHEARSAL.md` row 6.7) naming all seven things it would
check. Two real, previously-unnoticed `docs/GAPS.md` defects were found
and fixed in the same sweep: two entries had each named specific later
stories as the likely fixer of a gap, all of those stories had since
shipped, and none of them acted — both now point forward to a real
condition instead of a stale list of names. Epic 6 is now registered in
`REHEARSAL_LEDGER_EPICS`, closing the gap where the mechanical gate that
refuses an epic's close over an unwatched rehearsal row did not know
this epic existed. The one open design question this epic carried into
its own close — whether the Sector/Band/Reset view controls staying
present and inert over a degraded topology reads as consistent or as
broken — was settled at Gate 2 as **consistent**, for the same reason
`Reset view` was never hidden under failure in the first place, with no
code change. `TOPOLOGY.md` remains the maintained account of every
figure this epic produced; this file restates none of them.

**Epic 7 (Deterministic Investigation Engine): decomposed into seven
stories on 2026-11-14, Story 7.1 shipped 2026-11-17.** A real `Investigate`
control on `/securities/NVDA` runs a real, deterministic investigation —
one tool (`get_security_snapshot`), a scripted `AgentProvider`, six typed
SSE event kinds, a client-optimistic checklist — against this product's
own live-data store, proving the whole pipe end to end before any of the
next six tools exist. `PRODUCT_SPEC.md` §28's investigation target
(<500 ms visible feedback) has a real figure for the first time: a
paint-anchored instrument measured press→first-paint at **p50 8.6 ms** and
press→stream-confirmed at **p50 52.8 ms** over 20 presses, a loopback
figure with the same caveat §28's market-updates figure already carries.
`ADR 0050` is the decision (the provider addressed by investigation id
rather than one-per-run, the SSE transport, the domain-type split); a real
browser CORS gap in the SSE route — `reply.hijack()` bypasses
`@fastify/cors` exactly as it bypasses the correlation-id hook — was found
and fixed in the same story, and a real keyboard-focus defect the
control's own first placement caused (growing its panel past the 390px
tab-stop budget between the sticky masthead and the sticky status bar) was
found by this story's own open PR's CI and fixed by moving the control
into `Panel`'s `meta` slot. `pnpm invariants` now holds **89**.
[`INVESTIGATIONS.md`](planning/epic-07-deterministic-investigation-engine/INVESTIGATIONS.md)
is the subject document. **What no gated machine and no person has ever
seen**: CI's store has zero bars, so the tool answers `nothing-observed`
there for ever, and no person has watched this feature against a deployed
backend — `LIVE-REHEARSAL.md` carries no row for this epic yet, owed by
Story 7.7.

**Story 7.2 (The Five-Step Pipeline) shipped 2026-11-20, in seven tasks.**
`Investigate` now runs the whole pipeline `EPIC.md`'s own exit criterion
names — all **six** rows (the snapshot plus five new tools: price anomaly,
volume anomaly, peer comparison against the sector benchmark, market
breadth, and an on-demand correlation against `SPY`) painted at once on
press rather than growing one at a time. `pnpm invariants` holds **93**.
**Two of this story's eight acceptance criteria are honestly open rather
than quietly met.** AC 2 (the volume-anomaly tool's refusal rendered as a
distinct, named outcome) reaches the wire correctly and the decoder keeps
the word, but the checklist itself still draws every outcome — `ok`,
`refused`, `inapplicable` — as the same completed tick; ~~a reader meets no
visible difference, and the surface that would draw one is Story 7.3's by
design~~ — **false since 2026-11-24 and corrected 2026-12-28 by Task
8.6.5.** Story 7.3 built that surface and Task 7.3.5 completed it: a
refused step draws its own refusal sentence, an `inapplicable` step draws
`Sector comparison — it is the sector benchmark itself` with **no
confidence mark at all**, and the three kinds are no longer one picture.
What is still unanswered is **not** whether the difference is drawn but
**whether it is legible to somebody who has not read the story** — a
person's question, carried by `LIVE-REHEARSAL.md` row 7.1's own residue
(4) rather than by a surface that does not exist. The struck text is left
standing because the **glyph** half of it remains exactly true: every
settled row still draws the same completed tick, and only the sentence
beneath it differs. AC 7 (the full-pipeline performance re-measure) is a **five**-step
figure, not six: the correlation tool is the only step that reads
`market_bars`, and no machine anyone has run this story against has had a
database reachable, so the sixth step has never completed anywhere. **A
real, structural layout finding**: the checklist panel is **603 px before
any press at all** against a 613 px scroll-padding box at 390×780, so no
row treatment can fit it in that budget — the Product Owner withdrew the
605 px/390×780 fit-budget as a target the same day, adopting the shipped
keyboard-focus guard's viewport-height exclusion as the real rule, which
Story 7.3 inherits rather than re-opening. `docs/GAPS.md` carries both
gaps and the layout decision with figures.

**Story 7.3 (Findings, Evidence, & Confidence) shipped 2026-11-24, in five
tasks — the fifth found by Phase 3's own integrated check, the same day.**
Every completed row of `Investigate`'s checklist now draws a
real `Finding` — a one-line claim and a `ConfidenceMark` reading
`SUPPORTED`/`POSSIBLE`/`UNKNOWN` (`CONFIRMED` reserved, no producer until
Epic 9's filings) — closing invariant 5's own standing rule (confidence
and provenance are part of the model, not prose) with a real surface for
the first time in this epic. `Finding`/`Evidence` live in
`packages/shared/src/finding.ts`, a two-arm union mirroring
`AnomalyScore`'s own real-`Symbol`/non-empty-tuple/two-mint-site pattern,
now at **eight** sites — `CLAUDE.md`'s own TypeScript section documents
the convention and the one variant (`InvestigationId`'s string-literal
brand) that is deliberately NOT it. The confidence mark spends **zero
colour** and shares no component with `AnomalyBadge`, held by two new
`pnpm invariants` entries; pressing `Investigate` a second time now
carries a prior run's claims forward, dimmed, rather than blanking six
real findings (`resetForNewRun`, mirroring `bar-series-view.ts`'s own
`stale` idiom); the terminal live region is a confidence-count summary
rather than only the last-completed step's sentence; the checklist is a
`<ul>`/`<li>`. `pnpm invariants` holds **97**. A real, pre-existing wire
bug was found and fixed in the same story: `INVESTIGATION_FAILED` had
carried a backend case with no frontend decoder since Task 7.2.1, so a
thrown tool was silently dropped and read as a dead connection. **A
second real defect was found by Phase 3's own end-to-end check against
`STORY.md`, after all four decomposed tasks had closed**: AC 3's own
settled decision — an `inapplicable` comparison step (an ETF investigating
its own sector benchmark, or `SPY` against the market proxy it is) draws a
sentence saying why, with no confidence mark — had never actually been
built, because an earlier task's own record wrongly asserted a prior
story already shipped it. Task 7.3.5 closed it the same day, before the
story was presented as complete.
**What no gated machine and no person has ever seen**: a `Finding`'s
claim against a real deployment or a populated store — CI's zero-bar
store refuses five of six steps for ever — and neither this story's
confidence-count summary nor its `<ul>`/`<li>` restructuring has been
heard by a real screen reader, `docs/GAPS.md`'s twelfth entry in that
standing section. AC 5b (the confidence mark beside a real band chip, in
greyscale) could not be measured at all: no database on any machine this
story was built on, and no screen yet puts the two in one row — ~~Epic 8's
evidence panel is the first that will~~ — **false, and closed 2026-12-17 by
Story 8.3, which answered AC 5b by deciding the row should never exist.**
The band went to `/investigations/:id`'s subject header as a plain word and
the confidence mark stayed on each finding row, because the band is a fact
about the **security** and the mark a fact about **one claim**; the
photograph that AC 5b really wanted was then taken for real against a
populated store — `NVDA`, band `extreme`, score 75 of 75, both the price and
the excess factor ranked against real 4,620-sample baselines — and the two
read as two facts at all four widths, with **0** amber elements under `main`
at each. `docs/GAPS.md`' own entry carries the conditions, including the one
that matters: the current price input was a fixture, because this machine's
store is 67 sessions behind and the replay provider had nothing to replay.

**Story 7.4 (The Graph Lights Up): all four tasks shipped 2026-11-27 — the
first moment in this product where starting an investigation on one page
visibly changes another.** Press `Investigate` on `/securities/:symbol`,
let the peer-comparison step complete, navigate to `/`: the subject's real
sector peers and correlated securities light up on the topology graph,
every other equity visibly receded, with a note stating what is highlighted
and why. `get_related_securities` (Epic 6's own reversal trigger — "the
first consumer of the graph model that is not a browser" — firing exactly
as worded) and the whole `validate → permission-check → execute → record`
pipeline invariant 2 names are real for the first time anywhere in this
product, driven by deterministic backend code rather than a model.
`pnpm invariants` holds **102**. The highlight clears on the reader's own
gesture (`Escape`, or a click on empty canvas — Story 6.4's existing
vocabulary, no new affordance), on channel death with no terminal event,
or when a later investigation's command supersedes it — and **deliberately
does not clear on the investigation's own terminal event**, because at
Story 7.2's measured p50 of 32.0 ms over five of its six steps, with the
command emitted after step 4 of 6, a terminal event lands before any
reader's hand could leave the control that started it. **AC 8's own literal
wording said otherwise, and the Product Owner struck the clause at Gate 2
on 2026-11-28** — the shipped behaviour above is now what AC 8 describes,
not a deviation from it.

**Two Gate-1 premises were tested against the shipped product and found
false, both before this story closed rather than discovered later.**
The screen-reader-silence decision rested on "the peer-comparison claim
already names the peers" — it names only the sector benchmark, never a
peer, and `get_related_securities` reaches no text result surface at
all, so nothing in this product has ever spoken a peer's ticker
(`docs/GAPS.md`'s thirteenth screen-reader entry). And the complement
de-emphasis — dim the non-peers, add no ink to the peers — reads as **a
cluster**, not as **a peer set**: a reader cannot pick the investigated
subject out of its own highlighted group at any width, and at 390 the
picture is illegible, dominated by undimmable anomaly rings on ~3 px
discs. Both are named, Product-Owner-owned, and unresolved by design
rather than by oversight — Gate 1's own node-size and node-ink refusals
are the precedent for leaving a measured limitation standing rather than
spending a budget this canvas does not have.

**A real, cheap defect was found and fixed by Phase 3's own end-to-end
check, the same shape twice already paid for on this surface**: the
accessible sentence self-contradicted when a filter and a highlight were
both in force (two disjoint de-emphasis treatments sharing one verb
phrase — "drawn quieter" for Story 6.8's landmarks, now "set back" for
this story's complement, so the two never collide again), a pronoun
arrived before its antecedent in both the spoken sentence and the drawn
note stack (reordered), and a landmark-only highlight (investigating
`SPY`) visibly changed nothing and explained nothing (now a three-way
`TopologyHighlightInk` union closes it, a fourth outcome a compile
error). A fourth finding — a zero-peers subject (`QQQ`/`DIA`/`IWM`) gets
no sentence anywhere — was judged not safely fixable without new wire
shape. ~~Owned by Story 7.5~~ — **re-owned 2026-11-30 at that story's own
Gate 1**, which took the equivalent taxonomy question for tools
(`STEP_FAILED`) but declined to extend it to this producer path, judging
a third new wire shape too much for one story. Owner now: the first
surface meant to tell a reader why no highlight was placed (Epic 8's
evidence workspace, likely).

**What no gated machine and no person has ever seen**: the ink itself —
CI has zero bars and no composite generation, so every equity draws
`unscored` for ever, and nobody has watched this feature against a
deployed backend; `LIVE-REHEARSAL.md` carries an unwatched row for Story
7.4, and Epic 7 is not yet registered in the mechanical gate that would
refuse its close over it (Story 7.7's own named job). And no performance
figure exists anywhere in this story for the new per-live-batch costs its
highlight and filter paths add to the one region with a published 60 FPS
figure — zero cost while no highlight is in force, unmeasured while one
is.

**Story 7.5 (Cancellation & Partial Failure): all four tasks shipped
2026-11-30, making two of `Investigation.status`'s five states real for
the first time.** A thrown tool now degrades only its own step —
`STEP_FAILED`, a new wire event, marks that row with an honest sentence
while every other step keeps running, and the investigation completes
normally regardless of how many steps fail, up to and including all
six. `AgentProvider.cancel()` is a real effect rather than a documented
no-op: a `Stop` control (replacing `Investigate` in the same tab stop,
cycling label) halts the orchestrator before its next queued step
starts, letting a step already running finish or fail on its own.
`INVESTIGATION_CANCELLED` ships as a new terminal wire event; both new
events are dated amendments to `PRODUCT_SPEC.md` §33's closed
ten-name vocabulary, now twelve. A run-level sentence
(`5 of 6 steps completed, 1 failed.`, `Stopped after 3 of 6 steps.`)
and a `not run` word in the checklist's already-reserved duration
column make a cancelled or partially-failed run's final state
distinguishable at a glance, per AC 8 — a visual claim verified by
`pnpm probe`, not by a green suite, the same honest-open shape Story
7.2's own AC 2 shipped.

**Three of the story's eight original acceptance criteria were
corrected or struck at Gate 1, before any code was written, by five
parallel shaping passes.** AC 2 was self-contradictory as drafted (its
own wording made `failed` describe every ordinary successful run too).
AC 4's named example — an untracked security — was never reachable via
a throw in the first place, since every tool already answers it as an
honest `refused` outcome; `INVESTIGATION_FAILED` ships with no producer
from a tool's own throw and no synthetic business-rule trigger, leaving
today's six-honest-refusals behaviour for an untracked symbol
unchanged. AC 5 (`Retry?`) was struck entirely: four independent
shaping passes found the same structural blocker — the SSE stream
closes at the first terminal event, and a six-step run completes at
Story 7.2's own measured p50 of 32.0 ms, so neither "retry while
running" (unpressable) nor "retry after terminal" (needs the stream's
stop condition and event-sequence ownership to change) fits without a
dedicated wire/stream story of its own.

**A real regression was found and fixed before any of this shipped,
by the task's own independent review rather than by a later story
discovering it.** Narrowing the catch boundary to fix AC 3's blast
radius had silently removed Task 7.2.1's own guarantee against a
genuinely stuck investigation for a _different_ failure class — the
orchestrator's own machinery throwing (a store write, the clock, an
event append), not a tool. Restored as a second, narrower `try`/`catch`
around the whole run that only that class of failure can reach, so
`INVESTIGATION_FAILED` keeps exactly one real producer rather than
none at all.

**`Stop`'s own observability went from a prediction to a measurement
during this story, and the prediction held.** The tester's Gate-1
figure — this epic's six-step pipeline completing too fast for any
human press or unaided browser test to catch mid-run — was confirmed
with a real number: against a real local store, a cancel request
answered at 28.3 ms, always landing during step 6, on 5 of 5 symbols
tried. Shipped anyway, verified at the unit level with a controllable
fake tool, with no synthetic delay added to production code to
manufacture an observable window — the same discipline this epic
already applied to Story 7.2's unmeasured sixth step and Story 7.4's
CI-only-ever-`unscored` nodes.

**What shipped open, named with owners.** A tool that never resolves
(rather than throwing) still leaves an investigation stuck `running`
forever — neither of this story's two safety nets catches a hung
promise, and cancellation cannot help either, since `Stop` only sets a
flag the orchestrator checks between steps; `docs/GAPS.md` carries it
with a condition (_the first tool whose own read has no timeout of its
own_) rather than a chosen, unmeasured duration. The transient
`Stopping…` control state has no visual treatment beyond its own label
— flagged on review, not decided. The zero-peers taxonomy gap Story 7.4
handed this story was deferred again, re-owned to the first surface
meant to explain an absent highlight (Epic 8, likely). And nobody has
watched any of this against a deployed backend — `LIVE-REHEARSAL.md`
carries an unwatched row.

**Story 7.6 (The Landing Page's Last Reserved Region): all four tasks
shipped 2026-12-02, and the headline is a sentence about the whole
screen rather than about one region — EVERY region on `/` now holds
something.** `Current investigations` had drawn `Panel`'s `reserved`
hatch and the words `EPIC 7` since Epic 4 built the screen; it now
lists up to five investigations this backend holds — running first,
then `createdAt` descending, tie-broken on `id` — each row naming its
subject security, its company name and its investigation's status in
`INVESTIGATION_STATUS_LABEL`'s own words beside a glyph **extracted**
from the checklist's own `StepGlyph` rather than copied (`LifecycleGlyph`,
on `DirectionGlyph`'s precedent), each opening that security's page.
**`Region`'s `reserved` hatch — keyed on `children === undefined` — now
has no reachable call site on any route** (read it precisely:
`/securities` still defers three of its eight regions, through a
different component and without the hatch), which is the consequence
with the longest reach:
Task 4.7.11's routed _a degraded region reads as one nobody has built_
is **undischargeable rather than open**, because the comparison it asks
for is between two regions on one screen and this screen no longer holds
one of them — the browser spec that used the hatch as its **positive
control** had it retired in the same change (found red at all four
widths by Task 7.6.1's own run, not discovered later), and `docs/GAPS.md`
owns the residue under the condition _the next region deferred on this
screen_, which may never fire.

**The transport is the part a later story will need, and the trigger
that fired is not this epic's.** This region is the first piece of state
**two features must agree about that neither owns** — a security page
and `/` — which is ADR 0023's own pre-committed reversal trigger,
firing exactly as worded. It answers a **new `GET /investigations`
route** carrying a narrow summary wire type (`id`, the one subject
ticker, `status`, `createdAt`, no `steps` — roughly a ninth of the bytes
a full `WireInvestigation` row would ship for fields the row never
draws; **686 B** measured for five rows) inside an **envelope**, read by
a **self-terminating poll** at `INVESTIGATIONS_POLL_INTERVAL_MS =
HEALTH_POLL_INTERVAL_MS / 3` = **10,000 ms** that runs **only while the
list holds a `running` row** — the `ceiling / 3` form this codebase
already derives at two other transports, with **both bounds asserted**
(the 5,000 ms request deadline is the floor, or a hung request overlaps
the next poll for ever). **Tying this region to the market feed's own
batch cadence was rejected by name** — three independent shaping passes
found that coupling would make it silent out of hours and **permanently
silent on CI** — as was a second SSE stream. ADR 0050's dated amendment
carries all of it.

**Three of the eight original acceptance criteria were corrected or
struck before any code was written**, by five parallel shaping passes.
**AC 4** (no row renders as a link with nothing behind it) was **struck
as vacuous**: every investigation has exactly one subject security and
every ticker has a real page, so `Investigation.subjectSymbols` narrowed
from `readonly Ticker[]` to exactly `readonly [Ticker]` — not merely a
non-empty tuple, which would leave _which security does a two-subject
row link to_ unanswered — with a reversal trigger (_the first
investigation with more than one subject symbol_, Epic 8's workspace).
**AC 8's reverse direction was struck as unbuildable**: this region has
no mechanism to close, cancel or complete an investigation, so there is
no producer for a signal travelling the other way; the one buildable
direction is built and proved without a navigation. And the
**cadence-coupling paragraph** in the story's own description — that
this region would re-render at the feed's rate whether or not any
investigation changed, which `EPIC.md`'s hand-off from Epic 4's close
had handed it as a measured fact — was **struck at Gate 1** and is the
one constraint in that hand-off Story 7.6 declined.

**Two measurement claims, both answered as differences rather than
levels.** **AC 5**: the region is **259 px in all four of its content
states** (zero, one, five, truncated) at 1440×900 / 1024×900 / 768×800 /
390×780 / 1440×500, and **259 px** again at **1440×680** — twenty-two
readings, each state produced by seeding the running backend through
`POST /investigations`, with `document scrollHeight` at **1,919 at 1440
in every state**, so the held-row padding kept the lower page from
stepping and the region scrolls at neither of the two height pairs this
screen is known to be sensitive at. **This is a person's own look,
verified by nothing below it** — `docs/GAPS.md` carries it with its
`pnpm probe` re-measure and an owner condition (the next change to
either of the two CSS modules that can move it). **AC 7**: this region's
own per-batch cost is **zero**, and the honest statement is the
comparison rather than the absolute — the same commit count per applied
batch with the region empty and with five rows held and the poll armed,
`[2,2,2,2]` against `[2,2,2,2]` on one run and `[3,3,3,3]` against
`[3,3,3,3]` on an independent re-take, where what moved between them is
the instrument's own `ambiguousAtClockPhase` (0 → 10/8: a batch's commit
and `useMarketClock`'s 1 Hz commit are indistinguishable by
construction at `CLOCK_PHASE_MS = 20`, and nothing here can separate
them). The poll's own axis, which Epic 4's figures contain nothing of:
**5.94 requests and ~4 KB a minute while a `running` row is held and
exactly nothing when one is not**, one commit per answer, against the
**~59 KB `bars` frame this page already receives every batch**. The cold
load is **not in breach**: 0 of 10 loads over 50 ms and a worst rAF gap
of **18.7 ms** in both conditions against **Story 6.2's 18.6–18.7 ms**
— and the baseline matters, because an earlier draft read a
contention-inflated 27.5 ms against the **superseded** 24.7/34.7 ms band
and called it clean, which would have buried a 9 ms step had one been
real. A page-level node total is **retired as non-comparable** (447 was
measured before three of the seven regions existed); this region is
**64 nodes of 542** empty and **63 of 541** full.

**Four real defects were found by running rather than by reading, three
of them in this story's own new tests.** A documented
`docs/GAPS.md` entry that did not exist (the route's own docblock claimed
one); `isCurrentInvestigationOrder` dead with three comments saying
otherwise, now wired into the frontend's body predicate so a misordered
answer **refuses the whole body**; `StepGlyph`'s totality guarantee
silently weakened by delegating to a superset union, restored as an
explicit map `satisfies Record<ChecklistStepStatus, LifecycleState>`;
and — the one worth remembering — **two new tab-stop tests that seeded
nothing at all**, pressing one symbol six times on the reasoning that
`POST /investigations`' second-press idempotency made the sequence
load-bearing. That reasoning had the mechanism exactly backwards:
idempotency is what **destroyed** the seed, six presses produced **one**
row, no list was ever cut, and the tests passed only by riding rows
other specs had left in the one in-process store `pnpm e2e` shares. Run
against a freshly restarted backend they fail outright. Six **distinct**
symbols is the repair, with each test now asserting its seed exceeds the
row cap before it seeds anything.

**What shipped open, named with owners.** **Every visitor sees every
other visitor's investigations**, including in the region's own
denominator — accepted rather than decided differently, because V1 has
no authentication to scope a read to, owned by _the first story that
gives this product a real identity_. **A run started after the list
settles all-terminal does not appear until the next page load** — the
stated cost of the self-termination rule, owned by _the first producer
of an investigation that is not a press on the surface currently on
screen_ (Epic 10's agent). And **`No investigations yet.` is honest
about this process and reads as a claim about history**: the store is a
200-entry in-memory map with process lifetime, so a deploy makes that
sentence true again after five real runs a reader watched complete,
with no third state to draw until a store outlives the process — owned
by **Epic 12's persistence**. **What no gated machine and no person has
ever seen**: nobody has watched this region against a deployed backend,
and `LIVE-REHEARSAL.md`'s new row for it is the **first** in that ledger
whose subject needs no market at all — an investigation is a fact about
this process rather than about the tape, so this is the rare row a
sitting could clear at any hour.

**And Story 7.7 closed the epic on 2026-12-08, leaving no new product
capability and the exit criterion met as a judgement rather than a
literal match.** `/securities/:symbol`'s `Investigate` control is
unchanged by this story — it is the record Epic 7 leaves behind: 56
acceptance criteria across Stories 7.1–7.6 verdicted in one table (53
Met, 2 Not applicable by correct design — Story 7.5's `Retry?` and
Story 7.6's reverse-navigation clause, both struck at their own Gate 1
— 1 Met in part — Story 7.2's five-step performance floor, now
superseded — and 1 Not Met — Story 7.3's AC 5b, owed to Epic 8 —
**discharged 2026-12-17 by Story 8.3 specifically, not by the epic at
large**, and by refusing the row rather than drawing it). A real
investigation-performance instrument (`scripts/investigation-instrument.mjs`,
kept — this epic's first two §28 figures came from throwaway scripts
that no longer exist) took the first real **six-step** figure anywhere:
all six steps reached `completed` on 24 of 24 presses, on both a local
store and the real deployed backend, with `calculate_rolling_correlation`
answering with a real figure for the first time on any machine (local
p50 96.1 ms all-six-complete; deployed p50 1,329.6 ms, the difference
being a real, measured database cost on the hosting tier rather than
the network). The exit criterion's three divergences from its own
literal wording — six steps rather than five, "compare peers" shipped
as "compare against sector benchmark," volume anomaly a permanent
refusal — were presented plainly at Gate 2 rather than smoothed over,
and accepted as a judgement the criterion's own "such as" licenses.
**The rehearsal row is a dated, owned waiver rather than a sitting
taken** — `LIVE-REHEARSAL.md` row 7.1, narrowed at this story's own
close to its real residue once the instrument had machine-measured two
of the row's original four only-a-sitting-returns items. One bout of
real CI contention (three heavy jobs run back to back, load 22.54)
produced three failures in this epic's two known pre-existing flakes;
told apart from a regression by re-running the three specs alone on a
settled machine, where all three passed clean — the documented
contention-versus-regression protocol working as designed, not a new
finding. `INVESTIGATIONS.md` remains the maintained account of every
figure this epic produced; this file restates none of them.

**Epic 8 (Evidence & Investigation Workspace): decomposed into eight
stories on 2026-12-08, Story 8.1 shipped 2026-12-14.** A real
`/investigations/:id` page now exists — one investigation read in
depth, reached from a new "Open investigation" link on the security
page's own checklist, replaying the run's event log through a new
sibling hook rather than re-pressing anything. It draws the same six
claims the checklist already drew (the same component, reused rather
than reimplemented), a ticker anchor back to the subject's own
security page, and an honest sentence for an id this service does not
hold — naming the possibility of eviction plainly, with a real request
id, and no retry control, since a 404 from this store never becomes a 200. `pnpm invariants` is unchanged by this story — nothing here
needed a new mechanical check — and the first automated browser proof
of any of it is this story's own closing PR: 9 of 9 new tests, inside
a 357-test full suite run, the first time any of this was proven by a
machine rather than by a person reading a screenshot, because ~~this
development machine has no local database~~ — **false, corrected
2026-12-15 by Task 8.2.4: the database was there all along, migrated,
516 securities and ~48M bars. What was down was the Docker daemon,
which `pnpm ready` reports as `✗ database ECONNREFUSED — not running`
in words that read, at a glance, exactly like _this machine has no
database_. `open -a Docker` → `pnpm db` → `pnpm migrate` → `pnpm
universe`: under three minutes. This belief held across Story 8.1's
four task files and Task 8.2.3's own record before Task 8.2.4 found
it false by going to start the database it had been told did not
exist.** Story 8.1's four tasks did verify by hand against a real
pair rather than via `pnpm e2e`, which is accurate as a historical
record of what that story actually did; the causal reason given for it
was wrong.

**Four real defects were found and fixed across this one story, and
the last is the one worth remembering.** A link on the workspace page
pointed back to the page it was already on (the security page's own
checklist component, reused without anyone checking what its own link
means in a second context). The workspace had no keyboard stop at all
until the story's own browser-pass task tried to tab into it. The fix
for that then combined with an earlier, separately correct fix (the
failure state deliberately carries no title, to avoid a header reading
"Findings" over an empty sentence) to drop a keyboard reader straight
to `<body>` — found only by a final, holistic check of all four tasks
assembled together, after each task's own narrower review had already
passed clean. **Narrow review catches what a narrow review can see**;
this is why this story's own Phase 3 ran the whole feature once more,
fresh, rather than trusting four separate clean verdicts to add up to
a clean whole.

**A genuine gap in this epic's own decomposition was found and
corrected before it could ship wrong.** Story 8.1's own `STORY.md` had
assigned a two-column reading shape — with "a reserved but empty slot"
for Story 8.5's own chart — to itself, which would have meant building
scaffolding four stories ahead of the one feature that fills it,
exactly what this file's own standing rule forbids. Corrected in both
stories' own files before any code was written against the wrong one;
Story 8.5 now owns the two-column shell, at the point it has something
real to put in the second column.

**AC 9's literal wording is met as a judgement, not as written** — the
`<h1>` does not name the subject ticker, and does not rewrite itself
under a reader's cursor either; two workspaces are visibly different
through the ticker anchor beside the heading, not through the heading
itself. The same shape Story 7.4's own AC 8 was struck for, ratified at
this story's own Gate 2 rather than assumed. [`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md)
is the subject document, written at this story's own close rather than
deferred to the epic's — the same correction Epic 6 and Epic 7 already
made to Epic 4's and Epic 5's own pattern.

**What no machine and no person has ever seen**: a real screen reader
has heard none of this — the focus-recovery sentence, the live region,
the failure states — all proved at the unit and real-browser level,
none by a person using assistive technology. `docs/GAPS.md`'s standing
screen-reader section carries this as its latest entry.

**Story 8.2 (Evidence Cards) closed 2026-12-16 — every completed
finding on `/investigations/:id` now discloses the real evidence
behind its claim.** The backend has always sent `Evidence`; the
decoder had always thrown it away. A chevron toggle on each row
(`showEvidence`, off by default — the security page's own checklist is
unchanged) reveals a new `EvidenceLedger`: one label/value field grid
per real item (kind, security, source, method, when it was observed
and when it was read, and the raw reference, verbatim, never a link),
with every field the item does not carry drawn as nothing rather than
a dash. An unevidenced finding draws one sentence in the claim's own
register and no toggle; a failed step draws no toggle either, since it
has nothing to disclose. `Evidence` gained a minted `evidenceId` — a
string-literal brand, like `FindingId`, a deliberate, Product-Owner-
confirmed departure from the real-`Symbol` convention `Finding` itself
uses, because an opaque id with nothing to protect gets the weaker
brand by this file's own stated rule; AC 2's "never a cast" is
therefore met in spirit rather than literally. `source` reaches a
reader through one shared mapper covering the real **five** families
the shipped tools emit — `alpaca:iex`, `alpaca:sip`, `trailing-window`,
`market-overview-pass`, and an interpolated `${provider}:${feed}` —
corrected from the three the acceptance criterion itself named.

**The most consequential finding was about the machine, not the
feature.** Every one of this story's own task records inherited Story
8.1's belief that the development machine building it has no local
database — false. `pnpm ready` reports a stopped Docker daemon as
`✗ database … ECONNREFUSED — not running`, which reads, at a glance,
exactly like _no database exists_; starting it revealed a migrated
store of 516 securities and ~48 million bars that had been there all
along. The correction ran in the useful direction: `pnpm e2e` ran
**whole** on this machine for the first time anywhere in Epic 8 (365
passed), and a real investigation produced **two** evidenced findings
rather than one — `calculate_rolling_correlation` answering with a
real `alpaca:sip` figure that every document in this story had called
unreachable on any machine here. `CLAUDE.md`'s own Story 5.5 lesson
arriving again: a taxonomy cannot be ranked from a machine whose own
reach was mis-measured from one failing readiness line.

**One real gap was found only by looking at three tasks together**,
the same discipline Story 8.1's own close proved load-bearing:
`EvidenceLedger`'s `stale` rendering (a carried-forward second press's
dimmed evidence) is correct code with no reachable call site on any
route — the press hook that would trigger it belongs to the security
page, where the disclosure is off, and the replay hook the workspace
route uses has no press and no second run at all. `docs/GAPS.md`
carries it with a condition rather than a story number.
[`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md)
§6 is this story's own account; §5 carries the machine correction.

**What no machine and no person has ever seen**: three of the five
source families remain undrawn by any browser (they need a live
socket, which no populated store alone reaches), and no real screen
reader has heard the toggle's label, the per-item caption, or the
`<dl>` structure — `docs/GAPS.md`'s sixteenth standing screen-reader
entry, corrected from fifteen in the same change.

**Story 8.3 (The Band Moves to the Header) closed 2026-12-17 —
Story 7.3's AC 5b is discharged for real, by dissolving the collision
it asked about rather than drawing it.** `/investigations/:id`'s
subject header now states the security's current anomaly band as a
plain word beside the ticker — never a chip, never any part of the
amber ramp — reading off the same per-focus live-stream path
`AbnormalMove` already uses on the security page, chosen at Gate 1
over the overview's ranked-cohort bands specifically because the
cohort-scoped source would say "no score" for a security that was
genuinely scored but excluded from the largest cohort, which AC 2's
own precise wording doesn't license. A landmark security (a sector
SPDR or a market proxy) gets its own sentence rather than the generic
no-score one — reusing the factor ledger's own `is-benchmark`/
`no-sector` words, detected from the frame the score already rides
with no hard-coded ticker list. Each finding row keeps its own
`ConfidenceMark`, unchanged, and the two never share a row.

**A real layout defect was found and fixed by probing rather than
assuming the reservation fit.** The header's reserved box is sized to
the widest real absence string, which turned out to be the
33-character landmark sentence rather than `extreme`; at 390 it did
not fit, collapsing `Panel`'s own title to zero width with `Findings`
painted straight through the ticker. Fixed with three CSS
declarations scoped to the one route; a wider fix at `Panel`'s own
level was tried, measured and reverted because it moved `/`'s `Sector
performance` region at 1024px, a surface this story does not own.

**AC 4's greyscale photograph was taken for real, not waived, which
needed a real session and found a real instrument defect along the
way.** The band reads off the live socket with no store-backed fill,
so out of session there is no band on any machine at all, including
the deployment — proving it needed a locally-fixtured session, a real
composite score through the real pipeline (`75 / 75`, band `extreme`),
and eight screenshots at all four widths, four colour and four
`grayscale(1)`. The verdict, by looking: the band word and a finding's
`ConfidenceMark` read as two distinguishable facts at every width, and
the sharpest version of that answer is that the colour and greyscale
captures are indistinguishable from each other inside this panel,
because the panel was already achromatic. The existing greyscale test
tag's cleanup mechanism — shared with two pre-existing specs — turned
out to delete the design tokens and the market palette on every
capture after the first in a sequence, because it scanned every
`<style>` tag for literal text that also appears in those stylesheets'
own comments; fixed by removing the tag through its own handle, with
the two older specs routed for a re-photograph rather than repaired
here.

**Two new standing entries, neither this story's own feature.** A
fourth characterised browser flake
(`investigation-workspace.spec.ts`'s `CONNECTION_LOST` strict-mode
violation, found by Task 8.3.2 and reproduced again within the hour by
Task 8.3.3's own full-suite run), and the greyscale-cleanup defect
above. [`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md)
§7 is this story's own account.

**What no machine and no person has ever seen**: `elevated`/`high`
bands drawn in a browser against anything other than a locally
fixtured session — the deployment has never shown one either, for the
same structural reason. No real screen reader has heard the `ANOMALY`
label or the band word.

**Story 8.4 (The Timeline & the Keyboard Model) closed 2026-12-21 —
each finding row on `/investigations/:id` is now one tab stop in a
real roving list.** `Up`/`Down` move between steps, clamped at the
ends; `Enter` opens a step's evidence (if shut) and moves focus into
it; `Escape` returns focus to the step without closing the card, and a
second `Escape` closes it. Steps draw in the order they actually
started rather than their fixed queue position. The roving group is
keyed on each step's own queue position rather than `stepId` — a
deliberate divergence from the story's own literal wording that
honours its rule more precisely, since a queued row has no `stepId`
at all and `stepId` comes into existence at exactly the transition
the stop has to survive.

**A real, three-story-old latent focus defect was found and fixed.**
`Row`'s own key had been `step.id ?? index`, which changes at exactly
`queued → running` — invisible since Story 8.2 only because no row had
anything focusable on it until this story added one. Re-keyed on
stable queue position, and proved by a real `document.activeElement`
check through a live, SSE-paced status transition on the real local
store — which also found that the key fix and the narrow recovery
backstop built alongside it are each **independently** sufficient,
not merely both present together.

**Two acceptance criteria were corrected at Gate 1 before any code was
written.** AC 5 had asked for a per-step completion announcement;
`use-investigation.ts`'s own live-region logic already named this
story by comment and argued against exactly that (a six-step run
settles in ~32ms), so it was narrowed to the two halves already true
— sole ownership of the one live region, silence on evidence
interaction — and audited rather than built. AC 6 had described
"header and evidence bands" as separate named regions this route
doesn't have; reworded to assert reachability within the one region
`expectEveryRegionIsATabStop` already covers.

**One open risk from this story's own Gate 1 turned out to be
unreachable rather than cleared**: the chevron's focus ring can never
collide with the row's new inset ring, because a focus ring is drawn
for the focused element and a row and its own child chevron can never
both be focused at once. Three figures taken by difference rather than
computed, per Story 6.4's own method: the row's inset ring draws no
ink outside its own border box against a measured 0px gap between
adjacent rows; the evidence card's own ring clears the sticky footer
by 2.03px at every short viewport, exactly `--scroll-overshoot`.
[`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md)
§8 is this story's own account.

**What no machine and no person has ever seen**: a real screen reader
has heard none of this — the keyboard-hint placement, the evidence
card's `role="group"` name, the live region's own silence across a
keyboard walk.

**Story 8.5 (The Comparison Chart) closed 2026-12-22 — `/investigations/:id`
has a second column, and it draws.** A persistent `Comparison` region
beside the findings panel at `≥90rem` redraws to match whichever
finding the reader's keyboard focus is on: the subject alone for a
price claim, the subject against its sector benchmark for a
relative-move claim (comparator dashed), the correlated pair for a
correlation claim (comparator dotted) — two securities' percent change
on one zero-anchored track, with a legend naming each by ticker beside
a drawn sample of its own stroke. Where no single chart can represent
a claim (breadth, volume rate) or the two legs are not comparable, the
region states which, in `NO_COMPARISON`'s own register. **Selection is
focus** — no second gesture, settled at Gate 1 against inventing one
on top of Story 8.4's already-complete keyboard model.

**Four of the story's own seven acceptance criteria were corrected
before any code was written, and the largest correction was about data
that does not exist.** AC 1 asked for three series on a relative-move
claim; `compare_securities` only ever reads the subject against its
sector benchmark, so the third line would have been either a tool
widening or a figure with no evidence behind it — corrected to two
series with a reversal trigger. The comparator's ticker turned out not
to be on the wire **at all** (it lived only in claim prose and an
`Evidence.rawData` reference, neither of which this product parses),
so the story's first task was a real backend widening nobody had
named. AC 4 was settled to blank-on-refusal, AC 6's handle
justification corrected from a hypothetical future caller to this
story's own real one.

**The stroke channel's own measurement inverted Gate 1's prediction.**
`1 4` dotted was flagged as the rhythm that might degenerate towards
solid at real point density; measured as the share of the plot's 960
x-columns carrying ink, it is the one that survives best (**42.8%**
against the solid subject's **91.0%**) and `10 4` dashed is the closer
of the two at **68.6%** — and what had been spending the difference
was not the rhythm at all but `stroke-linecap: round`, which extends
every dash by the stroke width and quietly turned a stated 20% duty
cycle into 62.6%. Fixed with `butt` caps, honouring Gate 1's values
rather than changing them.

**AC 7 measured, no breach, and its own named regime turned out to be
unreachable.** Press→paint p50 **24.9 ms** at the default window,
**25.8 ms** at a synthesised 9,750-bar cap, **25.5 ms** with a live
batch arriving, **0 frames over 50 ms** in all three arms, three
channels each proved by a 120 ms plant. The cap AC 7 names cannot
occur on this route at all — the region spells `DEFAULT_WINDOW_SESSIONS`
and has no window control, so its real ceiling is 1,950 bars a series
— so the arm synthesised it, and 4.8× the drawn points cost +0.9 ms at
the median. [`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md)
§9 is this story's own account.

**What no machine and no person has ever seen**: any of it drawn
against a deployment. Every drawn pair in this story exists over
recorded bodies in Storybook — this developer's store is 70 sessions
behind with no provider and CI's has zero bars — and because
`RELATIVE_MOVE` refuses on every machine this product has, **the
dashed rhythm has never been drawn on a real route at all**. A
two-series comparison and a live batch cannot be co-observed on any
machine here by construction (a comparator needs the populated store,
a feed needs a provider, and the production pair refuses the two
together by name). `docs/GAPS.md` carries all of it, with the
seventeenth standing screen-reader entry beside them.

**Story 8.6 (The Industry-Breadth Tool & the Synthesis Finding) closed
2026-12-28, **six** tasks — this is the story Epic 8 was accepted against,
built rather than approximated.** (**`five` was wrong when Task 8.6.6 wrote
it and is corrected here at the close**: six task files, six task commits, the
sixth being 8.6.6's own — a paragraph miscounting the change that carries it,
which is the cheapest possible instance of this file's own _measure rather
than cite_ rule.) `Investigate` now runs **seven** steps:
the seventh counts breadth inside the subject's own **GICS industry
group** — twenty securities for `NVDA`, against technology's
seventy-three — read as a **lazy accessor over the one retained overview
pass**, so it is provably a subset of the market-wide count on the row two
above it, at **zero** `market_bars` reads, no second join and no
migration. And `/investigations/:id` draws an **eighth claim that is
nobody's step**: a `SynthesisFinding`, a third arm on the `Finding` union
carrying `sourceFindingIds` and **no `stepId`, no `type`, no
`Evidence`**, composed by the **orchestrator** (a tool structurally
cannot — `the-synthesiser-is-not-a-tool`), drawn first in the `Findings`
panel behind a 2px `--rule-strong` left edge with one control per source
finding that moves focus onto that step's row. `pnpm invariants` holds
**111**.

**The claim carries no figure and no verdict adjective, and that was
corrected twice — the first correction the Product Owner's own.** The
figures sit a hundred pixels below, so restating them would be two homes
for one fact; and neither _broader_ nor _concentrated_ has a derived
threshold anywhere in this product. **That reading — _met in substance,
diverging only in its two adjectives_ — is what Task 8.6.6 wrote and what
Gate 2 REFUSED on 2026-12-28, and the refusal is the most useful thing in
this paragraph.** The acceptance pass found a **third** divergence nobody had
named across six tasks of review: _"concentrated within semiconductors"_ is a
contrast between **the industry and the wider market**, and that comparison
**is never composed at all** — `MARKET_BREADTH` is not a source of the
synthesis finding, so the shipped sentence cannot distinguish _the whole
market rose and semis with it_ from _semis rose while the market did not_.
The information is on the screen, two adjacent rows apart; the **claim over
the pair** is the reader's to make. So the criterion is **met as a judgement
rather than in substance**: both mechanisms shipped and a real claim is built
from them, but **the claim asserts direction rather than breadth**.
`docs/GAPS.md` owns the residue, under the condition _the first story that
composes a claim from more than two findings_. **Twelve** premises were
falsified across the story — **six of them the orchestrator's own** —
including two of its own acceptance criteria and one of Gate 1's: the
**thinness refusal was
struck** because **breadth is a census, not a sample estimate** — there is
nothing for a floor to be derived from, and `1 up, 1 down, 0 flat of 2
measured` is exactly as true as the same sentence over two hundred, which
is §9's own counts-not-percentages argument arriving one grain down.

**`PRODUCT_SPEC.md` is reconciled in four sections, and two of them are
this repository's own rule landing on its own content.** §17 gains the
first reconciliation in that section that runs the **opposite** direction
to its existing five — those explained listed names with nothing behind
them; this records **a shipped tool the list never named** — with the
count now held by `the-spec-lists-every-shipped-tool`, because a dated
amendment is a claim about a mechanism. §15's example is left standing
with three corrections (its `RELATIVE_MOVE` is a shipped `FindingType`
meaning something else; its `semiconductorMedian` has no producer and is
not owed one; its percentage is refused). And **§20 and §11 were live
sites of a correction §9 made on 2026-10-07 and propagated to nothing** —
twelve weeks, found by going to build the figure rather than by anyone
reading.

**Four measured arms, and the cold one contradicted its own hypothesis.**
All seven rows reached `completed` on **72 of 72** presses;
`allCompleted` p50 **80.8 ms** local, **47.6 ms** on `marketpulse_bare`
(CI's own shape, measured for the first time — a gated investigation is
**five refusals and two confident-looking zeroes in 48 ms**; **`five` since
2026-12-28, corrected by Task 8.6.6** — `seven` plus `two` is nine outcomes for
a seven-step pipeline, and `docs/GAPS.md`'s own title for the same fact had it
right),
**1,414.2 ms** deployed and **1,245.8 ms** deployed-cold after one
deliberate, pre-authorised container restart. The sixth step's own cost
is now a **distribution rather than Story 7.7's `n = 1`** — 56 / 2 / 944 /
886 ms p50 — and the cold arm's first press (**2,096.5 ms**) beat the warm
arm's own first press (**4,845.8 ms**), so the first press against a
freshly-opened page costs more than the first against a freshly-restarted
container. The per-batch producer cost is **0.113 ms with the accessor
and 0.113 ms without it**, interleaved, twice.

**What no machine and no person has seen**: `SUPPORTED` on the synthesis,
**structurally unreachable on every gated machine and on this developer's
store, permanently** — it needs both sources at `SUPPORTED` and the price
half needs a live socket CI has not got and a provider this laptop has
not got, so the strongest arm of the story's own confidence derivation has
been drawn nowhere. And **a real racing assertion was mis-filed as
contention for three consecutive tasks** before CI read its own message
(`strict mode violation … resolved to 2 elements`) — `docs/GAPS.md` now
carries _a contention verdict is a hypothesis about a cause_ with that as
the worked example, and the discriminator this epic measured four times
is **worker count, not load**.

**And the story's own Phase 3 acceptance pass found a real defect in the
headline claim, repaired 2026-12-28 by Task 8.6.6 before Gate 2 rather
than after it.** The composed sentence compared the subject's
**five-minute return** against the group's **change-from-the-previous-close**
lean and **named neither span** — ADR 0043's two fives arriving by a door
that ADR did not anticipate (it reuses no constant; it **prints one
comparison across both**), and **invisible from the two rows AC 5
navigates to**, because both of those read _5 min_ meaning different
things. All four clauses now name both spans — `Semiconductors &
Semiconductor Equipment — the five-minute move ran with its day` — designed
to the **55-character clause budget** rather than by raising
`CLAIM_CEILING` a second time (the obvious wording breaches at 119
against 104), with the longest producible claim re-enumerated at **102**
and asserted as an equality. Two smaller product facts went with it: the
mark reads **`UNKNOWN` wherever the relation is `unmeasured`**, by a fifth
clause over the relation rather than an edit to the pair table — which is
the **permanent** state of every gated machine and of the deployment out
of hours, so it is what nearly every reader will ever see — and **no lean
is inferred below three measured members**, because the subject is counted
inside its own group and `Real Estate Management & Development` is two
members, so at `/securities/CBRE` the group's lean could **be** `CBRE`'s
own sign. That floor **refuses an inference and never a figure**: no drawn
count or denominator moved, which is what keeps AC 2's own strike intact
rather than reversing it.

**Story 8.7 (Anomaly History) closed 2027-01-02, in SIX tasks rather than the
five it was decomposed into — and it is the only story in this epic that
shares no data path with the rest of it.** `/securities/:symbol`'s **last**
placeholder region draws: a **60-slot record strip** with one column per
scored session, oldest left, achromatic, with a single hairline at the derived
`elevated` floor; **four named rows** beneath it carrying a date, the dominant
factor, the score and the band **word**; and **four sentences** saying what the
record holds and what it does not. `RegionPlaceholder`'s count on that route
goes **3 → 2**. `pnpm invariants` holds **116**, and
[ADR 0052](docs/adr/0052-a-stored-scores-policy-is-read-from-the-pass-that-wrote-it.md)
is the decision.

**Six of this story's own premises were false at Gate 1, and two were found
before any agent reported.** _"Its shape is already drawn — §07"_ is wrong:
§07 is **"Reserved for 5.2 and 5.6 — stated, not detailed"**, both long
shipped, and nothing on that canvas draws a per-session record at all. **The
design canvas is unreachable from Claude Code entirely** — `get_project` and
`list_files` both answer `HTTP 403 … "Claude Design now lives in Claude"`,
which is **not** the `list_projects` trap this file warns about, and ADR 0026's
chain has lost its first link from this tool. _"`0017` records no policy
identity"_ is wrong — the pass row stores the policy **itself**, six
check-constrained integers, which inverted the whole Gate 1 decision from
_build a version stamp_ to _derive it from what is already there_. And **AC 4
would have built an index nothing needs**: the absent index is
`(observed_at)`-leading and serves a different read, while this one is a prefix
of the existing unique btree, measured at **1.08 ms on 6 buffer hits** over a
**184 kB** table.

**The text was rewritten THREE times, and every round came from looking at a
screenshot rather than from a failing test.** `All scored to a maximum of 75`
told a reader nothing about what 75 was, beside a chart printing `100` on its
own scale; the word `here` meant three different things in three sentences;
and `scored` meant three things in four adjacent sentences, so
`We have scored 17 sessions … SPY has a score in none of them` read as a
contradiction. The sentences now name the **pass**. `measure` was rejected as
the replacement because `Abnormal-move indicators` on the same screen already
draws `A measure of how unusual` — a measure **is** a score there.

**Two of the three figures in this region are derived rather than written
down.** The `100` is the sum of the pass row's own weights, and the count of
missing factors is found by asking **which subset of those weights accounts
for the shortfall** — withheld where more than one subset fits. An exhaustive
pass over all **33,957** weight triples the migration permits found **zero
miscounts** and one real defect: the same `0` meant both _we cannot tell_ and
_none were missing_, which would have printed `out of 100, not 100 — a factor
with no data is left out`.

**The figures this story owes are measurements, and one of them is a third of
what the design budget implied.** The region is **268 px** in every state —
sixty Storybook readings at six viewport pairs, plus the route at six — and the
**displacement is +102 px**, taken by difference against the placeholder it
replaced, which already held 263 px. The tab count is **562 on both
checkouts**, measured rather than assumed. And **`pnpm baselines` gained a
`--session` arm** (Task 8.7.1), firing `compute-baselines.ts`' own stated
reversal trigger: before it, no command in this repository could score a past
session, which also made `0017` §1's stated _delete and re-run_ procedure
**unexecutable at history scale**.

**Four defects were found by looking and none by a test.** A `nowrap` cell with
no width budget printed `Sep 11xcess` at every width, with 2,533 tests green —
and the **identical defect sat in the element directly above it**, unlooked
for, where the ladder's two date labels overprinted and, at one scored session,
pushed the region into being the first horizontal scroller on this route. Two
sentences ran together as one on every landmark. And a screen reader was handed
**`list, 0 items`** immediately after a sentence telling it there is no record —
the four held rows are `aria-hidden` while the `<ul>` itself still announced.
That last one is the **sixth task**: Task 8.7.6 keyed `aria-hidden` on the
`<ul>` to whether any row in it is reachable, which changes no pixel and was
proved red by removing the attribute.

**What no gated machine will ever draw**: CI and `marketpulse_bare` hold
**zero** scored sessions, permanently, so they draw the empty instrument for
ever. This developer's store holds **17**, and only because 8.7.1 built the
`--session` arm and somebody ran it seventeen times by hand. **How many the
deployment holds has not been counted** — its nightly pass has been writing
since Epic 5, so it is the one machine whose rows are worth reading, and
**nobody has ever opened the page there** —
`LIVE-REHEARSAL.md` row 8.7, which unlike 8.6's needs no clock. And
`Weights or band floors changed.` is drawn on **no machine anywhere** and
cannot be until a second scoring policy exists, so the one sentence warning a
reader their yardstick moved is unverifiable by looking.

### What a user can see today

Five routes, a **one-row masthead** carrying the navigation and the market
clock, a **sticky status bar** at the foot of the viewport reporting the market
feed and backend health, and a **Security Explorer** a person can use rather
than only read.

**And since 2026-09-25 the landing page is a page rather than a placeholder.**
`/` draws **seven named regions** — `Market proxies`, `Market topology`,
`Sector performance`, `Movers`, `Unusual activity`, `Market breadth`,
`Current investigations` — laid out on a grid that restates its spans at every
breakpoint and collapses to one column at 390 with **breadth first**.
~~**Nothing on it holds a figure yet**~~ — **false since 2026-09-26: the first
region holds four, and they move.** **Story 4.2 is complete** — the landing page
carries `SPY`, `QQQ`, `DIA` and `IWM` with a price, a change measured by the one
shared `changeFromClose`, the shipped arrival mark, an honest sentence in every
absence state, and **one source note for the screen** naming both tapes. Behind
them is the seam four later stories go through: **the join** — a pure function
over the live map, a closes lookup and an `asOf`, which is what makes invariant 4
structural rather than instructed — carried to the browser on a fourth
market-stream frame type ([ADR 0038](docs/adr/0038-the-overview-aggregate-one-join-one-frame.md)).
**What no gated machine has ever seen is a proxy figure move against a real
feed**: on CI every proxy is `unknown` for ever, so `observed` and `stored` occur
only on a store with bars and the two-tape note only mid-session.

**And since 2026-09-27 two more of the seven hold figures, which is the half of
the page that computes over the whole universe rather than over fifteen
symbols.** `Sector performance` draws **eleven ranked sectors** (Story 4.3) and
`Market breadth` draws **three counts, a remainder and a net headline over 501
equities** (Story 4.4, 2026-10-07). Four things from them are load-bearing
further on. **The join sees all 516** since Task 4.4.4 — one call site,
`trackedTickers()`, with the fifteen proxies selected by a **positive**
membership set, because the negative filter it replaced would silently admit
every symbol a later story adds. **Breadth ships counts with a stated
population, not percentages** — `PRODUCT_SPEC.md` §9's sketch drew three
figures summing to 100 and carries a dated amendment saying why the shipped
region does not: a percentage hides its denominator, and the denominator is
_the part of the market we heard from in the last five minutes_, which on IEX
is a fact about our reach. The window is **5 minutes, measured** (Task 4.1.6),
applied to each bar's own `startsAt` and never to `ageMs`. And **the widening
cost 0.118 → 3.497 ms a batch**, of which the breadth count is **0.041 ms** —
**1.2%** — the rest being 518 `marketDateAt` calls inside `changeFromClose`,
handed to Epic 14 by name. **That pair of figures is a dated measurement of
Story 4.4 and is left standing as one; the attribution is still correct about
WHERE the cost is and the magnitude is now ~41% of it** (**by subtraction, not
by a re-measure**: 3.497 − 3.366 + 1.288 ≈ 40.6%, annotated 2026-10-12 by Task
4.9.3 because it sits three lines above this file's own _re-measure rather than
subtract_ rule, and because it is a different quantity from Epic 14's _about a
third_, which is 1.288 / 3.366 ≈ 38% of the attributed **term** rather than of
the **batch**). Task 4.8.7 took three
`Intl.formatToParts` reads out of `marketDateAt` on 2026-10-09 (3.366 →
1.288 ms over 518 instants) and Task 4.8.11 **re-took** the per-batch path on
the production artefact afterwards at **1.521 ms p50** — and then to **zero**,
because `publishObservations` now returns before the join when nobody is
attached. **Re-measure rather than subtract**: nothing has re-run the
join-alone arm since the repair, so breadth's and movers' shares of 1.521 ms
are unmeasured, and the products derived from 3.72 ms — 11.2 ms a cold `/`,
7.4 ms a placeholder route, 3.72 ms a resubscribe — are all pre-repair. A
naive rescale puts a cold `/` near 4.6 ms and **that is an estimate, not a
measurement**. **What no gated machine has ever seen is a breadth
figure at all**: CI's store has zero bars, so `measured` is 0 and every gated
run renders the honest-nothing state. Since Task 4.4.7 the **DOM order is the
≤860 order** — `breadth, sectors, movers, topology, unusual, investigations` —
so at ≥861 the six tab stops deliberately run across a column-major grid;
that cost, its argument and its reversal trigger are in `MarketOverview.tsx`
and `docs/GAPS.md`.

**And since 2026-10-08 a fourth region holds figures, which is the first thing
on this screen that answers _where should I look_.** `Movers` draws **two
ranked lists** — `GAINERS` and `LOSERS`, **five rows each** — over the same
501 equities and the **same single eligibility pass** `Market breadth` counts,
each row carrying its rank, its **ticker**, its company name, its price and
its change. **Each list holds only rows whose direction matches it**, so a
one-sided market draws one full list and one short or empty one rather than
five gains under a heading saying `LOSERS` — and the short list is padded with
**held rows**, because without them 5 → 2 shrinks the region by 81 px and
steps the whole lower page at the two widths where the grid rows are untied.
**The region is one height in every state at every width**, measured across
twenty-two of them — 466 px then, and **491 since Task 4.7.4's age clause**
(2026-10-11), which reserves a third line because it wraps at 390.

Four things from it are load-bearing further on. **A top-N is a SELECTION, not
a reduction** — every row carries its own key, so ordering, uniqueness and the
two lists' interleave are checkable **from the frame**, the population falls
to `GET /securities`, and **the cut** is reconstructible in the session basis
from `lastCloses` and in the live basis from the **snapshot-beside-aggregate
pairing**, which is race-free because `sendSnapshot` has no `await` between its
two sends. **The ranking is server-side and the frame ships the answer** —
1,243 bytes, 124.3 a row, against the 60,636 a widened `figures` would cost.
**The region states its own denominator**, because a top ten over the ~466
heard from may show ten securities that are **not** the ten biggest movers and
a ranked list looks equally confident either way; the sentence comes from the
one builder breadth's footer uses, in two grammars keyed on the basis the wire
sent. And **the ranking rule has one home and is no longer named for sectors**
— `moveRankingKey`, `compareByMove` and `selectMovers` in `packages/shared`,
with `one-comparator-for-the-order-of-a-move` refusing a second, keyed on **two
moves either side of one operator** rather than on `.sort(`.

~~**What a reader still cannot do is click a mover through to its security
page**~~ — **false since 2026-10-09: Story 4.6 shipped, and the landing page is
now a place you LEAVE from.** `/` holds **twenty-four destinations** — the four
proxy tickers and every ranked sector and mover row — each opening its security
page by pointer and by keyboard. **A sector row opens its benchmark ETF**, the
only row whose destination is not the thing it is named after. The original
sentence is left standing because its reasoning is why the story ran at all: a
list of names nobody can open invites the wrong repair. **And what no gated
machine has ever seen is a mover**: CI's store has zero bars, so the frame
carries `eligible: 0` and two empty lists for ever.

Five things from it are load-bearing further on. **The figure is never the
link** — only the ticker token is activatable, because a reader dragging to
select a price must not navigate, and the focus ring clears the price's ink by
**+1.20 px identically at all four widths** (photographed at 8×, not computed;
a pass rather than a comfort, and a gap or an inset would move `.cell` off
`16 + 26 + 16` and take the seven-region grid with it). **The destination is
resolved at render from the row's own identity**, so on a screen where every
row re-orders under a live feed the activation race is **unrepresentable rather
than managed** — and what holds that is `one-home-for-imperative-navigation`
over **every shipped source file in three trees**, because the first version of
the check, four tokens over the four directories that draw rows, was **green on
the file Epic 5 writes**: a new region is a new directory by this repository's
convention, so the clause a re-implementer cannot avoid is the **corpus**, not
the token. **A row with nothing behind it is not a link at all** — the eleven
reserved sectors carry the sector **slug** as their symbol and the held pads
carry non-breaking spaces, and `visibility: hidden` plus `aria-hidden` do
nothing whatever to an `href`; the repair needed **two** sites, because
`RankedList` was passing its quiet group `held={undefined}` as a hard-coded
constant and throwing the producer's answer away one file downstream.
**Arrows clamp and do not wrap** across four roving groups keyed on
**symbol** — a ranking is not a ring, and a held index is a second,
disagreeing copy of where focus is. And **`Region` is a tab stop
unconditionally** ([ADR 0039](docs/adr/0039-a-region-is-a-tab-stop-unconditionally.md)),
because a tab stop must not appear and disappear under a reader — which also
means **axe can never report these regions again**, since
`scrollable-region-focusable` is silent while the scrolling box contains
something focusable. `expectEveryRegionIsATabStop` replaces it on both routes
that draw regions.

**And one premise this epic had been quoting is false.** _No region on `/`
scrolls at any of the four widths_ was four **width/height pairs**, not four
widths: re-measured at thirteen pairs, `Unusual activity` scrolls at
**1440×680** and `Market topology` at 1440×500, because row 1 of `.regions` is
a length with no content floor while rows 2 and 3 are
`minmax(min-content, 1fr)`. The mirror is worth as much — **0 of 8 regions on
`/securities` at every pair**, the 18,893 px table included, because the long
table scrolls the page.

**And since 2026-10-10 the landing screen says one fewer thing, which is the
only visible outcome of a thirteen-task measurement story.** Story 4.8
measured what this screen costs, and the one thing it changed on screen is a
**removal**: the source note drew `COMPUTED · Oct 9 · 21:42 EDT` under four
closes that were four weeks old, and that instant was **when the page was
opened** rather than a fact about any figure above it — `computedAt` is when
the join ran, and the gateway runs the join on every connect. The note now
dates the **observation** (`OBSERVED THROUGH · Sep 25 · 14:01 EDT`) and draws
no instant at all where nothing has been observed, so on every store with no
live feed a line goes away. Two consequences worth knowing: the same screen
hours later is now the **same string**, because two frames differing only in
`computedAt` are the same claim; and `the-overview-note-dates-an-observation`
fails the build on a reader that reaches for the process clock again, in two
conjuncts, the second of which earned its place by catching the defect a
one-conjunct draft reported `52 invariants hold.` against.

**What the screen costs is now measured rather than argued, on a production
build, and it is not in breach.** Per applied batch on `/`, net of a quiet
control driven at the same cadence: **3.7–5.1 ms** of main-thread work, of
which the aggregate is **2.8–3.9 ms**; **0** `longtask` entries in seven arms;
worst rAF gap **17.7–17.8 ms** against a 16.7 ms quantum; largest single task
**4.5 ms**. On a cold load: **447 nodes and zero `<tr>` at 518 securities,
identical at 20**, 0 tasks over 50 ms on 10 of 10 loads, one 50.9 ms frame.
And the **count** rather than the timing, which is the arm load cannot
corrupt: **2 renders per applied batch** on `/`, `/securities` and
`/securities/:symbol` and **1** on the three routes that draw no overview at
all — at the feed's measured **6.8–16.1 batches a minute**, 13.6–32.2 and
6.8–16.1 renders a minute, from **0** before Story 4.2. Three caveats travel
with every figure above and are not optional: the cadence is **furnished**
because no offline feed in this repository produces it, every **Node** figure
is a tight-loop upper bound while every **browser** figure is not, and the
whole set is **local rather than deployed**.

**Two repairs shipped inside it, both invisible.** `marketDateAt` read the
market formatter's parts three times per answer and used one — 1,554 reads for
518 conversions — and now reads them once: **3.366 → 1.288 ms** over 518
instants, in the one module both sides of the wire share, with no rendered
string changed and `market-date-reads-the-parts-once` holding it, because the
delegation that undoes it is the better-looking code. And the aggregate join
**ran with nobody attached**: `publishObservations` evaluated it as an
argument to a broadcast over an empty client map, so a deployment with no
reader paid 10.3–24.5 ms of script a minute for a frame sent to nobody. It is
now two early returns that say which is which, and **0 joins over 500
bursts** — held by a behavioural assertion on the producer, because the wire
cannot see it: a broadcast to an empty map sends nothing either way.

**And Epic 14's trigger was evaluated a FIFTH time and did not fire**, with
its wording untouched and **one** new clause beside it for `/` — _the first
surface on `/` that renders one element per tracked security_ — priced before
it fires at roughly 24.7 → 60–75 ms of worst frame. `PRODUCT_SPEC.md` §28 took
**no third exception**; what it gained is a **method** (three channels, each
proved by a plant on the page that produced the figure) and a corrected
**unit** on its first one.

**What a reader still cannot do, from this story: nothing new, and that is the
point — it changed no capability.** What nobody has seen is the other half:
**no gated machine and no person has watched any of these figures against a
real feed.** Every arm was furnished or `provider=none`, on one laptop, and
CI's store has zero bars — so the per-tick cost of a real 16.1-batch minute,
the composition of each `bars` frame, and the deployed cold load are all
unmeasured and named as such. Two product defects were found and **routed
rather than repaired**: ADR 0028's 160 ms cover drawn over both plots during a
refill nobody asked for (5.6% of executions, `sample 0` every time, 0% at one
worker), and a `color-contrast` reading of **4.32:1** on the result surface's
active option, reachable on `main` today by typing a different letter.

**And since 2026-10-12 the landing page is honest when its data is not
arriving — Story 4.7, which changed what a reader sees in three places and
changed the chrome's type in a fourth.** `Market breadth` and `Movers` each
state **when the window they measured over ended**, beside the denominator
they already stated — `Nothing newer than Sep 16 · 14:02 EDT has reached us.`,
built once in `measured-set.ts` and read by both regions, and **absent rather
than empty** when nothing has been observed, which is CI's permanent state. It
is an **age, not a verdict**: no threshold, no status word and no connection
word. The instant is the observation interval's **end** — a bar's `startsAt`
plus the interval — because `t` marks the start of the minute a bar describes,
and the omission makes a healthy feed look behind, which is Task 3.3.4's defect
met one surface over. The claim reserves **three** lines rather than two, so
both regions are **491 px** at every width in every state rather than stepping
the page at 390. A **mover row whose company name has not arrived draws blank
room rather than its ticker twice** — `3 NVDA NVDA` was reachable on an
ordinary cold load, because `GET /securities` takes 174–277 ms against a frame
at 124 ms, and at 390 the price column is dropped so there was nothing between
the duplicates. A **region's head no longer outlives its content**: a thrown
`Movers` used to leave `Top 5 each way` — or `ORDER HELD` — over a box saying
the region could not be displayed. And the masthead's `MARKET SITUATIONAL
AWARENESS` renders at the **9px/9px its own rule declares** rather than the
11px/16px it had been inheriting through a `composes:`.

**And a reload during an outage stops contradicting itself.** The gateway
serves a joining or subscribing browser its **last broadcast** aggregate rather
than a recomputed one, so the top of the screen and the middle can no longer
disagree — four live prices over `none were heard from in the last 5 minutes`
was reachable by pressing F5. One `let` and one `??`, and it removed **two of
the three joins a cold `/` paid**; a process that has broadcast nothing still
computes on connect, deliberately, because withholding the frame would delete
two of Story 4.2's sixteen states from every out-of-hours visit. **The half it
cannot repair is the deploy**, and that is arithmetic: a restarted replica has
no memo and no market state, so it serves its first browser a thin aggregate
for the 45.8–46.5 s before its own feed authenticates. In `docs/GAPS.md`, owned
by a condition.

**And a phone stops receiving about 15 MB a session it never needed.** The
gateway published a `feed` frame **once per item of every inbound vendor
message and again on the vendor's `ping`** — a median of **332 frames a minute
in session** at 119 bytes, measured against the deployed gateway — and it
reached nobody's eye, because `sameLiveFeedView` had always suppressed the
no-op render. **Read it as bytes and battery rather than as a render repair**:
`/`'s two renders per applied batch are unchanged. The send site now compares
the **published** view, and the threshold decision that travelled with it is
the part to know: the `54.0 s` idle floor **was the defect**, so repairing it
made our own keepalive the browser's floor, and the answer was to re-derive
the **keepalive** — `KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3`
(**55 s**) — keeping **165 s** as three missed heartbeats of our own heartbeat.
The `~90 s` candidate this story floated is **below the post-repair floor** and
is withdrawn.

**Three things from the production that are load-bearing further on.** **A
content class is ONE AGGREGATE**: `main` is a pure function of the aggregate,
so `closes present`, `the feed stopped mid-session`, `the feed stopped with the
market shut` and `the backend unreachable` are **byte-identical over all five
content surfaces at every width**, and the collapse is declared in the data as
a class rather than counted — `rows.length - 1` is green on a **different**
collapsing pair, demonstrated rather than argued. **The degraded grid is a KEPT
spec** (`overview-degraded-grid.spec.ts`, thirteen states × four widths × seven
surfaces, 104 photographs behind a flag), because Task 3.10.9's grid was
deleted and took a repair with it that had to be re-derived two epics later.
And **`Region` catches its own dropped focus**: when the element that last held
focus inside it is removed while `document.activeElement` is the body, it
focuses its `<section>` — which is ADR 0039's own rejected shape arriving one
level down, at the twenty ranked ticker stops nobody considered there.

**What a reader still cannot do, from this story: nothing — and what is OWED is
a person.** AC 5b, a sitting on a real phone during a real session, is the
single row Story 4.7 ships owing, and it is the item `EPIC.md` says is owed a
person **before this epic ships a screen**. Three questions nothing mechanical
can answer are in front of it: at 390 the whole difference between _the market
is shut_, _the feed has stopped_ and _the backend is gone_ is **two cells at
opposite corners** of the viewport, with the sticky bar growing **109 → 149 px**
when the feed stops and **→ 169** when the backend goes too against **2 px** at
1440; the **2,000 ms floor** has never been met on a real network, so a radio
that crosses it draws four sentences saying _nothing is coming_ and then
replaces them with figures; and a **backgrounded tab's** word lags by a
throttled timer tick and the tab does not redial at all until
`visibilitychange`, for which no figure exists. Two defects were **routed
rather than repaired**: `ORDER HELD` stays on while a **re-taken** pin moves
every row (one `ArrowDown` re-orders all five and takes the reader one row
**up** the screen, and the focus recovery is a second trigger needing no key at
all), and a **degraded** region borrows the **deferred** region's hatch, so _a
gateway that is behind_ and _this is next year's_ are one picture.

Task 4.2.5
**renamed** the region from `Market summary`, which was a second
word for a concept the product already had (the `/securities` group heading,
and `Market proxy` on the security page) and which promised the broadest view
on a screen where three later regions summarise all 516. ~~The other six still
say what they are waiting for~~, in the `reserved` state Story 4.1 added to
`Panel`, which is ADR 0029's defer rule as a component rather than a spinner
that never resolves~~ — **false since 2026-10-07: three of the six do, and the
other three hold figures.** `Market topology`, `Unusual activity` and
`Current investigations` are still `reserved`~~ — **false since 2026-10-17:
`Unusual activity` draws, and two are reserved.** `Sector performance`, `Movers`
and `Market breadth` are Stories 4.3, 4.5 and 4.4, **all three of which have
shipped** (the last on 2026-10-08)~~ — **and false again since 2026-11-01:
only `Current investigations` is still `reserved`.** `Market topology`'s own
reversal trigger — _the first commit that renders a graph node_ — fired, and
the interim layout reverted to the canvas's end state exactly as that
trigger's own wording promised: Story 6.2. ~~One
of the seven belongs to a later epic by name now —
`Current investigations` is Epic 7+'s.~~ — **and false a THIRD time since
2026-12-02: Story 7.6 filled it, so NONE of the seven is `reserved` and none
belongs to a later epic.** `Region`'s `reserved` state now has no reachable
call site on any route (`/securities` still defers three of its eight regions,
through a different component and without the hatch), which retired a browser spec's positive control
and left Task 4.7.11's _a degraded region reads as one nobody has built_
**undischargeable** rather than open — `docs/GAPS.md` carries it, owned by the
condition _the next region deferred on this screen_. What the screen must **not** grow is a second
clock or a second connection word; `pnpm invariants` refuses both by name.
They can type `nv` and open NVDA; the address becomes `/securities/NVDA` and a
cold link works. **The field that does it is on the page's heading row since
2026-09-16**, opposite the title rather than under it, which is also what
retired the route description, the field's drawn label and the panel's
_"Showing a default security"_ notice — three sentences that existed because the
top of the screen was a column of prose beside a void. That screen is `PRODUCT_SPEC.md` §8.3's seven regions, of which
~~**three hold something**: the identity block, the **Price** region and the
**Volume** region. The other four are placeholders naming the epic that fills
them, and that is on purpose.~~ — **false since 2026-10-13: four do, and the
fourth is Epic 5's first figures on any screen.** ~~four do~~ — **FIVE do,
corrected 2026-10-29 by Task 5.7.4.** The sentence above was written for Story
5.1's `Relative performance` on 2026-10-13 and went false the **next day**, when
Story 5.2 filled `Abnormal-move indicators`. Counted from
`SecurityExplorer.tsx`: the identity block, `Price`, `Abnormal-move indicators`,
`Volume` and `Relative performance` hold something; `Connected securities`,
`Relevant filings` and `Anomaly history` are placeholders — and since today
**only two of those three name an epic**, because `Anomaly history` names a
condition instead. ~~FIVE do~~ — **SIX since 2027-01-02, and the count of
placeholders is TWO**: Story 8.7 filled `Anomaly history`, whose own condition
(_the first story that needs a score for this security from more than one past
session_) fired exactly as worded. `Connected securities` (Epic 6) and
`Relevant filings` (Epic 9) are the two that remain.

**And since 2026-10-28 that region leads with a SCORE, which is the sentence this
epic exists for and the first 0–100 figure this product has ever drawn.**
`Abnormal-move indicators` opens with `61 / 100` beside a band chip, `2 of 3
factors contributing · max 75`, and a **ledger** — one row per factor carrying
its **weight**, its **contribution**, and a ≤24-character reason for an absence —
whose column **sums to the figure above it on screen**. `/`'s `Unusual activity`
ranks by the same score, with the day's band stated **once** in the region's head
(`TOP 10 · ALL EXTREME`). [ADR 0046](docs/adr/0046-what-a-composite-score-is-what-it-refuses-and-where-its-guarantee-ends.md)
is the decision.

**Six things from it are load-bearing.** **The explanation is a LEDGER rather
than prose**, because the factor figures are already drawn ~100 px below and
restating them is two homes for one fact — so it carries only what the factor
bands cannot. **Fixed arity is how a variable account is reserved**: one row per
factor in **every** state, so a 3-of-3 and a 0-of-3 are byte-identical in height
— `Movers`' held-row lesson generalised from rows to clauses. **The band floors
are DERIVED** — `32 / 63 / 73` from 34,318 measured scores, selected by the
inequality `elevated ≤ 40 < high` because a one-factor score caps at 40 and
_less evidence must mean less claim_; that inequality rejected p75 = 49, which
would have made every reduced-factor score `normal` for ever. **No imputation and
no renormalisation**, so a reduced-factor score means _at least this unusual, on
the evidence we have_ and both the count **and** the maximum travel. **The volume
factor is a STATED ABSENCE, unconditionally** — `0015` stores a median and a
dispersion, **not a distribution**, so no security has a rankable volume figure
anywhere. And **a score cannot be constructed without its explanation** — a
compile error about which module minted it, a **test** that the number is right,
and across the wire **a reader that re-adds the published contributions and
refuses the section when they disagree**, which is stronger than the type claim
it replaces.

**What no gated machine has ever seen is a score at all** — CI has zero bars, no
provider and no composite generation, so `0 of 3` is its permanent state. **But a
score DRAWS on an ordinary laptop**, which no earlier figure in this epic did:
the excess factor needs only **stored daily closes**, so `LIVE-REHEARSAL.md` row
**5.6** is the first row in that ledger a sitting can actually clear.

**And one defect in this epic's own shipped code was found by building on it.**
The excess factor had been ranking a **session-to-date** move against a
**five-minute** distribution — `58.8%` of the universe sat at its own 99th
percentile, and the error **grew through each session** because `changeFromClose`
does. The price factor beside it was span-consistent; **nothing compared the
numerator's span to the baseline's**, which is why it survived a review, a
migration, a nightly pass and two merges. Repaired, with the guard it was
missing, and the repaired distribution reproduces an independent instrument's
mean rank **46.08 against 46.09**.

**And since 2026-10-20 that region carries a SECOND band — and on every machine
that exists it draws a refusal, which is Story 5.5 and is the point rather than a
shortfall.** `Abnormal-move indicators` gained
`VOLUME PER MINUTE · 4.1× typical · median minute of 60 sessions · same 5-minute
bucket · today excluded · Measured on IEX · baseline on IEX` — and what a reader
meets is one of **six** refusal sentences.

**Which refusal, and whether the figure draws at all, were both WRONG here for a
day — corrected 2026-10-21 from the first deployed nightly pass, which is the
only machine that can answer either.** This file said _most often `No IEX volume
history for this security`_ and _drawn only in Storybook_; the pass for session
2026-10-20 says both are false, in **opposite directions**:

```
volume baselines on iex for 2026-10-20 — measured 512, split-refused 4,
  no same-tape history 0 (no row written)
volume buckets — 4 drawable of 39928 with samples, 39924 too few sessions,
  0 zero volume, 8 empty; 2164895 minute samples, target 5% relative SE
```

**`no-same-tape-baseline` is ZERO on the deployment** — every tracked security
has _some_ `iex` history, because `live-bar-writer.ts` has been running since
2026-09-23 and writes every security the socket carries. That refusal is the
permanent state of **CI and every laptop**, where the tape is empty entirely, and
it is **not** what a reader of the deployed product meets. The refusal they meet
is **`too-few-sessions`** — `Too little history — 80 IEX minutes at this time of
day` — at **39,924 of 39,928 buckets (99.990%)**. And **4 buckets ARE drawable**,
so the figure is reachable on the deployed product rather than only in Storybook:
0.010% of the time-of-day space, which means a reader meets it only by opening
one of four `(security, 5-minute bucket)` pairs, so **nobody has seen one yet and
it is no longer true that nobody can**. The arithmetic confirms the shape:
**512 × 78 = 39,936** buckets, 78 being the five-minute buckets in a 390-minute
session, with 8 empty.

**The lesson is this file's own rule arriving on its own content.** Both false
claims were _predictions_ dressed as descriptions — written from what the local
and CI stores do, where there is no `iex` tape at all, and the deployment is the
one store whose `iex` tape is nine days deep. A refusal taxonomy cannot be ranked
from a machine that can only reach one of its members.

**Why, measured rather than argued, and it is the most consequential measurement
in this epic.** This repository's coverage figures had always been
**minute-presence** shares; **nobody had ever measured IEX's share of VOLUME**.
Taken against the deployment: **3.54% for `NVDA`, and 3.54%–15.19% across six
securities — a 4.3× spread running INVERSELY with liquidity**, while minute
presence is 81.6%. So an `iex` numerator over a `sip` baseline would render
`4.1× typical` as **`0.11×`** — **12× to 45× too low depending on the security**.
The story's own guess was `0.3×`; it understated it threefold.
[ADR 0045](docs/adr/0045-a-cross-tape-comparison-and-what-a-ratio-is-a-ratio-of.md)
is the decision, and it governs **more than volume**: before comparing two market
figures, ask whether the quantity is a **ratio within one tape** (scale-free, and
why the live `iex` return may be ranked against a `sip` baseline — a comparison
this product had shipped since 2026-10-14 **with no decision record**) or a
**level across tapes** (volume, traded value, trade counts — refused, because the
share _is_ the quantity). Epics 6 and 9 meet it first.

**Four things from it are load-bearing.** **The figure is a RATE and its label
says so** — `Σvolume / spanMinutes` against the median of **one** minute, drawn
under `VOLUME PER MINUTE`, because `5 × median` is _the typical five-minute
volume_ and **the median of a sum is not five times the median of its parts**; a
partial span is **refused**, and `× 5/k`, `/ k` (the same imputation rearranged,
**biased upward** because the minutes a single venue misses are the quiet ones)
and `/ 5` are all wrong. **The absence is DATED rather than permanent, and
arithmetic rather than access**: the same-tape `iex` baseline began 2026-09-23,
and one printed decimal needs a counted `n` the data lacks — `NVDA`, the best
case in the universe, has **80 samples** a bucket, **10.65%** relative standard
error, and needs **132 sessions**; on the _better_ tape at _full_ depth
**38,448 of 40,248 buckets still refuse (95.5%)** and 173 of 516 securities have
**no** drawable bucket. **The tape is in the KEY** of
`volume_baselines` — `(security_id, observed_at, feed)` where ADR 0044's earlier
tables key on the session alone — because a tape choice carrying a reversal
trigger can flip, and a flip against a session-only key would **rewrite every row
with nothing recording that the meaning changed**. And **a live defect in Story
5.3's shipped baseline was found by shaping this story and repaired first**: the
nightly window ended on a **tape-blind** ledger the IEX writer advances, and it
**fired in production on 2026-10-15 at 09:07 ET**, stamping a generation _for a
session that had not opened_ and labelling 59 sessions of data 60 —
`59 × 390 = 23,010` against the deployed `sipRows`, exactly.

**What no gated machine and no person has ever seen is this figure at all**, and
`LIVE-REHEARSAL.md` row **5.5** is the first row in that ledger that is
**unwatchable rather than unwatched** — the figure arrives on a **date nobody
controls**. Its **first half is watchable today**, though: the refusals are the
shipped product, and whether six of them in one region read as careful or as
broken is a question only a person answers.

**And since 2026-10-14 that region says how UNUSUAL the move is, which is Story
5.3 — the first figure in this product that compares something against its own
history rather than reporting it.** Beside the return: `99th percentile`, the
**counted** sample it was taken against, and the sample's **shape** —
`of 4,620 5-minute returns · all times of day pooled`.

Five things from it are load-bearing. **The expensive unknown was not
expensive**: the story was built on a derived 4–13 minute full-universe pass and
the measured one is **11.78 s warm, 20.67 s cold** over 48.8 M bars, because a
per-security read is **538 blocks at ~45 rows a block** — a correlated heap, the
bandwidth regime rather than the **120 provisioned IOPS** one. **The baseline is
a nightly job keyed by the session it is FOR**
([ADR 0044](docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md)),
in `backfill.yml` after the fill, with its window-end column named `observed_at`
**deliberately diverging from ADR 0042** so Epic 13's plugin covers it
structurally. **Story 5.1's decision to fetch adjusted bars from the provider is
REVERSED**: the store is read and a **split guard detects a discontinuity and
refuses** — which answers `PROVIDER.md` §3.5 rather than skirting it, because
that objection is about a _wrong adjustment_ being invisible and a refusal is
visible by construction. It refused **5 of 516** on the real store, four on exact
split factors (`CRWD` 0.2501, `APH` 0.5017, `MNST` 0.5084, `DD` 3.0639), two of
them **above 1.0** — which is why the bound is a ratio and its reciprocal rather
than a percentage. **The minimum sample is derived, not chosen**: an integer
ordinal means the last digit is one percentile point, so `50/√n ≤ 1` gives
`n ≥ 2500` exactly, and **11 of 511 securities refuse today**. And **`n` is
counted, never a constant** — min **737**, max **4,620** — so
`PRODUCT_SPEC.md` §11's own `99.1st percentile` example carries a dated
amendment: integer ordinals are what 4,620 samples support, and `100th` is never
printed because above the highest order statistic there is no sample.

**What no gated machine and no person has ever seen is a percentile, drawn or
refused** — CI has zero bars and no provider, so it exercises only the refusal
path. `LIVE-REHEARSAL.md` carries row **5.3** unwatched, the third this epic
owes, and the figure is **checkable against nothing on screen**: its inputs are
60 sessions of a table the browser never reads, so the only external check that
will ever exist is a person with a public five-minute chart.

**And since 2026-10-14 `Abnormal-move indicators` draws too, which is Story
5.2 — so two of the three regions this epic was given now hold figures.** For
the security on screen: its **5-minute return**, the two instants it was
measured between, `observed k of 5 minutes`, and the tape it came from
(`Measured on IEX` — the window is the live feed's, and the chart a few
centimetres away says `All US exchanges`). No score and no band; those are
Story 5.6's.

Four things from it are load-bearing further on. **There is now a SECOND
in-memory structure beside `currentMarketState`** — `trailing-window.ts`, six
to seven minute bars a security, **~1.02 MB** at universe scale against the
0.2 MB latest-only costs, evicted on each bar's **own `startsAt`** and never by
count, because six bars on a security at `ERIE`'s 2.1% coverage span hours.
Story 3.5's _there is no series in memory_ is qualified rather than withdrawn:
this is six bars, not 390, and anything wanting a **series** still assembles it
from the store. It is a **sibling** rather than a widening, so two homes now
hold _the newest bar_, with a reversal trigger. **The figure is REFUSED rather
than stretched** — a 5-minute return is measured between two bars whose own
`startsAt` are exactly five minutes apart, and `ERIE` would otherwise produce
_"the 5-minute return"_ between bars **47 minutes** apart; there are **four**
refusal kinds on the wire rather than one, because the surface has to tell
_nothing observed_ from _no bar five minutes back_. **It rides a FIFTH
market-stream frame type, scoped to one symbol — 298 B measured** — against the
**+54,525 B a frame** (+82%) a field on every observation would have cost at 516
subscribed, which is the 183× that decided it; `MARKET_STREAM_MESSAGE_TYPES`'
_"closed"_ comment is deliberately re-opened and the subscribe message now
carries a `focus`. And **this product spells `5` twice for two different
quantities** — an eligibility cutoff over a population and a measurement span
between two endpoints of one security — which
[ADR 0043](docs/adr/0043-two-five-minutes-a-freshness-cutoff-and-a-measurement-span.md)
keeps apart and `one-home-for-the-observation-window` now distinguishes **by
name rather than by shape**.

**What no gated machine has ever seen is this figure at all, and it is more
unreachable than the one above it**: the window is process memory fed by the
live socket with **no store-backed fill**, so it is empty on every gated run,
empty for the first five minutes of every deployment, and has never held one
entry on any machine not serving a real market. `LIVE-REHEARSAL.md` carries row
**5.2 unwatched**, and `pnpm invariants` refuses Epic 5's close with it.

**And since 2026-10-17 a reserved region on `/` draws, which is Story 5.4 — so
~~five of the seven hold figures and the landing page is finished~~ — **false
since 2026-12-02: five of the seven then, SEVEN of seven now, and the landing
page is finished NOW rather than then.** Story 6.2 filled `Market topology` on
2026-11-01 and Story 7.6 filled `Current investigations` on 2026-12-02; this
sentence also called 5.4's the **last** reserved region, which it was not —
two were still hatched on the day it was written.**
`Unusual activity` lists the **ten** securities whose last five-minute move sits
furthest out in **their own 60-session history**, ~~ranked by the price
percentile and drawn as an **ordinal** (`99th`) with the word `percentile` in
the list heading and spoken whole — **no band chip**, because
`packages/shared/src/anomaly.ts` deliberately holds no score→band boundaries and
the four bands belong to Story 5.6's **composite**~~ — **false since
2026-10-28: Task 5.6.7 re-based the region on the composite.** The figure is a
score and the band is drawn — **in the region's HEADING rather than on the
row**, which is the paragraph below this story's six. The struck text is left
standing because the refusal it records is why the chip had a stated reversal
condition to fire, and because that condition's own wording is what later
argued the chip back off the row.

Six things from it are load-bearing. **The figure it ranks is a MAGNITUDE**
(`Math.abs`), so a **−9% crash and a +9% spike drew an identical row** until a
tinted `▲`/`▼` shipped — glyph and sign carry it, hue only reinforces, and
`DirectionGlyph` was **extracted** from `PriceChange` rather than copied. **The
region could not hold one row where it was reserved**: its own chrome is 161 px
against a row-1 length resolving to 161 px at 1440×900, so **zero rows fitted at
every viewport height**, and the repair was a **re-area** giving `Market
topology` **both columns** (1392 × 161 at 1440, height still tracking `82vh`) —
`MARKET-OVERVIEW.md` §1.4's trigger firing a second time, on a mechanism its
wording did not describe, with the condition widened to cover **displacement**
and not only filling. **It has two bases, read off the frame and never a clock**:
the live return in session, and out of hours **the last session's ranking from a
nightly row** (ADR 0044's shape, **two** tables because a refused security gets
no row and the footer must still be honest) — with a measured asymmetry, that the
stored ranking is compared against a window **containing** the sample, so
`above_sample` is false on **all 485 rows** and `>99th` is reachable in session
and never out of hours. **It states three populations and a cut** from the one
builder, and the screen's source note gained a **third term** for the baseline's
`sip` tape, which is invariant 6 for a figure resting on stored bars the page
could not previously attribute. **ADR 0040's primary trigger FIRED and two of the
three consequences its own text predicted did not happen** — `windowMinutes` is
still one number per frame and the shared eligibility pass did **not** split (a
second pass plus an intersection, with breadth's and movers' output proved
byte-identical **on the producer**) — while **ADR 0038's frame-grain trigger was
evaluated twice and did not fire**, because a lookback is not a cadence. And
**Epic 14's backend condition fired**, priced at **0.474–0.509 ms p50 a batch and
946–1,015 ns a security**, 2.8× the breadth-plus-movers work already on that
path, tight-loop and local.

**What no gated machine and no person has ever seen is a single row of it.** CI's
store is 516 securities with **zero bars and no baseline generation**, so
`heldThrough()` is `undefined` for ever and the region renders the honest-nothing
state on every gated run, permanently; the local store has no `iex` row and no
provider, so only the **session** basis has ever been seen, on one laptop.
`LIVE-REHEARSAL.md` carries row **5.4 unwatched** — the fourth this epic owes and
the first on the landing page — and `pnpm invariants` refuses Epic 5's close until
it is filled.

**And since 2026-10-28 that region ranks and draws the COMPOSITE, which is Task
5.6.7 and is the two surfaces finally agreeing about what is ranked.** The row
is `61` where it was `99th`, and the region's head says `TOP 10 · ALL EXTREME`
where it said `TOP 10`. **Both arms moved in one change and the coupling is the point**: a
composite in the comparator with an ordinal in the column draws row 1 at `85th`
above row 2 at `97th` — a visibly mis-ordered list with every figure on it
individually correct — and the `session` arm runs about 80% of the week and
permanently on CI, so that would have been the deployment's ordinary evening
state rather than an edge case. The session arm reads
`session_composite_scores` **beside** `session_return_percentiles`, which
`0017` §2 keys on the same session's close for exactly that, and it **refuses to
mix two sessions' halves** rather than dating one pass's counts with another's
scores.

Five things from it are load-bearing. **The COHORT rule is AC 3 arriving at a
ranked surface** — two scores are comparable **iff computed over the same factor
set**, so the region ranks within the largest cohort, names it on screen (`a
score on 2 of 3 factors, to a maximum of 75`) and **counts** the rest; ranking
across cohorts systematically promotes the **worst-covered** securities, because
a score from fewer factors has the higher variance. It is **correct and
invisible**: `{price, excess}` is the sole cohort on every machine that exists
(485 of 485 stored rows, **0 single-factor scores**), so it is held by a check —
`a-ranked-score-list-is-one-cohort` — rather than by a test, because **a test
over today's fixtures is green with the partition deleted**. **`scored` changed
meaning and the nesting chain gained a link**: a refused price factor is an
**absent factor** rather than a dropped row, so it is `rows ≤ cohort.scored ≤
scored ≤ eligible ≤ tracked`. **The band is a property of the DAY, so it is
stated ONCE in the heading** — and that is the owner's change on top of this
task, taken by looking at the rendered page rather than by any check. A chip
shipped in a fifth track for an afternoon, 76 px of a 308 px row — **25%** —
which squeezed the name to **57 px**: `Dominio…`, `The Kra…`, `3M Co…`. The
measurement is why it went: **1 distinct band in the top ten**, against 16
`extreme` securities in the whole universe, with Task 5.6.3 having already
measured all ten rows sharing one band in **35 of 77** instants — which is the
chip's own argument (_it stops being a property of the selection and becomes a
property of the day_) carried one step further. The head slot now reads
`Top 10 · all extreme`, or `Top 10 · led by extreme` where the ten do not share
one; the **span** (`extreme to elevated`) was refused on a measurement, at
201.28 px against the **171.7** the slot has at 308 — and the failure there is
not a clipped word but the region title **wrapping**, because `.headings`
carries `min-width: 0`. The row is **four tracks** again and probes
`15 68 145 44` at 1440 and `15 64 161 44` at 390, so the **name is 145 px**
against 57. **A chip taller than the row's line box steps the whole lower page,
and only `pnpm probe` can see it** — the first draft gave it `--space-4`
vertically, 24 px in an 18 px line box, and every row came out **33 px instead
of 26** with the list **329 instead of 269**, **green on all 3,652 unit
tests**; `.bar` and `.price` each paid for that class once at 390 and this time
it left a **check** rather than a comment. And **there is still no amber on
`/`** — `market.css` resolves `--anomaly-high`, `--feed-stale`,
`--service-degraded` and `--provenance-synthetic` all to `--palette-amber`, so
a chip here would have put this region and the chrome's degraded words in one
hue on one screen; the heading carries the **word** and spends none of the
ramp, which `amber-appears-once-in-the-rail` also enforces. The collision stays
Story 5.6's, on the security page, where Task 5.6.8 photographs it.

**The per-batch cost was re-taken rather than estimated from**, which is Epic
14's own condition firing: **0.282–0.309 ms p50 a batch and 564–616 ns a
security over three interleaved runs**, against breadth-plus-movers at
0.156–0.166 ms on the same path — **1.8×**, where the percentile-only pass was
2.8× in its own run. The absolute is **not** comparable across the two runs
(the calibrators differ by 2.5×) and every figure is a **tight-loop upper
bound**. Epic 14's `/` **frontend** clause was evaluated a **fifth** time and
did not fire — ten rows, not 516 elements.

**What no gated machine and no person has ever seen is a single drawn row.**
CI's store has zero bars, no provider and **no composite generation**, and the
local store has no `iex` row and no provider either ~~— so **the only place a
score has ever been drawn is Storybook**~~. `LIVE-REHEARSAL.md` carries row
**5.6 unwatched**, the sixth this epic owes and strictly more unwatched than
5.4's, which at least had the session basis on one laptop.

**The struck clause is FALSE and was corrected 2026-10-29 by Task 5.7.2.** A
composite **draws on an ordinary laptop** and did: Task 5.6.5 read `score 35 ·
band elevated · max 35` off the running backend on `/securities/NVDA`, probed on
the route at four widths, with the frame quoted verbatim at **625 B** — not a
furnished frame and not Storybook. The excess factor needs only **stored daily
closes**, which is why. `LIVE-REHEARSAL.md` had already carried this correction
and **this file did not**, which is the sentence above it being true of its own
author: recording a correction and propagating it are two obligations.

**What remains true is the first sentence, and it is the one that matters**: no
**ranked row** on `/` has been drawn by any machine or any person, and the
deployed common case — `2 of 3 factors · max 75` — has never been drawn
anywhere. `high`, `extreme` and any three-factor score are unseen, the last
being structurally unreachable while `0015` stores a median and a dispersion
rather than a distribution.

**`Relative performance` draws, which is Story 5.1 (Epic 5's first story).** The
security's own move, its **sector benchmark ETF's** and the **broad market's**,
on **one track anchored at zero** — the subject a bar, the two references
**ticks on that same track**, so the thing a reader wants is the **gap** rather
than three lengths to subtract by eye — with **two separately labelled derived
lines** above them (`behind by 2.20 pts`, `ahead by 3.78 pts`) and a footer
naming what the references are. **No backend change**: all three figures already
reached that route on the overview frame and were read by nothing there.
Nothing is ranked — three figures read against each other is not a ranking.

Five things from it are load-bearing further on. **The region REFUSES rather
than guesses**: two moves are comparable only if they are the same kind of move
measured from the same close, so one of each draws all three figures and
withholds the subtraction — each figure is true, only the arithmetic over them
is refused, and that state is reachable every day between the overnight backfill
and the next bell. **A derived figure is stated in words and never drawn as a
measurement** — `behind` / `ahead`, untinted, in **percentage points**, because
a security down 4.2% against a sector down 6.0% is _ahead while falling_ and a
tinted cell would say the stock rose inside a box whose other three figures are
red; the rejected fourth bar is drawn on the canvas beside the chosen treatment.
**The rail is an adjacency at `≥74rem` and an ORDER everywhere else** — the
route's own comment says the three Epic 5 regions share a column, which is true
at 1440 (the grid resolves **453 453 453**) and **false at 1024**, where two
land in column 2 and `Anomaly history` lands in column 1 with two unrelated
regions between them; nothing asserts it at any width and `docs/GAPS.md` carries
it. **One height in every state** — **240 / 240 / 240 / 302 px** across nine
states at the four widths, reserved band by band and never a `min-height`,
because the region sits in a column of three; filling it moved the lower page
**+74 px** (136 at 390) once, which is `MARKET-OVERVIEW.md` §1.4's trigger
firing and the owner accepting it. And **_nothing has reached us yet_ and _the
aggregate arrived carrying nothing_ are different sentences** — they were one
for a day, and the second is the state **every gated run is permanently in**,
where the region has three named rows of honest absence to draw instead of one
sentence saying the socket is quiet when it is not.

**What no gated machine has ever seen is a relative move at all**: CI's store is
516 securities and zero bars, so every comparison there is `No comparison yet.`
for ever, and **no person has watched this region against a real feed** —
`LIVE-REHEARSAL.md` carries row 5.1 **unwatched**, written before the sitting
rather than at the close, and `pnpm invariants` will refuse Epic 5's close until
it is filled.

**And the store now records point-in-time universe membership**, which is a
sentence about the database rather than the screen. `security_memberships` —
append-only, one row per transition, `effective_from` carrying the curated
file's own date and **no default on that column** — discharges in part the dated
qualification invariant 4 has carried since 2026-10-12
([ADR 0042](docs/adr/0042-membership-is-a-history-and-it-starts-the-day-somebody-writes-it.md)).
**The history begins on 2026-10-12 and says nothing about any earlier session**,
so a replay of one must refuse rather than fall back to today's roster. Nothing
reads it until Epic 13.

The other three regions are placeholders naming the epic that fills them, and
that is on purpose — though **`Anomaly history` is filled by no story in Epic 5**:
it was deferred at that epic's Gate 1 with a condition, ~~_the first surface
that needs a score older than the process_~~ **_the first story that needs a
score for this security from more than one past session_** — **re-worded
2026-10-29 by Task 5.7.4, because the original had FIRED without filling
anything**: Task 5.6.7's `session` arm reads a nightly table on roughly 80% of
the week, which is a score older than the process read by a shipped surface. And
**that region's placeholder now states the condition rather than naming an
epic**, which is the first one on any screen that does — it said `Epic 5 —
Anomaly Detection` while Epic 5 closed without filling it. **The condition fired
on 2027-01-02 and Story 8.7 filled it**, so _the other three regions_ above is
now **two** — `Connected securities` and `Relevant filings`.

Both plots draw real minute or daily bars on **one shared time axis**, answer
**one reading** from one crosshair, and can be driven by pointer or keyboard from
a single tab stop. A segmented control — `1D 5D 1M 3M 1Y` — moves both together,
and the window lives in the query string (`?sessions=21`). Changing it never
blanks the page: the last answer stays on screen until a newer one replaces it,
and a wait longer than 160 ms is covered by a pulsing panel rather than left
looking current. Every failure has an honest sentence and one `Try again` per
screen.

**And since 2026-09-23 nothing on it jumps when a window has no bars.** The
figures block used to leave the layout in every state with no readable series,
taking 90 px with it — so the chart, and the **window control the reader had
just pressed**, moved the moment an answer with bars replaced one without. It
now reserves its room, hidden, which is `.rail`'s idiom one row up; and
`.close` reserves an `8ch` column, so whether the price strip sits beside the
close or under it stopped depending on how many digits today's price has.
`VOLUME-AND-WINDOW.md` §83.

**And the screen says where its numbers came from.** One source note at the foot
of the region group — not one per region — states the adjustment, when the bars
were retrieved, and that sector and industry are **curated** rather than market
data; it names the series' own feed when the chrome cannot, which on a
deployment with no provider configured is every time. A short answer says how far
it reaches, in full instants. And the two empty answers are different sentences:
_no history stored for NVDA yet_ (changing the window will not help) against _no
bars stored for this window_.

**And the chrome says whether the data behind it is arriving.** Since
2026-09-19 the status bar's market-feed cell carries **two** facts — the venue
and the connection — read from a live WebSocket rather than hard-coded, on all
five routes. `LIVE`, `STALE`, `DISCONNECTED` and `REPLAYING` are shipped words
with one home, and a deployment with no provider renders **no connection word at
all**, which is the grid's `—` rather than a claim that something broke. Close
the backend under a loaded page and the cell says so without a refresh while
every number, every region and the venue stay exactly as they were.

**And since 2026-09-20 a price moves on its own.** The identity block's figure
is a live one when a live one exists, and it says so in three lines that change
together — `LATEST PRICE`, the figure, and `14:01 EDT · change from
2026-09-11's close`. Measured at 1× against the replay: **one change a minute,
one or two glyphs of a six-glyph number, and the leading digits did not move
once in four minutes** — which is why the undesigned version turned out to be
_nearly invisible_ rather than distracting, and why the decision that followed
was about peripheral vision rather than volume.

**Since 2026-09-21 it is marked.** A disc appears beside the figure and decays
over **900 ms** — and it fires when a **bar arrives**, not when the price
changes, so it says _a bar arrived for this security_ rather than _this price
moved_, which the `▲` already says. A **word** beside the instant —
`07:42 EDT · pre-market · …` — says when a price came from outside the regular
session, derived from the bar's own instant because §7.7 measured that nothing
on the frame distinguishes one. Under `prefers-reduced-motion` the mark does not
run and the qualifier's instant is what survives, asserted in a browser.

**And since 2026-09-21 the model underneath it is the whole universe rather
than whatever a page asked for.** Nothing on screen says so, and two repairs
inside that work are the only visible difference: **the three-line flash on
every security page load is gone** — the block paints the live figure in its
first frame, because the snapshot a browser is answered with is the backend's
own current market state rather than an empty map — and **a backend deploy no
longer strands every open tab on `DISCONNECTED`**, because the browser now
reads the close code and comes back in 500 ms on `1001 going away` against 2 s
doubling to a 30 s ceiling on anything else. One socket upstream carries 516
securities; downstream a browser receives only the symbols it subscribed to,
and one that stops reading is dropped at 1 MiB of buffer rather than queued for.

**And since 2026-09-21 the securities table is a market.** All 518 rows on
`/securities` carry a live price where one has arrived and the last stored
close otherwise, the change measured from the previous session's close, each
arrival marked with the same disc the identity block uses — firing **once a
minute as one burst**, because that is the shape the feed delivers, and still
for the 59 seconds between. The table never re-orders under live data (chosen,
and asserted), every row stays subscribed rather than only the visible ones
(measured: scoping bought a third of a cost it did not clear), and a tick costs
**37–40 ms of script on a production build with every row changing** after the
table's first memo boundaries — §28's _routine_ line met, with the cold load
still Epic 14's. §28's p95 has a figure at last: **68 ms** from the gateway's
send to the table repainted, at 518 subscribed, because every frame now carries
`sentAt`. A browser spec asserts a bar landing in a row against a store with
zero bars.

**And since 2026-09-23 the store can tell two tapes apart, which is a sentence
about the database rather than the screen.** `market_bars` carries a `feed`
column; every writer stamps it from the series' own provenance and a writer
that omits it does not compile; a window may hold a **second** tape as a
contiguous extension, and a served window's `provenance.sources` is derived
from the stored rows — one entry per contiguous run of tape, in the order the
bars sit, joined through `mergeSeriesProvenance`. ~~**Nothing on any screen
reads it yet**, and no deployed store holds two tapes until Story 3.8 writes
one~~ — **both halves ended on 2026-09-23, see the next paragraph.** The
migration was **two catalogue writes** and its deployed step took **1.251 s**
inside `deploy.yml`'s `timeout 120`. [`TAPE.md`](planning/epic-03-live-market-data/story-07-the-tape-on-the-bar/TAPE.md)
is the subject document and [ADR 0034](docs/adr/0034-the-tape-on-the-bar.md) the
decision.

**And since 2026-09-23 the deployed backend WRITES the session down, which is
the first thing in this epic a reader meets by reloading.** Open a security
mid-session, reload, and the chart still reaches the minute it reached before —
from `market_bars` rather than from a socket that has been running since the
page opened. Every complete minute bar the live stream delivers is stored with
its tape, for six and a half hours a day, by a writer that **never throws**
(it is called from the socket's own callback, so every refusal is caught per
security, counted and logged). **Both tapes are kept** — a minute may hold one
`iex` row and one `sip` row, because a stored bar is a record of an observation
rather than a cache of the best number — and the served read picks **one**,
preferring `sip`, because `toBarSeries` refuses bars that are not strictly
ascending and the alternative was a 500 on a page load.

The consequence is the part worth knowing before designing against it: **a
served window's `sources` describe the rows the ANSWER contains, not every tape
the store holds for it.** So the two-feed source note — `All US exchanges` over
`IEX` with the one-venue sentence, which this product shipped the code for two
epics ago and had never been able to show — is a **mid-session** state: any
window whose last session is today, while the market is open. After that
night's backfill the same window names one `sip` source, because every
regular-session minute then has a consolidated version. Measured against
production on 2026-09-23 after the backfill: `NVDA`, `1m`, one session, 390
bars, **one** source. The stretches that survive the night are **extended
hours**, which the writer keeps and the session fetch never asks for.
[`LIVE-SESSION.md`](planning/epic-03-live-market-data/story-08-storing-the-live-session/LIVE-SESSION.md)
is the subject document and [ADR 0035](docs/adr/0035-both-tapes-are-kept-and-what-a-record-is.md)
the decision — **+69% rows a year and headroom from ~2.6 years to ~1.5** **Amended 2026-09-25 at Epic 3's close: the store was measured rather than projected — 13.62 GB at 41% of the provisioned disk, which is **~2.1 years** of headroom at today's rate, and the `~1.5` assumed a two-tape growth that has **no signal in the measurement yet**. The figures here are the projection they were; `HOSTING.md` carries the reading.** — a
ceiling rather than a measurement, with the real figure owed by Story 3.11.

**And since 2026-09-24 the chart reaches the current minute and keeps
reaching it — which is the most visible thing in this epic.** Open a security
during a session and both plots extend, minute by minute, with no refresh and
no second request: the socket the chrome already had is joined to the series the
chart already drew, in **one** place (`withLiveEdge`), and the shared axis means
the price line, the volume columns and the time axis all grow from one value.
A **correction** replaces the minute it corrects rather than appending a second
one, keyed on the bar's own instant.

**Nothing is drawn on the arriving bar, and that is three decisions rather than
an omission** (Task 3.9.3): no treatment on the new minute, no seam where the
stored bars meet the live ones, and no partial-bar affordance — because there
**is** no partial bar anywhere in this product. A bar arrives ~0.5 s after the
minute it describes has **ended**, so every bar the crosshair can reach is
complete. The vocabulary for a drawn edge is Story 3.10's, beside the words for
a feed that has stopped.

**The crosshair works at the edge in both directions.** A reading **holds its
instant** when a newer bar arrives — it is a reading of a bar, not of _now_ —
and **updates in place** when the bar it names is revised, because a reading
that is stale about the minute it names is wrong in a way a not-the-latest one
is not. Both were true by construction, from `resolveRead` keying on the
instant (Task 2.13.7, built for a window change), and were measured rather than
assumed.

**And a burst costs 7–13 ms.** Measured 2026-09-24 on a production build:
**7.2–8.1 ms** of script at the default window and **12.3–13.2 ms** at 6,630
bars, net of a control, with **zero** frames over 50 ms across 160 bursts
against §28's 50 ms. 3.4× the bars costs 1.8× the script, because the plot is
**13 drawn elements at 6,630 bars** — ADR 0027's one-path silhouette, chosen
against a cold load, paying a dividend it was not bought for. `CHARTING.md`
§18. The **9,750-bar cap itself is unmeasured** and is Story 3.11's.

**And since 2026-09-24 a dropout costs a few seconds of chart rather than the
rest of the day.** When a page's socket comes back, the chart asks for its
series again and the minutes it could not hear arrive with it — because since
Task 3.8.3 the store has them whatever a browser's socket was doing, which is
why a mid-session **reload** already worked. So this is a reload without the
reload, and every constraint the task was written against — the ~15-minute
embargo, the ~3.3/s bucket, the `429` with no `Retry-After` — binds a request
to **Alpaca** and none of them is made. Nothing computes the gap's extent:
the window is the window and the answer to it is whole.

Two rules travel with it. **The refill is quiet** — no `loading`, no pending
panel — because nobody pressed anything, and the socket the 2026-09-23 watch
observed closed **38 times in 4h 36m**. And **a refill that fails changes
nothing**, because a page that was drawing a correct answer must not become an
error message over a request the reader never made. `LiveFeedView.resumes`
counts returns rather than disconnections, is a **counter** so two
reconnections are two fills, and is in `sameLiveFeedView` — a resume that does
not reach a consumer is a gap that is never filled on a page where every
number is right. Three further rules came from a browser flake that **read as
machine contention for four bisecting runs and was not**: a refill never
supersedes a request in flight, it keeps what is on screen unless that is
`loading`, and it runs **at most once a minute** — a floor rather than a poll,
because two reconnections inside one minute cannot have lost two different
minutes' bars.

~~**That floor is suppressing somebody else's defect.**~~ — **WITHDRAWN
2026-09-25 by Task 3.11.2, and the instrument was the fault.** The measurement
behind it — an ordinary page opening **three market-stream sockets in twelve
seconds** — counted every socket on the page, and **two of the three are
Vite's HMR connection**. Re-measured with the URLs printed: the **deployed**
page opens **one and holds it**; a dev page opens one plus a `StrictMode`
open/close pair 25 ms apart, which is the teardown being proved rather than
failing. **There is no churn.** The floor is kept on its own arithmetic — two
reconnections inside one minute cannot have lost two different minutes' bars —
and `e2e/specs/market-stream-socket-count.spec.ts` now asserts the real claim.
**The lesson is the part worth keeping: count by URL, never by event.** A
browser page holds sockets that are not this product's, and a number with no
URL beside it cannot tell them apart — which cost a suppression, two documents
and a task, and survived four days of being quoted rather than re-run. **The case it cannot fix** — the backend's own socket
dropping, which holes the store — is `docs/GAPS.md`'s and Story 3.11's.

**And since 2026-09-24 the degraded set has been photographed together, which
is the pass that keeps finding things no single screen shows.** Nine states
produced through the shipped socket path — a real close, a real `feed` frame,
a real `{"feed": null}` — at four widths and in greyscale, 45 photographs.
**No two states read identically, at any width.** What it found is a
**duplicate**: `BarSeriesPanel` drew its own `Market feed · All US exchanges ·
IEX` line a hundred pixels above the source note's ledger, having been written
two years earlier with a comment saying it would arm itself _the day the
second feed arrives_. It did; the surface that should own the fact had been
built in the meantime; it is deleted. `PROVENANCE.md` §14 carries the lesson
about the deferral pattern, which is the part that generalises.

Two things that came with it. **`docs/GAPS.md` entry 13 is discharged for this
grid by construction** — every row was reached by producing it — and re-owned
with its condition for the renderer-side grids that remain. And a standing item
was added rather than repaired: **the whole difference between _the feed
stopped_ and _the market is shut_ rests on one cell at the foot of the
viewport**, ~~which at 390 is below the fold~~ — **false, measured twice and
corrected 2026-09-25**: the bar is **sticky**, on screen at 390 at any scroll,
and it **grows from four wrapped lines to six** when the feed drops. What is
true is that the cell reads **`LIVE` for 165 seconds** after a client loses its
network, which is the monotonic watchdog and is `docs/GAPS.md`'s and Story
4.7's. **Story 4.7 kept the 165 s and re-derived the KEEPALIVE instead**
(2026-10-11, `DISCONNECTED_AFTER_MS / 3` = 55 s), and it widened the standing
item rather than closing it: measured over thirteen produced states, the
difference between _the market is shut_, _the feed has stopped_ and _the
backend is gone_ is **two cells at OPPOSITE CORNERS** at 390 — the masthead's
session word and the status bar's connection word — because all three states
carry one aggregate and `main` is a pure function of it. **Whether a reader
consults both corners is the one row Story 4.7 ships owing.** Three tasks decided, with
measurements, that every surface above it stays quiet; reversing that is a
conversation rather than a fix.

**And since 2026-09-24 the product is honest when its feed is not — Story
3.10, the epic's last feature story.** `live | stale | disconnected` has one
home, the status bar, with a sentence and the instant the data was good to;
every other surface on the security page stays quiet **by decision**, each
taken with a measurement behind it. Killing the feed leaves `main`'s text
**byte-identical** and raises no page error in any of nine produced states. A
quiet socket at 02:00 is `LIVE`, a quiet security is an **age rather than a
verdict** (no threshold, the row dated `Live price from 12:07` when behind),
and a dropout **fills its own gap** when the socket returns. The cell announces
a degradation and nothing else. `PRODUCT_SPEC.md` §36 carries a dated amendment
saying how the shipped sentence differs from its example and why.

**What they still cannot do, from this epic: nothing.** This paragraph has held
an item since Epic 3 opened and no longer does — the feature work is complete
and Story 3.11 measures and closes. ~~What is **owed** rather than missing is a
**person**~~ — **discharged 2026-09-25 by Task 3.11.8, and the sentence below
is left standing because it was true for nine stories.** `LIVE-REHEARSAL.md`
had dated rows for four stories and **not one was watched by a human** — every
row was taken by a headless browser or a Node client, which each row says on
its face — and whether that satisfied an exit criterion whose word is
_watched_ was the owner's call. **It did not, and the owner then took the
sitting**: the deployed product was watched during the 2026-09-24 session — the
securities table with live prices moving, a chart extending, the feed cell, and
a reload mid-session keeping today's bars — and nothing looked wrong. Three
empty rows (3.3, 3.8, 3.9) were filled by a **person**, the four instrumented
ones are corroborated, and note 5 beneath the ledger says exactly what a row of
each kind can claim.
The deployed backend reads `live` on IEX again since 2026-09-21 — the `406`
this paragraph used to describe is gone — and ~~`LIVE-REHEARSAL.md`'s rows for
3.4, 3.5 and 3.6 are empty until somebody opens the deployed site while the
market is open, which is one sitting~~ — **those three rows were filled on
2026-09-22, by a headless browser rather than by a person**, watching the
deployed site from 09:44 to 10:55 ET: prices moved, the table read as a pulse
rather than a flash, the socket reconnected three times on its own and came
back `LIVE` each time, and the chrome read `ALL US EXCHANGES` beside `LIVE`
while every live bar was IEX — which is invariant 6's own sentence, handed to
Story 3.10. Four notes beneath the ledger say what a headless watch cannot
claim, and each story's status leaves _a person looked_ to the owner. Story 3.10 owns what the page says when
the feed stops, and Story 3.11 owns the deployed re-take of every figure above.

### What is settled, and where the argument lives

These are decided, load-bearing, and expensive to rediscover. Each is summarised
in one line here and argued in full where the table below points:

- **This product draws with hand-built SVG, not a charting library** (ADR 0027).
  The constraint is a count rather than a taste: one element per bar at the
  9,750-bar cap is 9,790 plot elements and main-thread tasks of 137–254 ms. The
  axis is **session-ordinal**, and a mark derived from the window runs the full
  frame while a mark derived from the bars stops at the coverage edge.
- **Colour is never the sole encoding of anything.** The price palette differs by
  1.04:1 in greyscale, so hue is the entire difference; shape, sign, glyph or
  word must carry it. This has caught real defects, including one where four
  greyscale simulations passed against a chart that was wrong.
- **The window vocabulary, the per-bar mark and the answer that stays on screen**
  (ADR 0028). `1M` is twenty-one trading sessions, not a month; a count outside
  the five shows **no selection rather than snapping**. Amended 2026-09-14: a
  named window ends at the last session whose **bell has rung**, the in-flight
  rail sentence is withdrawn (it lived 3–68 ms, which nobody can read), and a
  wait over 160 ms draws a panel over the picture — never over a number.
- **The design language's source of truth is the design canvas**, not the
  document (ADR 0026): canvas → `VISUAL-LANGUAGE.md` → `tokens.css` →
  components, with one standing exception where a canvas value fails a measured
  accessibility floor.
- **A claim about data requires data, and a surface that owns nothing defers**
  (ADR 0029). Four rules that reach well past provenance: a fully-formed
  provenance record about **zero bars** is a false impression rather than a
  courtesy, so each clause renders only when its own data is present — and the
  rule governs _assertions_ too, which is why a deployed spec asserts structure
  and no figure; a surface may make the confident claim only when the thing that
  would license it has actually been read, which is why `StoredHistory` has three
  members and not two; the surface that owns the data owns the account of it and
  everything else points once and stops, never saying nothing; and **one fact has
  one home** — a drawn sentence and its spoken twin are one string with two
  renderings, and a second copy fails the build.
- **The market-stream wire carries a THIRD clock reading, `sentAt`, and it is
  read by nothing but an instrument** (ADR 0033). Every frame the gateway sends
  is stamped with the server's wall clock at the send, which is what finally
  made `PRODUCT_SPEC.md` §28's _server-received → application state_ measurable
  after three stories had carried it unmeasured. Four constraints travel with
  it and all four are somebody's measured defect: a **new** field rather than a
  second meaning for `startsAt`; never an input to the 165 s monotonic or 60 s
  wall-clock thresholds (`pnpm invariants` holds it out of `feed-liveness.ts`
  and both adapters); honest only as a **distribution** with n, because a
  server clock and a browser clock disagree and a negative sample is skew; and
  one per **frame**, 36 bytes measured, never one per security.

### What is open, with a named owner rather than a story number

- **A listening pass with a real screen reader — ONE item.** ~~SIX entries since 2026-09-24~~ — **stale, corrected 2026-11-06 by Task 6.4.4: ELEVEN entries since 2026-09-24, found while shaping that task rather than carried forward.** ~~ELEVEN entries~~ — **stale again, corrected 2026-12-14 at Story 8.1's own close: FIFTEEN entries** ~~FIFTEEN entries~~ — **stale again, corrected 2026-12-15 at Story 8.2's own close: SIXTEEN entries** ~~SIXTEEN entries~~ — ~~**SEVENTEEN since 2026-12-22, at Story 8.5's own close: the comparison chart's two-series sentence, which is worse than the sixteen before it in one specific way — it names a drawn series, so it has never rendered at all on a real route.**~~ ~~**EIGHTEEN since 2026-12-27, at Task 8.6.4: the synthesis block's deliberate silence.**~~ — **NINETEEN since 2027-01-01, at Task 8.7.5: everything `Anomaly history` says.** Four listener-only questions, and one of them is a defect a DOM shows plainly once somebody looks: on a landmark security the region hands a listener **`list, 0 items`**, because its four held rows are `aria-hidden` while the `<ul>` still announces — a structure promising content, immediately after a sentence saying there is none. The others are unanswerable from a DOM: a row reads aurally as **five unlabelled tokens** (`down Sep 11 price 61 elevated`) where visually it is five named columns; the clause that explains the ceiling arrives in the paragraph **after** the list; and the dominant-factor word has no label anywhere, which Task 8.7.3 raised visually and which is strictly worse aurally. **The count was stale for the SIXTH time, and this is now the argument rather than the anecdote**: six corrections to one number, each made by the task that happened to notice, is a line that cannot be kept true by discipline. The repair is mechanical — a check counting the standing entries in `docs/GAPS.md` against the numeral written here — and it is owed by the first task willing to write it. **One of the four was repaired the next day** — Task 8.7.6 gave the `<ul>` an `aria-hidden` keyed on whether any row in it is reachable, so a listener is no longer offered an empty list; the other three stand. The older text below is unchanged and describes the eighteenth entry. It is the first entry here whose subject is a region **chosen** to stay silent rather than one whose announcement nobody has heard — Story 8.4 narrowed this page to one live-region writer and a second is the defect that story protected against, so a listener meets this claim only by **walking into the panel**, where it is first in the body. Whether being handed the headline claim before the list, with no announcement, is right is unanswerable from a DOM. **Its source controls are also the first in this product whose accessible name is another element's own text** — each is the step row's own `description`, verbatim, which is what makes the two unable to drift and what nobody has heard read aloud twice in one sentence. **The count was stale for the FIFTH time** and was swept by the task that added the entry rather than by the one that should have: the implementer recorded the eighteenth in `docs/GAPS.md` and could not edit this file, which is _recording a correction and propagating it are two obligations_ arriving on the one line in this file that already says so. Three landed between the two earlier corrections without this line being swept (the twelfth, Story 7.3's transcript-to-summary change; the thirteenth, Story 7.4's false Gate-1 premise about peer names; the fourteenth, Story 7.5's new run-level sentences), Story 8.1 itself added the fifteenth — a focus-recovery sentence and a replay's own live region, neither heard by a real listener — and Story 8.2 added the sixteenth, in the same change that carried this correction: the evidence disclosure's toggle label, per-item caption and `<dl>` structure, proved structurally and by axe but never by a person listening to the sequence. The substance below this line predates all four and is otherwise unchanged; only the count was wrong, again, in the exact shape this file's own rule about measuring rather than citing exists to catch. `docs/GAPS.md` gained a ninth (Task 4.6.7, 2026-10-09, a client-side route change with no announced title) and a tenth (Task 5.2.4, 2026-10-14, `Abnormal-move indicators`' unprompted figure) after this line was last true, and Task 6.4.4 itself added the eleventh in the same change that carried this correction: the market topology's selection announcement — the **first region in this product that speaks on purpose** rather than one deliberately silent, and the first whose cadence is set by **how long an arrow key is held** rather than by a feed, which is entry one's queues-or-replaces question at its extreme (83 cluster members at a platform auto-repeat rate). The substance below is unchanged; only the count was wrong. The sixth is the first that is not the chart's: the market-feed cell announces a **degradation** and nothing else (Task 3.10.6), and since Task 3.10.5 that cell is the only surface on a security page that says the feed stopped — so whether a `role="status"` region empty on mount and later filled is spoken **at all** is a listener's whole notice, and it is unanswerable from a DOM. The fifth is the first that does not need a key pressed at all: since the chart extends on its own (Task 3.9.2), a **revision of the bar under the crosshair** rewrites the reading's polite region unprompted — measured, and rare at **0.1%** of bars, and arguably the one case where speaking is right because the number under the reader's cursor has just changed. What nobody can say is whether an unprompted polite update **queues behind a sentence in progress or replaces it**, which is the same unanswerable as the entry below arriving by a new route (Task 3.9.6). The spoken bar sentence is 25
  words against a 1,500 ms pacing floor, and whether a region changing every
  477 ms queues or replaces is readable from neither the DOM nor a timing nor by
  an agent. The repair is designed and unshipped. Owner: a person with a screen
  reader, before Epic 11 hands this surface to an agent. **Two entries added
  2026-09-21 by Task 3.4.7, both on the security page's identity block**, and
  both the same kind of unanswerable: its spoken string is **10 or 11 words**
  across **three `<p>` elements** — the second length arrived on 2026-09-21 with
  Task 3.6.1's session-aware change basis, which gives the qualifier's last
  clause two spellings (`change from 2026-09-04's close` against `change from
the previous close`), so **the sentence's length now depends on the state of
  the store rather than on anything on screen** — and `textContent` runs the
  three together while a screen reader pauses between blocks — _which of those a listener gets cannot be read
  from a DOM_; and the qualifier can now carry **three clauses**
  (`07:42 EDT · pre-market · change from …`), so **how the `·` is spoken**, or
  whether it is spoken at all, changes the sentence and differs by reader. The
  block deliberately has **no live region** — that decision, its four reasons
  and its reversal trigger are in `FRONTEND-STATE.md` §7 — so nothing here is
  announced; what is open is whether it is pleasant to **go and read**.
- ~~**The security page spends 50–66 ms of main thread on a cold load**~~ —
  **owned since 2026-09-15 rather than open.** The breach is real and unchanged:
  every cold load of `/securities` and `/securities/:symbol` spends one task of
  50–76 ms against `PRODUCT_SPEC.md` §28, and it is the 518-row universe table
  rather than the chart. Measured three times and attributed from both ends each
  time. Task 2.14.8 took the disposition the epic owed and **handed it to Epic 14
  by name**, beside the `Expand all` exception that is the same component and
  probably the same repair. The figures, the three candidate repairs and the
  re-measure are in `planning/epic-14-performance-scale-validation/EPIC.md`;
  `SEARCH-AND-SELECTION.md` §10 holds all three datings. **Re-taken
  2026-09-22 by Task 3.6.5 with the feed running: 50–56 ms on seven loads in
  ten** after a fixed table layout from 1024 up, and the trigger evaluated in
  writing — it did not fire as worded, but a **routine** per-tick breach the
  live feed had introduced (46–49 ms of script a minute, 40 ms every 30 s from
  the health poll re-rendering the route) was found and repaired there with two
  memo boundaries, the table's first; `docs/GAPS.md` entry 14 carries what
  still cannot be checked. **The trigger is
  unchanged and outranks the epic: the first time a second surface on this page
  renders per-row markup at universe scale.** **And since 2026-10-09 it has a
  SECOND condition, because it is written against `/securities` and cannot fire
  on the landing page at all: _the first surface on `/` that renders one element
  per tracked security_** — **first** there and **second** here, because on
  `/securities` the first such surface already **is** the breach while on `/` it
  would **create** one (the 518-security payload is paid, the 518-row markup is
  not). Evaluated a **fifth** time on 2026-10-09 and unfired; `/` itself is
  measured **not** in breach, with a control; and the breach above has moved
  **channel** rather than size, so the single-task reading can no longer see it.
  Epic 14's `EPIC.md` carries the verdict, the clause, its price before it fires
  and its own reversal trigger. **And since 2026-10-10 the UNIT in this entry's
  own first sentence is corrected rather than the number** (Task 4.8.10,
  sweeping 4.8.6): the breach is **not** describable as _one task of 50–76 ms_.
  Re-taken over 40 interleaved cold loads on a production build, every observer
  proved by a plant on the page that produced the figure and a calibrator
  beside every reading: `/securities` is over the line on **10 of 10** loads as
  a **frame of 62.8–77.4 ms** — script 26–31 ms, style/layout/paint
  34–38 ms — with the worst rAF gap at **50.0–68.5 ms** and the `longtask`
  channel silent. Against a 20-row universe: **0 of 10** and an 18.8 ms floor.
  The attribution is unchanged and is now split: ≈ **6 ms** for the
  518-security payload (which `/` also pays) and ≈ **48 ms** for the 518-row
  table's markup, over **10,318 nodes against 765**. The read the band `50–76`
  came from still stands as a dated 2026-09-15 record in
  `SEARCH-AND-SELECTION.md` §10, which carries the fourth dating.
- ~~**The fourth design test, _does it feel alive_, has now been answered "not
  yet" seven times**~~ — **answered on 2026-09-21 rather than open.** Task 3.4.4
  took it in front of four treatments running on the real component at 1×
  against real replayed bars: **a small disc appears beside a changed figure and
  decays**, firing when a **bar arrives** rather than when the price
  **changes** — so it says _a bar arrived for this security_ rather than _this
  price moved_. The rule underneath it is the part that governs everything
  added afterwards: **work in progress LOOPS, a state PERSISTS, a fact arriving
  DECAYS.** The argument and the three rejected options are on the canvas
  (`The motion vocabulary.dc.html` §05) and in Task 3.4.4; the token is Task
  3.4.5's and **nothing is on screen yet**. The history below is left standing
  because it is why the deferral finally had to end:
  The criterion was answered "not yet" **seven times**, the seventh at Epic 2's close. Seven deferrals of one criterion
  is not caution, it is the shape of a criterion that never gets met — and its
  trigger is the **calendar** rather than a condition, so nothing fires. It is
  deferred by name to Epic 3's motion vocabulary against real moving numbers, and
  Epic 3 is the first epic where the honest version of the question is even
  askable: the hard form is what happens when a **price** changes.
- ~~**Two shipped sentences are correct today and become false the first time an
  IEX tail is stitched on. Owner: Epic 3, beside the two-feed ledger.**~~ —
  **BOTH halves are closed as of 2026-09-24 by Story 3.9, and the entry stays
  only for the one thing that is still owed: a photograph.** This item had been
  amended three times without closing; the halves are separated here so the next
  reader can see which is which. **The ledger** closed on 2026-09-23 (Story
  3.8 wrote a two-tape store and Task 3.9.7 replaced the frontend's edited body
  with a **recorded** one). **The sentence** closed on 2026-09-24 (Task 3.9.8:
  one home, `describeSilence`, and a reach read off the series' own tapes).
  **What remains is neither a sentence nor a server**: the two-feed note has
  never been photographed from a **deployed** store, and that picture exists
  only mid-session — after the nightly backfill the same window names one
  source. It is on `LIVE-REHEARSAL.md`'s one-sitting list as the item that
  **expires that night**, owned by Task 3.8.10. The history below is left
  standing because it is a prediction that came true twice. The
  ledger itself — each stretch, in contribution order, with its bar count — is
  the sentence invariant 6 exists for, and ~~**no server this product runs can
  produce it**~~ — **since 2026-09-23 the server can, from a store that holds
  two tapes** (Task 3.7.5: one source per contiguous run of tape, through the
  merge, proved in `pnpm test:database` against rows the shipped writer
  wrote), and ~~what remains true is that **no deployed store holds two tapes**
  until Story 3.8 writes one~~ — **Story 3.8 wrote one on 2026-09-23, and the
  qualification that replaces it is about WHEN rather than whether**: the
  served read prefers `sip` where a minute holds both and the nightly backfill
  covers every regular-session minute, so on a deployed store the two-feed
  state is **mid-session** (or extended hours, which the backfill never asks
  for) and a window read after the backfill names one source. ~~The frontend's
  fixtures are unchanged — all sixteen recorded bar-series bodies carry
  `sip`, so the frontend's version of the state is still reached through
  `twoFeedStitchView()`, the recorded stitch with one field changed~~ —
  **false since 2026-09-23 and corrected on 2026-09-24**: Task 3.9.7 deleted
  `twoFeedStitchView()` and replaced it with `two-feed.json`, a **recorded**
  body read off this product's own server — `sip` ×60 then `iex` ×30 — with
  `pnpm invariants` refusing its return. _That correction was owed by 3.9.7's
  own sweep and was not taken; it was found by 3.9.8 grepping for a
  neighbouring claim_, which is this file's own note that recording a
  correction and propagating it are two obligations.
  ~~And `No shares changed hands anywhere in the window.` is the only
  shipped sentence claiming something about **the market** rather than about our
  store — true while every bar is the consolidated tape, a single venue's silence
  reported as the whole market's the moment it is not.~~ — **discharged
  2026-09-24 by Task 3.9.8.** It is still the only such sentence and it no
  longer over-claims: one home (`describeSilence`), and a reach read off the
  series' own tapes — `anywhere` on the consolidated tape, **the venue named**
  where one venue is all the window holds, `on either feed` across a stitch.
  The cadence clause `one per minute of trading`, a second market claim found
  by Task 3.9.1, was **deleted** in the same change: a bar exists for an
  interval the security traded in, and the true density is stated twice in the
  same paragraph already.
- **Nothing checks that a named region says something when its subject is
  missing — and since 2026-09-21 a SIBLING rather than a widening.** Task 3.4.9
  met the harder form: _nothing checks that a named region says something
  **coherent** when it has **two subjects**_. The market-feed cell answered two
  questions and said which for neither, reading `not configured` three words
  from its own `REPLAYING` — **two true halves, one contradiction**, for four
  days. It is a sibling rather than a widening because the repairs differ: the
  original wants a region to **speak**, and this one wants two speakers to
  **agree**, which is checked by walking the **producers** rather than by
  rendering a state. Answered for that one cell by
  `market-feed-grid.test.ts`; `docs/GAPS.md` entry 13 carries the rest and its
  owner is a condition — **the next story that publishes a state grid**.
  The original, unchanged: A region whose content is legitimately conditional looks identical
  to one whose content silently disappeared; one screen is covered by one browser
  test. **Owner: the next story that adds a region.** Beside it, two smaller
  findings from the same pass. The first is **closed since 2026-09-16, by the
  sentence ceasing to exist**: the defaulted search note invited a reader to use
  a control that had just said it was unavailable, and its trigger — the second
  sentence in the product pointing at another surface's control — never fired,
  because the search field moved onto the page's heading row and the note was
  deleted as the thing it pointed at came into view. The trigger stands for the
  next such sentence. The second is **also closed on 2026-09-16**, by the owner
  clause doing exactly what it was written to do: **the masthead's primary
  navigation was clipped at 390**, reading `Market O` with no affordance saying
  so, owned by the first story to touch `AppHeader` — and the day's second
  design change was that. At 390 the navigation now takes a row of its own under
  the identity block and the clock, so it gets the full width: two whole tabs
  and the left edge of a third. Still a scroller; now one that visibly is one.
- **The weekday `1D` photograph**, which no address, fixture or pinned clock can
  produce, because the free plan's fifteen-minute embargo only exists during a
  session. **Narrower since 2026-09-14**: a named window now ends at the last
  session whose _bell has rung_, so `1D` before the open is a complete chart
  rather than an empty one, and the photograph that cannot be taken is only the
  one between the bell and that night's backfill.

**Two stores photograph differently and both are correct.** The deployed store is
backfilled nightly and answers the default window in full; a developer's answers
it short. **CI's store has 516 securities and zero bars**, so every chart there
is a correct `empty` — which is why a new browser assertion about a number is an
assertion about data the runner may not have. `pnpm store:bare` reproduces that
shape locally.

For anything more specific than this section — what was measured, what was
rejected, what a green check does and does not certify — read the record below
rather than asking here. The per-story narrative that used to live here moved
into those documents on 2026-09-14; nothing was lost, and every figure it carried
was checked for a surviving home first.

## Where the record lives

This repository documents itself thoroughly, and **that documentation is the source of truth, not this file**. Before designing anything in a subject below, read its document; before re-litigating a decision, read its ADR.

| Subject                                                                                                                                                                                                                                                                                                                                                                                | Read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Every architectural decision, and what each green check certifies                                                                                                                                                                                                                                                                                                                      | [`docs/adr/README.md`](docs/adr/README.md) — a current index, not an append log                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **What a green `pnpm verify` does NOT certify** — the claims nothing mechanical guards, each with a re-measure                                                                                                                                                                                                                                                                         | [`docs/GAPS.md`](docs/GAPS.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Hosting, the deployed environment, Azure resources, the database's creation decisions, the credential path                                                                                                                                                                                                                                                                             | [`HOSTING.md`](planning/epic-01-application-foundation/story-11-deployment-pipeline-and-dev-environment/HOSTING.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The design language, the visual bar, tokens and their rationale                                                                                                                                                                                                                                                                                                                        | [`VISUAL-LANGUAGE.md`](planning/epic-01-application-foundation/story-04-ui-component-library-and-styling-conventions/VISUAL-LANGUAGE.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **The source of truth for the design language**, the reconciliation and its one exception                                                                                                                                                                                                                                                                                              | [`ADR 0026`](docs/adr/0026-the-design-canvas-as-the-source-of-truth.md) — and the canvas itself, via `DesignSync`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| The browser-test tooling spike and what was rejected                                                                                                                                                                                                                                                                                                                                   | [`BROWSER-TESTING.md`](planning/epic-01-application-foundation/story-13-end-to-end-browser-testing/BROWSER-TESTING.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Browser-suite rules: what a spec must not assert, the axe decision, what a green run does not certify                                                                                                                                                                                                                                                                                  | [`e2e/README.md`](e2e/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Migration and schema conventions, and how to recover from a failed migration                                                                                                                                                                                                                                                                                                           | [`apps/backend/migrations/README.md`](apps/backend/migrations/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| The query layer, the migration tool choice, the temporal seam                                                                                                                                                                                                                                                                                                                          | [`DATA-LAYER.md`](planning/epic-02-security-universe-historical-data/story-02-database-schema-and-migrations/DATA-LAYER.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| What a security is, how the universe is curated, the `status` predicate and its readers                                                                                                                                                                                                                                                                                                | [`UNIVERSE.md`](planning/epic-02-security-universe-historical-data/story-03-security-domain-model-and-tracked-universe/UNIVERSE.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The trading calendar, market time, the clock seam                                                                                                                                                                                                                                                                                                                                      | [`CALENDAR.md`](planning/epic-02-security-universe-historical-data/story-05-trading-calendar-and-market-time/CALENDAR.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| The market-data provider interface, the outcome taxonomy, provenance                                                                                                                                                                                                                                                                                                                   | [`PROVIDER.md`](planning/epic-02-security-universe-historical-data/story-06-market-data-provider-abstraction/PROVIDER.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Alpaca's measured limits — **dated observations of a third party, re-measure rather than cite**                                                                                                                                                                                                                                                                                        | [`ALPACA.md`](planning/epic-02-security-universe-historical-data/story-07-alpaca-historical-data-integration/ALPACA.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| The bar store, sizing arithmetic, the backfill                                                                                                                                                                                                                                                                                                                                         | [`BARS.md`](planning/epic-02-security-universe-historical-data/story-08-historical-bar-ingestion-and-storage/BARS.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| The market-data wire: the window, the cap, the stitch, provenance's grain, caching, compression                                                                                                                                                                                                                                                                                        | [`MARKET-DATA-API.md`](planning/epic-02-security-universe-historical-data/story-09-market-data-api/MARKET-DATA-API.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| How the frontend holds state and fetches: the store, the cache, the URL, retryable, and what a page announces                                                                                                                                                                                                                                                                          | [`FRONTEND-STATE.md`](planning/epic-02-security-universe-historical-data/story-10-frontend-market-data-layer/FRONTEND-STATE.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Search, selection, the URL rule, the input idiom, the Explorer shell, and the keyboard flow                                                                                                                                                                                                                                                                                            | [`SEARCH-AND-SELECTION.md`](planning/epic-02-security-universe-historical-data/story-11-security-search-and-selection/SEARCH-AND-SELECTION.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **How this product draws**: the renderer, the series type, the session-ordinal axis, the coverage rule, the states, the walk, the figures — and, since §18, **what a chart that EXTENDS costs**                                                                                                                                                                                        | [`CHARTING.md`](planning/epic-02-security-universe-historical-data/story-12-price-chart/CHARTING.md) — and ADR 0027                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The time window, the second plot, and what stays on screen while a second request is in flight                                                                                                                                                                                                                                                                                         | [`VOLUME-AND-WINDOW.md`](planning/epic-02-security-universe-historical-data/story-13-volume-chart-and-time-window/VOLUME-AND-WINDOW.md) — and ADR 0028                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **What this product claims about its own data**, in whose words, and the complete set of its failure and partial states                                                                                                                                                                                                                                                                | [`PROVENANCE.md`](planning/epic-02-security-universe-historical-data/story-14-provenance-partial-states-and-epic-close/PROVENANCE.md) — and ADR 0029                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **What the live market socket actually does** — every frame, the rates, the faults, and Epic 3's eight decisions                                                                                                                                                                                                                                                                       | [`LIVE-DATA.md`](planning/epic-03-live-market-data/story-01-live-data-decisions-and-the-streaming-spike/LIVE-DATA.md) — read §0 first                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **How a live observation reaches this process — and then a browser** — the seam, the three implementations, the two clocks, the gateway, the browser's own end, and what a green stream suite does not certify                                                                                                                                                                         | [`STREAM-SEAM.md`](planning/epic-03-live-market-data/story-02-stream-seam-and-alpaca-iex-client/STREAM-SEAM.md) — the vendor is `LIVE-DATA.md`'s; this is our client's. §8 is the browser half, and ADR 0031 is what outlives the story                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **What the store claims about where a bar came from** — the column, the writers, the ledger's withdrawn half, the read that produces two sources, and the deploy's lock                                                                                                                                                                                                                | [`TAPE.md`](planning/epic-03-live-market-data/story-07-the-tape-on-the-bar/TAPE.md) — and [ADR 0034](docs/adr/0034-the-tape-on-the-bar.md), which is the decision and its two rejected alternatives                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **What happens when the product writes the trading day down** — the writer, what it claims in the ledger and why not the whole session, the overnight reconciliation, and the reads that assumed one row a minute                                                                                                                                                                      | [`LIVE-SESSION.md`](planning/epic-03-live-market-data/story-08-storing-the-live-session/LIVE-SESSION.md) — and [ADR 0035](docs/adr/0035-both-tapes-are-kept-and-what-a-record-is.md), which is what a record is and what keeping both tapes costs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **What the product says when its feed stops** — the nine states produced and photographed, the one-home rule and the five surfaces that stay quiet, the thresholds on two clocks, and what a green degraded suite does not certify                                                                                                                                                     | [`Story 3.10`](planning/epic-03-live-market-data/story-10-disconnection-staleness-and-degraded-states/STORY.md) and its Task 3.10.9 — and ADR 0029's 2026-09-24 amendment, which is the rule for a claim that **stops** being true                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Whether a PERSON has watched this product work against the real market** — one row per story, the rules for what a row may claim, and the instrument for the next sitting                                                                                                                                                                                                            | [`LIVE-REHEARSAL.md`](planning/epic-03-live-market-data/LIVE-REHEARSAL.md) — the only file in this repository about somebody LOOKING rather than about a check passing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **What the LANDING page IS, what it costs, and what nobody has ever seen it do** — the seven regions and the grid that restates its spans, the join that makes invariant 4 structural and the bound on that claim, what _current_ means, counts rather than percentages, the ranked surfaces, the twenty-four destinations, the degraded set, what the screen costs, and fifteen traps | [`MARKET-OVERVIEW.md`](planning/epic-04-market-overview/MARKET-OVERVIEW.md) — the maintained account of `/`, and it **wins** where a task file disagrees. Read §0 first, because almost every figure in it was taken over 518 securities and the universe is 516; §9 is what no gated machine and no person has ever seen. ADRs [0038](docs/adr/0038-the-overview-aggregate-one-join-one-frame.md), [0039](docs/adr/0039-a-region-is-a-tab-stop-unconditionally.md), [0040](docs/adr/0040-what-current-means-a-five-minute-observation-window.md) and [0041](docs/adr/0041-a-ranked-surface-re-orders-under-live-data.md) are the decisions. **Merged 2026-10-14 from two rows that had pointed at this one document since Epic 4's close.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **What the LANDING page says when its data stops arriving** — thirteen produced states at four widths, the collision classes and why a count cannot express them, the age beside each denominator, and the one row owed to a person                                                                                                                                                    | [`Story 4.7`](planning/epic-04-market-overview/story-07-the-overviews-degraded-set-and-the-390-question/STORY.md) and its [Task 4.7.9](planning/epic-04-market-overview/story-07-the-overviews-degraded-set-and-the-390-question/TASK-09-the-degraded-grid-produced-and-photographed.md), whose grid is a **kept spec** rather than a quotation — and ADR 0036's 2026-10-11 amendment, which is the keepalive the 165 s is three of                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **What this product means by UNUSUAL, what it refuses, and what nobody has seen it do** — the two screens, the three factor slots and the two that score, the derived band floors, the five nightly tables and why they are a cache of a POLICY, the live defect that grew through every session, and the three stores that decide every answer                                        | [`ANOMALY.md`](planning/epic-05-anomaly-detection/ANOMALY.md) — the maintained account of the anomaly surfaces, and it **wins** where a task file disagrees. **Read §0 first**, because almost every claim in this epic is a claim about a _store_: CI has zero bars and no composite generation, a laptop has no `iex` rows, and the deployment is the only machine that has shown any of it. §5 is what no machine and no person has ever seen. ADRs [0043](docs/adr/0043-two-five-minutes-a-freshness-cutoff-and-a-measurement-span.md), [0044](docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md), [0045](docs/adr/0045-a-cross-tape-comparison-and-what-a-ratio-is-a-ratio-of.md), [0046](docs/adr/0046-what-a-composite-score-is-what-it-refuses-and-where-its-guarantee-ends.md) and [0047](docs/adr/0047-a-derived-statistic-reads-the-raw-store-and-refuses-rather-than-adjusts.md) are the decisions — **and [0052](docs/adr/0052-a-stored-scores-policy-is-read-from-the-pass-that-wrote-it.md) since 2026-12-31**, which is Epic 8's rather than Epic 5's but decides what a **stored** score means when read longitudinally, so it belongs beside the four above that decide what one means at all. **Written at Epic 5's close, which makes Epic 5 the SECOND consecutive epic to ship without a subject document** — Epic 4's own opens by recording the same thing about itself. |
| **What the market-topology graph IS, where the renderer decision and its figures live, and what nobody has seen yet** — the model and layout in `packages/shared`, the renderer chosen by measurement (not the one the spec named), the design canvas's node/edge/label treatment, and a running section of open gaps every later story in this epic amends                            | [`TOPOLOGY.md`](planning/epic-06-market-topology/TOPOLOGY.md) — the maintained account, and it **wins** where a task file disagrees. [ADR 0048](docs/adr/0048-the-topology-renderer-chosen-by-measurement-where-the-graph-model-lives-and-why-the-layout-is-closed-form.md) is the renderer/model/layout decision. **Written at Story 6.1's close, deliberately NOT deferred to the epic's close** — Epic 4 and Epic 5 each shipped without a subject document and each wrote one only when their own close found it missing; this epic's own decomposition said not to repeat that a third time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **What the deterministic investigation engine actually built** — the pipeline, the event protocol, the branded `Finding`/`Evidence` convention, and every real figure this epic measured, including the final six-step one against the real deployed backend                                                                                                                           | [`INVESTIGATIONS.md`](planning/epic-07-deterministic-investigation-engine/INVESTIGATIONS.md) — the maintained account, and it **wins** where a task file disagrees. **Missing from this table from Story 7.1's own close until Story 8.1's — added here as part of that story's own upward sweep**, the same kind of gap this file's own rule about a claim reading identically whether the mechanism is there or not exists to catch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **What the investigation workspace IS, the three real defects one story's own close found by combining four tasks nobody had looked at together, and what no machine or person has seen yet** — the route, the replay, the focus-recovery mechanism, and every open judgement left for a later story                                                                                   | [`WORKSPACE.md`](planning/epic-08-evidence-investigation-workspace/WORKSPACE.md) — the maintained account, and it **wins** where a task file disagrees. **Written at Story 8.1's own close, deliberately not deferred to the epic's** — the correction Epic 6 and Epic 7 already made to Epic 4's and Epic 5's own pattern, continued rather than dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Setup, commands and the running application, for humans                                                                                                                                                                                                                                                                                                                                | [`README.md`](README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Every story has a `STORY.md` with acceptance criteria and open decisions, and every task a `TASK-NN-*.md` with what was done and what was found. **Read the STORY.md before starting a story**: several carry open decisions that are deliberately unresolved and should be settled with the user rather than assumed.

## How we work

Work descends epic → story → task, in small iterations. **Do not scaffold ahead of the current step**: build the thin slice asked for, keep it working, then move on. Do not add infrastructure (databases, workers, WebSockets, agent plumbing) before the iteration that needs it.

**Prefer a vertical slice to a layer** wherever the dependency graph allows. A run of stories with no visible change is how a product stops being demonstrable; Story 2.4 was inserted for exactly that reason.

### The working loop

Written down on 2026-09-14, after a layout change took 52 minutes of which nine
were the edit. Each of these cost real time that session.

- **Look at the page before you run a suite.** `pnpm probe` is thirty seconds
  and the browser suite is five minutes. This repository's record says the same
  thing five times over — `VOLUME-AND-WINDOW.md` §69, §71 and §72 each open with
  a defect "found by a person opening the page" and invisible to everything
  mechanical, and the change that added `probe` found two more the same way.
  Both were plain in its output and in nothing else.
- **Run the specs your change touches first**, the whole suite once at the end.
  A scoped run is seconds.
- **Never start a second heavy job while one is running** — the lock now refuses,
  and the reason it had to be mechanical is that the failure is deceptive rather
  than loud. See the entry in [`docs/GAPS.md`](docs/GAPS.md).
- **A tolerance is measured, never argued.** Take the number from `pnpm probe`,
  then write the assertion around it. A plot-gap ceiling written from argument
  was 180; the figure is 190, and learning that cost a full suite run.
- **Do not idle while a background job runs.** Write the record, amend the
  documents, prepare the commit. Polling a log is the one thing that is never
  the next piece of work.
- **Before asserting on a NUMBER in a browser spec, ask whether CI has the
  data.** CI's store is 516 securities and **zero bars**, so every chart there is
  a correct `empty` and every figure on the security page is absent. This has
  cost a six-minute round trip once (#314, `no Close label in the region`).
  `pnpm store:bare` answers it locally in seconds.
- **A check you add owes a break.** Add the entry to `scripts/breaks.mjs` in the
  same change and run `pnpm break <name>`. A check that has never failed has
  never been tested, and the harness restores the tree so there is no reason not
  to.
- **A break proves the check works on the code you were looking at. Write the
  defect somebody ELSE will write, and confirm the check passes WRONGLY first.**
  Added 2026-09-26 after **four consecutive tasks in one story** shipped a guard
  that was green on the exact defect it forbids — a brace matcher walked past by
  a destructured parameter, a population keyed on the wire type while the next
  author holds the backend one, a serialiser rule held by a check in another
  package, and a corpus that was a hard-coded file list. **Every one of them had
  a break and every break went red**, because a break edits the file the check
  was written around. The procedure: **write the file the next story would
  write, run the check, keep the transcript of it passing, then fix, then
  confirm red, then delete the file.** Four minutes, and it caught what reading
  the check twice did not, four times. Prefer a clause the re-implementer
  **cannot avoid writing** — the division, not the type name.
- **Red for the wrong reason reads exactly like proof.** A break that has
  decayed into a parse error, or into breaking the file outright, fails loudly
  and certifies nothing. Read the runner's output rather than the verdict line:
  **an assertion failure with other tests still collecting** is the only red that
  proves a check works. Produced 2026-09-26 — one rotted break's substitution
  left a trailing `&&` inside a comment, and `every-break-can-still-land` cannot
  see it, because it asserts the `find` text is present and not that the
  substitution still expresses the defect.

  **And a break whose substitution DELETES the `find` text goes red twice, from
  neither the check you are proving nor the defect you planted.** Added
  2026-10-16 by Task 5.4.4. A hand-performed break replaced the found line
  instead of appending to it, so the registry's own `find` no longer matched:
  `every-break-can-still-land` went red **about the break**, and the guard under
  test went red on a **different clause** of its own than the one the plant was
  written for. Two reds, a failing run, and **nothing whatever established** —
  which reads exactly like a thorough proof. The cure is mechanical: a
  substitution **keeps the found line and appends the defect beside it**, so the
  `find` survives its own break. The general form is the rule above with the
  arrow turned: check **which** assertion failed, not only that one did, and on
  a multi-clause guard check **which clause**.

- **A gate PIPED through `tail` reports its tail's exit code, so a gate that
  could not start and a gate that passed are one observable.** Added 2026-12-27,
  and it cost a commit that landed with `pnpm links` never having run. Two shell
  lines are the whole proof:

  ```
  false | tail -1   → exit 0     ← the pipe reports tail's status, not false's
  false             → exit 1
  ```

  So `pnpm links 2>&1 | tail -1 && git commit …` **continues past a failed
  gate**. That is exactly what happened: the shell's `node` had become v23.2.0 —
  Homebrew's default link, `node@24` being keg-only — pnpm cannot bootstrap at
  all under Node 23 (`ERR_UNKNOWN_BUILTIN_MODULE`, as the toolchain section
  above records), so the gate died on its own first line. `tail` showed one line
  of the stack trace, exited 0, `&&` continued, and `git commit` — which needs
  no pnpm — succeeded. **Nothing anywhere objected.**

  **Nothing in this repository could have caught it, and that is the point.**
  `.nvmrc` pins `24.20.0`, `engines` requires `>=24.20.0 <25` and
  `engineStrict` is on — and none of it runs, because pnpm dies while loading
  its own bundle, upstream of every config the repo controls. A Node-version
  guard script would be a guard that cannot execute, which is the defect class
  this file names most often. The fix is `nvm use`, in the shell, by a person.

  The cure for the gate, which is the part that generalises: **capture to a
  file and read the file**, or put `echo "exit=$?"` on the command itself, or
  `set -o pipefail` — and **never pipe a gate whose result you are about to act
  on**. This is the same shape as two hazards already above: _a
  `long-animation-frame` entry only exists above 50 ms, so zero-observed and
  observer-broken are one output_, and _a break that does not go red is equally
  evidence the break did not land_. Each is an instrument whose silence is
  indistinguishable from a pass.

**Every story and task states what the user will be able to see**, and the honest answer is often "nothing". Three rules: say "nothing visible" plainly and name the story that pays it off; describe what is _on the screen_ rather than what was built; and say what the user still cannot do.

**Decisions are recorded with their alternatives and a reversal trigger.** A trigger is a _condition_ ("the first check that fails without a database", "a fifth pinned action"), never a story number — story numbers move, and a trigger written against something that has already happened will never fire.

**Measure rather than cite.** A stated invariant that nothing checks quietly stops being true; re-take a figure rather than carrying one forward, especially one from this file. Corollaries learned the hard way:

- **Before attributing a flake to a branch, run the branch commit that contains
  no code.** Added 2026-09-26, and it is the cheapest control available in any
  branch-versus-`main` comparison. Task 4.2.6 was declared a regression on the
  strength of `main` passing a spec 12/12 and the branch failing it 3/12 — same
  command, same settled machine, back to back. It was not a regression: the
  branch's **first** commit differs from `main` by **one line in a planning
  Markdown file**, with byte-identical runtime trees, and it **failed 2 of 12**.
  The spec fails on `main` at **14 / 120 ≈ 12%**, and three consecutive runs on
  one checkout gave `48 passed`, then 5, 5 and 3 failures. **At 12% per
  execution, `P(0 failures in 6) ≈ 0.46`** — so a clean `main` beside a failing
  branch at `--repeat-each=6` is an ordinary pair of draws from one
  distribution. **n=6 cannot separate a 12% flake from a regression; n=24,
  repeated on one checkout, can.** Note what went wrong twice over: waiting for
  the machine to settle correctly killed the _contention_ explanation and was
  then mistaken for having established the _regression_ one.
  **Amended 2026-10-10 by Task 4.8.10, on the INPUT and not on the
  arithmetic.** Everything above is a dated account of Task 4.2.6 and stays
  standing; the rate it reasons from has since been measured twice and then
  repaired. Task 4.8.9 characterised the same spec on a settled machine at
  **25.0%** per execution (n = 48, Wilson 95% CI 13.6–39.6%) — which makes
  `P(0 in 6) ≈ 0.18` and n = 6 **more** misleading, not less — and found that
  the assertion could not see the panel it was written about. Task 4.8.13
  repaired the predicate, and the rate is now **5.6% pooled over 144
  executions at four workers** (CI 2.8–10.6%, non-overlapping with the
  before interval) and **0 / 24 at one worker**. **At 5.6%,
  `P(0 failures in 6) ≈ 0.71`** — so the lesson is stronger at every
  re-measure: the rarer the flake, the more often a clean `main` beside a
  failing branch is one pair of draws from one distribution, and the larger n
  has to be. **n = 24 on one checkout is the floor, and 12%, 25% and 5.6% all
  argue for it.** Two conditions the original passage did not carry: count
  failures **per execution** and state the **worker count**, because the rate
  is 0% at one worker; and **read the load average BEFORE the run, never
  during it** — a full `pnpm e2e` begun at 5.31 left the machine at 31.04, so
  **the suite is its own plant** and every load figure in this repository
  taken while a suite was executing is measuring the suite.
- **A gapped Node sample on this machine INFLATES, and only a fixed-cost
  calibrator run at the same gap can tell you by how much — and even then it is
  an upper bound rather than a correction.** Added 2026-10-10. A fixed-cost
  control loop with no ICU, no allocation and no strings read ×2.4–3.5 when
  called once every 250 ms instead of in a tight loop, beside a subject that
  inflated ×3.5–3.8 (Task 4.8.3) — which reads as a property of the machine
  that divides out. **It does not divide out.** Re-taken on one arm with the
  calibrator re-referenced at the gap and the arms rotated, the calibrator
  inflated **2.29×** and the subject **4.38×** on the same bursts — ratios a
  factor of ~1.9 apart, so a gapped figure “corrected” by the calibrator's own
  inflation would have under-reported by nearly half (Task 4.8.11). **A gapped
  absolute is an upper bound on the shape and nothing more.** So every
  per-batch backend figure in Epic 4 is a **tight-loop** figure and none of
  them is a measurement of what the computation costs at the cadence
  production runs it at — say so beside the number, every time.
- **A calibrator sampled INSIDE the subject's measurement loop measures the
  instrument's own optimisation state, not the machine's.** Added 2026-10-14 by
  Task 5.2.5, and it is a correction to how this repository has been applying
  its own rule. _Sample a fixed-cost calibrator beside every measurement_ must
  mean beside every **block**, never from within the loop body being timed:
  sampled in-loop, a calibrator that reads **1.07–1.25 ms** standing alone read
  **8.1–8.3 ms** — a reproducible **7.2×** step, across runs and across arms,
  with the subject inflated beside it (10.1 µs against 3.4 µs) and **321–400 of
  400 samples discarded**. `taskpolicy -t 0` changed nothing. V8 inlines the
  calibrator into the optimised measurement loop and the inlined copy runs in a
  lower tier, so what it reports is the loop's compilation state rather than the
  machine's load. Moving it to its own loop — five samples per twenty subject
  samples — returned it to 1.07–1.17 ms on every arm of four runs with 0–3
  discarded, and **two complete runs were discarded on that basis.** The
  practical rule: **a calibrator in its own loop, or the arm is measuring
  itself.**

  **And this puts a question mark over one figure this file quotes as
  authority.** The 2.29×-against-4.38× pair above — the evidence that _the
  calibrator does not divide out_ — came from an instrument that has since been
  deleted, so whether part of its 2.29× was this in-loop artefact rather than
  the gap **cannot be settled by reading**. The conclusion is unaffected and is
  if anything stronger: Task 5.2.5's gapped arm saw a calibrator at 2.75–3.26×
  beside one at **18.0–19.4×** in the same run, and discarded **100%** of its
  samples. But the **mechanism** may be misattributed, and the next person to
  build a calibrator should know that before copying the shape.

- **That effect does NOT reproduce in a visible renderer, so a sweep needs TWO
  caveats and not one.** Added 2026-10-10. The same fixed-cost calibrator reads
  **×1.00** in a browser at gaps of 3.7 s and 8.8 s, five arms out of five
  (Task 4.8.4, corroborated by 4.8.5 and 4.8.6 at ×0.91–×1.09 of a 2.2 ms
  reference). A caveat written once for “this epic's figures” is therefore
  wrong about half of them: the Node legs carry it and the browser legs do not,
  and a browser figure wearing the Node caveat is as misleading as a Node
  figure without it.
- **A channel going quiet and a cost going away produce the same output, so
  prove the plant PER CHANNEL, on the page that produced the figure.** Added
  2026-10-10, and it is the general form of this story's own founding note
  (_a `long-animation-frame` entry only exists above 50 ms, so zero-observed
  and observer-broken are one output_). `/securities`' cold-load breach has not
  moved and `PerformanceObserver({ entryTypes: ["longtask"] })` — the
  instrument three documents named as the re-measure — now reports **nothing
  at all**, while `long-animation-frame` reports 62.8–77.4 ms on 10 of 10 loads
  and an rAF-gap recorder reports 50.0–68.5 ms (Task 4.8.6). A plant that one
  channel catches and another misses leaves an arm looking proved with one
  figure unobtainable, so an arm counts only when **every** channel it reports
  caught the plant. `PRODUCT_SPEC.md` §28 states the method as three channels
  for this reason.
- **The wire cannot see a defect in the producer.** Added 2026-10-10. The
  obvious check that the overview join no longer runs with nobody attached was
  green on the defect, because `broadcast` to an empty client map sends nothing
  **either way** — the observable is identical before and after (Task 4.8.11).
  When a repair removes work whose only consumer was absent, the assertion has
  to be on the **producer**, by counting its invocations, and the wire has no
  opinion.
- **A PASS-THROUGH spec proves fidelity, never correctness — and this
  repository has been quoting the weaker half of that for three stories.**
  Added 2026-10-14 by Task 5.2.4. Task 4.3.8's finding — four overview specs
  green against a server with the ranking deleted, each furnishing the order it
  then checked — produced the repair _forward the server's own frames_, and
  that repair is **necessary and not sufficient**. A pass-through forwards the
  server's bytes **honestly**, so a producer broken into inventing a figure is
  drawn exactly as faithfully as a correct one and **every _the page agrees
  with the frame_ assertion stays green**. Proved rather than argued: the
  refusal was deleted from the producer and the pass-through shrugged. What
  catches a lying producer is a claim grounded **outside the frame** — in
  `security-abnormal-move.spec.ts`, asking `GET /market-data` whether this
  deployment has a provider at all, because one that does not has observed
  nothing and any figure is fabricated **by construction**. The same shape as
  `overview-breadth-counts.spec.ts`' `tracked`-against-`GET /securities`, and
  the same lesson `MARKET-OVERVIEW.md` §9's trap 8 already states at full
  strength — _only an independent recompute saw it_ — while the weaker trap 6
  beside it is the one that gets copied.
- **A figure that counts a phrase in this repository is invalidated by
  recording it.** Added 2026-10-10. Task 4.8.8 verified Epic 14's trigger at 31
  occurrences across 20 files and the act of writing that down moved it; Gate
  1's own count of 13 live sites narrowed to 8 by a **rule** rather than a
  re-count. So quote the count with its date and the command that produced it,
  and expect the next reader's `grep -c` to disagree — and prefer a rule for
  which sites are live over a number of them.
- **A break that does not go red is not evidence the check works** — it is equally evidence the break did not land. Verify the substitution.
- **A figure that has moved looks exactly like a figure that was mis-recorded.** Only rebuilding the old commit tells them apart.
- **A throwaway instrument's findings section must quote at least one frame, body or row VERBATIM.** _Run it, record the findings, delete it_ is the established shape (`ALPACA.md` §11) and it works — measured on 2026-09-18, a fortnight after Epic 3's harness was deleted, at **12 of the 14 frames a downstream story needed**. The two it missed came from the one section that recorded a **behaviour** without quoting the bytes that carried it, and the failure is invisible at the time: the finding is complete and the argument sound **until somebody needs the evidence rather than the conclusion**, by which point the instrument is gone. Cost: a fixture with an inferred shape, and a `docs/GAPS.md` entry to retire it.
- **A rehearsal proves only what its conditions can produce, and the part that handles traffic needs traffic.** Found 2026-09-25 by an overnight run: both browser-side instruments in `scripts/` drained their page buffer by **rebinding the global to a fresh array** while the page's wrapper kept pushing into the array it had closed over — so **every drain after the first returned nothing**, and the instrument reported a silent socket on a perfectly healthy connection. `session-sitting.mjs` carried it through a rehearsal that Task 3.11.8 recorded as clean, because with the market shut there are no frames after the first drain and **one drain and all drains look identical**. The repair is `splice` in place; the rule is that a rehearsal against a quiet system certifies the wiring and **not** the loop, and the findings section should say which half it proved. **The defect is not _rebinding a buffer_** — the two shipped sites that do (`replay-bar-source.ts`, `backfill.ts`) are correct, because every producer reads the same `let` by name and a rebind is visible to all of them. It is **rebinding one of two bindings to the same array**: the page wrapper held `out` as a `const` in its own scope while the drain replaced `globalThis.__gap`, so one binding moved and the other kept filling a array nobody read. Swept 2026-09-25 across the frontend, the backend and shared: no shipped code has that shape.
- **A claim about a mechanism reads identically whether the mechanism is there or not.** So a document describing a guard — an ADR, a `docs/GAPS.md` entry, a subject document — owes something mechanical that fails when the guard goes. Produced **twice in one week**: `LIVE-REHEARSAL.md` claimed a completion marking in `EPIC.md` that does not exist (2026-09-21), and ADR 0030 §7b described a `deploy.yml` step that had never been written while `docs/GAPS.md` quoted it as _the only preventive mechanism_ (2026-09-25, nine days standing). **Both were found by somebody going to USE the mechanism**, never by reading; both repairs were the same shape — an invariant over the mechanism's own text, plus a break. When you write that something is guarded, write the check in the same change.
- **A sentence duplicated for legibility must be counted with a grep before it is corrected**, and a live claim must be told apart from a historical record. Story files record what was true when they were written; correcting those destroys the record. Amend live claims, leave historical ones.
- **ADRs are never renumbered and their decisions are never rewritten**; a present-tense description of the tree that has become false gets a dated amendment beside it.
- **An applied migration is immutable.** The checksum hashes the whole file, comments included, so editing one — even a comment — makes the next deploy refuse. Applied migrations therefore contain historical claims that are wrong today, and that is the correct state.

**A measurement that falsifies a governing document is swept the same day, not at the story close.** Falsification travels **upward**: a task measures a vendor or the tree, and what it invalidates is a premise in an ADR, an invariant in this file, or `PRODUCT_SPEC.md` — and nothing sweeps upward, because a story close sweeps that story's own documents. Note also that **recording a correction and propagating it are two obligations**, and the mechanism that defers the first — "Task N is the deadline" — routinely covers only the product decision the measurement forces, not the document that was wrong. Grep for the claim, correct the live sites, give an ADR a dated amendment rather than a rewrite, and leave the historical records standing. This has happened: for a day, `ALPACA.md` and ADR 0019 both recorded that `PRODUCT_SPEC.md` §7.1's feed claim was false while §7.1 itself, `README.md`, two other ADRs and invariant 6 here went on asserting it.

**A hand-off sweeps SIDEWAYS, and a story close does not reach it.** The same
blind spot with the arrow turned: a close sweeps the documents the story
**wrote**, and a constraint one story measured for another lives in a document
the **owning** story does not own. Nothing about a close naturally crosses that
boundary. So a story that measures something for a sibling must write the
constraint **into the sibling's `STORY.md`, in words that story can act on** —
never a link back, because a pointer is what a reader follows when they already
know to look, and the whole failure is that they do not. **Enumerate by grepping
the subject document for every `Story N.M` and `Owner:` line, then check each
against that story's own file, and record the count that were missing.** This has
happened: Epic 3's spike close gathered five constraints for one story, the
canvas answer for another and two more besides — and missed a story its own
findings document named in as many words, having written down, in that same
close, that this is _"exactly how a measured constraint gets lost"_. It was found
two stories later, by accident, by somebody implementing an unrelated mapper.

**Renumbering a story means remapping every reference in the same change.** A sequence whose numbers do not reflect its order is a trap for every future reader. The technique matters, because the obvious implementation corrupts data: replace only where a `Story`/`Stories` prefix puts it beyond doubt (allowing for the prefix being separated by a newline and a comment marker), **exclude every applied migration**, then read the residue by hand. A blind substitution turns `jiti@2.7.0` into a version that does not exist and `eastus2.5.azurestaticapps.net` into a different hostname.

## The UI bar

**The UI has to be outstanding, and that is a standing instruction rather than a preference.** It must excite the people who see it and must never read as old-fashioned, basic, or like a default admin panel.

This is not in conflict with "dense, sober, institutional" — that describes a category, and the best products in it are exciting because of how well they are made. **Restraint is not the same as plain.** Four tests a stranger can apply to a screenshot: would they believe it is a real funded product; does it look designed rather than defaulted; is there a moment in it worth showing somebody; does it feel alive.

**Visual quality is an acceptance criterion on the story that builds the screen, not polish deferred to a later epic** — polish deferred is polish never, and there is no design-review epic. Correct and accessible is the floor, not the goal.

`VISUAL-LANGUAGE.md` holds the design language and its open questions; it was **rewritten by the 2026 design refresh** (ADR 0022), which gave the product self-hosted typefaces, a crimson identity accent scoped to four positions in the chrome, a cool ground and square corners.

**Since 2026-09-11 that file is no longer the origin of the language** (ADR 0026). The `Component library for MarketPulse` design canvas is the source of truth, reached with the `DesignSync` tool, and the chain is **canvas → `VISUAL-LANGUAGE.md` → `tokens.css` → components**.

**The canvas is at `727b5b14-fe78-47c1-9d9c-fb84b6ce5280`** — `https://claude.ai/design/p/727b5b14-fe78-47c1-9d9c-fb84b6ce5280`, and the last segment is the `projectId` every `DesignSync` method takes. **Reach it with `get_project`/`list_files`, NEVER with `list_projects`**: that method filters to **design-system** projects and this one is not, so the canvas comes back **absent rather than listed**, which reads exactly like _the canvas does not exist_. **Two documents have carried that warning since 2026-09-11 and 2026-09-19** — `VISUAL-LANGUAGE.md`, and Story 3.4's own `STORY.md`, which spells out the cause and calls the wrong conclusion _an easy one to reach_ — and **three stories reached it anyway**: 3.7, 3.8 and 3.9 each wrote the absence down as a fault, each escalating it, and 3.8's close asked the owner to investigate a tool that was working. The address is here because the sentence that prevents it was one file further than anybody looked. Where the document and the canvas disagree, the document is wrong; downstream the old rule is unchanged, and a component still may not diverge from the document. There is **one standing exception**: where a canvas value fails a measured accessibility floor, the intent is adopted and the value is not, with the measurement recorded beside the token. It has fired four times — the input boundary, the placeholder ink, a validated tick the canvas drew in the green this product spends on price-up, and the source note's micro ink, measured at 4.26:1 on the page ground on 2026-09-14. Two things from it that are settled and load-bearing: **colour is never the sole encoding of anything** (the price palette differs by 1.04:1 in greyscale, so hue is the entire difference — shape, sign, glyph or word must carry it), and **standing out, like receding, is a job for weight and hierarchy, never for ink outside the contrast floor**. Both have caught real defects.

## Commands

```
corepack enable    # once per machine — pnpm comes from the repo pin, not a global install
pnpm install

pnpm verify        # build → lint → format:check → stories → env:check → links → invariants →
                   # coverage:check → test → test:scripts → test:process
                   # This is what CI runs, BY NAME. CI defines no step of its own, which is
                   # what keeps one definition of "verified". Runs with no servers, no
                   # database, no network and no credentials — keep it that way.

pnpm build         # tsc -b, THEN the frontend bundle, THEN Storybook. Hardcodes the frontend
                   # package name TWICE — read it whenever a package is added.
pnpm typecheck     # the tsc -b half only; no bundle
pnpm lint          # eslint . over the whole workspace in one process; also lint:fix
pnpm stories       # fails if a component under src/components/ has no stories file
pnpm env:check     # fails if .env.example and CONFIG_VARIABLES have drifted apart
pnpm invariants    # the claims that used to be prose in docs/GAPS.md, each a single grep.
                   # The run prints its own count; no prose here repeats it, because two
                   # copies of that number have gone stale already.
                   # Runs AFTER build — one of them reads apps/frontend/dist/. Every one is
                   # break-verified by a `pnpm break` entry.
pnpm break         # perform a documented break, prove the check goes red, put the tree back.
                   #   pnpm break                       # list what it knows how to prove
                   #   pnpm break ceiling-spelled-twice
                   # Refuses on a dirty target, restores on every signal, and checksums the
                   # file either side. scripts/breaks.mjs is the registry — add to it with
                   # any check you add.
pnpm links         # fails if a relative Markdown link points at nothing. Skips http(s)://
                   # deliberately, so verify never needs the network.
pnpm test:scripts  # the root scripts' own unit tests — `node --test "scripts/*.test.mjs"`.
                   # A verify step since 2026-10-16. The ONLY tests in this repository that are
                   # not vitest: `pnpm test` is `pnpm -r run test` over the four packages and no
                   # vitest config includes `scripts/`, so a test for a root script could not be
                   # run by anything here until this existed. No server, no network, no database —
                   # `globalThis.fetch` is replaced per test and both poll loops run on a fake
                   # clock, so the 180 s readiness deadline is asserted in milliseconds.
pnpm test          # all packages. Fast by contract: no build, no socket, no database, no network
pnpm test:process  # the backend's process half — spawns dist/index.js. A verify step. ~5s of it
                   # IS the shutdown ceiling elapsing.
pnpm test:database # against a real PostgreSQL server. NOT in verify, NOT in `pnpm test`.
                   # Creates its own database, migrates it, reads it, drops it.
pnpm coverage      # the same tests with --coverage. Not in test, not in verify, gates nothing.

pnpm dev           # all three packages in parallel; all three are real watch loops
pnpm ready         # is the running pair actually up? Three checks. NOT a verify step.
pnpm db            # the local PostgreSQL container. Arguments forwarded: `pnpm db down`,
                   # `pnpm db logs -f`, `pnpm db exec postgres psql …`. `down -v` drops data.
pnpm migrate       # apply pending migrations. Forward-only; REFUSES arguments.
pnpm universe      # load the tracked universe. A seed, not a migration: it converges on the file.
pnpm universe:check # compare the curated universe against the vendor. Changes nothing. Needs network.
pnpm bars          # fetch and print one symbol's bars. Read-only, stores nothing. Metered request.
pnpm backfill      # fetch and STORE bars. Metered, paced, sequential.
pnpm bars:check    # what is missing from the store, and why.
pnpm store:bare    # build `marketpulse_bare` — CI's store, 516 securities and ZERO bars —
                   # beside your own, with CI's own two commands. Then:
                   #   DATABASE_NAME=marketpulse_bare pnpm dev
                   # and run a spec against it. Your own store is untouched.
pnpm e2e           # the browser suite against a pair YOU started with `pnpm dev`. ~5 min.
                   # EVERY argument is forwarded to Playwright, so scope it while iterating:
                   #   pnpm e2e security-price-chart.spec.ts
                   #   pnpm e2e security-price-chart.spec.ts -g "one axis"    # 2.6s, not 4.9m
                   # Takes the heavy-job lock; `--anyway` overrides and is not forwarded.
pnpm e2e:deployed  # the same browser against the LIVE environment. Needs both deployed addresses.
pnpm probe         # LOOK at a layout, against the pair you started. NOT a test and NOT a gate.
                   #   pnpm probe /securities/NVDA --within Price
                   # Per viewport (1440/1024/768/390): every element with a module class, its
                   # box, its computed `flex` and its RESOLVED grid tracks, plus a screenshot in
                   # .probe/ and any page error. Thirty seconds, and it is where a tolerance's
                   # number comes from. `--widths 1440,390`, `--all`, `--story <id>`.
                   # `--viewports 1440x680,1440x700` REPLACES the four-entry table rather than
                   # filtering it, which is the only way to probe a HEIGHT — passing both it and
                   # `--widths` is refused. It also prints each element's clientHeight against its
                   # scrollHeight when they differ, which is how Task 5.4.1 found a shipped region
                   # scrolling its own placeholder sentence at 1440x680.
pnpm image         # build the backend container image. Pushes nothing.
pnpm clean         # tsc -b --clean, plus the frontend's dist/ and storybook-static/
pnpm format        # prettier --write .   (also format:check)

# Working on one package — the same six verbs mean the same thing in each:
pnpm --filter @marketpulse/shared build      # or typecheck / lint / lint:fix / test / dev
pnpm --filter @marketpulse/shared run clean  # `run` is REQUIRED here — see below
pnpm --filter @marketpulse/backend start     # runs the BUILT output; build first
pnpm --filter @marketpulse/frontend preview  # serves dist/ on :4173; build first
pnpm --filter @marketpulse/frontend storybook       # the workshop — :6006
pnpm --filter @marketpulse/frontend storybook:build

# Running less than everything. The path is relative to the PACKAGE, and nothing needs a `--`:
pnpm --filter @marketpulse/backend test src/config.test.ts    # one file
pnpm --filter @marketpulse/frontend test PriceChange          # any path substring
pnpm --filter @marketpulse/backend test -t "freezes what it returns"  # one test by name
pnpm --filter @marketpulse/frontend exec vitest --watch       # watch mode; --watch is REQUIRED
```

**First run of a clean clone is five steps** — `pnpm install` → `pnpm build` → `pnpm db` → `pnpm migrate` → `pnpm universe` — and **the last two have no symptom if skipped**: an unmigrated or empty database ticks in `pnpm ready`, passes `pnpm verify` and serves `pnpm dev`.

Every package exposes `dev`, `build`, `test`, `lint`, `typecheck`, `clean` and they mean the same thing in each. `lint:fix`, `start`, `preview`, `storybook`, `coverage` and the extra test configs are extras, not part of that convention — a package added tomorrow owes the six.

Docker is a prerequisite for `pnpm db` and `pnpm image` and **nothing else**; install, verify, dev and e2e all run without it. The Playwright browser is a separate explicit command, `pnpm exec playwright install chromium`, once per machine — `pnpm install` fetches no browser.

## Repository map

```
.github/workflows/verify.yml   the pipeline: THREE jobs — verify, e2e, database —
                               all three required checks on `main`
.github/workflows/deploy.yml   migrate → load universe → deploy backend → deploy frontend →
                               check-deployed. Separate workflow, keyed on workflow_run.
apps/backend/                  Fastify server
  Dockerfile, ../.dockerignore read by no tool in `pnpm verify`
  migrations/*.sql             forward-only, sequence-numbered, checksummed, immutable once applied
  scripts/dev.sh               the dev loop; read by no tool in `pnpm verify`
  src/index.ts                 the process: listen, signals, crash handlers, the pool, the only exit
  src/config.ts                one of TWO files reading process.env; CONFIG_VARIABLES lives here
  src/entra-token.ts           the other one — deliberately, so a credential never reaches Config
  src/server.ts                buildServer() — the app, without listening
  src/database.ts              the pool; the only place shipped serving code constructs one
  src/migrate.ts               the migration mechanism (the runner script is a thin wrapper)
  src/schema.ts                the database as Kysely sees it; hand-written, not generated
  src/universe.ts              the tracked universe as typechecked data
  src/market-data-provider.ts  the provider seam; deliberately NOT in packages/shared
  src/alpaca-*.ts              the vendor client: mapping (pure) split from transport
  src/fixtures/alpaca/         RAW recorded vendor bodies. Excluded from Prettier and from
                               line-ending normalisation ON PURPOSE — both would rewrite evidence.
  src/routes/                  health, securities, market-data, diagnostics, investigations
apps/frontend/                 React + Vite
  .storybook/                  reuses vite.config.ts; both files sit outside every tsconfig
  public/staticwebapp.config.json   the DEPLOYED host's configuration — part of the artefact
  src/api-client.ts            the only file calling fetch for an ordinary JSON request —
                               `src/investigations/investigation-stream.ts` is a second, deliberate
                               call site since 2026-11-16 (Task 7.1.4), for the one transport that
                               is not one: an open SSE body a reader consumes incrementally
  src/use-*.ts                 four hooks; three make network requests, one reads the clock
  src/market/                  the FIRST feature module (§26); its index.ts is its API, and a
                               lint rule forbids importing anything else under it
  src/fixtures/                RECORDED bodies of BOTH requests this application makes —
                               GET /market-data/bars and GET /securities — plus the one shared
                               `fetch` stub. Each has a module collapsing its bodies through the
                               REAL transition, so a story holds a state the app can reach rather
                               than one somebody typed. Formatted, unlike the backend's vendor
                               fixtures — .prettierignore says why. Outside src/market/ on purpose
  src/components/<Name>/       <Name>.tsx + .module.css + .stories.tsx, one component per file
  src/styles/                  fonts.css (three self-hosted faces) → tokens.css (achromatic)
                               → brand.css (the identity accent, chrome only) → market.css
                               (market meaning) → base.css, in that order at the mount;
                               plus type/a11y module layers reached only through `composes:`
  src/routes/paths.ts          every path, once
packages/shared/               domain types shared by both apps; consumed as BUILT OUTPUT
  src/market-time.ts           the ONE module converting UTC ↔ market time (enforced by lint)
  src/market-calendar.ts       a checked-in table of exceptions, 2024–2028; refuses outside it
e2e/                           the browser suite — a fourth workspace package, see its README
scripts/*.mjs                  every root script's mechanism, or a thin wrapper over one in src/
docs/adr/                      the decision record
planning/                      PRODUCT_SPEC.md, EPICS.md, epics, stories, tasks
compose.yaml                   the local database; every value required with no default, so a
                               bare `docker compose up` refuses and names `pnpm db`
```

Files not listed are either obvious or documented where they live.

## Conventions and traps

### Workspace and toolchain

- **Node 24.x is required, not recommended.** `engineStrict` is on, so pnpm refuses to install under another major. Node 23 cannot bootstrap the repo at all — its bundled Corepack has a stale npm signing keyset.
- pnpm settings live in `pnpm-workspace.yaml`, **not `.npmrc`** — pnpm 11 silently ignores workspace settings left there.
- **Install scripts are denied unless named in `allowBuilds`.** When it fires, allowlist the specific package; never disable the check. Note it is keyed on a package **name, not a version**, so one entry can admit any number of scripts.
- **Shared tooling lives at the root; packages declare only what they import.** "Does the package's source `import` it?" is the whole test. ESLint, Prettier, TypeScript, Vite and Vitest are root-only; React and `@types/node` are not.
- **TypeScript is pinned below npm's `latest`** because typescript-eslint's peer range has not caught up and this repo relies on type-aware linting. Check the range before raising it. `@eslint/js` does not share a version line with `eslint`.
- **`pnpm clean` is a pnpm built-in** that removes `node_modules`; the root script shadows it. `pnpm --filter <pkg> clean` dispatches to the built-in and fails — **`pnpm --filter <pkg> run clean`** works. Before claiming any new script name, check it against `pnpm help -a`, and validate the detection against a known built-in in the same run.
- Most root scripts do **not** fan out — the reference graph already orders the work. Only `test`, `dev` and `coverage` use `pnpm -r`.
- `.claude/worktrees/` is in both the ESLint ignores and `.prettierignore`. Anything else nesting a checkout here needs the same two entries.

### TypeScript

- Packages are consumed as **project references with built output**, so build before you typecheck.
- **Typecheck with `tsc -b`, never `tsc --noEmit`.** Against a _stale_ `dist`, `--noEmit` reports success while the code is broken. Every `typecheck` script is `tsc -b` for this reason.
- **Relative imports carry `.js` extensions** from `.ts` files (`./ticker.js`, `./App.js` for an `App.tsx`), and every package needs `"type": "module"`. `nodenext` requires the _emitted_ filename. **`tsc` is the only enforcer** — Vite, Rolldown and Vitest all resolve happily without it, so a green build or a green test suite is not evidence the convention was followed.
- **`tsc -b --clean` deletes the output of the sources that _currently_ exist.** Delete a source by hand and its `dist/` files survive every subsequent clean, forever. Clean _before_ deleting. The mirror: deleting `dist/` by hand while leaving `tsconfig.tsbuildinfo` makes `tsc -b` emit **nothing**, because it still believes the output is current — `pnpm clean` is what is needed.
- `tsconfig.base.json` deliberately omits `noUnusedLocals`/`noUnusedParameters`; `@typescript-eslint/no-unused-vars` owns that. Don't add them back. Every option in that file carries a comment saying why — change one, change the comment.
- `apps/frontend` sets `noEmit`, which is what resolves the `dist/` collision between `tsc` and Vite. Safe **only** because it is referenced by nothing; it would be actively wrong for `packages/shared`.
- **`exactOptionalPropertyTypes` is on**, so "absent" and "present as `undefined`" are different types. A constructor with an optional parameter has to branch and build the object two ways. This is the setting behaving correctly, not friction to route around.
- **A domain object that cannot be constructed without its explanation is a NAMED convention, now at eight sites in three variants** — written down 2026-11-23 (Task 7.3.1) because the next author copying it was repeatedly copying the shape without the two parts that make it work. Four rules, and `packages/shared/src/composite-score.ts`' header carries the full argument for all of them: a **real `Symbol`**, never a `declare const` (a branded _object_ has to be constructed, a declared symbol has no runtime value, so the only mint would be an `as unknown as` that checks none of the fields beside it — produced rather than reasoned about, in that module's first draft); a **non-empty tuple** `[T, ...T[]]` for the explanation, so an unexplained value is **untypeable** rather than merely untested; the absent arm is a **different type with no member at all**, never an empty array or a nullable field, because a constant and a branch are one step from the defect the type exists to forbid; and **exactly two mint sites**, each held by a `pnpm invariants` entry with a break (`two-mint-sites-for-an-anomaly-score`, `two-mint-sites-for-a-finding`), because the brand closes every route in except a **cast** and the check is what closes that one.
- **And say what the brand does NOT prove, every time, in the type's own docblock.** It is a compile error about **which module minted the value** — never that the value is right. That the contribution is `round(w × u / 100)`, or that a `claim` states the figure its evidence was read from, is a **test**. Two halves, and they are not the same half; `composite-score.test.ts` and `finding.test.ts` each hold a named test for the negative. One further asymmetry worth knowing before copying: the brand **dies at `JSON.parse`** and whether it is restored is a decision, not a default — `readAnomalyScore` re-mints after re-adding the published contributions (a claim about the **value**, stronger than the brand), and `finding.ts` deliberately has **no reader at all**, because the browser declares its own wire shape and never reconstitutes the domain object. The second case means the guarantee is a **backend** guarantee, which that module says in as many words.
- **One variant in this tree is NOT this convention, and copying it would copy a weaker guarantee believing it the same one** (noted 2026-11-24, Task 7.3.4). `packages/shared/src/investigation.ts`'s `InvestigationId`/`StepId` are `string & { readonly __brand: "InvestigationId" }` — a string-literal tag, not a real `Symbol`, and every one of the four rules above fails it: `"anything" as InvestigationId` is a legal assertion anywhere in the codebase, there is no non-empty-tuple or absent-arm shape to speak of, and there is no mint site to count because there is nothing a `pnpm invariants` entry could anchor on. It is **forgeable**, deliberately accepted for an id that only ever needs to round-trip through a URL and a wire frame and is never computed from anything a caller could get wrong — the four rules exist to stop a **constructed value** reaching a reader unchecked, which an opaque identifier was never at risk of. Reach for the real-`Symbol` shape for a value with an explanation to protect; reach for this one only for an id with none. **And a fact that arrived over the wire stays a plain `string` once it reaches `apps/frontend/src/investigations/`** (noted 2026-11-27, Story 7.4's Phase 3 close) — `WireEventBase.investigationId`, `ChecklistState.investigationId` and `WorkspaceHighlightCommand.investigationId` are all deliberately `string` rather than the branded type, because importing `InvestigationId` there would claim a guarantee that layer cannot make about a value it only ever compares, never constructs.

### Lint and format

- One `eslint.config.mjs`, and **the block order is load-bearing**: ignores → recommended → type-aware TS → per-package globals → React → Storybook → `disableTypeChecked` **last**. Seven-plus config files depend on that trailing block; without it they are a hard parsing error, not a silent skip.
- Linting is **type-aware**, so `packages/shared` must be built for it to mean anything, and `no-undef` is off for `.ts` (undefined-global errors come from tsc). It _is_ an error in `scripts/*.mjs`, which is why those have a globals block.
- **`--max-warnings 0` is in every lint script.** Plugin rules at `warn` severity would otherwise pass CI with real findings in them.
- Take a plugin's config from **`configs.flat`** / **`configs["flat/recommended"]`**, not the unprefixed one — both exist, the unprefixed is eslintrc-shaped, and ESLint 10 rejects it outright.
- **`eslint-config-prettier` is deliberately not installed** — measured, zero formatting rules are enabled. If a real conflict appears it goes last.
- Every Prettier option is explicit even where it restates a default, so an upgrade cannot quietly restyle the tree. LF is stated in three places (`prettier.config.mjs`, `.editorconfig`, `.gitattributes`) and all three must agree.
- **Four `no-restricted-syntax` rules hold acceptance criteria that used to be prose**: constructing an `Intl.DateTimeFormat` or spelling the market's timezone identifier anywhere but `packages/shared/src/market-time.ts`, and `Date.now()` or a **zero-argument** `new Date()` anywhere in `packages/shared/src`. What they cannot see is a conversion that hard-codes an offset and names no timezone.

### Frontend

- **The browser boundary is a lint rule, not the tsconfig `types` array.** The array stops auto-discovery but cannot stop a `/// <reference types="node" />` inside a declaration file the stories drag in — so `process` typechecks in browser code. `no-restricted-globals` and `no-restricted-imports` over `apps/frontend/src/**` are the only thing standing there. Both things downstream of tsc are silent: `process.env.X` compiles to `{}.X`, and `import "node:path"` **builds at exit 0**.
- **CSS Modules have one idiom: `cx(styles.a, styles.b)`.** Template interpolation is a lint error under `noUncheckedIndexedAccess`, and bracket access is a `dot-notation` error. A single class handed to a component whose `className` accepts a function needs `cx()` too — that is a hard `TS2375`, not a redundancy.
- **A CSS Module class-name typo is completely silent.** It typechecks, lints, builds and renders unstyled. Nothing in `pnpm verify` catches it.
- **Nothing below `pnpm e2e` can see a layout.** jsdom applies no stylesheet and computes no layout, so a grid whose column count or spans are wrong renders identically to a correct one in every unit, component and integration test. The specific trap, measured in Chromium on 2026-09-11: **a `span N` item wider than the explicit grid is not clamped to it — it grows implicit columns.** A `span 3` region in a two-track grid produced `134px 134px 676px`, a visibly broken page at every width under 1184px, with `pnpm verify` and all 54 browser tests green. Every breakpoint that narrows a grid must restate its spans.
- **`composes:` is legal only in a rule whose selector is a single class**, and it fails the _build_ rather than doing nothing. It emits each composed rule exactly once, so never import a `composes:` target from `main.tsx`. **A `composes` change does not reliably hot-reload** — restart the dev server before believing any measurement of a break in one.
- **`composes:` does NOT give the composing rule the last word, and a declaration under it may lose.** Added 2026-09-26, and **mechanical since 2026-10-11**: `pnpm invariants` carries `a-compose-never-carries-an-override`, which resolves every `composes:` target transitively across `apps/frontend/src/**/*.module.css` and goes red when a composing rule re-declares a property its target declares — with the break `a-compose-carries-an-override` behind it. One overlap is allowed, a class composed from **earlier in the same file**, where the order is readable and the composing rule does win. **It found two more live instances on the day it landed**, both figures in the data face, and the cure there was the opposite one: the declaration was deleted rather than honoured, because the shipped appearance was right and the line was the mistake. `composes` concatenates **class names**; it does not inline or cascade, so which declaration wins is decided by **stylesheet order**, not by which rule you wrote it in. `composes: microLabel from "…/type.module.css"` followed by `text-transform: none` in the same rule **did not override** — `type.module.css` lands later, so the uppercase won. **It was invisible for a day** because every string those classes had ever held was digits and punctuation; the first word put into one rendered `2026-09-11 · CLOSING PRICES` at the top of the landing page. The cure is to **spell the properties rather than compose them** where a value must differ, which is what `SecurityIdentity.qualifier` already did. And note the shape of the failure: it needs _content of a kind the rule has never held_ to become visible, so neither a test nor a screenshot of the existing states can find it.
- **CSS is the source of truth for design tokens**; `styles/tokens.ts` is a typed cached reader over `getComputedStyle`. Everything reads back as a _string_. It throws at startup if a declared token is missing from the stylesheet — which is the point.
- **No stylesheet is applied in the test environment**, so `getTokens()` throws there and "do not assert on colour" is structural rather than a discipline. A browser is the only level that can see contrast.
- **Focus is the token layer's job**, one global `:focus-visible` rule. A component declaring its own is answering a question already answered.
- The workshop line: a `.tsx` under `src/components/` owes stories, anywhere else does not. The test is _does it have states worth reviewing side by side?_ The rule is enforced in **one direction only** — a stateful component dropped into `src/routes/` escapes silently.
- **axe's scope changes the answer.** The Storybook addon scopes to `#storybook-root`; a whole-document run adds page-level rules a story fragment structurally cannot satisfy. Never compare the two. A permutation grid conflicts with landmark uniqueness only for landmarks with **no accessible name**.
- **Frontend configuration is substituted at build time**, so one artefact cannot be promoted across environments — pointing the app at a different backend is a _rebuild_, not a setting. A `VITE_` prefix is a boundary against accidents, not a permission: prefixing a credential puts it in a file every visitor downloads.
- `base` and `basename` are one input with two readers. Setting only Vite's `base` gives an app that loads perfectly and renders the not-found route at its own address, with every link pointing off the deployment.
- **`vite preview` is not a static host** and neither is the deployed one — three hosts, three behaviours for an unmatched path: `python3 -m http.server` 404s, `vite preview` splits on the `Accept` header, Azure Static Web Apps splits on path. Never write "the SPA fallback" without saying which host you mean.
- **A sticky edge occludes focus, and the browser's own scroll-into-view does not know it.** **There are two of them since 2026-09-16** — the masthead and `AppFooter`'s status bar — answered by `scroll-padding-top` and `scroll-padding-bottom` reading `--sticky-chrome-height` and `--sticky-footer-height`, each published by the component that measures itself. The figures below are the top edge's, taken against the two-row chrome that has since become one row; the mechanism is what matters and it is unchanged. Sequential focus navigation — every press of Tab — scrolls the target to the top of the scrollport and stops, which parks it behind the chrome. Measured 2026-09-11 on `/securities/NVDA`: **one** occluded stop at 1440×900, **four** at 768×800 and **two** at 390×780, and it **worsens as the viewport narrows** because the status strip wraps — so a development machine shows the least of it. jsdom has no layout and axe reads zero violations throughout, because this is a fact about where a scroller stopped rather than about a DOM. The one repair is `scroll-padding-top` on the scroll container, and it cannot be a token: `--app-header-height` is the masthead only and the chrome's real height exists at three values, so `AppHeader` measures the element and publishes `--sticky-chrome-height`. **It does not help a target taller than the viewport** — the browser does not scroll something it already considers in view.
- **A natively `disabled` control is not focusable, so anything `aria-describedby` hangs off it is unreachable.** A description is read when a control is _reached_. This shipped for two tasks: search's unavailable states carried a correct, attached, visible sentence that no key press could get to. `TextField` therefore renders `aria-disabled` + `readOnly` rather than `disabled`, product-wide — **and the consequence has to be followed**: the state stops being inactive, so WCAG 1.4.11's and 1.4.3's exemptions stop covering its border and its ink.
- **A throw inside a React effect is a render error, and nothing above `App` catches one — the page goes blank.** A `WebSocket.send` on a socket in the `CLOSING` state throws, and `market-stream-client.ts` reached one from a subscription effect in the 500 ms between a gateway's close and the retry's dial (found 2026-09-22 by the reconnect spec, three tests at once, on a developer's machine and not on CI). The rule that follows: **a transport asks the socket's own `readyState` before every send**, never a flag it set on `open`, and anything an effect calls on a resource somebody else can close needs the same question asked of the resource rather than of a local.
- The React Compiler rules (17 of them, all effectively at error) **first fired on 2026-09-11**, on Story 2.11's combobox — the first component in the tree with real interactive state. Until then they had never fired, which was evidence that nothing had yet written the shape they dislike rather than that the tree satisfied them. Both catches were correct and both repairs were _simpler_ than the code they replaced: `refs` rejected a value written to a ref during render that never needed to survive one, and `set-state-in-effect` rejected clearing a live region from an effect body when the empty state was derivable. Expect them on anything holding state; treat a firing as a design note rather than a rule to route around.

### Backend

- **`config.ts` throws and never exits**, validates on call rather than on import, and reports _every_ bad key rather than the first. `index.ts` is the only thing that exits.
- **The resolved configuration is never logged.** `redact` was rejected as a denylist whose failure mode is the key nobody added.
- **There is no `NODE_ENV` and nothing branches on which environment it is in.** What differs is where _values_ come from. The reversal trigger is the first thing that must _behave_ differently rather than be _configured_ differently.
- **Every route that can fail must declare `500: apiErrorSchema`**, and nothing in `pnpm verify` checks that you did — a test walking the route table does.
- **`fast-json-stringify` strips every property the schema does not declare.** That is the mechanism behind "no internal detail reaches a client", and it means **a leak test that passes may be testing the schema rather than the handler**: adding a field to a handler's response leaves the test green until the field is declared in the schema too.
- Declare a response schema's properties `satisfies Record<keyof TheType, JsonSchemaProperty>`. A field on the interface and not in the schema is then `TS1360` rather than a value that silently vanishes on the wire. **Copy this idiom for every new route.** Two gaps remain: a declared JSON type disagreeing with the TypeScript one is coerced silently — produced twice, and the pair is what makes it land: a `null` under `"string"` reaches the wire as `""`, and a `null` under `"number"` reaches it as **`0`**, a plausible price rather than a visibly empty string, and a `required` property the handler omits is a runtime 500.
- **A 5xx never carries the thrown message.** A message written for a developer is internal detail too.
- **Fastify writes one listening line per bound interface, loopback first**, so the first line reads `127.0.0.1` whatever you set. Check the socket, not the log. At `warn` and above a healthy server is completely **silent** — anything waiting on a startup line hangs rather than fails.
- **CORS is not access control.** With a string origin the server asserts the allowed origin unconditionally and answers 200; the _browser_ compares and refuses. So a wrong allowlist is invisible to `curl` in the status, the body and the log — the one readable trace is that `access-control-allow-origin` echoes the configured value, which an instrument _told the frontend's origin_ can compare. Note `methods` defaults to `GET,HEAD,POST`.
- **`pg` has two dangerous defaults, both absences.** A `Pool` is an `EventEmitter`, and one with no `error` listener _throws_ — so a dropped idle connection becomes an uncaught exception and a crash loop on a liveness-probed platform. And `connectionTimeoutMillis` defaults to **0, meaning wait forever**.
- The database credential is a **function**, not a value, because `pg` calls it once per _connection_ — which is what makes a per-connection minted token work.
- **An `onSend` hook cannot remove `Content-Length`.** Fastify computes it from the payload after every `onSend` hook has run, so a hook that deletes the header gets it back. Measured against a running server, attempted and reverted — it is the sort of thing the next person reaching for a response hook otherwise spends an hour on.
- **`@fastify/compress` attaches its `onSend` per route via `onRoute`, so Fastify runs it after every instance-level hook.** Which means the hook-ordering trap — a compressor registered ahead of a validator strips every `ETag`, with nothing on screen wrong and every `app.inject()` test green — is not reachable through that plugin at all. Worth knowing before designing around it: the order is decided by the attachment mechanism rather than by registration order.
- **An ordering assertion needs a marker on each side of the step it is about, and the marker must travel with the step.** A log line further down the function does not move when the step does, so the break passes.

### Data layer

- **Migrations are forward-only. There is no `down`.** A `down` that has never been executed is a claim rather than a mechanism.
- **Filenames are a four-digit sequence, not a timestamp.** Two branches adding `0002_*` is a merge conflict a human resolves; two timestamps merge cleanly and then apply in an order neither author tested.
- **Never edit a migration that has been applied.** The checksum hashes the whole file including comments, and the deploy refuses.
- **Kysely wraps the whole run in one transaction**, not one per migration — a run of three whose third fails rolls back all three. Its advisory lock is session-level with a one-hour timeout, so a runner that _hangs_ holds it; anything driving `pnpm migrate` needs its own deadline.
- **`migrateToLatest()` resolves rather than throwing.** A runner that does not read `error` and exit non-zero itself is a green migration step that applied nothing.
- **The temporal seam is an arrangement, not a mechanism yet.** Five modules build their own Kysely handle and none exports it, so a call site cannot bypass the seam by importing the raw handle — but Epic 13's plugin that would make invariant 4 _structural_ is still unwritten. See ADR 0015's gap 4. Do not export a handle.
- **Story 2.3's `status` column is this schema's one invisible predicate.** Filter on it when computing over the market we track _now_; never when showing or replaying something we _stored_. Epic 13's replay must not filter.
- **Seed data is not a migration.** A migration runs once and is refused if edited; the universe loader converges on the file, so an edited row is picked up.
- A row and a domain object are different types. What maps between them lives beside the query, **one function per domain type, never a generic mapper** — the mapping is exactly where a nullable column becomes an explicit domain answer, and a generic mapper is where that decision gets skipped.
- **Money is `numeric`, never a float**, and prices are aggregated in SQL rather than in JavaScript. Float addition is not associative, so a sum can disagree with itself between two renders because a query plan changed the order.
- **`timestamptz` always.** A row carries `observed_at` (when it was true in the market) and `recorded_at` (when we wrote it); `observed_at` **never** has a default, because `default now()` silently turns one into the other on the column replay keys on.
- **The deployed backend WRITES bars, every minute the market is open, since 2026-09-23.** `live-bar-writer.ts` hangs off the live stream in `index.ts`, so `market_bars` has a writer running **inside the deploy window, in the image about to be replaced**, for six and a half hours a day — not only a nightly backfill on a GitHub runner. A migration on that table therefore meets a live writer, and that writer **never throws and never fails loudly**: it is called from the socket's own callback, where an unhandled rejection is a crashed process, so every refusal is caught per security, counted and logged. A write-shape change on this table is two deploys, expand then contract. Anything in this repository written before that date assumed the backfill was the only writer.
- **A full scan of `market_bars` on the deployed tier is minutes, not seconds, and the deploy gives a migration two.** Measured 2026-09-22 (Task 3.7.1, ADR 0034): on PostgreSQL 18 `add column … not null default '…'` and `add constraint … check (…) not valid` are **catalogue writes** — 39 ms and 3 ms on 48.8 million rows — but `validate constraint` read the whole 5 GB heap in 6.2 s on a laptop, and `HOSTING.md`'s B1ms moves **10 MiB/s**, which makes the same scan **~508 s** against `deploy.yml`'s `timeout 120`. Every migration on that table is metadata-only at deploy time; a rewrite, a validated constraint or a non-concurrent index is measured against 10 MiB/s before it is written, and a check that only guards new rows stays `NOT VALID` on purpose. **And metadata-only is not the same as free — added 2026-09-23 by Task 3.7.6.** `ALTER TABLE` takes an `ACCESS EXCLUSIVE` lock whatever it costs, Postgres queues later requests **behind** a waiting exclusive one, and neither `lock_timeout` nor `statement_timeout` is set anywhere in this repository. Rehearsed on the populated store: a migration waited **18.16 s** behind one open write transaction, and an ordinary chart read — whose own lock conflicts with nothing that was granted — waited **16.16 s** behind _it_, against a 0.09 s baseline. So the question to ask of a migration on this table is not only _what does it cost_ but _what is open when it runs_, and the answer that bounds it today is that one `recordSeries` transaction is 390 rows and ~100 ms. `docs/GAPS.md` carries the figures, the `lock_timeout` cure and why it was not bought. **And an index it cannot build at all — added 2026-09-23 by Task 3.8.2.** `CREATE INDEX CONCURRENTLY` cannot run inside Kysely's single transaction and a non-concurrent build does not fit 120 s (37.3 s on a laptop, ~508 s a heap pass on the tier), so an index on this table is built by **`pnpm index:prepare`**, its own deploy step, and the migration only **adopts** it — 0.6 s measured, against 30.7 s for a migration that builds it inline. `apps/backend/migrations/README.md` §9 is the convention. Its corollary is the part that bit: **when a key gains a column, grep for every query that assumed the old one** — `writeBatch`'s presence check was not scoped to the new column and would have made the ledger under-report silently.

### Tests

- **Six levels: unit, integration (`app.inject()`), component (jsdom), process (spawned child), database (real server), browser (real Chromium).** `pnpm test` runs three of them.
- **Tests live in `src/` beside their subject**, `<subject>.test.ts(x)`. This is forced: ESLint's project service only discovers a `tsconfig.json`, so a test outside the package's `include` loses the whole type-aware pass. The price is that two packages emit compiled tests into `dist/` (unreachable through the `exports` map, and subject to the `--clean` orphan rule).
- **One `vitest.config.ts` per package and no root config.** `apps/backend` has three, and their globs are **one decision**: nothing enforces the naming, so a process-style test named `foo.test.ts` runs in the fast suite and a `foo.database.test.ts` in another package runs **nowhere at all**.
- **Scope `test.include` to `src`** — Vitest's default exclude is only `node_modules` and `.git`, so with `dist/` populated every test runs twice, the second copy from the last build.
- **`apps/frontend` needs `setupFiles` calling `afterEach(cleanup)`** because `globals` is off, so Testing Library cannot register its own. The symptom lands in a _later_ test as "found multiple elements".
- **`renderWithContext` passes the router as Testing Library's `wrapper`, and that is load-bearing rather than stylistic.** `rerender(next)` replaces the **root** it was given, so a provider written around `ui` at the call site is thrown away by the second render — the component then throws `Cannot destructure property 'basename'`, from the rerender, several assertions after the one that read correctly. Any provider added there goes in the wrapper for the same reason.
- **The frontend's globs must admit `.tsx`.** A component test under a `.ts`-only glob is silently skipped; a wholly-empty run is loud, a partial one is not.
- **`coverage.include` must be explicit**, or the denominator is "files some test happened to load" and a package reports 100% with an empty table. A single-file coverage run is not that file's coverage.
- **Two 0% entrypoints are in the denominator deliberately.** `index.ts` at 0% means "no runner instruments a spawned child", not "untested" — it is the best-tested file in the backend by behaviour. There is no coverage threshold, and that is argued rather than omitted.
- **What a test must not assert**: colour (structurally impossible); a single element's text where a component splits it (assert the concatenation a screen reader is handed); a `useId()` value or a DOM snapshot containing one; a boundary reset recovering state that lives _above_ the boundary; a throw escaping `fireEvent` from an event handler; the `.js`-extension convention; a CORS rejection through `app.inject()`; an axe pass as accessibility coverage; latency without a large n.
- **`vi.unstubAllGlobals()` removes stubs installed by `setupFiles`, not just the caller's own.** Vitest keeps one stub registry per test file and that call empties it — so a global the setup file installed for the whole suite is handed back to every test _after_ the first teardown that runs it. The frontend's no-socket guarantee hit this: a `vi.stubGlobal("WebSocket", …)` in `test-setup.ts` held for some files and silently lapsed in the ones that stub `fetch`. **A global the suite relies on is assigned directly** (`globalThis.X = …`), which is outside the registry; `vi.stubGlobal` is for a stub one test owns.
- **An unhandled error is not a failed assertion, and the run can still exit 0.** `App` gained a real `WebSocket` in Story 3.3 and every test rendering it dialled `localhost:3000`; Vitest reported `Unhandled Errors`, attributed them to whichever test was running when they landed, and **passed for two tasks** until a timing change made the run fail. `pnpm test`'s "no socket, no network" is a contract, and a contract nothing enforces expires quietly — read the `Unhandled Errors` block, never only the exit code.
- **Two ways to run tests fail green.** A non-matching `-t` reports skips and exits **0** — read the skipped count, not the exit code. And `pnpm test -- -t "x"` forwards the `--` literally, so the filter is ignored and the _whole_ suite runs, reporting success. Only a non-matching path is loud.
- **A green run certifies internal consistency, not a vendor.** Every fixture-backed test passes against a corpus we wrote.

### CI and deployment

- **The pipeline runs `pnpm verify` by name and defines nothing of its own.** The moment a workflow re-lists the tools, the reversal cost of the CI provider becomes the definition of "verified". `verify.yml` holds three jobs — `verify`, `e2e`, `database`.
- **Three required status checks on `main`: `verify`, `e2e`, `database`.** They live in a repository ruleset, which is invisible in a diff and readable by no tool here — **this file and ADR 0010 are the only durable record**. A reader finding fewer than three should read that as a gate having been removed rather than never set. They key on **job names**, so renaming a job un-requires it silently.
- **The badge keys on the workflow FILE name and the required check on the JOB name.** Renaming the file without moving the badge leaves it frozen green for a window and then a broken image — the wrong signal arrives first.
- **Only the pnpm store is cached. No build output, ever.** A restored `dist/` can carry orphans from a branch where a source was deleted, and the measured prize is smaller than the runner-to-runner spread.
- **`continue-on-error` makes a step's `conclusion` read `success` however it exited** — the real result is `outcome`. Never write a later step's `if:` against a marked step's conclusion, and never read the absence of one as "it was fine". This is what makes "the green tick certifies the chain and not coverage" structural.
- **Actions are pinned to commit SHAs**, which means they do not follow security releases; Dependabot watches `github-actions` only.
- **`deploy.yml` is a separate workflow** keyed on `workflow_run` of `verify`, for three reasons that are all properties of a workflow: the badge must not report a deployment, a cancelled deploy is a half-done rollout, and the required check keys on the job name. It builds nothing of its own — `pnpm build` and `pnpm image` by name.
- **There is no repository secret.** GitHub authenticates to Azure with a federated OIDC credential, and the Static Web Apps token is fetched at the moment of use.
- **The deploy migrates the database and loads the universe before either half of the code rolls.** A deploy that fails afterwards leaves the schema **ahead of** the code, which is survivable only while migrations are additive — a destructive change is two deploys, expand then contract, enforced by nothing.
- **Rollback is asymmetric.** The backend rolls back in seconds by pinning a previous image digest, and is **silently undone by the next merge**; the frontend has no revision history at all, so its rollback is a revert commit through the whole pipeline. `workflow_dispatch` is a re-deploy, not a rollback.
- **The frontend's upload is not atomic.** For roughly two seconds around a deploy that changes the artefact, a cold load can be broken — in two distinct ways, and the window _opens_ at the second the deploy step reports success. Anything checking the deployed page must poll for coherence rather than check once.
- **A deployed check runs after a merge, so it gates nothing** — its output is a rollback decision. Which is also why the axe rule is asymmetric: a **gate** before the merge, a **report** after it.
- **A check that runs from one machine over one link cannot tell its own network from the environment.** Probe more than one host before calling something an outage.

## What `pnpm verify` does not cover

A green tick means every **check** passed. It does not mean every **claim** in
this repository holds. The claims that are true, matter, and are guarded by
nothing mechanical live in **[`docs/GAPS.md`](docs/GAPS.md)** — roughly sixty
entries, each with a `Re-measure:` line. Read it before asserting that something
is covered, and add to it when a story leaves a claim standing.

Three rules govern it, and they are rules rather than reference, so they stay
here:

- **An entry that can be made mechanical should be.** Two batches have left the
  list that way: the backfill's timeframe coverage became `pnpm coverage:check`,
  and seven single-grep entries became **`pnpm invariants`**. A prose entry with
  a re-measure command is a check nobody runs; a `verify` step is one that cannot
  be skipped. What stays in the list is the residue that genuinely cannot be —
  the breaks a human has to perform, and the claims only a browser, a live store
  or a person can see.
- **A prose re-measure rots silently.** One of those seven had already gone bad:
  it named `apps/backend/src/http-cache.ts` for constants that had moved to
  `series-cache.ts`, so the grep returned nothing and looked exactly like a pass.
  When you touch a file an entry names, check the entry.
- **Every check owes a break.** `pnpm break` performs the documented breaks,
  proves the check goes red, and restores the tree; `scripts/breaks.mjs` is the
  registry. Add an entry there with any check you add.
- **A break whose file is a CSS module needs the dev server restarted first, or it reports a false all-clear.** Found 2026-09-25: `the-mark-does-not-outlive-its-motion` said _did NOT go red_ against a server that had been up for two hours, and went red on the first run after a restart with the break applied. The cause is already above — _a `composes` change does not reliably hot-reload_ — and what was missing is that under `pnpm break` the symptom is not a stale screen but **a guard reported as absent when it is there**, which is the one direction that wastes a repair.
- **And a break rots silently, which is why it now has a check of its own.**
  Breaks are deliberately **outside `pnpm verify`** — several need a browser or
  a database and `verify` has neither — so an entry whose `find` stops matching
  the file goes unnoticed, and the check it was written to prove is
  **unprovable** until somebody runs it by hand. Four rotted this way, found
  2026-09-21: two arrival-rule entries when a call gained a third argument and
  Prettier wrapped it, and two more an hour before they were found, when the
  CSS they targeted moved into a shared layer. **Every run was green
  throughout.** `pnpm invariants` now carries `every-break-can-still-land`,
  which asserts the half that rots — that the text is still there, **not** that
  the substitution still expresses the defect. **When you move or reformat
  anything a break names, run the break.**

Its runtime half is deliberately **neither** in the list nor in `verify`:
`GET /diagnostics/freshness` answers _how many trading sessions behind is the
store_, computed on request so it has no schedule to miss, and
`check-deployed.mjs` fails on it after a merge. `verify` has no credentials and
no database by design, and pointing it at a live store would fork the definition
of "verified".

Treat the list as live: it has caught real defects — a stated invariant quietly
stopped being true for two stories, and a broken link shipped.

## Intended stack

React + TypeScript, Redux for domain state, RxJS for streaming pipelines and cancellation. Node + TypeScript backend (Fastify). PostgreSQL, optionally TimescaleDB. Sigma.js/WebGL for the market topology, with the graph model kept separate from the renderer.

**There are TWO rendering decisions and the first does not govern the second.** Sigma.js/WebGL is the **topology's** renderer, chosen against 500 nodes and 5,000 edges at 60 FPS. The **2-D chart layer** — price, volume, comparison, and whatever Epics 5 and 9 hang on a time axis — is **hand-built SVG behind a wrapper, with no charting library** (ADR 0027, `CHARTING.md` §1). What constrains it is a count rather than a library: one element per bar at the 9,750-bar cap produces 9,790 plot elements and main-thread tasks of 137–254 ms, and none at the default window. A reader who assumes the topology's renderer is the product's renderer will reach for the wrong tool.

WebSocket for continuous market data; SSE/streaming HTTP for agent investigation events. These two streams have different semantics and stay separate. Note two ceilings already measured: the inbound HTTP idle timeout means **Epic 10's SSE stream must emit something at least every four minutes**, and the outbound market socket is only safe because the backend runs at a minimum replica count of one — that is a required setting, not a tuning knob.

There is **no state library and no store**, and since Story 2.10 that is a decision with a reversal trigger rather than a deferral (ADR 0023, `FRONTEND-STATE.md` §1): the URL holds the selection, a bounded cache holds parsed series, and state lives in a module as a plain discriminated union whose transition is a pure function — a reducer that has not been told it is one, which is what keeps a later move to a store a re-wiring. The trigger is **the first piece of state two features must agree about that neither owns**. Resist adding libraries before complexity demonstrates the need, and don't introduce a second database in V1 without a measurement justifying it.

## Frontend structure

Feature modules under `app/`: `market`, `topology`, `charts`, `anomalies`, `investigations`, `replay`, `filings`, `shared`. Modules expose domain-level APIs; they do not reach into each other's stores. Create a module when the iteration needs it, not before.

## Delivery order

Fifteen epics, delivered in sequence — see [`planning/EPICS.md`](planning/EPICS.md). Condensed: foundation → historical data → live data → overview → anomaly detection → topology → **deterministic investigations** → evidence workspace → SEC evidence → AI investigations → generative workspace → persistence → replay → performance → portfolio release.

Checkpoints: by end of Epic 8 MarketPulse is a credible non-AI product; Epic 10 makes it agentic; Epic 11 delivers the AI/frontend interaction the portfolio is built around; Epic 13 delivers its signature capability.

**Do not start with the AI.** The investigation engine, its analytical tools, and its event stream must work end-to-end without an LLM first. Only once the Investigation model feels correct should a model be allowed to drive it. This ordering exists specifically to prevent the architecture collapsing into `chat box → LLM → miscellaneous API calls`.

## Failure handling

Agentic failures are normal product states, not exceptions. Degrade incrementally and locally — a failed SEC lookup, analytical tool, or dropped market socket must leave the rest of the workspace and any already-gathered evidence intact and clearly labelled (e.g. "Live feed disconnected — displaying data through 10:42:17"). Never collapse to a global error screen.

## Performance targets

Measured, and published in the repo. Event → application state <250 ms p95 (excluding provider latency); 60 FPS at 500 nodes / 5k edges; >45 FPS in synthetic mode at 5k nodes / 25k edges; no routine main-thread task >50 ms; visible investigation feedback <500 ms after user action, streaming incrementally.

## Out of scope for V1

Brokerage integration, trade execution, portfolios, options, crypto, price predictions, buy/sell recommendations, social sentiment, news aggregation, real authentication, mobile UX, tick-level replay. Don't build toward these.
