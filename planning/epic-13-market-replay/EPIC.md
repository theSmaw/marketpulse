# Epic 13 — Market Replay

**Status:** Not started
**Sequence:** 13 of 15 — follows Epic 12 (Investigation Persistence & Branching)
**Spec references:** PRODUCT_SPEC.md §8.4 (Market Replay), §21 (replay), §22 (temporal consistency), §23 (what did the market know), §24 (replay architecture)

## Goal

Introduce historical replay and enforce temporal correctness.

## Outcome

Users can reconstruct a historical market session and investigate it using only information available at that time.

## Scope

- Replay mode
- Global replay clock
- Play/pause
- Replay speed
- Timeline scrubbing
- Historical market-event playback
- Historical anomaly reproduction
- Timestamp-aware analytical tools
- Timestamp-aware SEC queries
- Data-layer future-information prevention
- "Investigate at this moment"
- Agent replay context
- Replay-state visualization

## Exit criteria

The user can select a historical session, stop the clock at a particular time and ask:

> What appears to be happening right now?

MarketPulse cannot access observations or evidence originating after that timestamp.

**Milestone:** by the end of this epic MarketPulse has its signature capability.

---

## Where temporal isolation is enforced, and what already exists (added 2026-09-06, Task 2.4.6)

Invariant 4 says future-information leakage must be **structurally impossible** rather than
instructed. This section records where that is enforced, because the decision was taken two
epics before this one and the module it depends on already ships.

**The mechanism is a Kysely plugin, and it was measured rather than assumed.** Task 2.2.1
built one in a spike and reverted it. Kysely exposes the query AST to a plugin, so a call
site that asked for **no time filter at all** compiles to one carrying
`observed_at <= $replayClock`, and a raw `` sql`…` `` — which reaches the plugin as an
opaque `RawNode` it cannot rewrite — can be **refused**. Both were produced. So the seam is
_rewrite what it can, refuse what it cannot_. The full write-up is
[`DATA-LAYER.md`](../epic-02-security-universe-historical-data/story-02-database-schema-and-migrations/DATA-LAYER.md),
and it also records **PostgreSQL row-level security** as the fallback nobody chose — genuinely
structural, database-side, and the only mechanism that would survive the query layer being
replaced. **Read that paragraph before assuming the plugin is the only option.**

**The hole is not in the plugin.** `withPlugin` returns a **different object**, so the
plugged handle and the raw one are two values, and the guarantee is worth nothing if there
is an unplugged handle anybody can import. The arrangement that closes it: **a module builds
its own `Kysely` instance, does not export it, and exports functions returning domain
objects.**

### What already exists

`apps/backend/src/securities.ts` (Task 2.4.1) is that arrangement, shipped. Every module
that touches the database takes the same shape — `migrate.ts` and `load-universe.ts`
incidentally, `securities.ts` deliberately — and `database.ts` owns the pool and exports no
handle.

**The honest half, and the reason this section exists rather than a line in a task file: the
seam is ESTABLISHED and NOT YET EXERCISED BY ANYTHING.** `securities` has no `observed_at`
and is not a temporal table, so nothing the shipping code does would be filtered by the
plugin even once it exists. The arrangement was established against a case where breaking it
has **no symptom at all** — which is why it was cheap to get right there, and why a module
that gets it wrong will pass every check anybody can write until this epic arrives.

`market_bars` (Story 2.8) is the first table with an `observed_at`, and **Story 2.9's bar
query is the first place the seam does real work.**

### A replay mechanism lands early, in Epic 3, and this epic inherits it (added 2026-09-16)

**Part of this epic's machinery is being built three epics early, for a reason
that has nothing to do with replay as a feature.** The developer is in
Asia/Singapore, where the US session is 21:30–04:00, so Epic 3's design and
demonstration work would otherwise all happen at night.
[ADR 0030](../../docs/adr/0030-replaying-our-own-bars-and-the-mechanisms-that-stop-the-live-feed-rotting.md)
answers that by replaying the **48.4M minute bars this product already stores**
through Epic 3's live stream seam.

**What this epic inherits, tested rather than planned:**

- A replay engine that paces on **recorded offsets** rather than array position,
  so the quiet minutes survive — and on a feed with **65.1%** median per-symbol
  minute coverage the quiet minutes are most of the signal. (Corrected
  2026-09-24 by Story 3.8's close: this read _82.8%_, `ALPACA.md` §5.2's figure
  for the **stored** endpoint; the live stream is `LIVE-DATA.md` §7.6's 65.1%
  median and 2.1% worst case.)
- The **two-instant discipline**: a replayed observation carries a `startsAt`
  shifted onto the wall clock and an `occurredAt` holding the recorded instant.
  Epic 13 needs exactly this distinction everywhere, and it is the practical
  shape of invariant 4.
- **The first real exercise of temporal isolation.** The section above says the
  seam is "ESTABLISHED and NOT YET EXERCISED BY ANYTHING". A replay stream that
  may never emit a bar after its own clock is the first thing that exercises it,
  with a check and a break behind it.
- A `ReplayBarSource` seam with a store-backed and an in-memory implementation.

**What this epic still owns, and none of it is started:** the replay clock as a
**user-facing** object — play, pause, speed, drag, jump to event — the date
selection, "investigate at this moment", the agent and analytical tools under a
replay clock, and the Kysely temporal plugin that makes invariant 4 structural
rather than arranged (ADR 0015 gap 4). Epic 3 builds a mechanism; this epic
builds the feature.

**One caution, and it is the one this epic should check first.** Epic 3's replay
is deliberately **prevented from running while the market is open** (ADR 0030
decision 7), because its purpose there is to not mask a broken live feed. This
epic's replay has the opposite requirement — a user replaying 11:07 on a past
Tuesday must be able to do so at 11:07 on a live Tuesday. **That is a lifting of
the guard for a different object, not a loosening of it**, and the two must not
end up sharing one flag.

### Two things to check first, before writing any of this epic

1. **Audit the export lists**, not the queries. `grep` for a module that exports a `Kysely`
   instance rather than functions. ADR 0015's gap 4 records that **nothing enforces this** —
   Story 2.4 _honoured_ the convention, which is not the same as it being enforced, and it
   is now load-bearing on modules that ship.
2. **`status` is this schema's one invisible predicate, and replay must NOT filter on it.**
   `UNIVERSE.md` §12.2 is explicit: a security untracked today **was** tracked on the date
   being replayed, so filtering it away is invariant 4's failure arriving through a column
   rather than through a timestamp. Story 2.4 shipped the rendering that keeps such rows
   visible; this epic must keep them in the data.

## Handed here by Story 3.7's close — 2026-09-23: a stored bar now knows which tape it came from

**This is the column _what was knowable at 11:07_ has been waiting for.**
`market_bars.feed` holds `sip`, `iex`, `synthetic` or `replay` per row since
`0010_market_bars_feed.sql` (ADR 0034), stamped by the writer from the series'
own provenance. So the distinction this epic turns on — the **IEX bar that was
observable live** against the **SIP correction that arrived overnight** — is now
a fact in the data rather than one the replay would have to infer.

Three things to pick up, in the words you will need them:

- **The tape reaches you and is dropped on purpose.** `readBars` answers
  `StoredBar { bar, feed }`; `replay-bar-source.ts` maps `.bar` and discards the
  tape, with a comment saying the engine's own emission is labelled `replay`
  whatever the bar was observed on. **That line is where you pick it up** if
  _what was knowable_ needs the tape rather than the numbers.
- **What happens when two tapes claim one minute is Story 3.8's decision, not
  yours, and it is not taken yet.** Today the writer refuses an overlapping
  series from another tape rather than resolving it (`ForeignSourceError`,
  reason `overlap`), and the per-row conflict rule is that the existing row
  keeps its tape and takes the new numbers. `TAPE.md` §6 and §7. Whichever shape
  3.8 chooses is the shape your replay reads, so read it before designing
  around today's.
- **The `status` predicate rule is unchanged** and still yours: never filter
  `securities.status` when replaying something stored.

## Handed here by Task 3.8.1 — 2026-09-23: the decision was taken in your favour, and here is what it cost

Story 3.7's section above said the tape was the column _what was knowable at
11:07_ had been waiting for, and left the collision question open. **It is
settled: both tapes are kept**
([ADR 0035](../../docs/adr/0035-both-tapes-are-kept-and-what-a-record-is.md)).

A minute of a security may hold one row per tape. The IEX bar the live stream
observed **survives** the consolidated bar that arrives overnight — they are two
observations of one minute by two instruments, not a bar and its correction —
so the honest answer to _what was knowable at 11:07_ is a row in the table
rather than an inference.

**The argument that won was yours**, quoted from the record so it is not
re-derived: an overwritten IEX bar leaves no trace the observation was ever
made, and `PRODUCT_SPEC.md` §23's question then stops being answerable rather
than becoming expensive.

**What it cost, so you know what you are spending.** Keeping both is **+69%
rows a year** (47.7M → 80.5M), **+6.1 GiB a year**, and takes the store's
headroom from **~2.6 years to ~1.5** against 22.5 GiB usable. **Amended 2026-09-25 at Epic 3's close: the store was measured rather than projected — 13.62 GB at 41% of the provisioned disk, which is **~2.1 years** of headroom at today's rate, and the `~1.5` assumed a two-tape growth that has **no signal in the measurement yet**. The figures here are the projection they were; `HOSTING.md` carries the reading.** ADR 0035's
reversal trigger is a condition — the first month the live rows outgrow the
backfill's, or the storage alert firing early — and **the evidence that would
defend the decision is yours to produce**: what the IEX bars are actually used
for, once replay ships. Until then the cost is carried on the strength of the
premise alone.

**One practical note for the replay's reads.** A window may return two rows for
one minute, and which one a chart draws is a read decision Story 3.9 takes.

> **Amended 2026-09-24 by Story 3.8's close — that decision was reclaimed and
> SHIPPED, and it is the one thing here you must not reuse.** Task 3.8.4 took
> it back from Story 3.9 because `toBarSeries` refuses bars that are not
> strictly ascending and **throws**, so two rows for one minute was a 500 on a
> page load rather than a chart drawn from the less good row. `readSeries` now
> does `distinct on (observed_at)` ordered by `SERVED_TAPE_RANK` —
> `sip, iex, replay, synthetic` — in `apps/backend/src/market-bars.ts`.
>
> **That rank is a SERVING preference and it is the opposite of replay's**, for
> exactly the reason the paragraph below gives. A replay that reads through the
> shipped `readSeries` gets the consolidated bar — the one that arrived
> overnight — for every minute the backfill later covered, which is
> future information reaching a replayed instant through a helper nobody
> thought of as a clock. **Invariant 4 says that constraint belongs in the data
> layer**, so replay needs its own read rather than a flag on this one; the
> rank exists as a named constant so a second ordering is a sibling rather than
> an edit.
> **Replay's answer is not the same one**: a chart may reasonably prefer the
> consolidated bar, and replay must prefer the tape that was **observable at the
> replay clock** — which is the IEX row for a session being replayed live-shaped,
> and the consolidated one only for instants after it arrived. That is invariant
> 4 in a form the column finally makes expressible.

## Handed here by Task 3.8.8 — 2026-09-23: does a replayed bar fire the arrival mark, and the sentence that assumed it should not

**Story 3.4 handed Story 3.8 a constraint with two readings in it, and only one
of them is yours.** The wording was: _a replay of the store must not fire the
arrival mark, because re-reading is not an arrival._

**The reading that is settled.** A page whose prices come from the **store**
because no feed is connected — the deployed default, and CI's — marks nothing.
Asserted in a browser by `security-price-motion.spec.ts`: load, reload, and
`[data-arrival]` has count **0** across the whole page, the 518 universe rows
included. That is the reading the argument fits: scrolling through yesterday is
not an arrival.

**The reading that is yours, and it wants the opposite answer.** Replay
playback is not a re-read; it is a **reproduction against a moving clock**, and
a bar genuinely arrives at the replay instant. Suppressing the mark would make
the reproduction _less_ faithful, and §§21–23 are about showing what was
knowable **as it became knowable**. Story 3.4's own vocabulary — _work in
progress loops, a state persists, **a fact arriving decays**_ — reads in favour
of marking.

**What happens today, read off the code rather than run.** `useArrival` in
`SecurityIdentity.tsx` keys on `(symbol, observation signature, fromSnapshot)`
and **has no feed input at all**, so a replayed bar is indistinguishable from a
live one and **the mark fires**. `MARKET_DATA_PROVIDER=replay` ships now, so
this is the behaviour a developer sees today rather than a future question.

**The decision is one line and it is a design decision, not a bug fix:** is the
motion vocabulary a claim about **the wall clock** or about **the clock the
reader is watching**? Two things that make the second answer cheap to defend:
the chrome already says `REPLAYING` beside the figure, so nobody is being told a
stale thing is live; and the mark says _a bar arrived for this security_ rather
than _this price just moved_, which is true of a replayed bar at its own
instant.

**If you choose to suppress it**, note what that costs: `useArrival` would need
the feed, which it deliberately does not take — the flag it does take,
`fromSnapshot`, comes **down from the store rather than being inferred**,
because _ignore whichever observation arrives first_ would also suppress a
genuine first bar for a thin security. Any feed-aware suppression needs the same
care, and `LIVE-DATA.md` §7.6's 2.1% minute coverage for `ERIE` is why.

**Where the rest of it is written:** Story 3.4's Task 3.4.10 carries the audit
this came out of, and records the count as **two and a half of three** rather
than three, so the open half is not mistaken for finished work.

### Handed here by Story 3.10 — 2026-09-24: the degraded set exists, inherit it rather than re-inventing it

**Every live surface has degraded states and this product has already
enumerated them once**, produced rather than imagined: nine of them,
photographed at 1440, 1024, 768 and 390, with the text of six surfaces compared
so _do two states read identically_ is answered by strings rather than by eye
(Task 3.10.9). The set, the unreachable cells and why they are unreachable are
in that task's record.

**Three rules travel with it and each is somebody's measured defect:**

- **`FeedStatus` is about the CONNECTION and `MarketSessionStatus` about the
  SESSION**, and they must not be collapsed. The market being open does not
  mean data is flowing, and the market being shut is not a feed failure — a
  quiet socket at 02:00 is correct and must not read as broken.
- **A quiet security is not a broken feed.** IEX's median per-symbol minute
  coverage is **65.1%** and the worst case is **2.1%** (`LIVE-DATA.md` §7.6);
  `LIVE-DATA.md` §11.2 measured an ordinary maximum gap of **187 minutes**.
  Anything that reports silence as a fault will cry wolf on thin names all day.
- **The connection has ONE home** — the status bar — and every other surface
  stays quiet by decision (ADR 0029's fourth rule; Tasks 3.10.3, 3.10.5 and
  3.10.8 each took it with reasons). A second surface reporting the connection
  is the defect this product has produced four times on one screen.

**And one unrepaired consequence, recorded in `docs/GAPS.md`**: because the
connection has one home and that home is sticky at the **foot** of the
viewport, at 390 the distinction between _the feed stopped_ and _the market is
shut_ is below the fold. No check can see it.

> **Amended 2026-09-25 by Task 4.1.8 — both halves of that were wrong, and the
> entry it names now exists.** _Below the fold_ is false: the status bar is
> **sticky**, on screen at 390 at any scroll, and when the feed drops it
> **grows from four wrapped lines to six** — a size change that moves the page,
> which is a stronger peripheral signal than a word swap. And `docs/GAPS.md`
> held **no such entry** until this task wrote one; four `EPIC.md` files and an
> ADR had pointed at a record that never existed.
>
> **What is actually wrong is the timing**: a client that loses its network
> reads **`LIVE` for exactly 165 seconds** before anything changes, because the
> word is driven by the monotonic watchdog rather than by the socket closing.
> Nobody fails to notice the fold; for two minutes forty-five seconds there is
> nothing to notice. **Owner: Story 4.7**, with four alternatives priced.

**And the question this epic has to answer rather than inherit: a replay has no
feed to disconnect.** Several states above are **unrepresentable** under a
replay clock — there is no socket, so no `disconnected`, no `stale`, no gap to
fill on reconnection — and the honest rendering of a replay's chrome is already
decided (ADR 0030: `REPLAYING`, and a deployment configured to replay fails
before it rolls). What is **not** decided is what a replay says when its own
stored data runs out mid-session, which is the nearest thing it has to a
degraded feed and is this epic's to name.

## Handed here by Story 4.8's close — 2026-10-10 by Task 4.8.10: the replay's GRAIN is not the live feed's, and it is now a measured premise rather than an aside

**Found by walking the epic list rather than by a grep — Story 4.8's documents
name this epic nowhere, and the premise below is one this epic's own
instruments will be built on.**

**The live feed does not deliver one frame a minute, and neither of this
repository's offline feeds can deliver what it does.** `LIVE-DATA.md`
§9.5/§10.2 measured the vendor batching a minute into **8.8 frames at the open
(332 bars), 6.8 at midday (284) and 16.1 at the close (450)** — about 7% of the
universe per frame — with **no coalescing anywhere** in our code. Against that:

- **`createFixtureStream` ticks at `tickEveryMs = 60_000`** — one batch a
  minute, every symbol in it.
- **A replay emits one slice per minute across every symbol** and, by
  `replay-bar-source.ts`' own comment, **cannot express a split minute at
  all.**

**Story 4.8's Gate 1 recorded this as a falsified premise and it cost the story
its measurement design**: a reader following the previous recipe measures **one
sixteenth** of the real render count and gets a comfortable green. The story
had to furnish a socket (`routeWebSocket`) to set cadence and composition
freely, because **nothing in this repository could produce the real cadence** —
and that is the exact inverse of Story 3.6.4's _the fixture is the harsher
feed_, which was true of payload and is false of cadence.

**Three consequences for this epic, stated rather than implied.**

1. **A figure taken against a replay is a figure about the replay's grain.**
   Any per-tick cost, render count or staleness behaviour this epic measures
   through the replay engine is measuring one batch a minute. If this epic's
   exit criteria include anything about what a replayed session **costs**, the
   cadence has to be stated beside it.
2. **Frame COMPOSITION has never been recorded by anything in this
   repository** — only counts — and **no replay or fixture can structurally
   produce it**, because the question is _which symbols arrived together_ and
   both offline feeds answer _all of them_. It is owned by Story 4.9's live
   rehearsal with an expiring condition. If this epic ever wants a replay whose
   grain resembles the live feed, that recording is the input, and it does not
   exist yet.
3. **The arrival mark is keyed on a bar arriving rather than on a price
   changing**, so a replay that batches a minute fires it once where the live
   feed fires it 6.8–16.1 times. Task 3.8.8 already handed this epic the
   question of whether a replayed bar should fire it; the **rate** is the half
   that was unmeasured and now is.

## Handed here by Epic 4's close — 2026-10-12 (Task 4.9.4): a replayed overview aggregate would compute over TODAY's universe, and the data to fix it does not exist

**Found by walking the epic list, not by a grep.** Epic 4's documents name this
epic five times and none of those is this constraint; its only home was
ADR 0038's consequence list, and that record's own claim that it was written
into `docs/GAPS.md` is false — no such entry exists.

**The measurement.** The landing page's four aggregates — the proxy strip,
eleven ranked sectors, breadth over the tracked equities and two ranked mover
lists — are one pure join over `currentMarketState`, a closes lookup and an
`asOf`. **`currentMarketState` filters to `status = 'active'` against the
universe as it stands now**, and the store records **no point-in-time
membership**: there is no column, no table and no audit row saying which
securities were tracked on a past date.

**And the universe has already moved once, which turns this from a hypothetical
into a dated fact.** Task 2.3.9 untracked `PSKY` and `WBD` on 2026-10-12 — the
vendor had never heard of either — taking the tracked set from 518 to **516**
and the equity population from 503 to **501**. Their rows and their roughly
215,161 stored bars are intact and readable, because `untracked` keeps
everything; what changed is a predicate. **So a replay of any session before
2026-10-12 must count 503 equities and will count 501 if it filters on
`status`.** That is not a future risk; it is true of the store today.

**The constraint that imposes.** `UNIVERSE.md` §12.2's rule is that a
computation over the market we track _now_ filters on `status` and a read of
something we _stored_ does not. **A replayed aggregate is the second kind and
would behave like the first** — so replaying 2026-03-04 would count breadth,
rank sectors and cut the movers over the universe of the replay's _execution_
date, including securities that were not tracked then and excluding ones that
were. That is this repository's named failure class: not a crash and not a
blank, a well-formed, correctly-coloured, plausible figure.

**What to do about it, in this order.**

1. **Decide what a replayed aggregate may claim**, before building one. The
   honest options are to state the universe basis on screen (_"counted over the
   516 securities tracked today"_), to refuse the aggregate regions under
   replay, or to add the schema.
2. **If the answer is the schema, it is a migration on `securities` and a
   backfill of membership history that nobody has, and it is additive** — the
   data for past dates cannot be reconstructed from this store, only from the
   day it starts being written. Starting to write it is cheap and starting late
   is irreversible, so take that decision early in this epic rather than at the
   point the first replayed breadth count is drawn.
3. **The seam is already in the right shape.** The join is pure and takes
   `symbols` and `closesAsOf` as arguments, so the fix has one place to land, and
   `pnpm invariants` holds `one-producer-of-the-overview-aggregate` — exactly one
   place a replay clock has to reach.
4. **A second, separate hole in the same path**, already in `docs/GAPS.md`:
   `closesAsOf` takes the session and uses it only to decide **when to refresh**,
   never **what to return**, so a replayed proxy's change is measured against the
   latest stored close. Owner there is this epic's temporal plugin, by the
   condition _the first caller of `closesAsOf` whose `asOf` is not the wall
   clock_.

## Handed here by Task 5.1.5 — 2026-10-13: the schema above exists now, and the history starts on 2026-10-12

The entry immediately above lists three options and says the third is a
migration. **It was taken, on 2026-10-13, in Epic 5 rather than here** — because
the answer to _which securities were tracked on that date_ cannot be
reconstructed from anything this product holds, so every day it was not being
written was a day of history that could never be bought back.

**What exists.** `security_memberships` — `0012_security_memberships.sql`, a
metadata-only migration — one append-only row per transition:
`security_id` (a real foreign key), `status`, `effective_from` and
`recorded_at`. `pnpm universe` writes it inside the transaction it already runs,
by a **state diff** against the history rather than from the transitions a run
performed, which is what makes it self-healing and what wrote the opening
intervals at all. Measured on the developer's populated store on 2026-10-13: the
first run after the migration wrote **518 rows — 516 `active` and 2 `untracked`
(`PSKY`, `WBD`)** — and the second run wrote **nothing**.

**Three things this epic has to act on, and none of them is optional.**

**1. The history begins at `2026-10-12` and sessions before it cannot be
answered.** Every opening row carries that date, because it is the curated
file's own `checkedOn` and a loader must not invent a membership it did not
observe. So the table says _these 516 were tracked from 2026-10-12_ and says
**nothing whatever** about 2026-03-04. A replay of any earlier session must
**say so** — the universe basis is unknown for that date — and must **not**
silently fall back to today's roster, which is the exact failure the table was
built to remove. A read that returns no rows for a date is a **refusal**, never
an empty set to filter on.

**2. The membership read takes the replay clock as an argument.** The column is
`effective_from`, deliberately **not** `observed_at`: a membership change is a
fact about **us** (`UNIVERSE.md` §3), not about the market at an instant, so
naming it `observed_at` would claim a market event that never happened. The cost
is yours: **a temporal plugin that filters generically on `observed_at` does not
cover this table.** Pass the clock explicitly, the way `closesAsOf` already is
on the overview join — ADR 0015's gap 4 and that join's purity are what give the
argument somewhere to land.

**3. The query you will want has no index behind it, on purpose.** _The latest
row at or before a date, per security_ is the read, and
`0012`'s §5 records why nothing was built for it: an index chosen before there is
a query to serve is a guess with a write cost, and at 516 securities the table is
hundreds of rows. **The condition for adding one is the first replayed aggregate
that reads this table at a cadence, with the query written down beside it.**

**And one shape to know before you read it.** Rows at an equal `effective_from`
are legitimate — an untrack and a re-add inside one curated-file revision share a
`checkedOn` date — so there is deliberately **no `unique (security_id,
effective_from)`**, and the resolution rule is `order by effective_from, id`.
`id` is `generated always`, so it is the order the rows were written in.

## Handed here by Story 5.2's close — 2026-10-14: a second in-memory accumulator exists, and it is fed by the live socket

Epic 5 added `apps/backend/src/trailing-window.ts` — six to seven minute bars per
security, ~1.02 MB at universe scale — **written from the live socket's own
callback** and read by the five-minute return on `/securities/:symbol`.

**Three things this owes you, and the first is the one that matters.**

**1. It must be constructed from replayed bars or not read at all.** The window
is process memory with **no point-in-time bound of any kind**: it holds whatever
the live IEX socket has delivered, which under replay is _the present_. A
replayed reader that imports it is reading the future, in the one place invariant
4 promises it cannot. **The computation over it is already safe** —
`fiveMinuteReturn(window, { asOf })` is pure, takes the window and the clock as
arguments, reads no clock and no handle, and is `marketBreadth`'s shape — so the
seam you need already exists at the **call site**: hand it a replayed window.
What does **not** exist is anything stopping a module importing the live one, and
the window is deliberately constructed in `index.ts` rather than exported as a
singleton for that reason.

**2. There is no store-backed fill, by the owner's decision**, so the window is
empty for the first five minutes of every process and permanently empty wherever
the feed is `provider=none`. For replay that is a feature: the honest answer at
`asOf` is **whatever the replayed bars support**, and the region already draws
four distinct refusals rather than one, so _we have nothing for this instant_ is
already a first-class state with its own words.

**3. The figure is `iex`-over-`iex` by construction and says so on screen.** A
replay rebuilding the window from `market_bars` gets **two tapes** — the store
holds up to two rows a minute (ADR 0035) — so a replayed window must pick a tape
explicitly and the surface's `Measured on IEX` must then be read from the data
rather than assumed. A replayed five-minute return straddling the nightly
backfill otherwise mixes a `sip` earlier endpoint with an `iex` later one, and
the close can differ by more than the move being measured.

**And one constant to know about before you reason about windows at all.** This
product now spells `5` twice for two different quantities —
`BREADTH_WINDOW_MINUTES` (an eligibility cutoff over a population) and
`RETURN_SPAN_MINUTES` (a measurement span between two endpoints of one security).
[ADR 0043](../../docs/adr/0043-two-five-minutes-a-freshness-cutoff-and-a-measurement-span.md)
says why they are uncoupled and must stay so.

## Handed here by Story 5.3's close — 2026-10-14: a derived table that IS covered by your plugin, and the one column naming that makes it so

Epic 5 added `return_baselines` (migration `0013`) — 101 breakpoints and a
counted sample size per security per session, written by a nightly runner,
[ADR 0044](../../docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md).

**1. It is keyed by the session it is FOR, which is the coordinate you key on.**
`(security_id, observed_at)` where `observed_at` is the **window's end**, plus
`recorded_at` for when the pass ran. A baseline overwritten in place is not
replayable, and memory is overwritten in place by definition — which is why this
is a table rather than a cache, and why **every generation is kept** rather than
only the newest (~105 MB a year, 0.5% of the usable floor).

**2. The column is `observed_at` DELIBERATELY, diverging from ADR 0042.** That
ADR refused the name for `security_memberships` because a membership change is a
fact about **us**, and accepted that your plugin would not cover it. **A
baseline's window end is a market fact** — it names a session of market data —
so the opposite choice was available and was taken, which makes this table
**structurally covered by a plugin filtering on `observed_at`** rather than
needing an explicit clock. `migrations/README.md` §2 is explicit that the name is
**reserved**, not a family: the predicate is literally that column.

**3. What a replayed percentile owes beyond the clock.** AC 4's _the baseline
excludes the window being scored_ is necessary and **not sufficient** — what
makes it sufficient is the window's **end**, which is now the key. And the
baseline is **per security**, so the roster never enters it: ADR 0042's
membership refusal does **not** bind a percentile. It binds the moment Story 5.4
ranks them across the universe, and that is written into 5.4's own file.

**4. Two things a replay must not assume.** The baseline is **`sip` only** by a
`where` on the tape, so a replayed window straddling the nightly backfill does
not silently mix tapes — but a replay that rebuilds it from `market_bars` must
make the same choice explicitly. And **11 of 511 securities have no percentile
at all** at any date, because their sample is below the derived floor of 2,500;
a replay must carry the refusal rather than compute around it.

## Handed here by Story 5.6's close — 2026-10-29: a FOURTH derived table, and your plugin covers it only because it was named for you

**`0017_session_composite_scores.sql`** joins `0013`, `0014`, `0015` and `0016`
as a nightly derived aggregate, and like all four it is **keyed by the session it
is FOR** with its window-end column named **`observed_at`** and **no default on
that column**.

**That name is deliberate and it is for you.** ADR 0044 records the divergence
from ADR 0042's `effective_from`: a generic temporal plugin that narrows
`observed_at` covers these tables **structurally**, where a column named anything
else would need this epic to know each table exists. `0017` follows it, so the
count of tables your plugin must know about **by name** is still zero.

**What a replayed composite must refuse, and why it is not a figure problem.**
The score is computed from two factors, both of which are **percentiles of a
security's own history** — and the baselines behind them are keyed to a session.
So a replay of a past session must read the generation keyed to **that** session
rather than the newest one. **The frontier read is the trap**: both
`volume-baseline-store.ts` and `excess-move-baseline-store.ts` take `atOrBefore`
rather than _newest_, and `excess-move-baseline-store.ts` had a live defect fixed
on 2026-10-23 where it did not pin every key column and returned rows from a
vocabulary it had not asked for, **with no defined tie-break**. A replay reading
these tables inherits that shape; pin every key column.

**And the membership bound this epic already carries applies to the composite's
RANKED surface.** `/`'s `Unusual activity` ranks a composite over the tracked
universe, which is a computation over _the market we track now_ — so a replayed
ranking computes over today's roster while claiming to describe a past session,
exactly as invariant 4's qualification describes. `security_memberships` begins
**2026-10-12** and says nothing about any earlier session, so **a replayed
ranking before that date must refuse rather than fall back.**

## Handed here by Task 5.7.5 — 2026-10-29, at Epic 5's close: `0015`'s key has a THIRD column and it is the TAPE, so narrowing `observed_at` covers half of it

**This epic had no section from Story 5.5 at all before 2026-10-29**, and the
section above glosses the family as _"all four … keyed by the session it is FOR
with its window-end column named `observed_at`"_. **That gloss is true and it
hides the one property that will break a generic temporal plugin.**

**`apps/backend/migrations/0015_volume_baselines.sql` is keyed
`unique (security_id, observed_at, feed)`** — line 326, as
`constraint volume_baselines_unique_generation` — and its companion
`volume_baseline_passes` is keyed `unique (observed_at, feed)` (line 443).
**It is the only table in that family where the TAPE is a key column.** `0013`'s
`return_baselines` records no tape at all; `0014`'s
`session_return_percentiles` records it as an **attribute of the pass**. Here it
is part of the natural key, and the migration's §4 says so under the heading
_"THE TAPE IS IN THE KEY, WHICH IS WHERE `0013` AND `0014` DIFFER FROM THIS"_.

**What that does to your plugin, stated as the gap rather than as a fault.** A
plugin that narrows `observed_at <= $clock` covers the **temporal** half of this
table correctly — `observed_at` is the window's end, takes **no default**, and
the naming is deliberate so your plugin needs no table-specific knowledge. But
`observed_at <= $clock` on this table can return **two rows per security for one
session**, one per tape, and **narrowing them is not a temporal question at
all.** So the plugin leaves a replay with **no stated rule for which tape to
read**, and the tie-break it falls into is whatever the query's ordering
happens to be — which is the exact shape of the live defect
`excess-move-baseline-store.ts` carried until 2026-10-23: it did not pin every
key column and returned rows from a vocabulary it had not asked for, with no
defined tie-break.

**And the reason the column is there is a reason it will one day hold two
generations at once.** `VOLUME_BASELINE_FEED` is `'iex'` today because the
numerator is the live IEX socket's own volume, and an IEX numerator over a
consolidated-tape baseline is systematically far below 1 however unusual the
volume is. **That choice carries a stated reversal trigger** — _the first
session on which the counted `n` meets the floor for fewer securities than the
previous session_ — and §4 records exactly why the tape went into the key rather
than beside it: a flip against a session-only key would **silently update every
row in place with nothing recording that the distribution underneath changed
tape.** With `feed` in the key the two generations coexist and no widening
migration is ever needed. **So this is not a hypothetical second dimension: the
schema was built on the assumption that the tape flips, and when it does, a
replay of a session spanning the flip has two honest answers and must choose
one.**

**What this epic has to decide, in words it can act on.** Either **pin the tape
explicitly** at every read of `volume_baselines` and `volume_baseline_passes` —
treating the tape as part of the replay's own configuration, which makes the
replay say which tape it is replaying — or **grow the plugin a second
dimension**, a declared tape beside the declared clock, so the narrowing is
`(observed_at <= $clock) and (feed = $tape)` and the plugin keeps its property
of needing no table-specific knowledge. **The first is cheaper and the second is
the one that survives the next keyed-by-tape table.** What is not an option is
leaving it to ordering: a replayed figure whose tape was chosen by a query plan
is present information reaching a replayed past by a route invariant 4 does not
describe, and `0015` §4 ends by saying invariant 6 is satisfied **in a column**
rather than by a constant in the serving path — a read that ignores the column
gives that guarantee back.

**One thing you will meet before any of this matters.** On every machine that
exists the `iex` tape begins **2026-09-23**, so a replay of any earlier session
has **no volume baseline of any tape** and must refuse rather than fall back —
the same shape as the `security_memberships` bound this epic already carries,
with a different start date.

## Handed here by Story 6.1's close — 2026-10-30: the topology graph is a concrete consumer of the `security_memberships` bound this epic already carries

`packages/shared/src/topology.ts`'s `buildTopologyGraph` — the market-as-a-
graph model Epic 6 built and Epic 7 will read server-side — is a
_computing-over-the-market-we-track-now_ reader, exactly the shape invariant 4
and this epic's own `security_memberships` section already describe: it
filters on `status === "active"` against the universe **as it stands now**,
which is correct for the graph `/` and the workshop draw today and wrong for
any replayed one.

**Written into `buildTopologyGraph`'s own docblock, in these words, so this
epic does not have to re-derive them**: `security_memberships` begins
**2026-10-12** and says nothing about any session before it, so a replayed
topology of an earlier date must **refuse** rather than fall back to today's
roster — the same bound every other current-universe reader in this product
carries, with the same start date, not a new one. Two further constraints
travel with it, both already general to this epic and restated here only to
name the concrete reader: the read takes the replay clock **explicitly**,
because `effective_from` is deliberately not `observed_at` and a generic
temporal plugin will not cover this table without being told which column
means what; and membership answers **"was tracked,"** not **"which sector"** —
a security can be tracked while its curated `sector` field (today's static
enum, not a history) is the one true as of the replay clock, which this epic's
own §12.2 reading of `UNIVERSE.md` already distinguishes. So a replayed
topology can be right about **who** was in the market and wrong about
**which wedge** they sit in, and that is a correctness statement about the
graph's clustering, not only about its membership.

Nothing reads `buildTopologyGraph` from a replay context today — this is a
hand-off ahead of the need, which is the point of writing it now rather than
at this epic's own decomposition finding it cold.

## Handed here by Task 6.5.4 — 2026-11-07: a SECOND membership site, in the correlation merge rather than the builder, with the same bound and a sharper consequence

**Story 6.5 added a second place this epic's own bound applies, and it is
not inside `buildTopologyGraph`.** `withCorrelationEdges`
(`packages/shared/src/topology.ts`) — the pure function that merges a
nightly-measured correlation set into the graph — drops a correlation edge
whose endpoint is not a node in the **current** graph, deliberately: its own
docblock states this is "real and reachable" and is the renderer's question
to answer, not this function's to pre-empt. `return-correlation-store.ts`'s
read of `return_correlations` deliberately does **not** filter on
`securities.status` either, for the same stated reason — "which securities
we track now is the renderer's question."

**The consequence a replay context would meet, stated rather than left to be
found**: a stored correlation that genuinely existed for a past session
would silently vanish under a replay if either of its two securities has
since been untracked — present information (today's roster) reaching a
replayed past by omission, in the one place invariant 4 promises that is
structurally impossible, and with **no refusal at all**: the edge is simply
absent, which looks identical to "the pass never retained this pair" rather
than to "this pair existed and the roster since changed." That is a sharper
failure than `buildTopologyGraph`'s own bound, which at least refuses
outright — this one degrades silently.

**Nothing shipped today is wrong**: no replay context exists yet, and the
nightly pass's own candidate population is `equityTickers()`, so an
already-untracked security never gets a `return_correlations` row to drop
in the first place. This is purely a hand-off ahead of the need, in the
same spirit as the one above it — found going to verify system coherence
at Story 6.5's own close, not by this epic's own decomposition.

## Handed here by Epic 7's close — 2026-12-07 (Task 7.7.2), this epic's FIRST Epic-7 hand-off: the investigation engine was built with your seam in it from its first commit, and ONE tool already reaches through it

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** Epic 7 built the deterministic investigation
engine, and unlike every surface this file already carries a bound for, **this
one was designed around invariant 4 before any of it ran**. So most of what
follows is good news you should know you have, and one item is a real second
consumer of the membership leak this epic already owns.

### What already exists for you, and is held mechanically

**`Investigation.currentTime` and `ToolContext.asOf` are invariant 4's hook, and
no tool may read a clock.** Every analytical tool receives `asOf` as an
**explicit argument** and reads no process clock of its own, so a replayed
investigation is isolated by construction rather than by a convention a later
tool can quietly break. It is **not** prose: `pnpm invariants`'
`a-tool-reads-no-clock` walks every file under `apps/backend/src` that declares
`): AnalyticalTool<` and refuses a `Date.now()` or a zero-argument `new Date()`
in any of them. The anchor is the **return-type annotation** rather than the
interface name, deliberately — the clause a re-implementer cannot avoid writing.
`get_related_securities`, which is not an `AnalyticalTool`, follows the same rule
by hand and says so in its own header, and its correlation read takes an
`atOrBefore` bound rather than _now_.

**`InvestigationMode: "replay"` exists in the type today, with no producer, for
you.** `packages/shared/src/investigation.ts` declares
`type InvestigationMode = "live" | "replay"` and its docblock states why: so
invariant 4's seam "has somewhere to land the day Epic 13 calls it." **Nothing
in this product produces a `"replay"` investigation** — `POST /investigations`
mints `"live"` and there is no other producer. You widen no union; you add a
producer and the surfaces that answer to it.

**And the two-hop correlation read is already bounded.**
`related-securities.ts` reads only the **stored nightly generation**
(`return_correlations`, through `generationAsOf(asOf)`), never the live
on-demand measured-relation path that serves `/market-data/relationships`. That
boundary is stated in that module's own header rather than implied, which is
what keeps it from acquiring a clock-reading reader later.

### The one real item: `get_security_snapshot` is a SECOND consumer of the membership leak this epic already owns

**`get_security_snapshot` reads `currentMarketState`**, and the tool's own gate
in front of that read — `tool-security-snapshot.ts`'s `untrackedRefusal`,
checked against `trackedSymbols()` before `state.read(symbol)` is ever
reached — filters against the universe **as it stands now**, the same
predicate `current-market-state.ts` itself is compiled from (an in-memory
`Set`, not a SQL filter — `universe.ts` builds it once from `trackedTickers`).
Both gates read the same **membership** fact, which is the same leak the
sections above this one already hand you for the overview aggregate and the
topology graph. Nothing in a bar's own timestamp is the problem; the problem
is **membership**. A replayed investigation asking for a snapshot would
consult **today's** roster while claiming to describe a past session: present
information reaching a replayed past, inside the one subsystem whose every
other temporal edge is already closed.

**What is new here is not the leak, it is that a TOOL is now a consumer of it.**
Three consequences that the aggregate and the graph versions do not carry:

1. **The refusal word already exists and would be wrong.** A security the filter
   excludes produces `not-tracked` — _this security is not a member of the
   curated universe at all_ — which is a perfectly honest sentence about today
   and a **false** one about a session in which it was tracked. `nothing-observed`
   is the neighbouring word and is equally wrong, for the opposite reason. So a
   replayed snapshot of an untracked-since security is not merely absent, it is
   **misdescribed**, which is worse than the topology's silent edge drop and
   worse than a refusal.
2. **`security_memberships` is the repair and it begins on 2026-10-12.** The
   table exists (`0012_security_memberships.sql`, append-only, one row per
   transition, `effective_from` with no default) and says **nothing whatever
   about any session before that date**, so a replayed investigation of an
   earlier session must **refuse** rather than fall back to today's roster — the
   same rule the sections above state, now with a tool as the asker. The read
   takes the replay clock **explicitly**, because `effective_from` is
   deliberately not `observed_at` and a generic temporal plugin will not cover
   that table.
3. **`currentMarketState` is in-memory and fed by the live socket, so your
   plugin cannot see it at all.** It is not a query to rewrite; it is a `Map`
   this process filled from a stream. The hand-off for that accumulator is
   already on this file (Story 5.2's close, the trailing window), and this is a
   second reader of the same structure — so whatever answers _where does a
   replayed snapshot's price come from_ has to answer it for a tool, not only
   for the chrome.

**Nothing shipped today is wrong**: no replay context exists, every
investigation is `"live"`, and `asOf` is the investigation's own `createdAt`.
This is a hand-off ahead of the need, in the same spirit as the two above it.
