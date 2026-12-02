# Story 7.6 — The Landing Page's Last Reserved Region

**Status:** Not started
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
