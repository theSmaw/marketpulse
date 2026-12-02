# Epic 10 — AI-Assisted Investigations

**Status:** Not started
**Sequence:** 10 of 15 — follows Epic 9 (Corporate Filing Evidence)
**Spec references:** PRODUCT_SPEC.md §5.1 (AI proposes, code calculates), §12 (primary workflow), §32 (agent architecture), §33 (agent event protocol), §35 (AI safety/trust)

## Goal

Allow an LLM to dynamically direct investigations using the existing deterministic analytical system.

## Outcome

Users can investigate market behaviour conversationally without giving the model authority over calculations.

## Scope

- LLM-provider abstraction
- Agent execution service
- Tool-calling protocol
- Agent event protocol
- Investigation context
- Streaming agent activity
- Stream keep-alive inside the platform's **240-second** ingress idle timeout
- Findings generated from tool results
- Follow-up questions
- Agent cancellation
- Tool failure handling
- Confidence language
- Guardrails against investment recommendations
- Logging/tracing of agent activity

## Exit criteria

A user can ask:

> Why is NVDA falling?

and the agent chooses appropriate analytical tools, streams its investigation, and produces evidence-backed findings.

The model never directly invents authoritative numerical results.

**Milestone:** by the end of this epic MarketPulse becomes an agentic product.

## What Epic 1 hands this epic (2026-09-04)

> **And when you decide what to DO about that ceiling, read
> [ADR 0036](../../docs/adr/0036-two-clocks-and-what-a-liveness-threshold-must-not-read.md)
> first — handed here 2026-09-25 by Epic 3's close, which found this file did
> not know it existed.**
>
> Epic 3 shipped this product's first _is the data still arriving?_ surface and
> paid for three defects getting it wrong, **every one of which passed a green
> suite**. The rule that came out of it is two lines long and it is not the
> obvious one:
>
> - **a duration is monotonic** (`performance.now()`), because a wall clock
>   moves when the machine sleeps or NTP corrects it, and a suspended laptop
>   otherwise manufactures a disconnection;
> - **an age is wall-clock** (`Date.now()`), because an instant carried on an
>   event only has meaning against a calendar;
> - **and neither may read a stamp the wire supplied**, which is a server clock
>   measured on a browser's machine.
>
> Using one clock for both is defect 1: the comparison can never fire, so the
> stream reports healthy for ever, silently. **`worseFeedStatus` in
> `packages/shared/src/feed-liveness.ts` is the shipped shape** — one function,
> so two surfaces reporting the same stream cannot disagree about which state
> is worse.

**The agent event stream must emit something at least every four minutes.**
Azure Container Apps' default HTTP ingress states "Request time out is 240
seconds", and the premium-ingress table names the same number as an _idle_
timeout — which is what establishes it as a ceiling on **silence** rather than
on connection age. This epic's stream is **inbound** SSE, so unlike Epic 3's
outbound WebSocket it is governed by exactly that limit: a long tool call with
no event written closes the stream from underneath the browser. One keep-alive
line is the whole fix, and it is cheap because it was written down before the
stream existed. Premium ingress would raise the ceiling to 30 minutes and
requires a dedicated workload profile at a minimum of two nodes — recorded and
declined in ADR 0011. Do not read Epic 3's `minReplicas: 1` as covering this;
they are different mechanisms and conflating them is the mistake ADR 0011 exists
to prevent.

**This epic is the stated reversal trigger for the frontend's `window` error
listener.** Task 1.7.6 declined one and Task 1.12.2 re-took the decision, both
times recording the trigger as a condition rather than a story number: **an
endpoint that accepts a client error report**. Nothing before this epic
plausibly brings one; `apps/frontend/src/report-error.ts` is where the three
`createRoot` options already land and is the one place to change.

**And a second credential lands here** — the model key — on a platform whose
`secrets` array Epic 2 will have populated for the first time. ADR 0006's
secrets boundary and ADR 0011's public-environment argument both apply; the
resolved configuration is deliberately never logged, and `redact` was rejected
as a denylist whose failure mode is the key nobody added to it.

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

**And the specific instruction for this epic**, which is the reason it is named
here rather than left to inherit: `PRODUCT_SPEC.md` §36 lists an agent's
failure states beside the market socket's, and this product now has a **shipped
vocabulary** for the second — `live | stale | disconnected`, one home, a
sentence and an instant, a word beside a disc, and an announcement on a
degradation only. **Do not grow a second vocabulary for the same idea.** A tool
that failed and a feed that stopped are different subjects; _how this product
says a thing has stopped working_ is one.

## Handed here by Epic 4's close — 2026-10-12 (Task 4.9.4): the market overview is on a socket, and an agent cannot subscribe to one

**ADR 0038 built the landing page's aggregate as one join, computed once in the
backend and broadcast on the market-stream WebSocket as an `overview` frame.**
Its narrower reversal trigger is _the first consumer of the overview aggregate
that is not a browser_, and it names this epic's agent by name: an agent cannot
attach a WebSocket to call a function.

**So if an investigation needs market breadth, sector performance or the day's
movers, the figures exist and the delivery does not.** `pnpm invariants` holds
`one-producer-of-the-overview-aggregate` — `buildMarketOverview` has at most one
call site in shipped backend code — so a second caller **fails the build**.
Either re-wire the single producer so a tool can read its answer, or treat
ADR 0038's trigger as fired and give the aggregate a request/response shape;
ADR 0038 states what the second option costs (`computedAt` gains a per-client
meaning, and _one compute, one broadcast_ stops being true).

**And invariant 1 still binds**: the agent never computes these figures. They
come from the deterministic join or they are not shown.

## Handed here by Epic 5's close — 2026-10-29 (Task 5.7.5): the BRAND DIES AT `JSON.parse`, and what stands in its place is the only thing between a model and an invented score

**This epic is where a model first touches these numbers, and it is the first
boundary Epic 5's strongest guarantee does not cross.** The sentence above —
_the agent never computes these figures_ — is invariant 1 and it still binds.
What this section adds is the **mechanism** that makes it enforceable here
rather than instructed, because Epic 5 built one and this file did not know it
exists.

**In-process, a composite score cannot be constructed without its
explanation.** `AnomalyScore` carries a real non-exported `Symbol` brand, so
only `packages/shared/src/composite-score.ts` can mint one, and its
`contributing` field is typed `[T, ...T[]]` — **a score with no contributing
clause does not typecheck.** `pnpm invariants`'
`two-mint-sites-for-an-anomaly-score` holds the count at two.

**Across a wire, none of that survives, and the module says so in terms:**

> **The brand dies at `JSON.parse`, and the repair is stronger than the brand.**
> `JSON.stringify` drops symbol keys, so a score that has crossed a wire carries
> no brand at all — the type survives the process and not the socket.

**What replaces it is a claim about the VALUE rather than about the module**, and
it is the thing to design your tool layer around. `readAnomalyScore`
**re-adds the published contributions and refuses the whole explanation when the
sum is not the score it was sent**, and **re-derives each contribution from the
published weight and the drawn figure**. A fabricated score does not merely fail
a type check it was never subject to — it **fails arithmetic**, and the surface
draws nothing rather than drawing a plausible number.

**Three things follow for this epic, and the third is the one that bites.**

**1. Every score reaching a model, and every score coming back from one, goes
through that reader.** Not a schema check and not a prompt instruction: the
re-addition. A model asked to summarise an explanation can be given one that has
already been proved internally consistent, which is a much narrower thing to
trust than a number in a JSON blob.

**2. The guarantee ends at the wire and ADR 0046 §3 says where.** Read it before
designing the tool boundary — the decision is _the score and its explanation are
ONE OBJECT, and the guarantee ENDS AT THE WIRE_, which is a bound on Epic 5's
claim rather than a gap in it.

**3. Epic 5 proved, by experiment, that the checks you would reach for first do
not see a lying producer.** Story 5.4 planted a producer that invented an `NVDA`
row and ran the browser specs: **both frame-derived arms were green on the
fabricated row, and only an arm grounded outside the frame saw it.** `CLAUDE.md`
carries the general form — _a pass-through spec proves fidelity, never
correctness_. An agentic layer is a pass-through by construction, so **a check
that asks "does the page agree with what the model was given" is green on a
model that invented the figure**. The question has to be answerable from
something the model never touched.

### And one quantity this epic will want that does not exist

**There is no rankable volume figure for any security.**
`0015_volume_baselines.sql` stores a **median and a dispersion**, not a
distribution, so the volume factor is `no-distribution` **unconditionally** and
`volumeFactorAnswer()` takes no parameters. Any tool contract written around
_how unusual is this volume_ has nothing to call, on any store, today. Its
reversal condition is _the first nightly pass that stores a distribution of a
factor's own quantity_ — and when it fires, the composite's band floors move in
the same commit, because every quantile behind `32 / 63 / 73` was measured on a
**two-factor, max-75** scale.

## Handed here by Story 6.9's close — 2026-11-12 (Task 6.9.1), at Epic 6's own close: the topology is a surface a `WorkspaceCommand` can address, and two of its own facts are not addressable at all

**Epic 6 built the market-as-a-graph region on `/` and gave it a selection
model, a keyboard tree walk and a filter — all of it driven by pointer and
keyboard today, with no agent in the loop.** `CLAUDE.md`'s invariant 2 says an
agent manipulates **typed application state**, never markup, through
schema-validated `WorkspaceCommand` objects executed against trusted,
pre-existing components — `focusSymbols`, `openPriceChart`, `compareSymbols`,
`setTimeWindow`, `pinEvidence`, and so on. This is the hand-off naming which
of this epic's own identifiers are the stable addresses such a command would
reference, and which of its live facts have no address to reach at all.

**The stable address is `symbol` — a ticker — exactly as it is everywhere
else in this product.** `TopologyNode.symbol` is the same string
`focusSymbols` already addresses on every other surface (`Movers`, `Sector
performance`, the security page). A `focusSymbols(["NVDA"])` command, if
extended to drive this region, selects the node the same way a pointer click
does today (`MarketTopologyHandle`'s own imperative surface, Story 6.4) —
there is **no second identifier to invent**. `Sector` is the second stable
address: the eleven sector names are a closed, curated enum
(`packages/shared/src/universe.ts`), not a live computation, so a command
addressing "the Technology cluster" has a name to hold rather than a
coordinate — coordinates themselves are never a legitimate command target,
because `buildTopologyLayout`'s positions are a derived, closed-form output
Epic 7's own hand-off above already names as something a tool reads rather
than writes.

**Two live facts this region draws have no stable address at all, and a
command cannot target what has none.** The sector/band **filter** (Story 6.8)
lives in the URL query string and component state, never in a typed object a
command schema could validate against — "filter to Technology" is
addressable only by constructing the URL, not by a `WorkspaceCommand` shape
this epic's own protocol would recognise. And the anomaly **band** a node is
currently drawing (`TopologyAnomalyTreatment`, `apps/frontend/src/topology/
renderer.ts`) is frontend-only live state, re-partitioned on every batch —
never a property of `TopologyNode` a command's effect could read back to
confirm it landed. A command that says "select every `extreme` node" would
have nothing server-side to validate the claim against; the only source of
truth for who is currently `extreme` is the same frontend state the renderer
itself holds, re-read at call time rather than addressed by name.

**Nothing in this epic reads any of this today** — this is a hand-off ahead
of the need, in the same spirit as Story 6.1's own hand-offs to Epics 7, 13
and 14: found going to verify sideways coherence at Epic 6's own close,
rather than by this epic's own decomposition finding it cold.

## Handed here by Story 7.5's close — 2026-11-30: two constraints this epic's own slower, model-driven runs make live for the first time

**Epic 7's scripted pipeline is fast enough that two real constraints Story
7.5 built have never fired on any machine this product has — Epic 10's own
runs are expected to be the first that can.**

**A tool call with no timeout can still leave an investigation stuck
`running` forever, and cancellation does not help.** Story 7.5 added two
safety nets against a thrown tool (a per-step net and a narrower
orchestrator-level net) and a real `Stop` control, but neither net catches
a tool call that simply never settles, and `Stop` only sets a flag the
orchestrator's loop checks **between** steps — a step that never returns is
a step the loop is still inside, so a reader's own press is recorded and
never read. Every tool Epic 7 shipped reads either an in-memory store or a
local database with no vendor round trip in the path, so this has never
been reachable; a model call to a live LLM API is exactly the shape of
tool this condition was written for (`docs/GAPS.md`'s own reversal
trigger: _the first tool whose own read has no timeout of its own_). This
epic's own tool contract should carry a timeout from the first model-backed
tool it ships, not retrofit one after the first stuck run.

**`Stop`'s own observability was measured, not assumed, and the number is
why this epic is the one that discharges the gap.** Story 7.5's own
pipeline completes at Story 7.2's measured p50 of 32.0 ms; a real cancel
request measured against a real local store always landed during the
sixth and last step, on 5 of 5 symbols tried, because every step up to the
one reading `market_bars` finishes inside the request's own round trip.
`Stop` is real, correct architecture verified at the unit level with a
controllable fake tool — but no human, and no unaided browser test, has
ever caught it mid-press against this product's real pipeline. **The
condition that discharges this is this epic's own**: the first tool-using
run that takes longer than a single frame to complete, which a live model
call is expected to be by construction. `LIVE-REHEARSAL.md` row 7.5 is
unwatched for the identical reason.

## Handed here by Story 7.6's close — 2026-12-02 (Task 7.6.4): `/`'s investigations list is deliberately BLIND to a run a reader did not start, and your agent is the condition that makes that a defect

**Written here rather than linked, because a pointer is what a reader follows
when they already know to look.** Story 7.6 filled `/`'s last reserved region
with a list of this process's investigations, and it chose a transport whose
one stated limitation is **exactly what this epic introduces**. The limitation
is accepted today because nothing can reach it; your first agent-started run
reaches it on day one.

**The transport, in the detail you need to change it.** `GET /investigations`
answers a narrow summary (`id`, the one subject ticker, `status`, `createdAt`,
no `steps` — **686 B** measured for five rows) inside an envelope. The region
fetches on mount and then polls at `INVESTIGATIONS_POLL_INTERVAL_MS =
HEALTH_POLL_INTERVAL_MS / 3` = **10,000 ms**, **only while the answer it is
holding contains a `running` row**, and **stops the moment none does** — an
all-terminal list has nothing left to wait on, which is the reasoning
`use-securities.ts` and `use-relationships.ts` already apply to their own
reads. ADR 0050's 2026-12-02 amendment is the decision record.

**What that costs, and why it is nobody's problem until this epic.** A reader
with `/` open whose list has settled all-terminal — which is every reader a few
seconds after any run **they** started, because Story 7.2 measured the whole
six-step pipeline at p50 **32.0 ms** — **does not learn about a run started
afterwards until they load the page again**. Today the only producer of an
investigation is a press on `Investigate` on the surface in front of the
reader, so a list that is stale only about somebody else's work is a limitation
nobody can meet. **An agent that starts a run on its own is the first producer
that is not that press**, and from that moment the region is silently wrong
about the thing it exists to show.

**Gate 1's recorded reversal trigger is yours, worded as a condition**: _the
first producer of an investigation that is not a press on the surface currently
on screen_. When it fires, two things that were costs become **product
decisions** and should be taken as such rather than tuned:

- **The poll interval becomes _how long a reader waits to learn something
  started without them_**, which is a question about attention rather than
  about traffic. The 10,000 ms is derived from this application's own request
  deadline (5,000 ms floor) and health poll (30,000 ms ceiling) and is not a
  reader-facing number.
- **A list-level stream is back on the table with a real reason behind it.** It
  was rejected at Story 7.6's Gate 1 as disproportionate — an open connection
  per tab, its own keepalive against the 240 s ingress ceiling, and
  `reply.hijack()`'s documented cost of re-stating every bypassed Fastify hook
  by hand — for a fact that then changed only when somebody pressed a control.
  That premise is what your agent removes.

**Two further constraints that travel with it.** **Tying this region to the
market-stream cadence is refused by name** and stays refused: three independent
shaping passes found it would make the region silent out of hours and
permanently silent on CI, because that cadence is a fact about the market and
an investigation is a fact about this process. And **the region draws no
arrival mark, no transition and no announcement** when a row changes status —
the change simply appears, up to a poll interval late. Nobody has watched that
with their eyes elsewhere on the page (`LIVE-REHEARSAL.md` row 7.6, unwatched),
and an agent changing rows a reader did not touch is the first case where it
matters.
