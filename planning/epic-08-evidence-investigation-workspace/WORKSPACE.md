# WORKSPACE.md — the investigation workspace, what it is and what nobody has seen yet

This is Epic 8's subject document, written at Story 8.1's own close
(its Phase 3 sweep) rather than deferred to the epic's — Epic 4 and Epic
5 each shipped without one and each had to write one only when their
own close found it missing; Epic 6 and Epic 7 broke that pattern by
starting theirs at their own first story's close, and this epic does
the same. It is the maintained account of this epic's own surfaces and
**wins where a task file disagrees**.

## 1. What exists today

`/investigations/:id` — one investigation, read in depth, reached from
a new "Open investigation" link on the security page's own checklist
once a press has a real id. `/investigations` with nothing after it is
a stated absence pointing at the security page, not a list — `/`'s own
`Current investigations` region already lists up to five, and a second
list here would be a second home for the same fact.

The page replays the investigation's own SSE event log from the
beginning (`GET /investigations/:id/events?from=0`), through a new
hook, `useInvestigationReplay`, that reuses the existing checklist
reducer (`applyInvestigationEvent`, `isTerminalRun`, `withConnectionLost`)
rather than re-deriving it, and is this page's sole caller of
`streamInvestigationEvents`. It draws the same six claims the security
page's own checklist draws — literally the same component,
`InvestigationChecklist`, reused rather than reimplemented — with a
ticker anchor back to the subject's own security page, and one
persistent live region speaking only the run's own outcome sentence,
never per step.

Three states exist: _attaching_ (a cover after 160ms), _failed_ (an id
this service does not hold, or a genuine service failure — two
different sentences, only the second offering a retry), and _attached_
(the real six claims). ~~There is **no two-column layout** — the whole
page is single-column at every width, and the two-column shape with a
reserved slot for a chart is Story 8.5's to build, at the point it has
a real chart to put in it, not before.~~

**False since 2026-12-22 (Task 8.5.2), and the clause about WHO builds
it and WHEN is the half that held.** There are two columns at
`≥90rem` — `minmax(0, 3fr) minmax(0, 2fr)`, `align-items: start`,
findings primary — and one column, findings first, at the three
narrower widths this product tests. It was built by Story 8.5 at the
point it had real content for the second column, which is what that
sentence asked for; what it did not build is a reserved slot, because
the region ships holding the comparison vocabulary rather than an empty
box. The region is `Comparison`, a titled `scrollable` `Panel`, and
this route now has **two** named surfaces rather than one — both e2e
specs' own `expectEveryRegionIsATabStop` floors moved from `atLeast: 1`
to `atLeast: 2`, and `investigation-timeline-keyboard.spec.ts`' exact
count beside it from `1` to `2`.

## 2. Three real defects found, each only visible once the pieces were combined

**A link to the page you are already on.** `InvestigationChecklist`
draws its own "Open investigation" link whenever an investigation id
exists — correct on the security page, where the link is the whole
point, and nonsensical on `/investigations/:id` itself, where that id
is always the page's own. Found by running the page, not by reading
the diff; fixed with a new optional prop, `suppressWorkspaceLink`,
defaulting to `false` so every existing caller is unaffected.

**No keyboard stop at all.** The route's own `Panel` had a `title` but
was never `scrollable`, and `Panel`'s own `tabIndex={scrollable ? 0 :
undefined}` means an untitled-or-unscrollable panel is not a tab stop —
found by this story's own browser-pass task actually trying to tab
into the page. Fixed by pairing `scrollable` with `title`.

**A reader dropped to `<body>` between the two fixes above.** Tabbing
into the panel during an outstanding attach (now correctly a stop) and
letting it resolve to a failure (correctly strips its own stop, a
decision made two tasks earlier for an unrelated reason) drops focus
with nothing recovering it — two individually correct fixes, each
shipped and reviewed in isolation, whose combination only existed once
both were on the tree at once. Found by a final, holistic check of all
four tasks assembled together, after every task's own narrower review
had already passed. Fixed with a route-level recovery modelled on
`Region`'s own backstop, landing on the failure sentence itself (the
only place the failure is stated, since this route's live region stays
silent in that state).

**The lesson, stated plainly because it will recur**: narrow review
catches what a narrow review can see. The fourth defect existed in the
gap between two correct decisions, and nothing short of running the
whole assembled feature found it. This is a reason to run that check
at every story's own close, not evidence that the per-task reviews
were insufficient.

## 3. What is open, named with a condition rather than assumed closed

- **AC 9's literal wording** ("the `<h1>` names the subject ticker") is
  not met. The `<h1>` is the stable string "Investigation," identical
  across every investigation; the ticker is a separate anchor beside
  it. Two workspaces ARE visibly different pages, through the anchor
  rather than the heading — the same shape Story 7.4's own AC 8 was
  struck for. Ratified at this story's own Gate 2 as a reinterpretation.
- **AC 2's live-continuation clause is unverified at the browser
  level.** A real six-step run settles in ~30ms (Story 7.5's own
  measured figure), faster than any browser could attach mid-run — the
  same structural absence this epic's other near-instant surfaces
  already carry, proved only at the unit level with a controllable
  stream.
- **`one-home-for-the-investigation-stream` does not actually guard
  against a second subscriber to this page's own stream** — it catches
  a second transport re-implementation, never a second caller of the
  already-exported function. `docs/GAPS.md` carries this with an
  owner: the first story that adds a second reader of this stream
  (Story 8.4's timeline, or Story 8.5's chart, are the likely
  candidates — both should read this before adding one).
- **The connection-lost state's own content was never a design
  decision.** A dropped stream after the first event paints five blank,
  reserved rows (the same idiom the security page's own press uses)
  as its _terminal_ picture rather than a transient one — found by the
  story's own Phase 3 holistic check, never decided on purpose. Left
  standing as a judgement for whoever next touches this state.
- **The page reads under-designed at 1440px.** The intro prose sits at
  roughly a third of the panel's own width below it, with nothing
  capping the attached state's measure the way the failure state's own
  `max-width: 46rem` does. Expected, given the two-column shape is
  deliberately deferred — named so Story 8.5 inherits it as a known
  condition rather than a surprise. **Half-answered 2026-12-22 (Task
  8.5.2):** the second column exists and the page at 1440 is two panels
  rather than one wide one, which is the shape this entry was waiting
  for. The attached state's own **measure** is still uncapped — the
  findings panel resolves to 821px and nothing bounds the claim line
  inside it — so the entry stays open on that half, owned by the first
  task that draws a series beside it.
- **No real screen reader has heard any of this.** The focus-recovery
  sentence, the live region, the failure states — all built and tested
  at the unit and real-browser level, none heard by a person using
  assistive technology. `docs/GAPS.md`'s standing screen-reader section
  gains this as its latest entry.

## 4. What no machine had ever run, until this story's own close

`e2e/specs/investigation-workspace.spec.ts` is the first automated
browser test of any of this. ~~This development machine has no local
PostgreSQL~~ — **false, and corrected 2026-12-15 by Task 8.2.4**: see
§5. The rest of the paragraph is the dated record of Story 8.1 and
stands. Every one of this story's four tasks verified its own
work by reconstructing the real browser behaviour by hand, against a
running pair, rather than through the gated suite — a real, named gap
at every task's own close. The spec's first actual execution happened
on this story's own closing PR's CI run: 9 of 9 passed, inside a full
357-test suite run, the first time any of this has been proven by a
machine rather than by a person reading a screenshot.

## 5. This machine CAN run the browser suite, and four task files said otherwise for a week

**Corrected 2026-12-15 by Task 8.2.4**, which went to run `pnpm e2e`
rather than reading that it could not.

Story 8.1's four task files, §4 above and Task 8.2.3's own record all
state that this development machine has **no local PostgreSQL**. It
has one: a migrated database holding 516 securities and roughly 48
million bars. What was down was the **Docker daemon**, and
`pnpm ready` reports that as `✗ database 127.0.0.1:5432 ECONNREFUSED
— not running; `pnpm db` starts it` — a line that reads, at a glance,
exactly like _this machine has no database_. `open -a Docker`,
`pnpm db`, `pnpm migrate` (`Nothing pending`) and `pnpm universe`
(`516 unchanged`) took under three minutes.

Two things follow, and both matter more than the correction itself.

**The full suite runs here.** Task 8.2.4 ran it: **365 passed**, one
known pre-existing flake red under a load average of 20.46 and clean
on a settled re-run. Story 8.1's _CI is the first actual execution_
caveat is a fact about that story rather than about this machine, and
no later story in this epic needs to inherit it.

**And a populated store produces a run no other store can.** On CI
(zero bars) every tool refuses and exactly one finding — breadth — is
evidenced. With no database at all, the sixth step throws and there
are five findings and a `STEP_FAILED` row. **With the real store there
are six findings and TWO evidenced**, the second being
`calculate_rolling_correlation` with `kind: calculated_metric`,
`source: alpaca:sip`, a `method` and a `security` — a second evidence
kind and a second source family, both of which Story 8.2's own task
records call unreachable on any machine here. A browser has now drawn
one. Anything in this epic that reasons about which evidence shapes
are producible should be re-taken against a store that is **up**
rather than quoted from a task written while one was down.

## 6. Story 8.2 (Evidence Cards): the workspace stops being six claims and becomes six claims each with its own evidence

Every completed finding's row on `/investigations/:id` grows a chevron
toggle (`showEvidence`, defaulting off — the security page's own
checklist is unchanged). Pressing it discloses a new `EvidenceLedger`:
one label/value field grid per real `Evidence` item (kind, security,
source — through a shared `describeEvidenceSource` mapper — method, the
observed and retrieved instants, and `rawData` verbatim in a monospace
face, never a link), with every absent field drawn as nothing rather
than a dash. An unevidenced finding draws one sentence in the claim's
own register and no toggle at all; a `STEP_FAILED` row (no finding)
grows no toggle either, since there is nothing to disclose.

`EvidenceId` is a string-literal brand, like `FindingId` — a deliberate,
Product-Owner-confirmed departure from the real-`Symbol` convention
`AnomalyScore`/`Finding` use, because an opaque id with nothing to
protect gets the weak brand by this repo's own stated rule. AC 2's
"never a cast" is therefore met in spirit, not literally, and the
story's own close says so plainly rather than rounding it up.

**AC 7 named three source families; the shipped tools emit five** —
`alpaca:iex`, `alpaca:sip`, `trailing-window`, `market-overview-pass`,
and an interpolated `${provider}:${feed}` family. `describeEvidenceSource`
covers the real vocabulary, found by reading the backend's own tools
rather than taken from the acceptance criterion's own wording, with an
unrecognised source rendering verbatim rather than guessed or dropped.
§5 above is where this story's own corrected account of which source
families a browser can actually reach now lives; every earlier
reference in this story's own task files to "only `market-overview-pass`
is reachable here" is now known false, left standing as a historical
record of what was believed while the story was built rather than
edited away.

**One real gap was found only by looking at three tasks together,
mirroring Story 8.1's own closing lesson.** `EvidenceLedger`'s `stale`
rendering (a carried-forward second press's dimmed evidence) is real,
correct code with no reachable call site on any route: the press hook
that calls `resetForNewRun` is `/securities/:symbol`'s, where
`showEvidence` is off, and the replay hook `/investigations/:id` reads
has no press and no second run at all. `docs/GAPS.md` carries it with
a condition — the first surface that draws the checklist with evidence
on and can be pressed twice — rather than a story number.

**What no machine and no person has seen**: `alpaca:iex`,
`trailing-window` and the bare `${provider}:${feed}` families remain
undrawn by any browser (they need a live socket, which no populated
store alone reaches), and no real screen reader has heard the toggle's
label, the per-item caption, or the `<dl>` structure — `docs/GAPS.md`'s
sixteenth standing screen-reader entry. Nobody has watched any of this
against a deployed backend; Epic 8 still has no `LIVE-REHEARSAL.md`
row, unchanged since Story 8.1's own close.

## 7. Story 8.3 (The Band Moves to the Header): the collision Story 7.3's AC 5b asked for is dissolved rather than drawn, and closed for real

`/investigations/:id`'s subject header now states the security's
current anomaly band — `normal`/`elevated`/`high`/`extreme` — as a
plain word beside the ticker, never a chip, never any part of the
amber ramp. Where the subject has never been scored it says so
(`No factor could be scored`, reused verbatim from the security page's
own module); where the subject is a landmark security (a sector SPDR
or a market proxy) it says that specifically, reusing the factor
ledger's own `is-benchmark`/`no-sector` words rather than implying a
wait that will never resolve. Each finding row below keeps its own
`ConfidenceMark`, unchanged, and the two never share a row.

**The band reads off the live socket's own per-focus stream, the same
path `AbnormalMove` already uses on the security page** — not the
overview's ranked-cohort bands, which was the real fork this story's
own shaping surfaced and the Product Owner resolved at Gate 1. The
cohort-scoped alternative would have said "no score" for a security
that was genuinely scored but excluded from the largest ranked cohort,
which AC 2's own precise wording ("no composite generation has ever
run") does not license. `InvestigationRun.tsx` threads `liveFeed`,
`onLiveSymbols` and `onLiveFocus` from `App.tsx` for this — the first
time this route has touched the market stream at all — guarded so it
registers nothing while the subject is still unknown.

**A real layout defect was found and fixed, by probing rather than
assuming the reservation fit.** The header's reserved box is sized to
the widest real absence string, and that string turned out to be the
33-character landmark sentence rather than `extreme` or the shorter
no-score string everyone had assumed. At 390 it did not fit: `Panel`'s
own title collapsed to zero width and `Findings` painted straight
through the ticker. Fixed with three CSS declarations scoped to this
route alone — a wider fix at `Panel`'s own level was tried, measured,
and reverted, because it moved `/`'s `Sector performance` region at
1024px, a surface this story does not own.

**AC 4 was met for real, not waived, and that took a real instrument
defect found and fixed along the way.** This machine's database is
populated but the band itself reads off the live socket, which has no
store-backed fill — so out of session there is no band on any machine,
not CI, not a laptop, not the deployment. Proving the photograph needed
a real session: `MARKET_DATA_PROVIDER=fixture` locally (reverted after,
confirmed reverted), a real composite score computed through the real
pipeline (`75 / 75`, band `extreme`), and eight screenshots — four
colour, four `grayscale(1)` — at all four widths. The verdict, by
looking rather than arguing: the two read as distinguishable facts at
every width, and the sharpest version of the answer is that the colour
and greyscale captures are indistinguishable from each other inside
this panel, because the panel was already achromatic — hue was never
carrying the distinction `grayscale(1)` was checking for.

**The greyscale instrument itself had a defect, found by its own first
run.** The existing cleanup for the injected `grayscale(1)` test tag
scans every `<style>` tag for that literal text — and two of this
product's own stylesheets contain it in a comment, so the cleanup
deleted the design tokens and the market palette, and every capture
after the first in a sequence was taken against an unstyled page. Fixed
by removing the tag through its own handle rather than by scanning;
the two pre-existing specs using the old idiom are routed rather than
repaired, each needing its own re-photograph to confirm no recorded
figure was taken against a stripped page.

**Story 7.3's AC 5b is discharged, by Story 8.3, for real — and its own
queued re-measure will never fire.** That entry pointed at "Epic 8's
evidence panel, the first surface that will ever put the two in one
row"; Story 8.3 decided there should be no such row at all, so the
literal re-measure it named is moot by design rather than satisfied by
coincidence. `docs/GAPS.md` carries the closure with this story named
as the event, and `CLAUDE.md` and this epic's own `EPIC.md` are both
swept to name Story 8.3 rather than "Epic 8" in the abstract.

**Two new standing entries, neither this story's own feature.** A
fourth characterised browser flake (`investigation-workspace.spec.ts`'s
`CONNECTION_LOST` strict-mode violation — a stream that stops mid-run
can legitimately put that sentence on two elements at once, and the
assertion was written as though only one could ever carry it) — found
by Task 8.3.2, reproduced again within the hour by Task 8.3.3's own
full-suite run, which is better corroboration than either task's own
single re-run. And the greyscale-cleanup defect above, which needs a
re-photograph of two pre-existing specs rather than a re-argument.

**What no machine and no person has seen**: `elevated`/`high` bands
drawn in a browser against anything other than a locally-fixtured
session — the deployment has never shown one either, for the same
structural reason (no store-backed fill). No real screen reader has
heard the `ANOMALY` label or the band word. Epic 8 still has no
`LIVE-REHEARSAL.md` row.

## 8. Story 8.4 (The Timeline & the Keyboard Model): the checklist becomes a real keyboard surface, and a latent focus defect three stories old is found and fixed

Each finding row on `/investigations/:id` is now one tab stop in a
roving list: `Up`/`Down` move between steps clamped at the ends,
`Enter` opens a step's evidence (if shut) and moves focus into it,
`Escape` returns focus to the step without closing the card, and a
second `Escape` closes it. Steps draw in the order they actually
started rather than their fixed queue position, with queued steps
drawn last in their original order. The evidence chevron is still
clickable but leaves the sequential tab order — one stop per row,
matching `RankedList`'s own precedent, rather than twelve stops across
six rows.

**The roving group is keyed on each step's own queue position, not
`stepId` — a deliberate divergence from the story's own literal
wording that honours its actual rule more precisely.** A queued row
has no `stepId` at all, and `stepId` comes into existence at exactly
the transition (`queued → running`) the stop has to survive; the queue
position is neither the rendered index (which moves as the list
reorders) nor the status (which changes under a reader's stationary
hands), so it satisfies "never on index or on status" where a literal
`stepId` key could not have been applied to half the rows at all.

**A real, three-story-old latent focus defect was found and fixed.**
`Row`'s own key had been `step.id ?? index`, and `step.id` arrives from
`undefined` at exactly `queued → running` — so the key changed at that
transition, React unmounted and remounted the row, and any focus it
held went with it. Invisible since Story 8.2 only because no row had
anything focusable on it until this story added one. Re-keyed on
stable queue position instead, which keeps the same DOM node — and
therefore the same focus — across every ordinary status transition.
**Measured rather than assumed to be fixed**: a real `document.activeElement`
check through a live, SSE-paced `queued`→`running`→`completed`
transition on the real local store passed, and the same check with
either half of the fix reverted (the key alone, or the narrow recovery
backstop alone) also passed — **the two are independently sufficient,
not merely both present** — only reverting both together dropped a
focused reader to `<body>`.

**Two of this story's own acceptance criteria were corrected at Gate
1, before any code was written, because they described a mechanism the
shipped code already argues against or a region shape this route
doesn't have.** AC 5 had asked the timeline to announce individual step
completions; `use-investigation.ts`'s own live-region logic already
names this story by comment and argues against exactly that (a
six-step run settles in ~32ms, so six speech events would be
unparseable) — narrowed to the two halves that were already true
(sole ownership of the one live region, evidence interaction staying
silent) and audited with a regression test rather than built as new
code. AC 6 had described "the header and evidence bands" as separate
named regions; this route deliberately has one named `Panel`, not a
`Region`-based multi-section layout, and `expectEveryRegionIsATabStop(page,
{ atLeast: 1 })` already covers it correctly — reworded to assert
reachability within that one region rather than implying a region
count this route doesn't have.

**A measured, reasoned trade-off rather than a cleared question**: the
visually-hidden keyboard-hint description sits on the list, not on
each row, because `MarketTopology`'s own per-element precedent would
have re-read the same twenty-five words on every `Up`/`Down` press
across six rows. The chevron's own focus-ring collision with the row's
new inset ring, flagged as open at this story's own Gate 1, turned out
to be **unreachable rather than cleared**: a focus ring is drawn for
the focused element, and a row and its own child chevron can never
both be focused at once, so the question the Gate 1 risk named does
not arise on this route.

**Three figures, taken by difference rather than computed**, per
Story 6.4's own method (photograph the same clip twice with one thing
changed, read the bounding box of the pixels that moved): the row's
own inset ring draws no ink outside its own border box (0px either
side against a measured 0px gap between adjacent rows), clearing the
nearest glyph by 4.77px at every width; the evidence card's own ring
clears the sticky footer by 2.03px at every short viewport, which is
exactly `--scroll-overshoot`; and the chevron's own ring, forced for a
photograph since it can never occur for real, sits 4px clear of the
row ring's own edge.

**What no machine and no person has seen**: a real screen reader has
heard none of this — the keyboard-hint placement, the evidence card's
`role="group"` name, the live region's own silence across a keyboard
walk. `docs/GAPS.md`'s standing screen-reader section already owns
this route and gained no new entry, since nothing new is claimed about
what this story announces. Epic 8 still has no `LIVE-REHEARSAL.md`
row.

## 9. Story 8.5 (The Comparison Chart): the workspace gets a second column, and it draws

`/investigations/:id` is two columns at `≥90rem` (one below, findings
first). The second holds a persistent `Comparison` region that redraws
to match whichever finding the reader's keyboard focus is on: the
subject alone for a price claim, the subject against its sector
benchmark for a relative-move claim (comparator **dashed**, `10 4`),
the correlated pair for a correlation claim (comparator **dotted**,
`1 4`) — two securities' percent change on one zero-anchored track,
legend above the plot naming each by ticker beside a drawn sample of
its own stroke. Where no single chart can represent the claim
(breadth, volume rate) or the two legs are not comparable, the region
says which, in `NO_COMPARISON`'s own register.

**Selection is focus, and that was settled at Gate 1 against inventing
a second concept.** Story 8.4 had just shipped a complete keyboard
model (arrows move, `Enter` opens evidence, `Escape` closes it), and
the obvious third gesture would have needed its own visible encoding,
its own grid area and its own `aria-selected` — on `<li>`s in a plain
`<ul>` where the attribute is invalid without roles that would destroy
the browse-mode reading Story 7.3 bought. What ships instead reports
the timeline's own selection up through one callback. A real
distinction surfaced building it: `useStepStop`'s single stop answers
_where does `Tab` land_, never _which row has the reader chosen_, and
the two differ on every first paint — the hook was split rather than
the region taught to ignore it.

**The largest Gate-1 correction was about data that does not exist.**
AC 1 asked for three series on a relative-move claim (subject, sector
benchmark, market); `compare_securities` reads only the first two, so
a third line would have been a tool widening or a figure with no
evidence behind it. Corrected to two series with a reversal trigger
(_the first tool that measures a subject against the broad market
directly_). And the comparator's own ticker turned out not to be on the
wire **at all** — it existed only in claim prose and an
`Evidence.rawData` reference, neither of which this product parses — so
the story's first task was a real backend widening (`comparedWith`) that
nothing in the original story had named.

**The stroke channel's own measurement inverted the prediction Gate 1
made about it.** Measured as the share of the plot's 960 x-columns
carrying each line's ink, on a real 1,950-bar pair: solid subject
**91.0%**, `10 4` dashed **68.6%**, `1 4` dotted **42.8%**. The dotted
rhythm Gate 1 flagged as the one that might degenerate towards solid is
the one that survives best — and what had been spending the difference
was not the rhythm but `stroke-linecap: round`, which extends every
dash by the stroke width and turned a stated 20% duty cycle into 62.6%.
Fixed with `butt` caps: Gate 1's values honoured rather than changed.
`grayscale(1)` is a **no-op** on this plot by construction (max chroma
spread anywhere in the region is 12/255, and that 12 is the page
ground), so the density measurement rather than the greyscale one is
the real test of AC 3.

**The normalisation basis is each series' own first PLACED close, and
it is deliberately not the datum 600 lines above it in the same file.**
`directionalArea` anchors at the first bar's `open` because
`series-facts.ts` states `(lastClose − firstOpen)/firstOpen` and
picture and figure must be one fact. A comparison states no such figure
and owes something else: that two lines **leave zero together**. Against
the first open each line would start at its own intraday change — a
different number per security and an anchor that is not shared. Placed
first, normalised second, because `placeBars` drops bars the axis has
no slot for and normalising against one of those anchors a visible line
at an invisible price.

**AC 7 measured, no breach, and its own named regime is unreachable.**
Press→paint p50 **24.9 ms** at the default window, **25.8 ms** at a
synthesised 9,750-bar cap, **25.5 ms** with a live batch arriving,
**0 frames over 50 ms** in all three arms, three channels each proved by
a 120 ms plant (and a new press clock measuring key-down to the paint
that answered it). The cap AC 7 names cannot occur here: the region
spells `DEFAULT_WINDOW_SESSIONS` with no window control, so its real
ceiling is 1,950 bars a series, and `timeframeForSessions` caps the
whole minute regime at 8,190 anyway. 4.8× the drawn points cost
**+0.9 ms** at the median.

**Two mechanical guards and one honest piece of scaffolding.**
`one-chart-axis-per-route` (four clauses, two breaks) holds AC 5's
"scoped to this route" as a check rather than a sentence — the lift
plant it catches passes `tsc -b`, 45 route tests and 36 `App` tests
while being wrong. The typed ceiling is a tuple union, so a third
series and a `.map`-built list are both compile errors. And
`ComparisonChartHandle.resetView` is real, tested, and called by
nothing — the one piece built ahead of a caller, kept rather than
struck because it is three lines behind an interface that already
exists, with its own condition and its own `docs/GAPS.md` entry.

**What no machine and no person has seen**: any of this drawn against a
deployment. Every drawn pair exists over recorded bodies in Storybook —
this store is 70 sessions behind with no provider, CI's has zero bars —
and because `RELATIVE_MOVE` refuses on every machine this product has
(a refusal mints no comparator), **the dashed rhythm has never been
drawn on a real route at all**, which leaves Task 8.5.4's own
hardest-case question (a pair that hugs its benchmark for most of the
window) with no picture to answer it. A two-series comparison and a
live batch cannot be co-observed on any machine here by construction.
No real screen reader has heard the two-series sentence — the
seventeenth standing entry, and the first that names a drawn series and
has therefore never rendered at all. Epic 8 still has no
`LIVE-REHEARSAL.md` row.

---

## 10. Story 8.6 (The Industry-Breadth Tool & the Synthesis Finding): the epic's own exit criterion, built rather than approximated

**Closed 2026-12-28, five tasks.** This is the story Epic 8 was accepted
against: _"the move is broader than NVDA but concentrated within
semiconductors"_ needed two things nothing in this product computed — breadth
inside the subject's own group, and **a claim built from other claims**. Both
ship.

### 10.1 What a reader meets

A **seventh row** on `Investigate`'s checklist, on both surfaces:
`Semiconductors & Semiconductor Equipment — 18 up, 2 down, 0 flat of 20
measured on 2026-09-11`, two rows under the market-wide count it is provably a
subset of. And on `/investigations/:id` alone, **first in the `Findings`
panel**, an **eighth claim** that is nobody's step: a 2px `--rule-strong` left
edge, the eyebrow `TAKEN TOGETHER`, the composed sentence
(`Semiconductors & Semiconductor Equipment — the five-minute move ran with its
day`), a `ConfidenceMark`, and one control per source finding labelled with
that step's own description. Pressing either moves focus onto that step's row.

> **Corrected 2026-12-28 by Task 8.6.6, and this document was the one asserting
> a sentence the product never drew.** It quoted `… the price move set against
its breadth`, which was **struck at Task 8.6.3's own review** as a label
> rather than a claim — and `CLAUDE.md` says this file **wins** where a task
> file disagrees, so the document of record carried a string with no producer.
> The sentence has since changed a second time, for a real defect Phase 3
> found: it compared the subject's **five-minute return** against the group's
> **change-from-the-previous-close** lean and **named neither span**, which is
> ADR 0043's own trap reached by printing one comparison across both rather
> than by reusing a constant. Each of the four clauses now names both spans,
> designed to the 55-character clause budget rather than by raising
> `CLAIM_CEILING` a second time; the longest producible claim is **102**.
> **And the mark reads `UNKNOWN` wherever the relation is `unmeasured`** — a
> fifth clause over the relation, never an edit to `SYNTHESIS_CONFIDENCE`'s
> pair table, because that record is correct about the pair and what changed is
> what the _sentence_ says: an absence, which `POSSIBLE` graded as some
> evidence for a comparison nobody made. **A lean is also no longer inferred
> below three measured members** (`LEAN_MINIMUM_MEASURED`): the subject is
> counted inside its own group and `Real Estate Management & Development` is
> two members, so at `/securities/CBRE` the group's lean could **be** `CBRE`'s
> own sign. It refuses the inference only — **no drawn count or denominator
> changed**, which is what keeps AC 2's strike intact.

### 10.2 The five decisions that shaped it, in one place

1. **The population is the GICS INDUSTRY GROUP, not a sector** — there is no
   `semiconductors` sector in this product. NVDA's group is **20** securities
   against technology's **73**. `PRODUCT_SPEC.md` §17's amendment 7 and §11's
   own amendment carry it.
2. **The breadth read is a LAZY ACCESSOR over the retained overview pass** —
   `figureOf`'s sibling, injected rather than imported (the review's own repair:
   the first draft would have been this repository's only value-import cycle).
   Zero `market_bars` reads, no second join, no migration.
3. **The synthesis is a THIRD ARM on the `Finding` union** — `sourceFindingIds`
   as a non-empty tuple, **no `stepId`, no `type`, no `Evidence`** — composed by
   the **orchestrator**, never by a tool, held by
   `the-synthesiser-is-not-a-tool`.
4. **The claim carries NO FIGURE and NO VERDICT ADJECTIVE** — corrected twice,
   the first correction being the Product Owner's own. The figures sit a hundred
   pixels below; restating them would be two homes for one fact, and neither
   _broader_ nor _concentrated_ has a derived threshold in this product. So the
   exit criterion is met **in substance while diverging from its own two
   adjectives**, presented plainly at Gate 2 rather than smoothed over.
5. **The block draws on the WORKSPACE only** — the source controls focus
   `li[data-step-key]`, which renders only on the timeline, so AC 5 is
   structurally unreachable on `/securities/:symbol`. Reversal condition: _the
   first time the security page's own panel is given room it does not have
   today._

### 10.3 The figures, and the n beside each

**AC 6a — the seven-step press path**, `scripts/investigation-instrument.mjs`
(kept, now reading `INVESTIGATION_STEP_COUNT` rather than holding a third copy
of it, with two new synthesis milestones and **every step's own `durationMs`
read on every press**). All seven rows reached `completed` on **72 of 72**
presses across four arms. `allCompleted` p50: **80.8 ms** local (n = 24),
**47.6 ms** `marketpulse_bare` (n = 24), **1,414.2 ms** deployed (n = 12),
**1,245.8 ms** deployed-cold (n = 12). `firstRow` — §28's visible-feedback
milestone — **29.6 / 30.9 / 30.8 / 30.9 ms** p50, client-seeded.

**The sixth step's own distribution, which is what this measurement existed
for.** Story 7.7 published it at **n = 1** per arm, read once from the final
rows; it is now per-press: **56 / 2 / 944 / 886 ms** p50 across the four arms.
`calculate_rolling_correlation` is 60–70% of a deployed run's whole duration.

**And the cold arm contradicted its own hypothesis.** The container was
restarted on purpose (one action, authorised in advance). Press 1 cold read
**2,096.5 ms**; the **warm** arm's own press 1 read **4,845.8 ms**, and the
cold arm's p50 sits _below_ the warm one's. The first press against a
freshly-opened page costs more than the first press against a freshly-restarted
container. `docs/GAPS.md`'s correlation-tool entry is discharged on that
reading.

**AC 6b — the per-batch producer path, stated as a comparison.** Two arms
interleaved over an all-observed 516-security input, calibrator in its own
loop, taken twice: **0.113 / 0.113 ms** p50 with and without the accessor (run
2: **0.107 / 0.107**). The two agree to the instrument's own resolution. The
accessor's **invocation** — a press cost, not a batch cost — is **0.008 ms**
first call and **0.000 ms** memoised, n = 400. Every absolute is a Node
tight-loop upper bound. Epic 14's `/` backend clause was evaluated in writing
and **did not fire**; that epic's own `EPIC.md` carries the hand-off.

### 10.4 What no machine and no person has seen

**`SUPPORTED` on the synthesis is structurally unreachable on every gated
machine and on this developer's store, permanently** — it needs **both**
sources at `SUPPORTED`, and the price half needs a live socket CI does not have
and a provider this laptop does not have. Only the deployment, mid-session, can
produce it. So the strongest arm of this story's own confidence derivation has
been drawn **nowhere**, and **`UNKNOWN`** is what every gate and every laptop
meets — `POSSIBLE` until 2026-12-28, when Task 8.6.6 found that the only
sentence reachable there says _the comparison was not made_, which is an
absence rather than weak evidence.

**A gated investigation is five refusals and two confident-looking zeroes,
measured for the first time** (**`five` since 2026-12-28, corrected by Task
8.6.6** — `seven` plus `two` is nine outcomes for a seven-step pipeline, and
`docs/GAPS.md`'s own title for the same fact had it right): 24 presses against `marketpulse_bare` (CI's own
shape) complete in **47.6 ms** p50 with all seven rows `completed`. A smaller
denominator makes the zero look _more_ confident, not less — `0 of 20` reads as
a tidy census where `0 of 501` reads as _we heard from nobody_.

**And nobody has looked.** `LIVE-REHEARSAL.md` carries row **8.6**, unwatched,
and it is the first row in this epic's own ledger entry at all. The three
things only a sitting returns are on it; the sharpest is whether a synthesis
over two refusals reads as careful or as broken.

### 10.5 The defects this story found in things it did not build

- **A real racing assertion mis-filed as contention for three tasks.**
  `investigation-workspace.spec.ts:308` failed in **every** four-worker run and
  was routed as machine contention until CI read its own message out loud:
  `strict mode violation … resolved to 2 elements`, the drawn sentence and its
  visually-hidden twin, with the live region filling only past a 160 ms
  threshold. **Concurrency changed the timing; the ambiguity was always
  there.** `docs/GAPS.md`'s fourth-flake entry had diagnosed it correctly in
  advance and three tasks re-ran past it anyway — which is why that file now
  carries _a contention verdict is a hypothesis about a cause_ with this as the
  worked example.
- **A spec's arithmetic that was already one row short of its own comment**
  (`STEP_COUNT - 2` under _"stand on the row that will transition LAST"_), now
  keyed on the last DOM row by construction.
- **A Storybook surface naming a tool the pipeline does not run at that row**,
  read by nobody but a person, which is exactly who stories are for.
- **Two live claims written the day before, false in opposite directions** —
  both stale quotations of a superseded draft rather than measurements that
  moved.
- **Four sections of `PRODUCT_SPEC.md` reconciled**, two of them (§20 and §11)
  live sites of a correction §9 made on **2026-10-07** and propagated to
  nothing. Found by going to build the figure, not by reading. §17's count now
  has a `pnpm invariants` entry behind it
  (`the-spec-lists-every-shipped-tool`), because a dated amendment is a claim
  about a mechanism.

---

## 11. Story 8.7 (Anomaly History): the one story in this epic that touches no investigation

**This section exists so that a reader starting from this document is not
surprised**, and it is deliberately short: the account lives in
[`ANOMALY.md` §1.3](../epic-05-anomaly-detection/ANOMALY.md), because the
region's subject is anomaly scores rather than investigations, and that is the
maintained document for them. **Added 2027-01-02 at the story's own close, after
its acceptance pass found this document silent about a story that had shipped
inside the epic.**

What to know from here:

- **Story 8.7 filled `/securities/:symbol`'s last placeholder region**,
  `Anomaly history`. It shares **no route, no wire type, no component and no
  data path** with anything else in Epic 8 — it reads
  `session_composite_scores` joined with its pass table, over one security, over
  sixty sessions. Nothing in it touches `Investigation`, `Finding` or
  `Evidence`.
- **It is here rather than in Epic 5** because Epic 5's Gate 1 deferred the
  region with a condition — _the first story that needs a score for this
  security from more than one past session_ — and this is the story that met it.
- **Its one decision is [ADR 0052](../../docs/adr/0052-a-stored-scores-policy-is-read-from-the-pass-that-wrote-it.md)**:
  a stored score's policy is read from the pass row that wrote it, never
  stamped, so two rows in one column are only comparable when their weights and
  band floors agree. That is a **longitudinal** claim, and ADR 0046's cohort
  rule — which is cross-sectional — does not cover it.
- **What the epic's close inherits from it** is in Story 8.8's own `STORY.md`,
  written there rather than linked: Epic 8's absence from
  `REHEARSAL_LEDGER_EPICS`, an unwatched `LIVE-REHEARSAL.md` row, and two
  routed screen-reader findings.
