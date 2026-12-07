# Epic 8 — Evidence & Investigation Workspace

**Status:** Not started
**Sequence:** 8 of 15 — follows Epic 7 (Deterministic Investigation Engine)
**Spec references:** PRODUCT_SPEC.md §5.2 (evidence before explanation), §5.3 (visible uncertainty), §8.2 (Investigation Workspace), §15 (findings), §16 (evidence), §36 (failure/partial states)

## Goal

Turn analytical results into an understandable investigation experience.

## Outcome

Users can inspect the evidence behind an investigation rather than receiving a collection of raw calculations.

## Scope

- Investigation workspace
- Evidence domain model
- Finding domain model
- Evidence cards
- Confidence/evidence-quality states
- Comparison charts
- Investigation timeline
- Investigation-step status
- Evidence provenance
- Evidence-to-chart linking
- Findings-to-evidence linking
- Failed/partial investigation states

## Exit criteria

A deterministic investigation results in an understandable collection of findings such as:

> The move is broader than NVDA but concentrated within semiconductors.

and the user can inspect the exact calculations supporting that statement.

**Milestone:** by the end of this epic MarketPulse should already be a credible non-AI product.

## Handed here by Story 3.9's close — 2026-09-24: a comparison chart shares a frame that now grows

**The security page's price and volume plots extend during a session** (Story
3.9), on a single `ChartAxis` frame that both read. A comparison series hung on
that same axis inherits two things:

- **The frame's last slot arrives on its own**, so a comparison drawn inside
  `ChartAxis`'s provider grows with it and one drawn outside does not. ADR
  0023's reversal trigger — _the first piece of state two features must agree
  about that neither owns_ — was evaluated by Task 3.9.5 and has **not** fired,
  and the sharpened condition names **a comparison chart** as one of the three
  things that would fire it.
- **A pinned reading is a reading of a bar, not of _now_.** Task 3.9.6 decided
  that a reading **holds its instant** when a newer bar arrives and **updates in
  place** when the bar it names is revised. Its recorded reversal trigger is
  yours by name: _the first surface that shows a reading the reader did not
  place_ — an agent's `pinEvidence`, or a replay cursor. A reading nobody
  pointed at has no instant to hold, and that is the case to decide rather than
  inherit.

## Handed here by Epic 4's close — 2026-10-12 (Task 4.9.4): the day you draw a region on a new route, an axe rule goes silent and nothing tells you

**Measured consequence of ADR 0039, which this epic inherits.** A `Region`'s
`<section>` is now `tabIndex={0}` **unconditionally** — because a tab stop must
not appear and disappear under a reader. The side effect is that axe's
`scrollable-region-focusable` **is silent while the scrolling box contains
something focusable**, so it can never again report a region on any route of
this product, including the ones you add. That rule caught a real WCAG 2.1.1
violation on `/` once; it will not catch the next one.

**What to do about it, and it is one line per route.**
`expectEveryRegionIsATabStop(page, { atLeast: n })` in `e2e/support/app.ts` is
the replacement, used today by `overview-region-order.spec.ts` (`atLeast: 7`)
and `securities-route.spec.ts` (`atLeast: 8`). **A new route that draws regions
and does not call it has no coverage of this at all**, and nothing in
`pnpm verify` or `pnpm e2e` will say so — the absence is the failure mode.
Add the call in the same change as the route.

**Two further facts about `Region` you inherit rather than re-derive.** It
remembers the element that last held focus inside it and focuses its own
`<section>` when that element is removed while `document.activeElement` is the
body, so a reader whose rows vanish lands on the region rather than on `<body>`;
it composes rather than replaces, so a better landing of your own still wins.
And a roving list inside a region clamps rather than wraps and is keyed on the
item's **identity**, never its index — a held index is a second, disagreeing copy
of where focus is (ADR 0039, Task 4.6.5).

## Handed here by Epic 5's decomposition — 2026-10-13: a confidence chip and an anomaly band are both four-member ordered vocabularies, and they must not share a component

**Written here rather than linked, because this epic is the first place the two
will be on one screen and Epic 5's files are not where this epic reads.**

Epic 5 ships an **anomaly band** — `normal / elevated / high / extreme`, four
members, ordered, rendered as a chip with **the band's name written inside an
amber fill**.

**The PREMISE is dated 2026-10-29 by Task 5.7.5 at Epic 5's close; all three
rules below are unchanged and correct.** The chip is real and is what you will
sit beside — but it exists on **one** surface, `/securities/:symbol`, and
`AnomalyBadge` is imported by exactly one shipped component. **On `/` the band
is a WORD in the region's heading spending none of the amber ramp**, since Task
5.6.7, and the measurement behind that move is directly useful to you:

- A per-row chip cost **76 px of a 308 px row — 25%** — squeezing company names
  to `Dominio…`, `The Kra…`, `3M Co…`.
- There was **1 distinct band in the top ten**, against 16 `extreme` securities
  in the whole universe, with all ten rows sharing one band in **35 of 77**
  measured instants. So a per-row chip **stops being a property of the selection
  and becomes a property of the day**.
- A chip taller than the row's line box **steps the whole lower page**, and only
  `pnpm probe` can see it: the first draft gave it 24 px of vertical space in an
  18 px line box and every row came out **33 px instead of 26**, with the list
  **329 instead of 269** — **green on all 3,652 unit tests.**

**Read that as a reason the rules below are right rather than as a reason to
relax them.** The two vocabularies are still four ordered members each, they
will still be on one screen here, and the reason a confidence level must never
be four amber fills is unaffected by how many surfaces draw the band today.

**And one thing is now measured that was not when this section was written**:
`market.css` resolves `--anomaly-high`, `--feed-stale`, `--service-degraded` and
`--provenance-synthetic` **all to one amber**, so the ramp is already carrying
four meanings before confidence arrives as a fifth. Epic 5 photographed the
collision and routed it rather than repairing it.

Invariant 5 ships a **confidence level** —
`CONFIRMED / SUPPORTED / POSSIBLE / UNKNOWN`, four members, ordered, and this
epic is where it first reaches a screen.

**They are orthogonal in meaning and identical in shape**, which is the
dangerous combination. A band says _how unusual the behaviour is_; a confidence
level says _how well evidenced an explanation of it is_. A security can be
`extreme` and `UNKNOWN` at once, and that pair is the single most important
thing this product can say — `PRODUCT_SPEC.md` §5.3's _"I don't currently have
enough evidence to explain this move"_ as a successful outcome.

**Three rules, each cheap now and expensive after the first confidence chip is
drawn:**

1. **They must not share a chip component.** One component rendering two
   four-member vocabularies is how the two come to look like one scale with
   eight steps.
2. **Confidence must never be four amber fills.** The amber ramp is **anomaly
   intensity** — its greyscale separations were measured at 1.12, 1.43 and 1.59,
   and the band's name is written inside the fill _because_ that is not enough
   to name a step. Confidence is about **evidence**, which this product renders
   in **weight and hierarchy**, never in a ramp outside the contrast floor.
3. **A band and a confidence chip must never sit in one row without their
   labels** — `ANOMALY` and `CONFIDENCE`. Two unlabelled four-step chips side by
   side read as one compound verdict.

**And one word to refuse.** Do not reuse `UNKNOWN` for _no anomaly score_. It
already has two homes — invariant 5's confidence level, and
`MarketOverviewEntry`'s `state: "unknown"` for nothing observed and nothing
stored. **Epic 5's no-score state is an absence rather than a value**, the way
`change.percent` is `null` and `directionOf` returns `undefined`, so
`ANOMALY_BANDS` stays four-member-exhaustive.

## Added to this epic's scope — 2026-10-30, by the owner at Epic 5's close: `Anomaly history` is yours, and it is already on a shipped screen

`Anomaly history` is one of `PRODUCT_SPEC.md` §8.3's seven regions on
`/securities/:symbol`. **Epic 5 deferred it at its Gate 1 and closed without
filling it**, and no epic owned it until today.

**Why it is yours**: reading a security's earlier unusual days against today is
**evidence** work, and this epic already owns the two surfaces it would sit
beside — the band-versus-confidence collision recorded earlier in this file is on
these same screens.

**Your trigger is the placeholder's own sentence.** Until 2026-10-29 the shipped
page read `Filled by Epic 5 — Anomaly Detection`, which is a product promising a
region from work about to be declared finished. It now reads:

> `Filled by the first story that needs a score for this security from more than
one past session`

**And the first wording of that condition stopped discriminating within five
days**, which is worth knowing before you write your own. It was _the first
surface that needs a score older than the process_ — and Task 5.6.7 satisfied it
**without filling anything**, because `/`'s `Unusual activity` reads
`session_composite_scores`, a **nightly** table, on roughly 80% of the week and
permanently on CI. Those are scores written before the process started, read by a
shipped surface. The re-wording is the repair: what this region needs is not **a**
stored score but **a series of them for one security**.

**Three things it inherits.**

- **The read is a range scan nothing asks for yet.**
  `0017_session_composite_scores` keys **one row per security per session**, and
  the index such a read would want is **deliberately absent**, with its condition
  stated in the migration.
- **Its shape is already drawn** — Story 5.1's canvas, `The rail that says how
unusual.dc.html` §07 — so whoever fills it inherits the rail's idiom rather
  than inventing a third one. Two things come with that: the **band word beside
  every entry** and the rail's own anchoring.
- **A refused security gets no row.** That is why `0014` and `0017` are each
  paired with a **pass** table: a history that joins only the row table will
  under-report and look correct, because the sessions a security was refused in
  are simply absent rather than marked.

**And the thing to decide first, before any of that**: what a history row _says_
when the policy that produced it has changed. A stored score is a **cache of a
policy**, not a record of an observation — Epic 5 proved that the expensive way,
with 485 persisted rows carrying a figure computed the wrong way after a factor's
definition turned out to be wrong. Nothing in `0017` records which policy
produced a row.

## Handed here by Story 7.6's close — 2026-12-02 (Task 7.6.4): `Investigation.subjectSymbols` is now a ONE-MEMBER TUPLE, and you are named as the trigger that widens it

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** This is a type narrowing Story 7.6 took for
its own reasons, with this epic named as the condition that reverses it — so
this epic should expect to meet it rather than discover it.

**`packages/shared/src/investigation.ts` declares
`subjectSymbols: readonly [Ticker]`** — exactly one, not a non-empty tuple.
Story 7.6's own AC 4 asked what a row with nothing behind it should render as,
and the answer was that **no such state exists**: every investigation has
exactly one subject security and every ticker has a real page, so the criterion
was struck as vacuous and the single-subject fact made **structural rather than
conventional**. The reason it is `[Ticker]` and not `[Ticker, ...Ticker[]]` is
the part that matters to you: a non-empty tuple would have left _which security
does a two-subject row link to_ unanswered while letting a two-subject
investigation compile.

**The reversal trigger, as worded: _the first investigation with more than one
subject symbol_ — and Epic 8's workspace is named as the likely one.** Three
things you inherit the moment you widen it, none of them free:

1. **`/`'s `Current investigations` region has one activatable thing per row,
   its ticker**, resolved at render through `<Link to={…}>` from the row's own
   identity (`one-home-for-imperative-navigation` holds the rest). A row with
   two subjects has **two answers to _what does Enter do_** — which is the
   identical finding Epic 5's own hand-off recorded for `Unusual activity`'s
   rows, arriving a second time. Decide what the row links to, or decide the
   region draws a multi-subject investigation differently, before changing the
   type.
2. **The wire summary carries the tuple's own arity in its schema** —
   `investigationSummaryProperties.subjectSymbols` is declared
   `minItems: 1, maxItems: 1` (`apps/backend/src/routes/investigations.ts`),
   and the shared predicate `isInvestigationListResponse`
   (`packages/shared/src/investigation.ts`, run by the frontend's
   `api-client.ts` on every answer) **refuses any row whose
   `subjectSymbols.length !== 1`**. So widening the domain type without
   widening both of those produces a route that serialises correctly and a
   browser that drops the row, which is a region drawing fewer investigations
   than exist with nothing on screen saying so. Note
   `fast-json-stringify` **serialises rather than validates**, so the schema is
   the declared contract and the predicate is the enforcement.
3. **Story 7.4's zero-peers taxonomy gap is already owned by this epic** (the
   first surface meant to tell a reader why no highlight was placed), and a
   multi-subject investigation is the second question of the same shape: which
   subject's peers get highlighted, and what the note says.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2): there is NO `GET /investigations/:id`, the SSE event log is the only way back to a finished investigation's findings, and it is bounded three ways

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look — and the specific failure this is written
against is this epic going looking for a route that does not exist.** This is
the bigger of the two Epic-7 hand-offs on this file; the `subjectSymbols` one
above is the narrower.

**The shipped route table is four routes, and the obvious one is not among
them** (`apps/backend/src/routes/investigations.ts`):

- `GET /investigations` — the **capped list projection** Story 7.6 built. Five
  rows at most, four fields each (`id`, `subjectSymbols`, `status`,
  `createdAt`), a `total` beside them. **No `steps`, no findings, no events.**
- `POST /investigations` — start one, with second-press idempotency per symbol.
- `POST /investigations/:id/cancel`.
- `GET /investigations/:id/events` — the SSE stream.

**There is no `GET /investigations/:id`.** `investigation-store.ts`'s own header
comment says the map exists for "`GET /investigations/:id`-shaped lookups (not
yet a route)", which is still true at this epic's close.

**So the only path back to a finished investigation's findings is to replay its
event log.** `GET /investigations/:id/events?from=0` replays every event from
the beginning and then follows live; `Last-Event-ID` is honoured when `?from=`
is absent, which is the header a browser's own `EventSource` reconnect sends
automatically. Neither present means _from the beginning_ — the default replays
everything rather than nothing, because a client attaching after the run started
is the common case the `seq` field exists for. **This works today and is
verified**; a caught-up stream is answered correctly because the route calls
`flushHeaders()` explicitly, without which a client attaching after a run
finished never receives so much as a status line.

**A finding exists NOWHERE else.** `Investigation` has no `findings[]` or
`evidence[]` field (`PRODUCT_SPEC.md` §13 carries the dated amendment, same
date); a `Finding` travels on `FINDING_CREATED` **with its evidence inline**, and
nothing else in this product reads one. The event log is not a convenience path —
it is the whole path.

**Three bounds you inherit, and the third needs a UI state this product does not
have.**

1. **200 entries, process-lifetime, in memory.** `INVESTIGATION_STORE_CAPACITY =
200`. The store evicts the **oldest settled** entry when full and never evicts
   a `running` one — so a store that is all-running holds more than its cap
   rather than breaking that guarantee.
2. **A restart loses everything.** The map, the logs and the emitters are all
   process-local. Epic 12's persistence is the only thing that changes this, and
   it is named for it.
3. **An evicted or restarted-away investigation 404s, and your evidence panel
   needs an honest "this investigation is no longer held" state rather than an
   error.** The route answers `404 NOT_FOUND` with `"No investigation with this
id."` for an id the store does not hold — which is **indistinguishable from an
   id that never existed**, by construction, since nothing records that an
   eviction happened. That is a correct answer and a poor sentence for a reader
   who had the page open an hour ago. ADR 0029's rule applies directly: a
   surface may make the confident claim only when the thing that would license
   it has been read, so the honest treatment is a stated absence
   (`Market topology`'s and `Current investigations`' own shape — a sentence, a
   control where retrying is worth offering, and the correlation id), **not** a
   failure box and **not** a blank panel. Note retrying is _not_ worth offering
   here: a 404 from this store will never become a 200.

### And one smaller claim the same sweep found unrecorded here: AC 5b names this epic and nothing on this file said so

**Story 7.3's AC 5b could not be measured at all, and its stated owner is this
epic.** The criterion is that a `ConfidenceMark` and an `AnomalyBadge` band chip
sitting **in one row** must be distinguishable in greyscale. It was unmeasurable
for two reasons: no database on any machine that story was built on, and —
the one that matters to you — **no screen in this product puts the two in one
row.** `/securities/:symbol` stacks them as vertical siblings roughly 12 px
apart (`SecurityExplorer.tsx`'s own render order: `InvestigationChecklist` then
`AbnormalMove`), which is close, and is a column.

**Your evidence panel is the first surface that will ever put them in one row**,
which is why `docs/GAPS.md` names this epic as the owner and why the entry is
still open. What _is_ mechanically held, and what it does and does not
establish: `the-confidence-mark-spends-no-fill-and-no-colour` and
`confidence-and-band-never-share-a-component` guarantee that the mark draws no
box, no border, no `min-width` and **no colour at all** while every band state
draws a filled or bordered `6rem` lozenge — a real guarantee about the two
components' **shapes in isolation**, and **not** a confirmation that the pair
reads as two different facts to a person looking at one row of them.
Stylesheets do not compose the way a reader's eye does, and this repository's
own greyscale lesson exists because a reasoned argument and a looked-at screen
have disagreed before. **Photograph it at all four widths in `grayscale(1)` the
first time your panel renders both.**

**And if you add `GET /investigations/:id`, two things follow.** The `steps`
array is the expensive field the list route deliberately projects away — six
objects of up to seven fields each — so a detail route is where it belongs
rather than a widening of the list (ADR 0050's own dated amendment, Story 7.6's
Gate 1). And a detail route still would not carry findings, for the reason
above: the only producer of a `Finding` is an event.
