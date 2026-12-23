# Epic 8 — Evidence & Investigation Workspace

**Status:** Decomposed into eight stories on 2026-12-08; Story 8.1
shipped 2026-12-14 (the workspace route and the replay); Story 8.2
shipped 2026-12-15 (evidence cards — the decoder widening, a minted
`evidenceId`, and the disclosure itself); Story 8.3 shipped 2026-12-17
(the band moves to the header, and Story 7.3's AC 5b closes for real);
Story 8.4 shipped 2026-12-21 (the timeline and the keyboard model — a
real roving list, Enter/Escape into and out of a step's evidence, and
a three-story-old latent focus defect found and fixed); Story 8.5
shipped 2026-12-22 (the comparison chart — a second column that draws
two securities on one zero-anchored track, plus the backend widening
that put the comparator's own ticker on the wire for the first time).
Three to go.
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

## Stories — split 2026-12-08

> 8.1 → 8.2 → { 8.3, 8.4, 8.5 } → 8.6 → 8.8, with 8.7 independent throughout

| #   | Story                                                                                                                    | Depends on    | Visible?                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------- |
| 8.1 | [The Workspace Route & the Replay](story-01-the-workspace-route-and-the-replay/STORY.md)                                 | nothing       | **Yes** — a real `/investigations/:id` page, reached from the security page's checklist               |
| 8.2 | [Evidence Cards](story-02-evidence-cards/STORY.md)                                                                       | 8.1           | **Yes** — expanding a finding reveals its real evidence for the first time anywhere                   |
| 8.3 | [The Band Moves to the Header](story-03-the-band-moves-to-the-header/STORY.md)                                           | 8.1           | **Yes** — the subject's anomaly band appears once, in the header, beside its confidence marks         |
| 8.4 | [The Timeline & the Keyboard Model](story-04-the-timeline-and-the-keyboard-model/STORY.md)                               | 8.2           | **Yes** — steps reorder by when they ran; a roving keyboard model reaches every step and its evidence |
| 8.5 | [The Comparison Chart](story-05-the-comparison-chart/STORY.md)                                                           | 8.2           | **Yes** — one chart region whose subject changes with the selected finding                            |
| 8.6 | [The Industry-Breadth Tool & the Synthesis Finding](story-06-the-sector-breadth-tool-and-the-synthesis-finding/STORY.md) | 8.2, 8.4, 8.5 | **Yes** — the exit criterion's own sentence, drawn for the first time                                 |
| 8.7 | [Anomaly History](story-07-anomaly-history/STORY.md)                                                                     | nothing       | **Yes** — the security page's last placeholder region fills                                           |
| 8.8 | [The Rehearsal, the Sweep, & Epic 8's Close](story-08-the-rehearsal-the-sweep-and-epic-8s-close/STORY.md)                | 8.1–8.7       | no — the record, not the product                                                                      |

### Why this order

**8.1 proves the route and the read model before anything is built on top
of them.** There is no `GET /investigations/:id` and this epic deliberately
does not add one — the only path to a finished investigation's findings is
replaying its SSE event log, the same mechanism the security page's
checklist already uses. Proving that replay works on a dedicated,
bookmarkable, reloadable page, with the three honest absences it needs (no
events yet, the stream died, the id is no longer held), is cheaper to get
right once than to retrofit under five later stories that all assume it.

**8.2 is next because nothing else can be built on an evidence model that
does not exist on the wire yet.** `FINDING_CREATED` today decodes exactly
three fields (`stepId`, `claim`, `confidence?`) — the frontend throws away
every `Evidence` item the backend already sends. Widening that decoder, and
minting the `evidenceId` nothing in this product has needed until now, is
the one change every later story depends on: 8.4's focus model, 8.5's
chart-linking and 8.6's synthesis finding all need an addressable evidence
item, and none of them can be built first.

**8.3, 8.4 and 8.5 are independent of each other and all depend only on
8.2**, so they can ship in any order; they are sequenced together here
because none blocks another and splitting attention across three small,
orthogonal slices is cheaper than forcing a false dependency between them.

**8.6 is deliberately not first, despite being the exit criterion's own
sentence.** It needs a reasonable set of real evidence and a working
evidence model to synthesize over — building it before 8.2 would mean
inventing the finding→finding evidence shape twice. It is also the
heaviest single slice (a new analytical tool reaching the six-step pipeline
on the security page too, not only this epic's own workspace), so it
benefits from landing once the lighter workspace stories have already
exercised the route and the evidence model.

**8.7 runs independently of all of it.** `Anomaly history` shares no data
path with the workspace — it is a range read over `0017_session_composite_scores`
on the security page, not an investigation's own findings — so it can be
picked up by a second track at any point without waiting on 8.1–8.6, and is
sequenced last here only because the workspace is this epic's named
subject and its own placeholder has waited the longest.

**8.8 closes the epic**, exactly as Story 6.9 and Story 7.7 did for theirs.

## Resolved at Gate 1 — 2026-12-08

Four questions were put to the Product Owner, batched with a recommendation
each; all four were answered with the recommended option. A fifth set of
decisions had unanimous, independent convergence across all six shaping
passes (business, technical, UX, information architecture, design,
architecture) and were adopted without asking, per the skill's own rule
against inventing a question the roles have already answered — they are
recorded here so a later story does not re-litigate them.

**1. The exit criterion's own sentence needs a seventh tool and a new kind
of finding, and this epic builds both (Story 8.6).** "Broader than NVDA but
concentrated within semiconductors" needs a sector-breadth figure no
shipped tool computes and a comparative judgement across two findings that
no `Finding` can express today (`Evidence.rawData` is a reference to a
single read, not an edge to another finding). The alternative — reword the
exit criterion to a sentence the six shipped tools can already support —
was declined: it would make this epic's milestone ("a credible non-AI
product") true by redefinition rather than by capability.

> **Amended 2026-12-23 at Story 8.6's own Gate 1 — the figure is an
> INDUSTRY-breadth figure, and a sector-breadth one could not have drawn
> this sentence at all.** The decision above is unchanged and is why that
> story ran; one word in it was wrong, and the measurement is the useful
> part. **There is no `semiconductors` sector in this product**: counted
> from the built universe, eleven sectors with the smallest at 21 (energy)
> and NVDA's `technology` at 73, against twenty-five GICS industry groups
> with NVDA's `Semiconductors & Semiconductor Equipment` at 20. A
> sector-scoped tool would have shipped _"concentrated within technology"_,
> which is not this epic's exit criterion. `apps/backend/src/universe.ts`'
> own header already recorded that the universe was curated to make §11's
> semiconductor claim reachable **at the industry level**, and
> `packages/shared/src/security.ts`' own docblock already called it an
> industry-level claim — so the correction was available in two places in
> the tree before this epic was decomposed, and neither was consulted.
> **The dependency line in the table above was also understated**: 8.6
> inherits `COMPARISON_NO_CHART_REASONS` from 8.5 (a total record over
> `FindingType`, so each new member is a `tsc -b` failure there) and
> `useStepStop` from 8.4, not 8.2 alone.

**2. The confidence mark and the anomaly band never share a row (Story
8.3).** `EPIC.md`'s own earlier hand-off assumed this epic's panel would be
the first surface to put the two in one row, and asked for a greyscale
photograph to prove they read as separable there. Both the designer and the
UX architect, independently, recommended dissolving the collision
structurally instead: the band is a property of the subject security on
this day, the confidence is a property of one claim, and they belong at
different levels of the page — the band once in the workspace's own
header, confidence per finding row. Story 7.3's AC 5b is still closed by
this story, by design rather than by coexistence, and is still photographed
in greyscale at all four widths to confirm the separation reads as
intended rather than merely existing.

**3. `/investigations` with no id is a stated absence, not a list
(Story 8.1).** `/`'s `Current investigations` region already lists up to
five investigations with a stated `total`; a second list at the bare route
would be a second home for the same fact. The bare route names where an
investigation starts and points there, in the shape `Market topology` and
`Current investigations` already use for an owned absence — a sentence, a
destination, no retry control.

**4. `/`'s `Current investigations` region is unchanged by this epic
(Story 8.1).** Its one link per row stays pointed at the subject's security
page. A reader reaches the new workspace from the security page's own
checklist instead, where an investigation is started and its id is already
in hand — the UX architect's alternative (a second link on the status
word) was declined because it changes a shipped destination for a benefit
this epic does not need, and the region's row-link semantics (one
activatable thing per row, resolved at render) are load-bearing elsewhere.

**5. Adopted without asking, by unanimous convergence.**
`Investigation.subjectSymbols` stays `readonly [Ticker]` — nothing in this
epic's scope needs more than one subject, and three independent passes
warned that widening it risks firing its own reversal trigger vacuously,
the way `Anomaly history`'s first wording did at Epic 5's close.
Evidence-to-chart linking and the comparison chart's finding-selection
interaction are built as plain frontend state, never as new
`WorkspaceCommandType` members — invariant 3 (the product works with the
AI switched off) argues against routing a human's own click through the
command pipeline invariant 2 governs for an _agent's_ UI changes, and
nothing in this epic's scope has a deterministic producer for one the way
Story 7.4's `highlightNodes` did. The comparison chart does get a named,
typed handle in the same shape `MarketTopologyHandle` already uses, so
Epic 10's eventual command executor has something stable to call rather
than reaching into component internals. `Connected securities` is not this
epic's committed scope; its placeholder's condition (_the first story that
reads one security's own strongest relationships, rather than the whole
night's retained set_) has not fired, confirmed by reading
`related-securities.ts`, and it may be filled opportunistically if Story
8.5 or 8.6's own per-pair correlation read happens to satisfy it, but no
story here is written against it as a requirement.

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

### ~~And one smaller claim the same sweep found unrecorded here: AC 5b names this epic and nothing on this file said so~~ — CLOSED 2026-12-17 BY STORY 8.3

**Closed 2026-12-17 by Task 8.3.3, and not by the evidence panel this section
predicted.** Story 8.3 answered AC 5b by **refusing the row**: the band is a
fact about the security and the confidence mark a fact about one claim, so the
band went once, as a plain word, into `/investigations/:id`'s subject header
and the mark stayed on each finding row. The paragraph below — _your evidence
panel is the first surface that will ever put them in one row_ — is therefore
false and will stay false; there is no such surface by design. What AC 5b
actually wanted was taken for real against a populated store: `NVDA`, band
`extreme`, 75 of a maximum of 75, both factors ranked, photographed in
`grayscale(1)` at 1440/1024/768/390 with **0** amber elements under `main` at
every width, and the two read as two facts.
`e2e/specs/investigation-band-greyscale.spec.ts` is the kept re-measure and
`docs/GAPS.md`'s own discharged entry carries the conditions. The section
below is left standing as the record of what this epic was handed.

---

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
