# MarketPulse — Product Specification

**Version:** 0.1
**Status:** Proposed
**Product type:** AI-assisted financial-market situational awareness and investigation platform
**Initial market:** US equities
**Primary objective:** Portfolio project demonstrating Staff-level frontend architecture, high-performance visualization, real-time data handling, agentic AI, generative UI, and human-in-the-loop interaction.

---

# 1. Product vision

MarketPulse helps a market analyst answer three questions:

> **What is happening?**
> **What is unusual?**
> **What evidence might explain it?**

The system continuously observes market activity, detects statistically unusual behaviour, and allows a user or AI agent to investigate those events.

MarketPulse is not intended to predict prices or recommend trades.

Its purpose is to turn a large, fast-moving collection of prices, volumes, relationships, filings, and other events into an interactive evidence-based workspace.

The defining product characteristic is that the AI does not merely respond in a chat window.

It can:

- investigate anomalies;
- invoke deterministic analytical tools;
- alter the visual workspace;
- create comparisons;
- focus visualizations;
- surface primary-source evidence;
- maintain a long-running investigation;
- expose uncertainty;
- allow the human to redirect, approve, reject, or inspect its reasoning.

---

# 2. Product thesis

Traditional market dashboards make the user decide:

1. what securities to inspect;
2. which charts to open;
3. which time periods to compare;
4. which relationships might matter;
5. which external events to investigate.

Conversational AI systems solve a different problem: they answer questions, but generally remove the user from the underlying evidence.

MarketPulse combines the two.

The AI behaves as an **investigative interface to a deterministic analytical system**.

The model determines:

> "What should I investigate?"

Code determines:

> "What are the numbers?"

The UI determines:

> "How should the evidence be presented?"

The human determines:

> "Do I believe this explanation, and what should we investigate next?"

---

# 3. Target user

## Primary persona

**Market analyst / research analyst**

The initial persona:

- follows US equity markets;
- understands concepts such as price moves, volume, sectors, correlations and filings;
- regularly asks why something moved;
- needs to distinguish meaningful events from market noise;
- wants access to source evidence;
- works primarily on desktop with substantial screen real estate.

The product does not assume quantitative-finance expertise.

---

# 4. Core jobs to be done

### Job 1 — Understand the market

> "Tell me where unusual activity is happening right now."

### Job 2 — Investigate an event

> "NVDA just dropped sharply. Help me understand what's happening."

### Job 3 — Compare explanations

> "Is this stock-specific, sector-wide, or part of a broader market move?"

### Job 4 — Inspect evidence

> "Show me the data underlying that conclusion."

### Job 5 — Reconstruct an event

> "Take me back to 11:07 AM and show me what was knowable at that moment."

The fifth workflow will eventually become MarketPulse's signature feature.

---

# 5. Product principles

## 5.1 AI proposes; deterministic systems calculate

The LLM must not perform authoritative numerical calculations itself.

If the user asks:

> "Was this move unusually large?"

the AI calls an analytical tool.

For example:

`calculate_return_percentile(NVDA, 5m, 60 trading days)`

The analytics service might respond:

`98.4th percentile`

The AI can explain the result but cannot invent it.

> **Amended 2026-10-14 by Task 5.3.3, on the precision rather than on the
> point.** This example's subject is _who calculates_, and that is unchanged.
> The **value** is not what ships: §11's amendment of the same date records why
> a printed percentile is an **integer** — the binomial standard error at the
> 99th of n = 4,620 is 0.146 points — so the shipped figure is `98th
percentile`, and `100th` is never printed at all.

---

## 5.2 Evidence before explanation

An AI explanation should be linked to observable evidence.

Possible evidence includes:

- market prices;
- volume;
- correlations;
- sector behaviour;
- market breadth;
- SEC filings;
- timestamps;
- macroeconomic observations.

The interface should make it easier to inspect the evidence than to trust the prose.

---

## 5.3 Uncertainty should be visible

Market movements often have no objectively knowable cause.

MarketPulse must distinguish between:

**Confirmed**

There is direct primary-source evidence.

**Supported**

Multiple observations support an explanation, but causality is not established.

**Possible**

An explanation is plausible but evidence is weak.

**Unknown**

There is insufficient evidence.

The system should be comfortable saying:

> "I don't currently have enough evidence to explain this move."

That is a successful outcome.

---

## 5.4 AI manipulates application state, not HTML

The LLM must never generate executable frontend code or arbitrary UI markup.

Instead it produces typed workspace commands.

Examples:

- `focusSymbols`
- `setTimeWindow`
- `openPriceChart`
- `compareSymbols`
- `highlightGraphCluster`
- `showVolumeProfile`
- `pinEvidence`
- `annotateTimeline`
- `openFiling`
- `setGraphEncoding`

Commands are schema validated before being executed.

This creates a safe, deterministic boundary between generative AI and the application.

---

## 5.5 The application must work without AI

All underlying market exploration and analytical functions should remain usable directly by the user.

AI accelerates investigation rather than becoming a dependency for basic product functionality.

---

## 5.6 The interface must be exceptional, not merely correct

MarketPulse is a product people are meant to be shown.

§38 is built around a five-minute demonstration and §40's success criterion is a first-time viewer understanding the product in about a minute. Both fail if the interface looks generic, however good the engineering behind it is.

So visual quality is a **product requirement**, not polish:

- It must look like a real, funded product rather than a scaffold with data in it.
- It must look designed rather than defaulted. No framework's or component library's out-of-the-box appearance should survive contact with a decision.
- It must feel **alive**. This is a market application; a screen that updates by silently swapping text is technically correct and feels dead.
- It must never read as old-fashioned or basic.

This is not in tension with the dense, sober, analyst-facing character described in §3. The best products of that kind are compelling precisely because of how well they are made. **Restraint is not the same as plain.**

The consequence for delivery: the story that builds a screen owns how that screen looks, and correct-and-accessible is the floor rather than the goal. Polish deferred to a later phase is polish that does not happen.

---

# 6. Initial market universe

V1 will cover approximately:

**100–500 liquid US-listed equities**

plus a small number of useful ETFs such as:

- SPY
- QQQ
- DIA
- IWM
- major sector ETFs

We should begin development with roughly 100 securities.

**Amended 2026-09-15, after Epic 2.** That instruction was honoured and is now
discharged: Story 2.3 shipped **101** securities, and Story 2.8 re-took the
sizing at **518** once Story 2.7's WebSocket spike had measured that Alpaca's
"limited to 30 symbols" applies to trades and quotes and **not to minute-bar
channels** — 1,500 symbols were accepted in 305 ms. The number above stays as
the instruction the work started from; **the universe is 518 — the S&P 500 as
published (503 equities) plus eleven sector SPDRs and four market proxies.**
That is three equities past this section's own `100–500` band, and the band is
not amended: the overshoot is the index's published membership rather than a
choice, and re-deciding it would mean dropping three constituents by hand. The
reasoning, and the sector floors and ceilings the list is built to, are in
[`UNIVERSE.md`](epic-02-security-universe-historical-data/story-03-security-domain-model-and-tracked-universe/UNIVERSE.md)
§10. Anything sizing work against "roughly 100" — a per-row surface, a breadth
denominator, a payload — should size against the real figure and re-read it
rather than cite this line.

> **Amended again 2026-10-12 by Task 2.3.9 — the universe is 516, and 501 of
> them are equities.** `pnpm universe:check` was run over the whole list
> against the vendor for the first time since the file was curated and found
> that **`PSKY` and `WBD` are unknown to the vendor entirely**; the owner's
> decision was to stop tracking both. They were deleted from
> `apps/backend/src/universe.ts`, which is how `untracked` is expressed — the
> rows and their bars are kept, per `UNIVERSE.md` §12.1 — so the universe is
> **516 securities: 501 equities, eleven sector SPDRs and four market
> proxies**. The band in this section's own instruction is now met rather than
> overshot by three. `KHC`'s listing venue was corrected to `NYSE` in the same
> change.
>
> **Two stores now disagree, and both are right.** A store built into an empty
> database — which is how CI builds one, and what `pnpm store:bare`
> reproduces — never inserts the two symbols at all and holds **516 rows, all
> active**. The deployed store already held them, so it holds **518 rows of
> which 516 are `active`**. Every figure in the dated amendments below is a
> record of what was measured on its own date and is left standing; this is
> the live one.

The architecture should support expansion without requiring a redesign.

The smaller live universe keeps data costs, browser load and historical processing manageable while we establish the core architecture.

A separate synthetic load-testing mode can simulate thousands of securities and millions of observations.

---

# 7. Data sources

## 7.1 Market data — Alpaca

Initial provider: **Alpaca Market Data API**.

Alpaca provides HTTP historical-market-data APIs as well as WebSocket streams for equities and other instruments.

**The free plan is asymmetric, and that was measured rather than read off a pricing page** (2026-09-07 — the record is `planning/epic-02-security-universe-historical-data/story-07-alpaca-historical-data-integration/ALPACA.md`, and a vendor's plan is a dated observation, so re-measure rather than cite this table):

|                     | Feed                                    | Caveat                                                           |
| ------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| **Historical bars** | **SIP** — the full US consolidated tape | Not the most recent ~15 minutes, which the plan refuses outright |
| **Live stream**     | **IEX only**                            | A SIP stream is refused, `409 insufficient subscription`         |

**The live half of that table was re-taken first-hand on 2026-09-15** (Task 3.1.2, `LIVE-DATA.md` §4.5), and the refusal is real but is **not shaped like an HTTP refusal**: the socket to `/v2/sip` **opens**, the server greets the client exactly as the working endpoint does, and the `409` arrives at **authentication, as a frame**, after which the server leaves the socket open. A client whose connected state keys off the socket being open would report a healthy SIP connection indefinitely. Connection state is driven by the **authenticated** frame, never by `onopen`.

MarketPulse must therefore display provenance explicitly, and **per series rather than once for the product**: there is no single true answer to "which feed is this?", and a chart stitched from stored bars and a live stream carries two.

The requirement is that a reader is not misled about coverage — which is a stronger thing than printing an acronym, and is not satisfied by printing one:

> **Market feed: All US exchanges**

for the consolidated tape, and for the live stream a label that says what a single venue is, because **we must not imply that IEX represents every US exchange** and three letters teach a non-specialist nothing:

> **Market feed: IEX** — trades reported by the IEX exchange only, not the full US consolidated tape.

The shipped vocabulary and the rule for when a label needs a sentence beside it live in `packages/shared/src/market-provenance.ts`.

Initial data:

- trades;
- minute bars;
- latest prices;
- volume;
- historical bars.

The backend should isolate Alpaca behind a market-data provider interface so another provider can be introduced later.

---

## 7.2 Corporate events — SEC EDGAR

The SEC's `data.sec.gov` APIs expose company submission histories and XBRL financial data without API authentication. Submission data is updated throughout the day as filings are disseminated.

Initial filing types:

- 8-K;
- 10-Q;
- 10-K;
- selected 6-K filings where relevant.

V1 should focus mainly on detecting that a filing occurred and allowing the user to inspect it.

Later versions can extract specific facts and material events.

EDGAR is particularly valuable because it gives MarketPulse **primary-source evidence**.

---

## 7.3 Macro data — FRED

FRED provides extensive economic time-series data through its API.

This is **V1.1 rather than initial MVP scope**.

Useful later data includes:

- Treasury rates;
- Federal Funds Rate;
- inflation;
- unemployment;
- credit spreads;
- economic releases.

The FRED API requires an API key.

---

# 8. Main information architecture

MarketPulse contains four primary experiences.

## 8.1 Market Overview

Answers:

> "What is happening?"

Contains:

- major index / ETF summary;
- unusual activity feed;
- market topology visualization;
- market breadth;
- sector/industry performance;
- current investigations.

This is the application's landing screen.

> **Amended 2026-10-09 by Story 4.6 — this screen is now a place you LEAVE
> from, which is what makes the question above answerable.**
>
> _"What is happening?"_ was shipped as six regions that could only be read.
> Since 2026-10-09 the landing screen holds **twenty-four destinations**: the
> four index proxies' tickers, and every ranked sector and mover row, each
> opening its security page by pointer and by keyboard. A sector row opens its
> **benchmark ETF**, which is the only row on the screen whose destination is
> not the thing the row is named after.
>
> Three properties of that are decisions rather than implementation, and they
> are argued in
> [ADR 0039](../docs/adr/0039-a-region-is-a-tab-stop-unconditionally.md) and in
> Story 4.6's task files:
>
> - **The figure is never the link.** Only the ticker token is activatable —
>   the price and the change are not, because a reader dragging to select a
>   number must not navigate.
> - **The destination is resolved at render from the row's own identity**, so
>   on a screen where every row re-orders under a live feed, no frame can land
>   between the key press and the resolution. The activation race is
>   unrepresentable rather than managed.
> - **A row with nothing behind it is not a link at all** — the eleven reserved
>   sectors before the first aggregate, and the held pads that keep the Movers
>   region at one height, carry no `<a>` rather than an inert one.
>
> What a gated machine has never done is **click a mover**: CI's store has
> 518 securities and zero bars, so the frame carries `eligible: 0` and both
> mover lists are empty for ever. The last clause of the epic's own journey
> criterion — _read a figure on the destination_ — is unreachable on any gate
> and is owed to a person on the deployed site, mid-session. Story 4.9 owns it.
>
> **§9's breadth sketch needed nothing from this story and was checked rather
> than assumed**: nothing Story 4.6 shipped touches a denominator or a
> percentage, and §9's own dated amendment from Story 4.4 still stands as
> written.

---

## 8.2 Investigation Workspace

Answers:

> "Why might this be happening?"

Contains:

- AI investigation stream;
- evidence panel;
- dynamically generated charts;
- event timeline;
- security comparisons;
- market graph;
- filing evidence;
- investigation history.

This is the core product.

---

## 8.3 Security Explorer

Answers:

> "What is happening with this security?"

Contains:

- price chart;
- volume;
- abnormal-move indicators;
- relative performance;
- connected securities;
- relevant filings;
- historical anomaly history.

---

## 8.4 Market Replay

Answers:

> "What was knowable at this moment?"

Allows the user to select a historical trading session and replay market events through time.

All product data becomes constrained by the replay clock.

---

# 9. Market Overview

The desktop layout should approximately consist of:

```text
┌───────────────────────────────────────────────────────────────┐
│ MarketPulse                 LIVE       10:42:16 ET           │
├──────────────────────────────────────┬────────────────────────┤
│                                      │ Unusual Activity       │
│                                      │                        │
│          MARKET TOPOLOGY             │ NVDA   91              │
│                                      │ AMD    84              │
│                                      │ TSLA   79              │
│                                      │                        │
│                                      │ [Investigate]          │
├──────────────────────────────────────┼────────────────────────┤
│ Market Breadth                       │ Investigations         │
│                                      │                        │
│ Advancing       42%                  │ ● Semiconductors       │
│ Declining       56%                  │ ◌ Tesla movement       │
│ Unchanged        2%                  │                        │
└──────────────────────────────────────┴────────────────────────┘
```

The visualization should be the product's visual centre of gravity.

> **Amended 2026-11-01 by Story 6.2 — the sketch groups `Market Breadth`
> directly beneath the topology, and the shipped grid groups `Sector
Performance`/`Movers` there instead, with `Market Breadth` moved to the
> right column.** `/` now draws the real graph: 516 securities clustered by
> sector, taking the full width of the primary column, with sector
> performance and movers in a 2-up row beneath it in that **same** column.
> `Market breadth` sits in the right column, beside `Unusual activity` and
> `Current investigations`.
>
> **Decided as a design-system reconciliation rather than put to the Product
> Owner** (ADR 0026's own rule — where this document and the design canvas
> disagree, the document is wrong). `Market overview.dc.html` §02 draws the
> end state this grid matches, and the grouping it draws is the more coherent
> of the two: the primary column reads _the market's structure, then where in
> that structure the move sits_ — cluster, sector, mover — while the right
> column reads _aggregate state, what to look at, work in flight_. The
> sketch's own layout was illustrative of a general shape (two columns, four
> cells) rather than drawn against this screen's seven real regions, and the
> canvas was drawn specifically for them.
>
> The three buckets and their names in `Market Breadth` are unaffected by the
> move — see Story 4.4's amendment below — only the region's **column**
> changed.

> **Amended 2026-10-29 by Task 5.7.3 at Epic 5's close — the `Unusual Activity`
> panel above is falsified FOUR ways, and §9 had received no Epic 5 amendment at
> all until today.** The sketch stands as the record of what was asked for; the
> shipped region differs in every particular, and this is the section a reader
> building it works from.
>
> **1. Three rows against ten, and the ten cannot grow.** The shipped region
> lists **ten** securities, fixed by `UNUSUAL_ROWS`, because the region could not
> hold even one row where it was reserved — its own chrome is 161 px against a
> row-1 track resolving to 161 px, so **zero rows fitted at every viewport
> height** and Task 5.4.1 re-areaed the whole landing grid to make room.
>
> **2. `91`, `84` and `79` are ARITHMETICALLY UNREACHABLE, which is stronger
> than §11's _not producible on demand_.** `FACTOR_WEIGHTS` is `price 40 ·
excess 35 · volume 25`, and the volume arm is `no-distribution`
> **unconditionally** — `0015` stores a median and a dispersion, **not** a
> distribution, so no security has a rankable volume figure anywhere. The
> ceiling is **75**. All three sketched figures are above it, and `91` is not
> reachable on any machine by any security on any day. Epic 5's own exit
> criterion carries the same correction.
>
> **3. A bare integer with no band, no population and no cut.** The shipped
> region states **three populations and a cut** from one builder — `Of the 501
companies we track, 466 were heard from in the last 5 minutes and 455 have a
long enough history to rank. 9 have too short a baseline and 2 cross an
unadjusted price break.` — and names the **cohort** it ranks within (`a score
on 2 of 3 factors, to a maximum of 75`), because two scores are comparable
> only if computed over the same factor set. The band is stated **once, in the
> region's heading** (`TOP 10 · ALL EXTREME`), never per row: measured, all ten
> rows share one band in **35 of 77** instants, so a per-row chip stops being a
> property of the selection and becomes a property of the day — and it cost
> **25% of a 308 px row**, squeezing company names to `Dominio…`.
>
> **4. `[Investigate]` is not there, and was refused by name.** Epic 5's Gate 1
> refused it in any form on the ground that a row has **one** activatable thing
> and a second is _two answers to what does Enter do_. The reasoning is in
> `planning/epic-07-deterministic-investigation-engine/EPIC.md`, which owns the
> button and the surface it belongs on — the security page, beside the factors
> an investigation automates, not a list row.

> **Amended 2026-10-07 by Story 4.4 — the breadth sketch above draws three
> percentages and no denominator, and the shipped region draws neither.**
>
> **Percentages were refused because the sketch's own arithmetic cannot be made
> honest.** Three independently-rounded percentages sum to 99 or 101 — at a
> measured N of 466 with an even split, `33.3 + 33.3 + 33.5 = 100.1` — and the
> sketch's `42 / 56 / 2` sums to 100 only because it was drawn without the
> rounding in mind. **Counts make the story's own acceptance criterion** — _the
> three figures never sum to something a reader can see is wrong at any
> rounding_ — **true by construction**, with nothing to round.
>
> **And the sketch has no denominator, which is the thing `EPIC.md` was mostly
> written about.** `Advancing 42%` of _what_ is the question the live feed makes
> unavoidable: IEX observes about two-thirds of the universe in a given minute,
> so a percentage with no stated population is a claim the data does not
> support. The shipped region states it — **_Of the 503 companies we track, 451
> were heard from in the last 5 minutes_** — and draws the remainder as a row of
> its own, below a rule, rather than leaving it to arithmetic the reader must do.
>
> **The set is the 503 equities, not all 518 tracked securities.** A count that
> included `SPY` and the eleven sector SPDRs alongside their own constituents
> would make this region and `Market proxies` non-independent.
>
> **What survives the sketch unchanged**: the three buckets and their names —
> `Advancing`, `Declining`, `Unchanged` — and the region's position. What is
> added is the fourth figure the sketch has no row for, and the sentence.

> **Amended 2026-10-08 by Story 4.5 — the sketch has no movers region at all,
> and §8.1 does not list one either.**
>
> **This is an addition rather than a correction.** The sketch above draws four
> regions and `Movers` is not among them — the slot where it would sit is
> `Unusual Activity`, which is Epic 5's. §8.1's _Contains_ list names six
> things and gainers and losers are not among those either. The only place the
> capability appears in the planning record is `EPIC.md`'s scope line, **Top
> gainers / losers**, so the shipped region implements an epic's scope item
> that this section never drew.
>
> **What shipped**: two ranked lists in one region — `GAINERS` and `LOSERS`,
> **five rows each** — over the **503 equities**, the same set and the same
> single eligibility pass `Market breadth` counts. Each row carries its rank,
> its ticker, its company name, its price and its change. **Each list holds
> only rows whose direction matches it**, so a one-sided market draws one full
> list and one short or empty one rather than five gains under a heading
> saying `LOSERS`.
>
> **The ranking is computed server-side and the frame ships the answer, not its
> input** — a top-N in a browser means shipping 503 figures to every tab
> (measured: the section is **1,243 bytes**, 124.3 a row, against a
> 60,636-byte flood). ADR 0038 carries that rule and its dated amendment.
>
> **And the region states its own denominator**, for the reason this epic was
> mostly written about: a top ten computed over the ~466 names heard from may
> show ten securities that are **not** the ten biggest movers, and **a ranked
> list looks exactly as confident whether its input was complete or not**. It
> reads _"Of the 503 companies we track, 466 were heard from in the last 5
> minutes. Both lists are ranked over those."_, in two grammars keyed on the
> basis the wire sent, from the same builder breadth's footer uses.
>
> **What a reader still cannot do is click a mover through to its security
> page.** That is Story 4.6, deliberately next: a list of names nobody can open
> is a list that invites the wrong repair.

> **Amended 2026-09-25 by Story 4.1 — what was built, and the three ways it
> differs from this sketch.** The screen at `/` now draws **seven** named
> regions: `Market proxies`, `Market topology`, `Sector performance`, `Movers`,
> `Unusual activity`, `Market breadth` and `Current investigations`. All seven
> are in place; the ones with no data yet say so in the product's own words
> rather than showing a spinner that never resolves (ADR 0029's defer rule).
>
> **The first name was `Market summary` until 2026-09-26**, when Task 4.2.5 put
> figures in it and renamed it. `Market proxies` is already this product's word
> for exactly these four — the `/securities` group heading, and `Market proxy`
> on the security page's classification line — and on a screen where three
> later regions summarise all 518, `Market summary` promised the broadest view
> and delivered the narrowest.
>
> **1. Two regions this sketch does not draw are in Epic 4's scope and are
> built**: `Market proxies` (the index proxies) and `Sector performance`, both
> from §8.1. A reader working only from this picture would miss them.
>
> **2. `LIVE` and `10:42:16 ET` are in the masthead, and they are the
> APPLICATION's, not this route's.** Both shipped in Epic 2 and gained the
> connection word in Epic 3. A reader building from this sketch reaches for a
> clock in the route, and `pnpm invariants` now refuses one by name —
> `one-caller-of-the-market-clock`. The connection has one home and the landing
> route is not it.
>
> **3. The topology is not yet the centre of gravity, deliberately.** It is a
> reserved band under an explicitly **interim** layout, and the end state —
> this sketch's proportions — is drawn on the design canvas and reverts to it
> on a condition: the first commit that renders a graph node. Epic 6 has been
> told, in its own `EPIC.md`.

---

# 10. Market topology visualization

Rather than geographic coordinates, MarketPulse visualizes **relationships between securities**.

Each security is represented as a node.

## Node properties

Possible visual encodings:

**Size**

Market capitalization or liquidity proxy.

**Intensity**

Current price movement.

**Shape/icon**

Security type.

**Border**

Anomaly strength.

**Cluster**

Industry/sector.

## Edge properties

Edges represent meaningful relationships.

Initial relationships:

- common industry;
- strong historical return correlation;
- ETF/index relationship.

Later:

- supply chain;
- ownership;
- fundamental similarity.

To avoid an unreadable graph, the system should retain only the strongest N relationships per node.

> **Amended 2026-11-12 by Task 6.9.1 — all five node encodings above are now
> closed by a named story, and the edge properties are shipped as written.**
> **Size** is refused outright, in writing, with a reversal trigger (Story
> 6.6: every candidate quantity either omits securities or inverts the
> hierarchy it would claim to show). **Intensity** is the signed price
> direction, read in the selected node's own readout plate rather than as
> node ink (Story 6.7). **Shape/icon** shipped with the renderer itself — a
> circle/square/diamond ladder by security kind (Story 6.2) — and was only
> recorded as answering this spec item at Story 6.6's own close. **Border**
> is the anomaly-band ring, four treatments in the node's own reserved
> annulus (Story 6.3). **Cluster** is the sector wedge every equity sits in
> (Story 6.2). Of the three edge relationships: common industry and ETF/index
> ship as curated membership edges (Story 6.2); strong historical return
> correlation ships as a nightly-computed, significance-tested edge kind
> (Story 6.5), with **the strongest N relationships per node** realised as a
> measured `N = 5` (Story 6.5.3). Supply chain, ownership and fundamental
> similarity remain in this section's own "Later" list, untouched.
> [`TOPOLOGY.md`](epic-06-market-topology/TOPOLOGY.md) carries the fuller
> account and is where a reader should go for any figure, not here.

---

# 11. Unusual activity detection

Anomaly detection is deterministic.

The initial model should deliberately be interpretable rather than sophisticated.

For each tracked security calculate:

## Price anomaly

Compare current 5-minute return to historical 5-minute returns for that security.

Calculate percentile or normalized score.

Example:

> Current 5-minute return: -2.1%
> Historical percentile: 99.1%

---

## Volume anomaly

Compare current interval volume against the historical median volume for the same approximate time of day.

Example:

> Current volume: 4.1× typical

---

## Relative move

Compare the security against:

- broad market;
- relevant industry/sector proxy.

Example:

> NVDA: -4.2%
> Semiconductor group: -2.0%
> SPY: -0.6%

---

## Breadth

Determine whether related securities are moving in the same direction.

Example:

> 82% of semiconductor securities currently negative.

> **Amended 2026-12-28 by Story 8.6 — this example is a percentage, and it is
> the second live site of a correction §9 made on 2026-10-07 and propagated to
> nothing.** The decision is §9's own amendment of that date and the reasoning
> is there: three independently-rounded percentages sum to 99 or 101, and a
> percentage **hides its denominator** where the denominator is the part of the
> market we heard from in the last five minutes. §20's `✓ 82% of semiconductor
group negative` is the other site, amended in the same change; it was found
> by going to build the figure rather than by anyone reading, which is
> `CLAUDE.md`'s _recording a correction and propagating it are two
> obligations_ arriving on this repository's own content.
>
> **What shipped** (Story 8.6, `get_industry_breadth`): counts over a stated
> population, with the group named, at the grain §17's amendment 7 describes —
> `Semiconductors & Semiconductor Equipment — 18 up, 2 down, 0 flat of 20
measured on 2026-09-11`. The "semiconductor securities" of this example are
> the **twenty** members of a GICS industry group, not a sector: this product
> has no `semiconductors` sector, and `apps/backend/src/universe.ts`' own header
> records that the curated universe was coarsened to level 2 specifically to
> make this example's claim reachable at all (it was "arithmetic over 8").
>
> **And this factor never shipped as a FACTOR, so a reader should not expect
> this figure inside a score.** `COMPOSITE_FACTORS` is `price`, `excess`,
> `volume` (`packages/shared/src/composite-score.ts`); Story 5.6's own Gate 1
> refused breadth as a weight because it is **identical for every member of a
> group** and so adds no ordering within one. Breadth reaches a reader as a
> claim on an investigation's own row — twice, at two populations — and never
> as a contribution in the ledger beneath a 0–100 score.

---

## Composite anomaly score

Normalize the preceding factors into an explainable score:

`0–100`

The score should not represent risk or investment opportunity.

It represents:

> **"How unusual is current observed behaviour?"**

Every score should have an explanation.

For example:

> **Anomaly 91**
>
> Extreme 5-minute price move
> Volume 3.8× normal
>
> **Amended 2026-10-20 by Task 5.5.5 — this line is wrong TWICE and is left
> standing because it is the example the model was written from.** The word is
> **`typical`**, not `normal`: `normal` is also one of this section's own four
> **band** names, so the composite example collided with the model it was
> illustrating — Story 5.5's AC 3, swept in `VISUAL-LANGUAGE.md` the same day it
> was found and here at the close. And the figure is a **rate**: the shipped
> label is **`VOLUME PER MINUTE`**, because `Σvolume / (5 × median)` is the same
> arithmetic as a rate but **not the same claim** — `5 × median` is _the typical
> five-minute volume_, and the median of a sum is not five times the median of
> its parts. [ADR 0045](../docs/adr/0045-a-cross-tape-comparison-and-what-a-ratio-is-a-ratio-of.md)
> decision 2 is the rule. **The shipped sentence is `4.1× typical`.**
> Move substantially exceeds related securities

> **Amended 2026-10-21 by Story 5.6's Gate 1 — the two surviving lines of this
> example break the criteria of the story that implements it, and the example is
> left standing because it is what the model was written from.**
>
> **`Extreme 5-minute price move` uses a BAND NAME as a factor adjective.**
> `extreme` is one of this section's own four band words
> (`normal · elevated · high · extreme`, `packages/shared/src/anomaly.ts`), so
> the example collides with the model it illustrates: a factor clause reading
> `Extreme` while the security's own band reads `high` is two verdicts about one
> security, and a reader cannot tell which is the claim. Story 5.6's AC 7
> forbids intensity adjectives in factor clauses for this reason. **The shipped
> clause carries the figure instead** — `99th percentile of 4,620 5-minute
returns` — and the direction lives in the glyph, as amendment 1 below already
> requires.
>
> **`Move substantially exceeds related securities` is right about its verb and
> wrong about its adverb.** `exceeds` is a measurement word and is the keeper —
> Story 5.7's close already says so, correctly, in preferring it to the exit
> criterion's `Underperforming`. But **`substantially` is an intensity adverb
> standing where a figure belongs**, and `related securities` is a population
> with no stated count, which §9's own dated amendment refuses on the ground
> that a figure hiding its denominator is not a figure. The shipped clause is
> `behind by 2.20 pts`, under the label `Against its sector`, with the
> benchmark's ticker on the row beside it and the units stated in percentage
> points.
>
> **Corrected 2026-10-29 by Task 5.7.3 — this sentence named a string that does
> not exist.** It read _"the shipped clause is `behind by 2.20 pts against
XLK`"_. `git grep "against XLK"` over `apps/` and `packages/` returns
> **nothing**: the ticker is never inlined into the clause. It is named **one
> row away**, on the reference row, and in the label — which satisfies the
> requirement that a reference be named, and avoids a second copy of a fact the
> adjacent row already carries. The requirement is unchanged; only the
> quotation was wrong, and a governing document quoting a string the product does
> not emit is this repository's most-recorded class: **a claim about a mechanism
> reads identically whether the mechanism is there or not.**
>
> **And this section's breadth example is the third of the three.**
> `82% of semiconductor securities currently negative` is a **percentage**, which
> §9 refuses for the reason recorded there: the denominator is _the part of the
> group we heard from in the window_, which on IEX is a fact about our reach
> rather than about the market. Story 5.6's composite is the first surface that
> would draw this example, so it ships as **counts with a stated population**.
>
> **Three of this section's four example lines therefore differ from what
> ships**, and in every case the shipped version states a figure where the
> example stated a word.

> **Amended 2026-10-13 by Story 5.1 — four readings this section leaves
> ambiguous, taken at the epic's first gate rather than in the story that
> builds each factor.** Nothing above is rewritten; each clause below says
> which sentence it reads and how.
>
> **1. The price percentile is a percentile of `|return|`, and the prose above
> is signed.** _"Compare current 5-minute return to historical 5-minute
> returns"_ reads as a signed comparison, but **this section's own example is
> arithmetically consistent only with a magnitude percentile**: a `-2.1%`
> return sits near the _first_ percentile of a signed distribution, not the
> **99.1st**. The signed reading is refused on a stronger ground than
> consistency. A one-tailed signed percentile scores a crash ≈ 1 and a rally
> ≈ 99, which is a **directional judgement inside a number this section says
> in terms must not represent risk or investment opportunity**. So the figure
> answers _how far from normal_, and **direction lives in the explanation** —
> where `Extreme 5-minute price move` above already puts it.
>
> **2. The distribution is POOLED across the session, not bucketed by time of
> day — and the cost is stated here rather than discovered later.** The
> _Volume anomaly_ clause above says _"the same approximate time of day"_, and
> reading that across onto the price factor gives **60 samples** over a 60-day
> window: the finest percentile a 60-sample distribution can express is
> **1.7%**, so this section's own `99.1%` could not be said at all and the
> 99th percentile _would be_ the maximum. Pooling the session gives ~~**4,680**~~ **4,620
> samples** per security and 0.02% granularity.
>
> **The known cost: the open is structurally the fattest-tailed bucket.** Pooled
> against the whole session, a market open reads as more unusual than it is —
> the first minutes carry the overnight gap, the auction imbalance and the
> widest spreads of the day, and a pooled percentile has no way to know which
> bucket a sample came from. **So the explanation must say so**, which is this
> section's own requirement (_every score should have an explanation_) rather
> than a new one. The reversal trigger is a condition: **the first time the open
> is over-represented in a ranked list often enough for a reader to notice**,
> at which point the repair is a per-bucket distribution with a sample count
> large enough to express the percentile it prints — which means more than 60
> days of history, not a different arithmetic.
>
> **3. Breadth is a stated CLAUSE in the explanation, not a weighted factor in
> the score.** _"Normalize the preceding factors"_ reads over all four
> preceding clauses; the shipped score is **three** scored factors — price
> percentile, volume ratio, relative move — with breadth stated beside them.
>
> **Corrected 2026-10-29 by Task 5.7.4: three factor SLOTS, two scored
> factors.** `volumeFactorAnswer()` takes **no parameters** — `0015` stores a
> median and a dispersion rather than a distribution, so there are no
> breakpoints to rank a rate against **for any security**, and the volume arm is
> `no-distribution` unconditionally. The measured cohort is `{price, excess}` on
> **485 of 485** stored rows, with **0** single-factor scores. This section's own
> 2026-10-22 amendment three lines below already says **34,318 two-factor
> scores**, so §11 had been disagreeing with itself across two amendments. The
> clause about breadth is unaffected and correct; it is the count beside it that
> was wrong.
> The reason is structural rather than a preference: **breadth is a property of
> a group, so it is identical for every member of that group.** It cannot order
> securities within a sector, and weighting it correlates the whole group's
> scores — so a ranked list fills with one industry on a day that industry
> moved together, which is close to the opposite of _unusual for this
> security_. Breadth keeps its place as this section draws it, in the words of
> the example: **`82% of semiconductor securities currently negative`** is
> context that makes a score interpretable, and that is what it ships as.
>
> This is the same refusal §9 carries from Story 4.4 — a figure that reads as
> confident over a population it cannot discriminate — reached from the other
> end.
>
> **4. The score is ABSOLUTELY calibrated against each security's own
> history**, never a cross-sectional rank against today's universe. `0–100` is
> silent about which, and the cross-sectional reading is the cheaper one to
> build. It is refused because **a cross-sectional rank guarantees a 91 exists
> every day, including a dead one** — a confident claim of extreme
> unusualness over nothing, which is [ADR
> 0029](../docs/adr/0029-provenance-on-screen-the-partial-states-and-what-an-honest-empty-answer-certifies.md)'s
> false impression landing in the one number this section is about — and
> because it makes the figure **incomparable between days**: 91 would mean
> _busiest of the 503 we track_ rather than _far outside this security's own
> history_, so today's 91 and yesterday's 91 would describe different amounts
> of unusualness.
>
> **The honest cost is this section's own example.** `Anomaly 91` is **not
> producible on demand** under absolute calibration — on a quiet day the
> highest score in the universe may be 40, and that is the correct answer.
> Epic 5's exit criterion is rewritten as a **shape** rather than a number for
> this reason.
>
> **Amended 2026-10-22 by Task 5.6.3 — the DECISION above is unchanged and one
> PREDICTION inside it is falsified by measurement.** _"On a quiet day the
> highest score in the universe may be 40"_ is **structurally false of any
> composite whose factors are percentiles of each security's own history**, and
> the reason is arithmetic rather than empirical: **a percentile is uniform on
> its own sample.** So at every instant of every session, calm or violent,
> **about 1% of securities sit at their own 99th** — not because the market is
> doing anything, but because that is what a percentile means. A universe of 501
> therefore always contains roughly five securities near the top of their own
> distributions.
>
> **Measured** over the 2026-09-11 session, every constituent holding both
> generations, at all 77 five-minute grid pairs — **34,318 two-factor scores**:
> median **32**, p90 **63**, p99 **73**, max **75**. Per instant over 484 scored
> securities: `normal` 219.2, `elevated` 179.4, `high` 39.3, **`extreme` 7.74**.
> The highest score in the universe was never near 40; **40 is the ceiling of a
> ONE-factor score**, which is a different quantity and is where the 40 in the
> sentence above came from.
>
> **What survives, and it is the load-bearing half.** `Anomaly 91` is still not
> producible **for a named security on demand**, scores are still comparable
> between days, and the cross-sectional alternative is still refused for the two
> reasons given above. What does not survive is the idea that absolute
> calibration makes the **top of the universe** quiet when the market is quiet.
> It does not, and it cannot: making it true would require a cross-sectional
> reference, **which decision 4 refuses in terms**.
>
> **So this is a sentence to amend rather than a boundary to move** — the band
> floors were derived from the distribution above (`elevated` 32, `high` 63,
> `extreme` 73) and a reader seeing `extreme` on a calm day is seeing a correct
> answer to _how unusual is this for this security_, which is the only question
> this section asks.

> **Amended 2026-10-14 by Task 5.3.3 — the printed percentile is an INTEGER,
> and `99.1%` above is a precision the sample cannot resolve.** The example
> stands as the specification's illustration of the _idea_; what ships beside
> the figure is `99th percentile`, and two things changed it. **The precision**:
> the binomial standard error at the 99th percentile of n = 4,620 is **0.146
> points**, so the first decimal of a `99.1` is below the resolving power of
> the largest sample this universe produces — and the measured range of `n` is
> **737 to 4,620**, which makes the first decimal worse than meaningless on
> most securities. **The ceiling**: `100th` is never printed, because above the
> highest order statistic there is **no sample** — a `100th` would assert a
> strict maximum over a distribution that deliberately excludes the window
> being scored (AC 4), which no reader can falsify. A magnitude strictly above
> every sample draws **`>99th`**, which says the stronger and more useful
> thing.
>
> And the shipped figure is spelled **`99th percentile`, never `99.1%`** —
> amendment 1 above makes it a percentile of `|return|` and a `%` beside a
> figure formatted by the same decimals as a price change is two numbers of
> visibly the same kind, only one of which is a move. The precedent is §9,
> which carries Story 4.4's refusal of percentages for the neighbouring reason:
> a percentage hides its denominator. This one states it — `of 4,620 5-minute
returns · all times of day pooled` — which is also where amendment 2's
> **known cost** reaches a screen: in the opening thirty minutes the clause
> becomes `opening 30 minutes, the fattest-tailed bucket — pooled, this reads
high`, conditional on the **figure's own instants** rather than on a clock.

---

# 12. Primary workflow: investigate an anomaly

The user sees:

> **NVDA — anomaly 91**

and selects **Investigate**.

> **Amended 2026-10-29 by Task 5.7.4 at Epic 5's close — the figure above is
> unreachable and the control is on a different surface.** The workflow is
> unaffected; both particulars are wrong, and this is the section Epic 7 builds
> its flow from, so it is worth a reader knowing before they design against it.
>
> **`91` cannot be produced by any security on any day.** `FACTOR_WEIGHTS` is
> `price 40 · excess 35 · volume 25` and the volume arm is `no-distribution`
> **unconditionally**, so the ceiling is **75**. §9's sketch and Epic 5's exit
> criterion carry the same correction, with the arithmetic stated once in the
> exit criterion's rewritten shape.
>
> **And a reader does not meet `Investigate` on a list row.** Epic 5's Gate 1
> refused it there in any form — a row has one activatable thing and a second is
> _two answers to what does Enter do_ — so the control belongs on the security
> page beside the factors an investigation automates.
> `planning/epic-07-deterministic-investigation-engine/EPIC.md` owns it and
> carries the reasoning.
>
> **One thing to carry into this flow that this section cannot show.** The score
> is **absolutely calibrated** against each security's own history, so a `high`
> or an `extreme` is available on **any** day including a dead one — measured,
> `high` **39.3** and `extreme` **7.74** of 484 scored securities at every
> instant of every session. A trigger of the form _the score is high_ therefore
> selects something every day, which is a property this workflow has to want
> rather than inherit by accident.

MarketPulse creates an Investigation.

The AI receives:

- the triggering anomaly;
- current application time;
- security metadata;
- available analytical tools.

The interface immediately shows:

```text
Investigating NVDA

✓ Measure abnormal price movement
◌ Compare semiconductor peers
◌ Check broad-market behaviour
◌ Check recent SEC filings
```

Tool calls run independently where possible.

Results stream into the workspace.

---

# 13. Investigation model

An investigation is a first-class ~~persisted~~ domain object.

**Amended 2026-12-07 (Task 7.7.2, at Epic 7's close) — four corrections, and
the word _persisted_ is the first of them.** The shape above is what was
specified; this is what shipped in
`packages/shared/src/investigation.ts` and `apps/backend/src/investigation-store.ts`.
Nothing above is rewritten.

**1. _Persisted_ is false today, and deliberately so.** An investigation lives in
`investigation-store.ts` — an **in-memory, 200-entry, process-lifetime** store
(`INVESTIGATION_STORE_CAPACITY = 200`), which evicts the oldest **settled** entry
when it is full and never evicts a `running` one. A restart is an empty list.
What the sentence below the box asserts — that an investigation outlives any one
AI response — **is** true and is the load-bearing half: it outlives a response,
a reader's page and the SSE channel. It does not outlive the process.
**Persistence across a restart, and branching, are Epic 12's by name**, which is
also where the two absent arrays below arrive.

**2. Four of the twelve fields do not exist, and each one's fact has a real
home.** They were omitted rather than shipped empty, per ADR 0029 (a
fully-formed record about nothing is a false impression):

- `findings[]` / `evidence[]` — a finding travels on the **event stream**, as
  `FINDING_CREATED`, **with its evidence inline** on the `Finding` itself
  (`packages/shared/src/finding.ts`; Story 7.3's Gate 1 decision, recorded in
  §33's own amendment). An array on this type is a property of an investigation
  that **outlives its own run**, and nothing in this epic re-reads a finished
  investigation's claims — a field here would be populated, evicted and never
  read. **Both arrive with Epic 12's persistence**, which is the story that
  gives them a reader.
- `workspaceState` — **Epic 11's** (§18, §19). Nothing in this epic holds
  workspace state on an investigation; a `WORKSPACE_COMMAND` event carries an
  outcome to a surface and the surface holds its own.
- `messages[]` — **Epic 10's**. There is no model and no conversation; the
  scripted `AgentProvider` has nothing to say.

**3. `subjectSymbols[]` is not a list — it is `readonly [Ticker]`, exactly one,
since 2026-12-02 (Task 7.6.1).** A one-element tuple rather than a non-empty
tuple (`[Ticker, ...Ticker[]]`), which was the drafted shape and was rejected:
_at least one_ leaves _which one_ unanswered while letting a two-subject
investigation compile, and `/`'s `Current investigations` region has to answer
_which security does this row open_. Its **reversal trigger, as a condition**,
quoted from the type's own docblock: _"the first investigation with more than one
subject symbol"_ — Epic 8's evidence workspace, where a reader compares two
securities under one investigation, and which carries that hand-off in its own
`EPIC.md`.

**4. The shipped spelling is `awaiting_user`, and it has no producer.** The list
below reads _awaiting user_; `INVESTIGATION_STATUSES` spells it `awaiting_user`.
It is declared so the vocabulary is whole on the wire and in the type, and
**nothing in this product produces one — it may never gain a producer**, because
nothing in a deterministic pipeline asks a reader a mid-run question. The
condition for one is a model that pauses for an answer (Epic 10's
human-in-the-loop, §34). `LifecycleGlyph` deliberately draws no silhouette for
it, for the same reason.

```text
Investigation

id
title
createdAt
mode
status
subjectSymbols[]
currentTime
steps[]
findings[]
evidence[]
workspaceState
messages[]
```

Possible statuses:

- running;
- awaiting user;
- completed;
- failed;
- cancelled.

An investigation can remain alive independently of an individual AI response.

This is important.

The product models a **long-running agent workflow**, not just request/response chat.

---

# 14. Investigation steps

Each step has observable state:

**Amended 2026-12-07 (Task 7.7.2, at Epic 7's close) — two of the eight fields
below never shipped, one real shipped field is missing from the box, and one of
the five statuses has no producer.** The shape above the amendment is what was
specified; `packages/shared/src/investigation.ts` is what shipped, as a
**discriminated union on `status`** rather than one flat record with optional
fields — so a `queued` step cannot spell a `completedAt` and a `completed` step
cannot omit one. Nothing above is rewritten.

**1. `resultReference` does not exist, and the result does not live on the
step.** A tool's answer travels on the event stream, as
`TOOL_CALL_COMPLETED.outcome`: a `WireToolOutcome`, three arms —
`ok` / `refused` / `inapplicable` — rather than a reference to a result held
somewhere else. There is nowhere for a reference to point: the orchestrator
holds no result store, by design, and a tool's outcome is the frame it is sent
in. A `resultReference` would arrive the day a result is too large for the wire
and is held for later retrieval; no tool in this product has one.

**2. `error` does not exist either, and that is a stronger decision than a
rename.** A failed step carries `FailedStep.reason: StepFailureReason` — a
**closed vocabulary, never a thrown message**, the same rule as "a 5xx never
carries the thrown message": a message written for a developer is internal
detail, and the reader-facing sentence is composed in the browser from the
step's own `description`. The vocabulary has **two** members as of 2026-12-05
(Task 7.7.1): `tool-threw` (a tool answered, with an error, and the work is
over) and `tool-timed-out` (the orchestrator stopped waiting; the tool's own
promise is **still pending** when that word is written). They are two different
facts about the world and only one is a fact about the tool, which is why the
second was minted rather than spelled as the first.

**3. `durationMs` is a real shipped field this box does not list.** On
`CompletedStep` and `FailedStep`, **server-measured** (`completedAt −
startedAt`) rather than a subtraction a reader performs, and never padded — a
sub-millisecond read is a legitimate `0`. It is what draws the `120 ms` column
in the example below, which the box has never had a field for.

**4. `cancelled` has no producer, deliberately, and the step vocabulary is
otherwise whole.** A reader's `Stop` halts the orchestrator **between** steps: a
step already running finishes or fails on its own, and a step that never started
stays `queued`. `CancelledStep` requires both `startedAt` and `completedAt`, so a
never-started step is **structurally untypeable** as cancelled under
`exactOptionalPropertyTypes` — the type system telling the truth rather than a
gap to route around. There is no `STEP_CANCELLED` event either, for the same
reason: nothing for one to describe. **Reversal trigger, as a condition, quoted
from that type's own docblock: _"the first tool whose own call can be
meaningfully aborted mid-flight"_. Today none can be.** A cancelled run's
never-started steps are counted instead, on
`INVESTIGATION_CANCELLED.notRunStepCount`, and drawn as `not run`.

```text
Step

id
description
status
startedAt
completedAt
tool
resultReference
error
```

Statuses:

- queued;
- running;
- completed;
- failed;
- cancelled.

The user can therefore observe what the agent is doing.

Example:

```text
✓ Measure move              120 ms
✓ Compare peers             184 ms
✓ Check market breadth       91 ms
◌ Search SEC filings
```

This is preferable to a generic "AI is thinking…" spinner.

---

# 15. Findings

The agent converts evidence into typed findings.

Example:

```text
Finding

type: RELATIVE_MOVE
claim:
  "The decline is broader than NVDA but
   concentrated in semiconductor stocks."

confidence: SUPPORTED

evidence:
  - semiconductorBreadth: 82%
  - NVDA: -4.2%
  - semiconductorMedian: -2.0%
  - SPY: -0.6%
```

Findings should appear as cards in the investigation.

Selecting a finding focuses the relevant evidence.

> **Amended 2026-12-28 by Story 8.6 — the example above is left standing, and
> three of its lines name things this product does not produce.** Story 8.6
> built the composed claim this example sketches; AC 7 asked for the
> reconciliation rather than a rewrite, and what survives unchanged is the part
> the story was written against.
>
> **1. `type: RELATIVE_MOVE` is a shipped `FindingType` meaning something
> else.** Story 7.3 took that word verbatim from this example and gave it to
> `compare_securities` — a comparison of one security against its **sector
> benchmark ETF**. So the name in this example is live, and it names a
> different claim. The composed claim Story 8.6 shipped has **no
> `FindingType` at all**: a `FindingType` is one per step by that vocabulary's
> own first sentence, and a claim no step produced has no step-kind. It is a
> third arm on the `Finding` union (`SynthesisFinding`,
> `packages/shared/src/finding.ts`), carrying `sourceFindingIds` and no
> `stepId`, `type` or `Evidence`.
>
> **2. `semiconductorMedian: -2.0%` has no producer and is not owed one.**
> Story 5.6's own Gate 1 refused the unweighted peer median by name, which is
> why the shipped comparison step is described as `Compare against sector
benchmark` — a capitalisation-weighted SPDR, not a median of peers. See §17's
> amendment 7 for the grain this product does classify at.
>
> **3. `semiconductorBreadth: 82%` is a percentage, which §9's own 2026-10-07
> amendment refused** — see §20's and §11's amendments, which carry the same
> correction for the same figure.
>
> **What survives unchanged, and is why the example is left standing rather
> than struck:** that a finding is a **card**; that **selecting one focuses the
> relevant evidence** (Story 8.4's roving list, Story 8.5's comparison region
> keyed on focus, and Story 8.6's own source controls, which move focus to the
> contributing step's row); and the claim's own sentence, which is figure-free
> prose and is exactly the register the shipped composed claim keeps. The
> shipped claim diverges from it in one stated way — **no verdict adjective**,
> because neither _broader_ nor _concentrated_ has a derived threshold behind
> it in this product — recorded in Story 8.6's own AC 3.

---

# 16. Evidence

Evidence should be a first-class domain concept.

Types might include:

- market observation;
- time series;
- calculated metric;
- filing;
- filing excerpt;
- relationship;
- anomaly;
- external observation.

Every evidence item records:

- source;
- timestamp;
- retrieval timestamp;
- calculation method where relevant;
- security;
- raw-data reference.

The UI should allow the user to select:

**View evidence**

from every substantive AI finding.

---

# 17. Agent toolset

The AI receives constrained tools rather than database access.

**Amended 2026-12-07 (Task 7.7.2, at Epic 7's close) — the list below holds
three kinds of entry and read as one, so four reconciliations.** Epic 7 built
**six** tools and this section lists eighteen names at equal standing. Nothing
below is rewritten; `packages/shared/src/investigation.ts`'s `TOOL_NAMES` is the
shipped, closed vocabulary and `apps/backend/src/analytical-tool.ts`'s registry
is the shipped set. Epic 7's own `EPIC.md` already assigns the filings tools to
Epic 9, the five `WorkspaceCommand`-shaped ones to Epic 10/11, and the three
"later" tools past this product's first release of investigations — **this
amendment is for the five entries that assignment does not cover.**

**1. `highlight_graph_nodes` is not a tool and never will be — it shipped as a
`WorkspaceCommand`.** `WORKSPACE_COMMAND_TYPES` has exactly one member,
`highlightNodes` (`packages/shared/src/workspace-command.ts`), and it travels on
a `WORKSPACE_COMMAND` event carrying a permission **outcome** rather than being
called like a tool and answering with data. The distinction is invariant 2's: a
tool answers a question about the market, a command is a typed instruction to a
trusted, pre-existing component. Listing it here beside `get_market_breadth`
invites the wrong shape.

**2. `set_graph_encoding` was never built, anywhere, and that is a settled
decision rather than an omission.** Confirmed by grep at this date
(`grep -rn "set_graph_encoding"` over the whole tree): the name survives in
exactly two source files, both comments recording the decision
(`packages/shared/src/workspace-command.ts` and its own test) — no
identifier, no implementation, no registry entry, no `WorkspaceCommandType`
member, anywhere. Story 7.4's Gate 1
settled it — all four shaping passes converging — as **a narrow wrapper around
the one highlight command**, with nothing of its own to decide: Epic 6's node
encodings are each closed by a named story, node **size** was refused outright
with its own reversal trigger, and the remaining axes are either curated or move
at feed cadence. If it is ever wanted, it is a second
`WorkspaceCommandType` rather than a tool — which lands on `docs/GAPS.md`'s own
`readWorkspaceCommand` entry and on Epic 11's inherited hand-off.

**3. `get_related_securities` ships and is deliberately NOT an `AnalyticalTool`.**
It exists (`apps/backend/src/related-securities.ts`), it is the first consumer of
Epic 6's graph model that is not a browser, and it is held **out** of
`TOOL_NAMES` on purpose: being an `AnalyticalTool` in this product means _being a
pipeline step_, and three things follow structurally from not being one — it
produces no `Finding` (`FINDING_TYPE_FOR_TOOL` is a total map over `ToolName`, and
there is no honest `FindingType` for something that makes no claim about the
market), it paints no checklist row, and it cannot be reached from a step. The
orchestrator calls it, from the investigation's own subject and `asOf`, and its
answer becomes a `WORKSPACE_COMMAND` and nothing else.

**4. `get_price_series` and `calculate_return` are assigned to no epic at all,
and this amendment records them as deliberately unbuilt with a condition
each** — rather than leaving them silently unowned, which is what they were
until this date. Both quantities already exist and are already reachable; what
is absent is a _tool_ around them, and in each case a tool would be a figure
with no reader:

- **`get_price_series`** — `GET /market-data/bars` already serves a window of
  bars to the browser, and nothing in the deterministic pipeline consumes a
  series: every step's arithmetic reduces a window to a scalar server-side and
  sends the scalar. A step whose outcome were a whole series would also be the
  first whose evidence's raw-data reference is a **window** rather than a single
  read. **Condition, deliberately the same one `EVIDENCE_KINDS`' own
  `price_series` member already carries** (`packages/shared/src/finding.ts`):
  _the first evidence item whose raw-data reference is a window of bars rather
  than a single read._ The two arrive together or neither does.
- **`calculate_return`** — `changeFromClose` (`packages/shared/src/live-change.ts`)
  and the five-minute return already compute this, and both are consumed
  **inside** other tools rather than exposed as one: `calculate_return_percentile`
  ranks a return against its own history, `compare_securities` compares two. That
  is this product's shipped pattern and §5.3's own rule — a return reaches a
  reader **ranked or compared**, never bare, because a bare figure carries no
  claim and no confidence. **Condition**: _the first consumer that needs a return
  over a span the pipeline does not already measure_ — a model choosing its own
  window, which is Epic 10's.

**5. The closing line stays literally true and one case is worth stating.**
Every analytical tool does return structured data — including
`calculate_volume_ratio`, which returns a structured `refused` outcome with the
reason `no-distribution` **for every security, at every instant, on every store
that exists**. `0015_volume_baselines.sql` stores a median and a dispersion, **not
a distribution**, so there is no history of that quantity to rank a multiple
against for any security anywhere. It is a **permanent structural refusal rather
than a coverage gap**, it is not a defect, and a reader of this section should not
expect a figure from it. The day a distribution is stored the word leaves
`TOOL_REFUSALS` with the arm that produces it — see Epic 14's own inherited
hand-off, which carries the two constraints that travel with building one.

**Amended 2026-12-28 (Task 8.6.5, at Story 8.6's close) — two more parts, and
the first of them runs the OPPOSITE direction to all five above.** Each of
1–5 explains a **listed name with nothing behind it**. Part 6 records a
**shipped tool this list never named**, which is the first reconciliation in
this section of that kind, and part 7 records the grain it counts over.

**6. `get_industry_breadth` ships, is a real `AnalyticalTool` and a real
pipeline step, and appears nowhere in either list above.** It was built by
Story 8.6 (Task 8.6.1) and is `TOOL_NAMES`' seventh member, placed **beside**
`get_market_breadth` rather than at the end of the vocabulary, because two
populations of one quantity read as siblings only when they are adjacent.
**The count in the 2026-12-07 amendment's own first paragraph — _"Epic 7 built
six tools"_ — is left standing as Epic 7's dated close and is no longer the
pipeline's length.** Across two epics, the pipeline runs 7 tools. The
figure to take is `investigationTools` in `apps/backend/src/index.ts`, and
since this date `pnpm invariants` carries
`the-spec-lists-every-shipped-tool`, which fails the build when that registry's
own `toRunnableTool(` count disagrees with the count stated here — so this
paragraph is a claim about a mechanism with a mechanism behind it, rather than
the shape `CLAUDE.md` warns reads identically either way.

**7. The population is the GICS INDUSTRY GROUP on `Security.industry`, not a
`Sector` — because this product has no `semiconductors` sector, and both this
section's list and §11's own breadth example read as though it does.** Quoting
`apps/backend/src/universe.ts`' own header rather than re-deriving it: _"`industry`
is the GICS **industry group** (level 2, 25 of them) rather than the sub-industry
(level 4, 127 of them) this file carried before… PRODUCT_SPEC.md §11's worked
breadth example — '82% of semiconductor securities currently negative' — needs a
group of at least 11 to be reachable at all, and was arithmetic over 8;
`Semiconductors & Semiconductor Equipment` is 20 here, and 20 of the 25 groups
clear that bar."_ So for `NVDA` the tool counts over **twenty** securities, not
over technology's **seventy-three**, and a sector-scoped tool could not have
produced Epic 8's exit criterion in its own words — it would ship
"concentrated within technology". The tool's `Input` carries the subject's
ticker and its `Output` declares no symbol, no score and no band: the subject
**scopes** the population and is never graded by it, which is `get_market_breadth`'s
own AC 5 held by an absence one grain down.

Initial tools:

```text
get_security_snapshot

get_price_series

calculate_return

calculate_return_percentile

calculate_volume_ratio

compare_securities

get_related_securities

get_market_breadth

calculate_rolling_correlation

get_recent_filings

get_filing_metadata

focus_symbols

open_chart

compare_on_chart

highlight_graph_nodes

set_graph_encoding

set_time_window

pin_evidence
```

Later:

```text
search_filing

extract_filing_fact

get_macro_series

find_similar_historical_events

compare_historical_events
```

Every analytical tool returns structured data.

---

# 18. Generative UI

Generative UI is a central portfolio feature.

The agent can manipulate the workspace through a constrained command protocol.

Example:

```text
WorkspaceCommand

type: OPEN_COMPARISON_CHART

symbols:
  - NVDA
  - AMD
  - AVGO
  - SPY

metric: NORMALIZED_RETURN

window:
  start: 10:00
  end: NOW
```

The command is:

1. generated by the model;
2. schema validated;
3. permission checked;
4. executed by the frontend;
5. recorded in investigation history.

The frontend renders only trusted application components.

The model cannot generate arbitrary components.

---

# 19. Workspace history and undo

AI-controlled interfaces create an important UX problem:

> What if the AI changes the workspace in an unhelpful way?

Every workspace command must therefore be recorded.

Users can:

- undo;
- redo;
- return to a prior investigation state;
- pin elements so the AI cannot remove them.

This gives the human explicit control over the generative interface.

---

# 20. Investigation example

User:

> Why is NVDA falling?

System:

```text
Investigating...

✓ NVDA down 4.2% since open
✓ Move is in 99th percentile
✓ Semiconductor median down 2.0%
✓ 82% of semiconductor group negative
✓ SPY down 0.6%
✓ No recent NVDA filing detected
```

AI finding:

> **The move appears partly sector-wide, although NVDA is materially underperforming its semiconductor peers.**
>
> I found no recent SEC filing that would currently provide direct company-specific evidence.
>
> **Evidence quality: Supported**

The agent then generates:

- NVDA/AMD/AVGO/SPY comparison chart;
- highlighted semiconductor cluster;
- intraday timeline;
- volume comparison.

The user asks:

> Is the weakness mostly the biggest companies?

The agent calculates equal-weighted versus weighted behaviour and updates the UI.

The conversation has therefore become an **interactive investigation**, not a sequence of prose answers.

> **Amended 2026-12-28 by Story 8.6 — `✓ 82% of semiconductor group negative`
> is a percentage, and this product refused percentages for breadth on
> 2026-10-07.** §9's own amendment of that date settled it, for two reasons
> neither of which is cosmetic: three independently-rounded percentages sum to
> 99 or 101, and **a percentage hides its denominator** while the denominator
> here is _the part of the market we heard from in the last five minutes_,
> which on IEX is a fact about our reach rather than about the market.
>
> **The correction was recorded in one place and propagated to none, and that
> is the finding rather than the figure.** It sat in §9 for twelve weeks while
> this line and §11's own breadth example went on drawing the same percentage;
> it was found by Story 8.6 **going to build the figure**, not by anyone
> reading. `CLAUDE.md`'s own rule — _recording a correction and propagating it
> are two obligations_ — landing on this repository's own content.
>
> **What the shipped row says instead**, verbatim from a real investigation on
> a populated store: `Semiconductors & Semiconductor Equipment — 18 up, 2 down,
0 flat of 20 measured on 2026-09-11`. Counts, a stated population, and the
> group named — a complete census of a group rather than an estimate, which is
> also why Story 8.6 struck its own thinness-refusal criterion: there is no
> standard error to grow as a group shrinks, and `1 up, 1 down, 0 flat of 2
measured` is exactly as true as the same sentence over two hundred.

---

# 21. Market Replay

Replay should ultimately become MarketPulse's showcase feature.

The user chooses:

**Date**

and optionally:

**Starting time**

The application enters:

> REPLAY MODE

A global simulation clock controls all information.

```text
09:30 ━━━━━━━━━━●━━━━━━━━━━━━━━━━━━ 16:00
                11:07
```

The user can:

- play;
- pause;
- change speed;
- drag the clock;
- jump to detected events.

---

# 22. Temporal consistency

Replay mode imposes an absolute constraint:

> No system component may use information from after the replay timestamp.

If replay time is:

**11:07:00 ET**

the agent may only access:

- price observations ≤ 11:07;
- volume observations ≤ 11:07;
- filings available ≤ 11:07;
- calculated metrics using data ≤ 11:07.

This should be enforced at the tool/data layer rather than merely included in the LLM prompt.

That prevents accidental future-information leakage.

---

# 23. "What did the market know?"

Replay contains a prominent action:

> **Investigate at this moment**

For example:

```text
NVDA falls 3.1%
13:37 → 13:44
```

MarketPulse investigates using only information available at that timestamp.

Possible result:

> **No confirmed company-specific trigger found.**
>
> Semiconductor stocks are broadly lower and NVDA's trading volume is unusually high.
>
> No new SEC filing was available at this point in the session.
>
> A company-specific explanation cannot currently be established.

This behaviour is intentionally conservative.

---

# 24. Replay architecture

Raw observations should be stored as append-only timestamped events.

Examples:

```text
MarketBarReceived
TradeReceived
FilingPublished
AnomalyDetected
InvestigationCreated
AgentToolCalled
WorkspaceCommandApplied
```

This naturally supports:

- replay;
- debugging;
- reproducibility;
- auditability.

We do not need a pure event-sourced architecture for the entire system.

But adopting event-log principles around temporal market data and investigations will make replay substantially easier.

---

# 25. Frontend architecture

Recommended frontend:

**React + TypeScript**

Reasons:

- demonstrates current React expertise;
- well suited to large structured applications;
- strong typing;
- mature routing/forms/testing;
- signals work well for derived application state;
- RxJS remains particularly appropriate for streaming external data.

Recommended approach:

**Redux**

for domain/application state.

**RxJS**

for WebSocket streams, asynchronous pipelines and cancellation.

Avoid introducing heavyweight global state libraries until application complexity demonstrates the need.

---

# 26. Frontend domain boundaries

Suggested feature architecture:

```text
app/

  market/
    data
    models
    state

  topology/
    renderer
    layout
    interaction

  charts/
    price
    comparison
    volume

  anomalies/
    models
    detection-ui

  investigations/
    agent-stream
    findings
    evidence
    timeline
    workspace

  replay/
    clock
    controls
    state

  filings/
    browser
    evidence

  shared/
    ui
    formatting
    infrastructure
```

Feature modules should expose domain-level APIs rather than reaching into one another's internal stores.

---

# 27. High-performance rendering

The market topology should intentionally exercise WebGL.

A good candidate is a WebGL graph renderer such as Sigma.js, with the graph model kept separate from rendering.

> **Amended 2026-10-30 by Task 6.1.2 — the WebGL intent above was OVERRULED by
> this section's own measurement clause, and the topology ships a hand-rolled
> Canvas2D renderer with no graph library at all.** Story 6.1's Gate 1 settled
> that _the figures decide, whichever renderer wins, even if that means no WebGL
> ships anywhere in this product_, and two real candidates were then built far
> enough to draw the whole tracked universe and measured against each other on
> the built Storybook over one scripted pan/zoom path. **Sigma.js 4 + graphology
> and the hand-rolled Canvas2D renderer are indistinguishable on frame rate** —
> rAF gap p50 **16.7 ms**, p95 **18.4 ms**, **zero** gaps over 50 ms, **zero**
> `longtask` entries, in all four interleaved arms, over 518 nodes and 514 edges
> on an Apple M3 — and the DOM-node count does not separate them either (**172
> against 171**). What separates them is **+117,219 B gzipped against +351 B, a
> factor of 334**, for a picture that is **worse**: Sigma could not draw the
> design canvas's node halo, its edge end-gaps, or either of its two label
> placements, because all three need a per-node control the library does not
> expose. [ADR 0048](../docs/adr/0048-the-topology-renderer-chosen-by-measurement-where-the-graph-model-lives-and-why-the-layout-is-closed-form.md)
> carries the figures, the four reasoned rejections beside the one measured one,
> and the reversal trigger — _the first graph this product renders whose node or
> edge count exceeds 518 nodes and 514 edges_, which Story 6.5's correlation
> edges are expected to fire. **The sentence above is left standing rather than
> rewritten**, because it is why the measurement was taken and because a WebGL
> renderer remains a legitimate winner of that re-run. What is false today is
> only its tense: _"should intentionally exercise WebGL"_ has **no shipped
> reader in this product**.

**This section governs the topology and not the 2-D chart layer — amended 2026-09-12 by Story 2.12.** There are two rendering decisions in this product, taken against different problems. Price, volume, comparison and anything else hung on a time axis are **hand-built SVG behind a wrapper, with no charting library**: see [ADR 0027](../docs/adr/0027-the-chart-layer-hand-built-svg-and-what-a-green-chart-suite-certifies.md) and [`CHARTING.md`](epic-02-security-universe-historical-data/story-12-price-chart/CHARTING.md). Nothing here reopens that, and nothing there reopens this.

Target initial visualization:

- 500 nodes;
- several thousand edges;
- live node updates.

Synthetic performance mode:

- 5,000+ nodes;
- 25,000+ edges;
- high-frequency synthetic updates.

The performance benchmark exists to demonstrate architectural scalability beyond the size of the live free-data universe.

---

# 28. Performance targets

Targets should be measured and published in the repository.

### Market updates

Server-received event → application state:

**<250 ms p95**, excluding upstream-provider latency.

**Amended 2026-09-22 by Task 3.6.4 — measured for the first time, and the
target stands.** For four days this line was an acceptance criterion three
stories carried and none could take, because no frame on the market-stream
wire said when the server had sent it. Every frame now carries `sentAt`, the
gateway's clock at the send ([ADR 0033](../docs/adr/0033-a-send-instant-on-the-wire-for-measurement-only.md)),
and the journey was taken on `/securities` at **518 subscribed securities** on
a production build: **p95 68.1 ms from gateway send to the universe
table repainted**, of which the wire leg is **p95 6 ms**, over
60 frames each carrying every security. _Repainted_ is later than
_application state_, so the figure bounds this target from above. **It is a
loopback figure** — server and browser on one machine, one clock — and Story
3.11 re-takes it against the deployed gateway during a session; the record,
its ends, its n and its skew caveat are in
[Task 3.6.4](epic-03-live-market-data/story-06-live-prices-across-the-universe/TASK-04-the-instant-the-wire-does-not-carry.md)
and `STREAM-SEAM.md` §8.9.

### Market topology

500 nodes / 5,000 edges:

**60 FPS during normal interaction on a representative laptop.**

> **Amended 2026-11-12 by Task 6.9.1 — measured for the first time (Story
> 6.7), against the real shipped graph rather than this line's own figure.**
> The tracked universe is **516 nodes and ~2,372 edges** (512 membership +
> up to 1,860 correlation), not 500/5,000 — the 5,000-edge figure is the
> **synthetic** target below, confirmed never to have been this one. Taken
> during pan, zoom and a live update firing concurrently, both headless
> (the CI-reachable regression floor) and `--headed` on a real GPU (the
> authoritative figure): **16.7 ms median frame time on every arm of both**,
> at the 60 FPS line exactly. Headless was clean — zero gaps over 50 ms,
> zero `longtask`/`long-animation-frame` entries over 50 ms — across two
> full runs. The headed arm held the same median on every arm of three
> independent runs, with isolated, non-reproducible single-frame anomalies
> on 6 of 12 arm-runs, attributed to this specific development machine's own
> measured real contention (a VM, a videoconferencing client and a browser
> all independently active) rather than a reproducible product cost — a
> from-rest sitting with nothing else running remains open, named in
> `docs/GAPS.md`. `TOPOLOGY.md` §7 carries the full figures.

### Synthetic topology

5,000 nodes / 25,000 edges:

**>45 FPS during pan/zoom.**

> **Amended 2026-11-12 by Task 6.9.1 — confirmed unattempted, by scope,
> Epic 14's to take.** This epic's own `EPIC.md` names this target as
> something "no story in this epic builds," and nothing shipped here
> exercises it: the real tracked universe (516 nodes) is the only graph
> this epic's renderer, layout or live-update mechanism has ever drawn.
> Epic 14's own `EPIC.md` carries this epic's hand-off in words it can act
> on (Task 6.9.1).

### UI responsiveness

Long tasks:

**No routine main-thread task >50 ms.**

Heavy transformations should move to Web Workers where beneficial.

**Amended 2026-09-15 by Task 2.14.8 — the target is unchanged and the product
knowingly misses it in two places, both the same component.** A published target
a product misses without annotating it is how a stated invariant quietly stops
being true, so the exceptions are named here rather than only in the epic that
found them:

- **Every cold load of `/securities` and `/securities/:symbol`** spends one
  main-thread task of **50–76 ms**, and it is the **518-row tracked-universe
  table** rather than the chart. Measured in real Chromium on 2026-09-12,
  2026-09-13 and 2026-09-15, attributed from both ends each time.
- **`Expand all` on that table costs 69–87 ms** in a production build
  (2026-09-11).

**Neither amends this target — it is right.** Both are measured exceptions with
a named owner: **Epic 14**, whose `EPIC.md` holds the figures, the three
candidate repairs and the re-measure. The reversal trigger is a condition rather
than an epic number — **the first time a second surface on that page renders
per-row markup at universe scale** — and if it fires first, the repair is due
then. Nothing else in this section is known to be breached, and the chart layer
specifically is not: it produces no task over 50 ms at any density the API can
serve.

**Amended 2026-09-22 by Task 3.6.5 — both exceptions re-taken with the feed
running, a third found and repaired in the same task, and the ownership
unchanged.** On a production build at 1440 the cold load of `/securities` is
**50–56 ms on seven loads in ten** (none on three) after a fixed table layout
from 1024 px up, from 56–83 ms on eight in ten before it; `Expand all` is
**65–86 ms** from 80–88 ms the same day. Both **stand as exceptions and stay
Epic 14's**. The third was this epic's own: since Task 3.6.1 the live feed
re-rendered all 518 rows once a minute, and the backend health poll re-rendered
them every 30 s with nothing changed — **routine**, in this section's own word,
where the two above are once per visit — and it crossed 50 ms on three frames
in seven. Two memo boundaries repaired it: **no task over 50 ms in the steady
state** on a production build with every row changing every minute, the frame's
script down from 46–49 ms to 37–40 ms, the health poll's 40 ms gone. The
figures, the instruments and the trigger's written verdict are in
[Task 3.6.5](epic-03-live-market-data/story-06-live-prices-across-the-universe/TASK-05-the-cold-load-expand-all-and-epic-14s-trigger.md).

**Amended 2026-10-09 by Task 4.8.8 — no third exception, the number is
unchanged, and what is amended is the METHOD and one UNIT.** Story 4.8 measured
the landing page `/` against the same line with a control, and it is **not** in
breach: **no task over 50 ms in 10 of 10 cold loads and one 50.9 ms frame in
ten**, worst rAF gap **p50 24.7 / p95 34.7 ms**, over **447 nodes and zero
`<tr>` at 518 securities, identical at 20** — against `/securities`
interleaved on the same artefact at **62.8–77.4 ms on 10 of 10** over 10,318
nodes. Per-batch work on `/` while the feed runs is **3.7–5.1 ms**, largest
single task **4.5 ms**. Three things follow, and the first is the one that
generalises:

- **This target is measured on THREE channels, and each must be proved by a
  plant on the page that produced the figure.** `longtask`,
  `long-animation-frame`, and a `requestAnimationFrame`-gap recorder. The three
  disagree, legitimately: run verbatim today, the `longtask` channel reports
  **nothing** on `/securities`, where on 2026-09-22 it read 50–56 ms on 7 of 10
  — because the work is no longer a single task over the line but a 63–77 ms
  **frame** whose largest task is not. **A channel going quiet and a cost going
  away produce the same output.** A 120 ms plant was caught by both observers on
  all 40 loads of the session that took the figures above, after each
  measurement window; without that, a zero certifies nothing. Check
  `document.visibilityState` first — a tab driven over CDP reports `hidden`,
  which pauses `requestAnimationFrame` and makes every figure small, plausible
  and meaningless.
- **The first exception's UNIT is corrected and its number is not.** _One
  main-thread task of 50–76 ms_ is no longer a description of the breach: it is
  **one frame over the line on every cold load**, of which script is 26–31 ms
  and style, layout and paint 34–38 ms. The band and the ownership stand
  exactly as above; what changed is which instrument can see it.
- **The reversal trigger gains a SECOND condition, for `/`, because the one
  above is written against `/securities` and structurally cannot fire on the
  landing page** — _the first surface on `/` that renders one element per
  tracked security_. **First** there and **second** here, because on
  `/securities` the first such surface already **is** the breach while on `/` it
  would **create** one: the 518-security payload both routes fetch costs ≈6 ms
  and is already paid, and the 518-row markup costs ≈48 ms and is not. Priced
  before it fires: a 518-element ranked surface takes `/` from **24.7 ms to
  roughly 60–75 ms** of worst frame. Epic 14's `EPIC.md` holds the verdict (its
  **fifth** evaluation, unfired), the clause, and the clause's own reversal
  trigger.

### Investigation

Visible indication that an investigation has begun:

**<500 ms after user action.**

Results stream incrementally.

The UI must never wait for the complete agent answer before becoming useful.

**Amended 2026-11-17 by Story 7.1 (AC 8) — measured for the first time, two
ways, and the target is met with very wide headroom.** A paint-anchored
browser instrument (`requestAnimationFrame`-polled, never this repository's
own frame-cost method, which answers a different question) drove 20 presses
of `Investigate` against the real dev backend on `/securities/NVDA`:
**press → first paint of the queued row, p50 8.6 ms, p95 21.5 ms, max
26.3 ms**; **press → the stream's first confirmed event rendered
("Measure move" replacing the placeholder), p50 52.8 ms, p95 57.5 ms, max
59.6 ms**. Both distributions sit roughly an order of magnitude under the
250 ms midpoint of the target, let alone its 500 ms ceiling. **It is a
loopback figure** — server and browser on one machine, no network — the
same caveat §28's market-updates figure already carries, and it is real
rather than furnished: the security snapshot tool's own `run` against this
story's real `current-market-state.ts`, not a fixture. No deployed or
real-network re-take exists yet, and `n=20` is this instrument's own sample
rather than the `n≥24` `CLAUDE.md`'s flake-rate rule asks of a RATE — a
reasonable sample for a latency distribution this far under its own
ceiling, not a claim that a rarer tail was searched for.

**Re-measured 2026-11-20 by Story 7.2 (AC 7, Task 7.2.7) against the
SIX-step pipeline this epic was accepted on, and the headroom holds — with
one step's cost missing rather than small.** Same paint-anchored,
`requestAnimationFrame`-polled method, 20 presses, each after a reload,
1440×900: **press → all six rows painted, p50 13.5 ms, p95 15.7 ms, max
15.9 ms, min 11.1 ms**; **press → five rows rendered complete with their own
durations, p50 32.0 ms, p95 39.4 ms, max 42.1 ms, min 25.1 ms**. The five
completions land in **one `requestAnimationFrame` tick** — every per-k
quantile above is identical, which is the whole run arriving inside a single
frame rather than five separable arrivals — and each step's own wire
`durationMs` is **0–1 ms**.

**Three caveats, and the third is the one that matters.** It is a loopback
figure, as above. The first paint is now a **six-row** paint rather than a
one-row paint, which is why 8.6 → 13.5 ms. And **the sixth step is absent
from every figure here**: `calculate_rolling_correlation` is the one tool in
the pipeline that reads the database, the machine this was taken on had **no
database reachable at all**, so that step threw rather than completing and
the run ended `failed` after five. So this distribution is a floor — _how
fast can five in-memory tools answer_ — and the real question, what the
pipeline costs with two real `market_bars` reads in it, is **unmeasured on
any machine**. `docs/GAPS.md` carries it with an owner and a condition.

**Re-measured 2026-12-07 by Story 7.7 (AC 2, Task 7.7.4) on the final,
assembled six-story tree — the first SIX-step figure anywhere, the first
DEPLOYED figure anywhere, and the target is met on both.** The instrument
is no longer a throwaway: `scripts/investigation-instrument.mjs` is kept,
every channel proved by a plant in its own transcript (six rows injected
150 ms late, recovered at 184.5 ms; terminal at 300 ms, recovered at
335.3 ms; `allCompleted` — a milestone that plant deliberately never
reaches — returning **null** rather than 0; a 120 ms frame block caught by
`long-animation-frame` at 133.4 ms, `longtask` at 120 ms and the rAF-gap
recorder at 116.7 ms). Same paint-anchored method, **24 presses** per arm,
each after a reload, 1440×900, production build asserted off the wire:

```text
                          LOCAL (loopback, store `marketpulse`)        DEPLOYED (real network, Azure)
press → first row          p50 29.3  p95 30.4  max 30.5  min 27.5      p50 29.5  p95 30.2  max 44.0  min 28.3
press → all six painted    p50 29.3  p95 30.4  max 30.5  min 27.5      p50 29.5  p95 30.2  max 44.0  min 28.3
press → first step done    p50 46.0  p95 63.7  max 78.3  min 44.6      p50 662.9 p95 1112.3 max 1163.4 min 362.6
press → all six COMPLETED  p50 96.1  p95 112.1 max 145.0 min 79.8      p50 1329.6 p95 1696.7 max 5943.5 min 961.8
```

**All six steps reached `completed` on 24 of 24 presses on both arms** —
no step failed anywhere, so Story 7.2's five-step floor is superseded by a
real six-step figure, and `calculate_rolling_correlation` has now answered
with a figure (`Positive co-movement with SPY — 4,620 anchors, 60 sessions`
locally, `4,507 anchors` deployed) for the first time on any machine.

**Four things in that are more interesting than the quantiles.**

- **This target is about _visible indication_, and that clause is met with
  the same wide headroom on the real network as on loopback**: all six rows
  are painted at **p50 29.5 ms deployed**, an order of magnitude under the
  250 ms midpoint and ~17× under the 500 ms ceiling. The paint is
  client-optimistic, so it costs one network round trip's worth of nothing.
- **The deployed cost is the DATABASE, not the network — on a single sample
  per arm, not the `n = 24` the headline quantiles are.** `finalRows` is read
  once, after the last of the 24 presses, so the sixth step's own wire
  `durationMs` — **1,054 ms** deployed against **66 ms** locally, with
  steps 1–5 at 0–1 ms on both arms — is `n = 1` and is the LAST press's
  figure, not a distribution. That same press's own `allCompleted` was
  **1,680 ms**, so step 6 is **~63%** of it on this one sample — the one
  `market_bars` read on the B1ms tier `HOSTING.md` measures at 10 MiB/s.
  The shape (database-bound, not network-bound) is sound on this sample; a
  per-step duration distribution across all 24 presses is still owed.
- **A reader therefore waits past 500 ms for the first _result_ on the
  deployed product**, though not for visible feedback: `press → first step
done` is **p50 662.9 ms** deployed. This line does not target that
  quantity and is not breached by it; it is recorded here rather than left
  for somebody to discover, because a target about feedback and a reader's
  experience of a result are different claims.
- **One deployed press took 5,943.5 ms**, the first of the 24. The only
  kept `/health` reading (**70.2 s** of container uptime) was taken before
  this arm's plants and presses, not at that specific press — so "a cold
  replica paying its first database read" is the plausible shape rather
  than a measured one; no reading ties that specific press to a specific
  uptime. It is the arm's own max rather than an outlier removed from it.

**Four of the six steps answer with an honest refusal rather than a
figure** on both arms — the snapshot, the price-anomaly, the volume and
the sector-comparison steps (`provider=none` locally, and the market shut
when the deployed arm ran, dated **2026-12-04** by its own breadth
reading, besides no stored volume distribution anywhere), so
"all six completed" means all six **ran to a settled, drawn outcome**, not
that all six produced numbers. Two carry real measured figures: market
breadth (`277 up, 220 down, 1 flat of 498 measured on 2026-12-04`,
deployed) and the correlation above. Zero frames over 50 ms across 24 local
presses, worst rAF gap 17.3–17.8 ms; one press of 24 deployed saw a frame
over 50 ms, worst gap 83.3 ms, on that same cold first press. `n = 24` per
arm, which clears `CLAUDE.md`'s own floor rather than arguing from §28's
earlier `n = 20`. `INVESTIGATIONS.md` §20 carries the fuller account.

---

# 29. Backend architecture

Keep the backend relatively small.

Recommended:

**TypeScript + Node.js**

using a lightweight server framework such as Fastify or NestJS.

Conceptual services:

```text
                   Alpaca WebSocket
                          │
                          ▼
                 Market Ingestion
                          │
                ┌─────────┴─────────┐
                ▼                   ▼
          Current State         Time-series DB
                │                   │
                └─────────┬─────────┘
                          ▼
                    Analytics
                          │
                          ▼
Browser ◄──────── API / Streaming Gateway
   │                      │
   │                      ▼
   └────────────── Agent Service
                          │
                          ▼
                    SEC / later FRED
```

---

# 30. Storage

Recommended initial database:

**PostgreSQL**

optionally using **TimescaleDB** for time-series storage.

Core tables/collections:

- securities;
- market_bars;
- anomalies;
- relationships;
- filings;
- investigations;
- investigation_steps;
- findings;
- evidence;
- workspace_events.

Do not introduce multiple databases in V1 unless measurements demonstrate a need.

**Amended 2026-11-06 by Task 6.5.1 — `relationships` as a generic table is
deliberately not built.** Story 6.5 ships `return_correlations` and
`return_correlation_passes` (`0018_return_correlations.sql`), one row per
retained pair of equities per session, and no `relationships` table exists or
is planned. The reason is one line: a `kind` column over the relationship kinds
this product will hold — a sector membership, a return correlation, and
whatever Epics 7+ add — would force **every kind's own columns nullable**,
because a correlation has a coefficient and a counted overlap and a membership
has neither, and the alternative of a `jsonb` bag is the shape
`0014_session_return_percentiles.sql` §4 already argues against: a key in a bag
silently stops being counted, where a new column is a migration somebody has to
write. [ADR 0049](../docs/adr/0049-a-derived-relationship-is-keyed-by-a-canonical-pair-and-the-stored-top-n-is-a-selection.md)
is the decision, and it carries the reversal trigger as a condition — _the
third relationship kind whose columns are a subset of one already stored_.

The membership edges §10 draws are not a table at all and are not expected to
become one: they are derived from `securities.sector` and `securities.kind` in
`packages/shared`, which is where the curated universe already lives.

---

# 31. Streaming protocols

Use:

**WebSocket**

for continuous market updates.

Use:

**Server-Sent Events or streaming HTTP**

for AI investigation events.

The two streams have different semantics and should remain separate.

Market data is continuous and bidirectional subscription management is useful.

Agent execution is naturally modelled as an ordered stream of server-generated events.

---

# 32. Agent architecture

The agent should be provider-agnostic.

Define an internal abstraction:

```text
AgentProvider

runInvestigation(context, tools)
streamEvents()
cancel()
```

This prevents the application's domain model from depending directly on a particular LLM vendor.

The most important design work is therefore the tool and event protocol, not the model SDK.

**Amended 2026-11-17 by Story 7.1 (Task 7.1.2) — built as ONE long-lived
provider, addressed by investigation id, not one instance per run.** The
pseudocode above is parameterless and presumes a fresh provider stood up to
run a single investigation and then discarded; the shipped shape is
`streamEvents(id, fromSeq)` / `cancel(id)`. This was confirmed necessary
rather than assumed, by looking at what this spec already commits to
elsewhere: §8.3's `Current investigations` region is a **list**, which means
more than one investigation exists in this process's memory at once, and a
caller asking about progress has to be able to name _which_ one — a shape
with no second investigation to ask about is only coherent if the product
claimed at most one in flight, which nothing here does.
[ADR 0050](../docs/adr/0050-the-agent-provider-is-keyed-by-investigation-id-the-sse-transport-decisions-and-the-domain-type-split.md)
is the decision; it carries two further ones from the same story (the SSE
transport, and the domain-type split between `packages/shared`'s wire
shapes and this interface's own backend-only contract).

---

# 33. Agent event protocol

The backend streams typed events:

```text
INVESTIGATION_STARTED

STEP_STARTED

TOOL_CALL_STARTED

TOOL_CALL_COMPLETED

FINDING_CREATED

EVIDENCE_ADDED

WORKSPACE_COMMAND

STEP_COMPLETED

INVESTIGATION_COMPLETED

INVESTIGATION_FAILED
```

The frontend renders state from these events.

This makes:

- streaming;
- retries;
- cancellations;
- replay;
- debugging;
- testing

much easier than parsing a stream of unstructured AI text.

**Amended 2026-11-23 (Task 7.3.1) on the ORDER above, not on the list.** The
ten names are unchanged and every one of them is still what the wire carries.
What this section's sequence implies and the shipped product does not do is
emit `EVIDENCE_ADDED` **after** `FINDING_CREATED`: that order cannot coexist
with Story 7.3's own AC 2, which makes an **evidenced finding impossible to
construct without at least one evidence item** (a non-empty tuple in
`packages/shared/src/finding.ts`, enforced by the type system). A finding
would have to exist before — or reference by id — evidence not yet sent, and
the guarantee would survive only as prose.

So **`FINDING_CREATED` carries its evidence inline**, and `EVIDENCE_ADDED` is
emitted by nothing: it stays a name in the vocabulary, reserved for the story
where evidence can be **pinned with no attached finding**, which is Epic 8's
workspace. The alternative — `EVIDENCE_ADDED` first, with `FINDING_CREATED`
referencing by id — was considered at Story 7.3's Gate 1 and rejected because
it weakens AC 2 to buy an ordering nothing reads.

Two further facts about what is live, so a reader of the list above does not
over-read it: **eight of the ten carry a payload** today
(`WORKSPACE_COMMAND` is Story 7.4's, `EVIDENCE_ADDED` is Epic 8's), and
`FINDING_CREATED` carries **no top-level `stepId`** unlike every sibling
event — `Finding.stepId` is already the one home for _which step produced
this_.

**Amended 2026-11-30 (Task 7.5.1) on the LIST itself, which is the first time
that has happened: there is an eleventh name, `STEP_FAILED`.** Every name
above is unchanged and still what the wire carries; what the list above did
not have is a word for **one step failing while the investigation carries
on**. Its payload is `stepId`, `durationMs` and `reason` — a closed
vocabulary (`StepFailureReason`, one member today, `"tool-threw"`) and never
a thrown message, the same rule as "a 5xx never carries the thrown message".
The reader-facing sentence is composed in the browser from the step's own
`description`, which arrived on that step's `STEP_STARTED`.

**It is deliberately NOT terminal, and that is Story 7.5's AC 3.** A tool
throwing degrades only its own step: every other step still runs, and the run
still reaches `INVESTIGATION_COMPLETED` however many steps failed, up to and
including all of them. The consequence for `INVESTIGATION_FAILED` is worth
stating plainly rather than leaving to be discovered — **a tool's own throw
is never its producer again**. It carried that role from Task 7.2.1
(2026-11-18) to Task 7.5.1, as the safety net that stopped a thrown tool
leaving an investigation `running` for ever; that net is now per-step
(`STEP_FAILED`), and a **second, narrower** net — found owed on this same
task's own review — keeps `INVESTIGATION_FAILED` as the producer for
everything the per-step net cannot see: a failure in the orchestrator's own
machinery (a store write, an event append, the injected clock) rather than in
a tool's call. That path is expected to fire close to never, and is
deliberately not a trigger anyone manufactures for an untracked subject or
any other ordinary case — Gate 1 declined that.

**A new name rather than widening `STEP_COMPLETED`'s `status: "completed"`
literal**, decided at Story 7.5's Gate 1. The precedent in this vocabulary is
a **name per lifecycle transition** — nothing here uses a status discriminant
to do real work — and the widening would have needed this identical amendment
anyway.

**Amended again 2026-11-30 (Task 7.5.2), on the LIST again: there is a twelfth
name, `INVESTIGATION_CANCELLED`.** It is a reader's `Stop` press — §34's first
human-in-the-loop control — reaching the wire as the terminal event of a run
the orchestrator halted before its next queued step started. Its payload is
`status: "cancelled"`, `cancelledAt`, and **three counts** rather than
`INVESTIGATION_COMPLETED`'s single `stepCount`: `completedStepCount`,
`failedStepCount` and `notRunStepCount`, which are the three sets a cancelled
run's steps fall into and which §14's own checklist has to tell apart at a
glance. The counts travel rather than being left to the browser to derive
because a pass-through proves fidelity and never correctness; with them on the
wire there is a server-side answer to check a local derivation against.

**Unlike `STEP_FAILED` it IS terminal, and that is structural rather than a
preference.** The event stream ends only at a terminal event, so a stopped run
with no terminal event of its own would hold every attached SSE response open
for ever, never be evicted from the process's own store, and be handed back by
the second-press idempotency rule — the identical stuck state the
`INVESTIGATION_FAILED` net closed in 2026-11-18, reached by a different
producer.

**There is deliberately no `STEP_CANCELLED` and no cancelled step anywhere.** A
step already running is allowed to finish or fail on its own (Story 7.5's AC
1), so there is nothing such an event could describe; a step that never started
stays `queued`, because §14's `cancelled` step shape carries both a start and
an end instant and a step that never ran has neither. Reversal trigger, as a
condition: _the first tool whose own call can be meaningfully aborted
mid-flight_.

---

# 34. Human-in-the-loop controls

The user must always be able to:

- stop an investigation;
- ask a follow-up;
- reject a finding;
- inspect evidence;
- change the analysis window;
- change comparison securities;
- undo workspace changes;
- pin charts;
- restart an investigation;
- branch an investigation.

A later version can allow the user to mark:

> Helpful

> Incorrect

> Unsupported

Those signals can become part of the investigation log.

---

# 35. AI safety / trust requirements

MarketPulse should not:

- recommend buying or selling;
- produce target prices;
- present unsupported causal statements as fact;
- hide data provenance;
- manufacture missing observations;
- silently use information outside replay time;
- perform numerical analysis solely in model reasoning.

Every generated conclusion should be distinguishable from an observed fact.

---

# 36. Loading, failure and partial states

Because this is an agentic application, failures are normal product states.

Examples:

**SEC unavailable**

> Filing search unavailable. Market-data investigation continues.

**Analytical tool failure**

> Peer comparison failed. Retry?

**Agent fails**

The charts and successfully gathered evidence remain visible.

**Market WebSocket disconnects**

> Live feed disconnected — displaying data through 10:42:17.

The product should degrade incrementally rather than collapsing into one global error screen.

**Amended 2026-09-24 by Story 3.10 — this shipped, and the wording differs from the line above in three ways that are each a decision.** What a reader sees is:

> **DISCONNECTED** — The live feed is not connected. Prices shown are the last known. Showing data through Sep 24 · 05:05 EDT.

**The word is a state rather than a sentence fragment**, because `live | stale | disconnected` is a shipped vocabulary with one home and three members, and `stale` — connected and silent — is a state this section does not name but the product needs: on IEX a silent minute is ordinary (65.1% median per-symbol coverage), so _not connected_ and _connected and quiet_ are different claims. **The instant carries a date and a timezone** rather than a bare `10:42:17`, because a page left open overnight would otherwise say `10:42:17` about yesterday. And **`Prices shown are the last known` is stated** rather than implied, because the line above describes what the product does and this sentence has to say it to the person reading it.

**The rule under it is met as written and is stronger than it reads.** Killing the feed leaves `main`'s text **byte-identical** — asserted, not argued — and no page error is raised in any of nine produced states. What moved is that the connection has exactly **one** home: the status bar. Every other surface stays quiet by decision, each taken with a measurement behind it, because a page where six surfaces announce one fact is how two of them come to disagree.

---

# 37. V1 scope

V1 should contain only what is necessary to demonstrate the concept convincingly.

## Include

- tracked equity universe;
- live IEX market feed;
- historical minute bars;
- market overview;
- WebGL topology;
- price/volume visualizations;
- deterministic anomaly detection;
- manual security exploration;
- SEC filing detection;
- AI investigation;
- typed agent tool calls;
- streaming investigation state;
- evidence-linked findings;
- generative workspace commands;
- investigation persistence;
- basic historical replay;
- temporal isolation during replay;
- synthetic performance mode.

## Explicitly exclude

- brokerage integration;
- trade execution;
- portfolios;
- options;
- crypto;
- price predictions;
- buy/sell recommendations;
- social sentiment;
- comprehensive news aggregation;
- authentication beyond simple development/demo needs;
- mobile UX;
- complex fundamental valuation;
- full tick-level replay;
- thousands of live securities.

---

# 38. V1 flagship demo

The entire V1 should be designed around one polished five-minute demonstration.

### Scene 1 — Observe

Open MarketPulse.

The market graph is live.

Several securities are moving.

NVDA develops a high anomaly score.

### Scene 2 — Investigate

Select:

> Investigate

The investigation begins immediately.

Steps execute visibly.

The graph re-focuses.

Charts appear.

Evidence streams in.

### Scene 3 — Reason

MarketPulse concludes:

> Semiconductor weakness is broad, although NVDA is underperforming peers.

The user opens the evidence.

### Scene 4 — Challenge

User asks:

> Is this actually a semiconductor move, or mostly the biggest names?

The agent invokes deterministic calculations and modifies the comparison.

### Scene 5 — Replay

Switch to a historical session.

Move the clock backward.

Select:

> Investigate at this moment

The application reproduces the analysis using only information available at that timestamp.

That is the portfolio story.

---

# 39. Portfolio narrative

The repository should make the engineering decisions as visible as the application.

Documentation should include:

### Architecture overview

How real-time data travels through the system.

### Agent architecture

Why LLM reasoning is separated from deterministic analytics.

### Generative UI

How typed workspace commands safely allow AI-controlled interfaces.

### Temporal correctness

How replay prevents future-information leakage.

### Performance

Benchmarks for the WebGL visualization and streaming pipeline.

### Failure handling

How partial agent failures are represented.

### ADRs

Short architecture decision records covering important choices.

Possible ADRs:

- Why React;
- Why WebSocket + SSE;
- Why deterministic calculations live outside the model;
- Why typed generative UI commands;
- Why event-oriented investigations;
- Why PostgreSQL/Timescale;
- Why replay time is enforced in the data layer.

---

# 40. Success criteria

MarketPulse V1 is successful when a first-time viewer can understand within approximately one minute:

> "This system identifies unusual market behaviour and uses an AI agent to investigate it."

A technical interviewer should then be able to explore deeper and find credible engineering answers to questions about:

- streaming state;
- rendering performance;
- asynchronous agent workflows;
- cancellation;
- failure recovery;
- testing non-deterministic systems;
- human/AI boundaries;
- provenance;
- temporal correctness;
- frontend architecture;
- performance optimization.

The project succeeds as a portfolio project even if the financial analysis itself remains intentionally simple.

---

# 41. Proposed delivery phases

## Phase 0 — Product skeleton

Build:

- React application shell;
- backend;
- market-data provider interface;
- security universe;
- historical chart.

Outcome:

> Select a security and explore its historical data.

---

## Phase 1 — Live Market

Build:

- Alpaca WebSocket ingestion;
- browser streaming;
- current market state;
- anomaly calculations;
- topology visualization.

Outcome:

> MarketPulse becomes a live market application.

---

## Phase 2 — Investigation Engine

Build:

- Investigation domain model;
- deterministic analytical tools;
- investigation event stream;
- evidence model;
- investigation workspace.

Initially run investigations without an LLM.

**Amended 2026-12-07 (Task 7.7.2, during Epic 7's own close) — this phase
SPANS TWO EPICS, which the list does not say, and its last two items landed
differently from the first three.** Epic 7 built the first three whole and is
closing at this date (Story 7.7, Task 7.7.3 is the epic-wide verdict and the
close itself — not yet written when this amendment was made); the last two are
Epic 8's. Nothing above is rewritten.

- **Investigation domain model, deterministic analytical tools, investigation
  event stream — Epic 7, shipped.** Six tools, twelve typed event kinds, a
  scripted `AgentProvider` behind invariant 7's interface, and a real
  `Investigate` control on `/securities/:symbol`. The phase's own outcome
  sentence holds for these three.
- **Evidence model — shipped, in a different shape from the one the word
  implies.** `Evidence` is a real domain type
  (`packages/shared/src/finding.ts`) carrying source, event timestamp,
  retrieval timestamp, calculation method and a raw-data reference per
  invariant 5 — but it travels **inline on its `Finding`**, so an evidenced
  finding cannot be constructed without its evidence. `EVIDENCE_ADDED` is a
  name in the event vocabulary with **no producer at all** (see §33's own
  amendment): it is reserved for the story where evidence can be **pinned with
  no attached finding**, which is Epic 8's.
- **Investigation workspace — NOT this phase's epic.** The dedicated
  `/investigations` route is still a placeholder, and the evidence panel,
  finding cards and `View evidence` interaction (§8.2, §15, §16) are **Epic
  8's** by that epic's own citation of those sections. Epic 7's UI is the step
  checklist on the security page and `/`'s own `Current investigations` region.

Outcome:

> The entire analytical system works deterministically.

This is important.

---

## Phase 3 — AI Agent

Add:

- LLM provider;
- tool calling;
- streaming agent steps;
- findings;
- follow-up questions;
- typed workspace commands.

Outcome:

> The AI can conduct an evidence-backed investigation.

---

## Phase 4 — Generative Workspace

Add:

- charts created by agent commands;
- graph focusing;
- comparisons;
- pin/undo;
- investigation branching.

Outcome:

> AI interaction visibly changes the analytical workspace.

---

## Phase 5 — Market Replay

Add:

- replay clock;
- event playback;
- historical anomaly reproduction;
- time-constrained analytical tools;
- time-constrained agent.

Outcome:

> "What did the market know at this moment?"

This becomes the flagship feature.

---

## Phase 6 — Portfolio polish

Add:

- synthetic load-test mode;
- performance telemetry;
- architecture documentation;
- ADRs;
- polished demo dataset/session;
- E2E tests;
- deployment;
- README walkthrough.

Outcome:

> A project designed to be discussed in a Staff Engineer interview rather than merely linked from a CV.

---

# 42. The first implementation milestone

Do **not** begin with AI.

The first vertical slice should be:

> **Display 100 securities, receive live price updates, calculate an explainable anomaly score, and click a security to inspect the underlying price/volume evidence.**

**Amended 2026-09-15, after Epic 2.** Two of the four clauses are done and the
number is stale. The universe is **516** rather than 100 (§6 carries the
re-sizing, and its 2026-10-12 amendment the two securities that left it), securities are displayed, and a security can be clicked to inspect
its price and volume evidence — Epic 2's exit criterion, walked on the deployed
site. ~~**Live price updates are Epic 3** and~~ — **amended 2026-09-25 at Epic 3's
close: live price updates are DONE.** Three of the four clauses now hold. On
the deployed site during a session, 518 securities carry a live price that
updates without a refresh, a security's price and volume charts extend minute
by minute, and the chrome says whether the feed is arriving — watched working
by a person on 2026-09-24 and recorded in
[`LIVE-REHEARSAL.md`](epic-03-live-market-data/LIVE-REHEARSAL.md). **The
explainable anomaly score is Epic 5**, and the milestone's real content — that
this slice comes before any AI — is unchanged and still the ordering the
roadmap follows.

That establishes the domain model on which almost everything else depends.

Once that works, implement an Investigation as a deterministic workflow.

Only after the Investigation model feels correct should an LLM be allowed to drive it.

This prevents the product architecture from accidentally becoming:

`chat box → LLM → miscellaneous API calls`

and gives us instead:

`market system → analytical tools → investigation model → agent → generative workspace`

That architectural distinction is the heart of MarketPulse.
