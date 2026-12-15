# Story 8.1 — The Workspace Route & the Replay

**Status:** **Complete — 2026-12-14, accepted by the Product Owner at
Gate 2.** All four tasks shipped (8.1.1–8.1.4, PRs #745–#749), plus a
close-time fix (#750) and the Phase 3 sweep (#751). 9 of 10 acceptance
criteria met; AC 9 met as a judgement rather than as literally worded
(the same shape Story 7.4's own AC 8 was struck for), and AC 2's
live-continuation half is met only at the unit level — a real six-step
run settles faster than any browser can attach mid-run. Four real
defects were found and fixed by running the page rather than reading
the diff, the last of them (a reader dropped to `<body>` where two
separately-correct fixes combined) found only by a final, holistic
check of all four tasks assembled together, after every task's own
narrower review had already passed clean.
[`WORKSPACE.md`](../WORKSPACE.md) is Epic 8's own subject document,
written at this story's close.
**Epic:** [Epic 8 — Evidence & Investigation Workspace](../EPIC.md)
**Depends on:** nothing
**Epic scope covered:** Investigation workspace (route, read model, failed/partial investigation states)

## Description

**This story proves the read model before anything is built on top of
it.** There is no `GET /investigations/:id`, and this epic deliberately
does not add one (Gate 1, decision 3's sibling reasoning for the technical
read): the only path to a finished investigation's findings is replaying
its SSE event log, `GET /investigations/:id/events?from=0`, which already
works and is verified — it replays from the beginning and calls
`flushHeaders()` so a client attaching after the run finished still
receives a status line. The security page's own checklist already proves
this mechanism end to end; this story gives it a second, dedicated,
bookmarkable home.

**`useInvestigation(symbol)` cannot be widened for this — it is
symbol-pinned and press-started**, with symbol-equality guards at several
sites and an optimistic six-step seed that assumes a run this page started.
This story adds a sibling hook, keyed on an investigation id rather than a
symbol, that attaches to the replay stream and builds its state from
events alone — no optimistic seed, because this page never presses
`Investigate`.

**The entry point is the security page's own checklist, not `/`'s
`Current investigations` region** (Gate 1, decision 4). A reader presses
`Investigate`, watches the six rows complete, and a new control — reading
something like `Open investigation`, placed in the checklist's own region
rather than crowding the existing `Investigate`/`Stop` control — takes
them to `/investigations/:id` once the id has arrived from the stream's
first event. Before that id arrives there is nothing to link to; the
control is absent, not disabled.

**`/investigations` with no id is a stated absence (Gate 1, decision
3).** `/`'s `Current investigations` region already lists up to five
investigations with a stated denominator; a list at the bare route would
be a second home for the same fact. This route instead names where an
investigation starts and points there — the shape `Market topology` and
`Current investigations` already use for an owned absence: a sentence, a
destination, no retry control.

**The 200-entry, process-lifetime store produces a state this product has
never needed before.** An id the store does not hold answers `404
NOT_FOUND`, indistinguishable by construction from an id that never
existed — nothing records that an eviction happened. The honest treatment,
per ADR 0029's own rule (a surface may make the confident claim only when
the thing that would license it has been read), is a stated absence with
**no retry control** — a 404 from this store will never become a 200 —
naming the possibility plainly rather than implying something is broken.

## What the user can see when this story lands

A real `/investigations/:id` page. Press `Investigate` on a security page,
let it run, follow a new link, and land on a page naming the subject, the
run's status, and the same six claims the checklist already drew — now on
a page that survives a reload and can be shared by URL (until the backend
restarts or the entry ages out of the 200-entry cap). A bookmark to an
investigation the store no longer holds reads an honest sentence rather
than a blank page or an error box. `/investigations` with nothing after it
states that investigations start from a security page and links there.

## Acceptance criteria

1. Pressing `Investigate` on `/securities/:symbol`, letting it reach at
   least its first event, and activating the new "open investigation"
   control navigates to `/investigations/:id` for that run's real id.
2. `/investigations/:id` for a running investigation attaches to
   `GET /investigations/:id/events?from=0`, replays every event from the
   start, and continues live — a step that completes after the page
   loaded is drawn exactly as a step that had already completed.
3. `/investigations/:id` for a completed investigation, reloaded from a
   fresh page load, draws the identical six claims it drew before the
   reload — the replay is idempotent.
4. `/investigations/:id` for an id the store has never held, or has
   evicted, draws one sentence naming the fact plainly (not "an error
   occurred"), a correlation id, and **no retry control**.
5. A stream that ends with no terminal event (a dropped connection, a
   backend restart mid-run) is told apart from a 404 — the sentence says
   "nothing more is arriving here," never "this investigation failed" and
   never "this investigation does not exist."
6. `/investigations` with no id renders no list and draws a sentence
   naming the security page as where an investigation starts, with a
   destination a reader can follow.
7. The subject's ticker in the workspace header links back to its own
   security page.
8. `expectEveryRegionIsATabStop(page, { atLeast: n })` is called for this
   route in the same change, per the Epic 4 hand-off — the absence of
   this call is the failure mode and nothing else reports it.
9. The route's `<h1>` is distinct from every other route's, per
   `App.test.tsx`'s own existing exhaustive check, and names the subject
   ticker so two workspaces are visibly different pages.
10. No second clock and no second connection word appear on this route —
    `pnpm invariants` already refuses both by name product-wide.

## Design work

The workspace needs a layout distinct from `/`'s seven-region dashboard
grid and `/securities/:symbol`'s column of eight — it is one subject read
in depth rather than a dashboard or a column of independent regions. A
two-column reading shape at `≥1440px` (findings as the primary column, a
reserved but empty slot for 8.5's chart beside it) collapsing to one
column with findings first, reusing `Panel`/`Region` for every band and
the existing micro-label and provenance idioms rather than inventing a
second visual language. The "no longer held" and "connection lost" states
need their own sentences drawn in `Panel`'s content slot, matching
`Market topology`'s own region-owns-its-own-failure shape (sentence,
correlation id, a control only where retrying would actually help — which
it never does here).

**Corrected 2026-12-14, before Task 8.1.4: the two-column shell, with its
reserved empty slot for 8.5's own chart, is deliberately NOT built in
this story, and that is a decision rather than an oversight.** `CLAUDE.md`'s
own standing rule is explicit — do not add infrastructure before the
iteration that needs it — and a reserved slot holding nothing is exactly
that: scaffolding built four tasks ahead of the one feature that fills
it, for a shape nobody has drawn yet and this story never assigned to
any of its own four tasks. Task 8.1.1's own shipped CSS independently
reached the identical conclusion while building the narrower shell this
story does need (`InvestigationRun.module.css`'s own docblock: "inventing
it in the task that only has to tell a held id from an unheld one would
be scaffolding ahead of the iteration that needs it, and the layout it
invented would be wrong"). What this story ships is a single-column
page at every width; the two-column shape — and its own reserved slot —
is now Story 8.5's to build, at the point it actually has something to
put in the second column.

## Out of scope

- Evidence cards (Story 8.2) — findings draw as claims only, exactly as
  the checklist already does.
- The chart region, the timeline's own keyboard model beyond basic tab
  order, and the band/confidence header treatment — later stories.
- A list at `/investigations` — declined at Gate 1.
- Persistence across a restart — Epic 12's.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
