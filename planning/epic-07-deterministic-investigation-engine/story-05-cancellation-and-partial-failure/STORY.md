# Story 7.5 — Cancellation & Partial Failure

**Status:** Complete — 2026-12-01, accepted by the Product Owner at
Gate 2. All four tasks: 7.5.1 (PR #722), 7.5.2 (PR #723), 7.5.3
(PR #724), 7.5.4 (PR #725).
**Epic:** [Epic 7 — Deterministic Investigation Engine](../EPIC.md)
**Depends on:** 7.2
**Epic scope covered:** Cancellation; partial failure handling; the
`cancelled` and `failed` lifecycle states made reachable; `INVESTIGATION_FAILED`.

## Description

**Two of `Investigation.status`'s five states have existed as types since
Story 7.1 and have never been reachable — this story is what makes them
real.** `cancel()` has sat on the `AgentProvider` interface since 7.1 as a
stub; this story gives it a body. A tool throwing has, until now, been an
unhandled error; this story is what makes it a first-class, informative
outcome instead.

**Partial failure follows a pattern this product has already proven,
rather than inventing a new one.** `PRODUCT_SPEC.md` §36's own examples —
"Filing search unavailable. Market-data investigation continues,"
"Peer comparison failed. Retry?" — are the literal shape this story
ships, and `CLAUDE.md`'s own standing rule for degradation ("leave the
rest of the workspace and any already-gathered evidence intact and
clearly labelled," never collapse to a global error screen) is exactly
the discipline Story 3.10 already proved out for the live market feed.
**One tool failing does not fail the investigation** — the remaining
steps still run, each independently, and the checklist shows the failed
step's own honest sentence beside the others' real answers.

**Cancellation is a reader's action, not a timeout.** A `Stop` control
beside the running checklist calls `AgentProvider.cancel()`; steps already
complete keep their findings exactly as drawn, the running step stops
where it is (never rolled back, never hidden), and queued steps never
start. `PRODUCT_SPEC.md` §34 names "stop an investigation" as a standing
human-in-the-loop control this epic can claim without needing a model —
unlike "ask a follow-up" or "reject a finding," which need a question to
answer back to and are explicitly later epics' by name, stopping needs
nothing but the orchestrator this epic already owns.

~~**A retry is offered where `PRODUCT_SPEC.md` §36 names one explicitly**
("Peer comparison failed. Retry?") and nowhere else — this story does not
invent a general retry affordance, only the one the spec's own example
states, scoped to re-running the single failed step rather than the whole
investigation.~~ — **struck at Gate 1, 2026-11-30: see "Resolved at Gate
1" below.** Retry is out of scope for this story.

## What the user can see when this story lands

A `Stop` control that actually stops a running investigation, leaving
whatever has already completed exactly as it was. A tool that fails shows
an honest sentence in its own row — `Peer comparison failed.` — while
every other step keeps running and completing normally.

## Acceptance criteria

**Four of these were corrected or struck at Gate 1 on 2026-11-30, after
five parallel shaping passes found a self-contradiction (AC 2), an
unbuildable example (AC 4), a structural blocker (AC 5), and a load-bearing
measurement (AC 1/7/8's actual observability). See "Resolved at Gate 1"
for the argument behind each change.**

1. `AgentProvider.cancel()` stops the orchestrator before its next
   queued step starts; a step already running is allowed to finish or
   fail on its own rather than being interrupted mid-call.
2. ~~`Investigation.status` transitions to `cancelled` on a successful
   stop, and to `failed` only when every step has either completed or
   failed (never on one failed step alone, per the next criterion).~~ —
   **corrected at Gate 1**: `Investigation.status` transitions to
   `cancelled` on a successful stop. A run with one or more failed steps
   — up to and including every step — still transitions to `completed`,
   never `failed`; see AC 4 for what `failed` means instead.
3. A single tool throwing marks that step `failed` with an honest,
   specific sentence; every other step continues independently and the
   investigation as a whole completes normally regardless of how many
   steps fail, up to and including all of them.
4. ~~`INVESTIGATION_FAILED` is emitted only when the investigation
   genuinely cannot produce a usable result (e.g. the security itself
   cannot be found) — not merely because one of several tools failed.~~ —
   **corrected at Gate 1**: `INVESTIGATION_FAILED` is given **no producer
   from a tool's own throw, and no synthetic business-rule trigger**, by
   this story. An untracked or not-found subject is unchanged from
   today's shipped behaviour — every tool already answers it as an honest,
   first-class `refused` outcome (`tool-universe.ts`), so the investigation
   runs all six steps and completes normally. `INVESTIGATION_FAILED`
   remains reserved for a genuine orchestrator-level failure (not a
   thrown tool, which is AC 3's case) — Task 7.5.1's own review found this
   needs a real, narrow safety net to keep Task 7.2.1's original
   never-stuck guarantee, rather than zero producer at all; see that
   task's own record.
5. ~~A failed step's sentence offers `Retry?` only where
   `PRODUCT_SPEC.md` §36 names that exact pattern; retrying re-runs only
   that one step, not the whole investigation, and does not duplicate
   already-gathered findings from the steps that succeeded.~~ — **struck
   at Gate 1**: moved to "Out of scope."
6. Already-rendered findings and the graph highlight (Story 7.4) survive
   a cancellation or a partial failure untouched — nothing already drawn
   disappears or is marked invalid.
7. The `Stop` control is reachable by keyboard; once the investigation is
   no longer running, the control returns to its `Investigate` role
   (reusing the single existing tab stop) rather than disappearing or
   sitting inert with nothing to act on.
8. A cancelled or partially-failed investigation's final state is
   rendered with no ambiguity about which steps succeeded, which failed,
   and which never ran — distinguishable from each other at a glance.
   **This is a person's own look (`pnpm probe`, greyscale included),
   verified by nothing below it — the same class of claim as Story 7.2's
   AC 2, which shipped honestly open for the identical reason.**

## Out of scope

**Retry of a single failed step (`Peer comparison failed. Retry?`),
struck from this story at Gate 1, 2026-11-30.** Four independent shaping
passes found the same structural blocker: `streamEvents` ends the SSE
response at the first terminal event, and a six-step run completes at a
measured p50 of 32.0 ms (Story 7.2) — so a retry reachable only while the
investigation is still "running" would be a control no reader could ever
press, and a retry reachable after the terminal event needs the stream's
own stop condition to change (from "ends at the first terminal event" to
something that survives a later one) and `seq` to move from a closure
local inside one `runInvestigation` call to something the store itself
owns. Both are real wire/stream architecture changes, bigger than "rerun
one tool," and are deferred to a dedicated future story rather than built
under this one's time pressure. `docs/GAPS.md` carries the finding with
an owner.

**The zero-peers taxonomy gap Story 7.4 handed this story** (`QQQ`,
`DIA`, `IWM` get no sentence anywhere a workspace-command producer has
nothing to highlight, wire-indistinguishable from a producer whose read
threw) — **deferred again at Gate 1**, re-owned to "the first surface
that is supposed to tell a reader why no highlight was placed" (Epic 8's
evidence workspace is the likely home), rather than becoming this
story's third new wire shape alongside `STEP_FAILED` and
`INVESTIGATION_CANCELLED`. `docs/GAPS.md`'s existing entry is updated
with the new owner.

Retrying a cancelled investigation as a whole (re-pressing `Investigate`
starts a new one; this story does not special-case resuming an old one —
Epic 12's branching is the real mechanism for that). A reader asking why
a tool failed beyond the sentence shown (Epic 8's evidence/debugging
surface, if any). A deliberate testability seam (an artificial per-step
delay) to make `Stop` observable against the real pipeline — see
"Resolved at Gate 1," AC 1/7's own observability question.

## Resolved at Gate 1 — 2026-11-30

Five parallel shaping passes (business-analyst, technical-analyst,
technical-architect, ux-architect, tester), followed by four
Product-Owner decisions, batched and answered together.

**The untracked-subject question (AC 2/AC 4).** Two shaping passes
proposed giving `INVESTIGATION_FAILED` a real, narrow trigger — either a
404 at `POST /investigations` before an investigation is ever created
(business-analyst), or a single precondition check inside the
orchestrator before step one (technical-architect) — both to stop an
untracked symbol from silently having no honest `failed` outcome
anywhere. **Decided: neither.** Today's behaviour (six honest per-tool
refusals, investigation `completed`) is unchanged, and
`INVESTIGATION_FAILED` ships this story with no normal producer at all —
stated plainly rather than discovered later, the same shape as Story
7.2's AC 7 shipping as a five-of-six-step figure because the sixth step
had never completed anywhere.

**Retry (AC 5), struck** — see "Out of scope" above for the full
argument. All four shaping passes that reached this question converged
on the same blocker independently.

**`Stop`'s observability (AC 1/7).** The tester measured that this
epic's own six-step pipeline completes at p50 32.0 ms (Story 7.2's
figure) — faster than any human press, and faster than an unaided
browser test, could ever reach a running investigation. **Decided: ship
real cancellation anyway, verified at the unit level with a controllable
fake tool, and record the observability gap rather than build a
production-only delay to manufacture a window for it.** The architecture
is correct and the payoff is real once Epic 10's model-driven runs take
longer than a frame; nothing in this product's history (Story 7.2's
unmeasured sixth step, Story 7.4's CI-only-ever-`unscored` nodes) treats
"nobody has observed this working yet" as a reason not to ship the
correct mechanism.

**Amended 2026-11-30 by Task 7.5.2: the prediction above is now a
measurement.** Against a real local store, `POST /investigations`
answered at 24.9 ms and the cancel for that id at 28.3 ms, with all six
steps already started by then; over 5 consecutive symbols, 5 of 5
answered `202 · running` and 5 of 5 still reached
`INVESTIGATION_COMPLETED` with no `INVESTIGATION_CANCELLED` anywhere —
`calculate_rolling_correlation` is the only step reading `market_bars`,
so steps 1–5 finish inside the `POST`'s own round trip and a cancel
always lands during step 6. `docs/GAPS.md` carries the figures with
Epic 10 as owner.

**The zero-peers taxonomy hand-off, deferred again** — see "Out of
scope" above.

## A constraint Task 7.3.1 fixed for this story, 2026-11-23

**The wire-level half of "what a reader is told about a failed run" is
already done; what remains is yours.** Task 7.3.1 found and fixed a real,
pre-existing bug: `INVESTIGATION_FAILED` had carried a backend wire case
since Task 7.2.1 (2026-11-18) with no matching frontend decoder case, so
a thrown tool was silently dropped and a failed run drew the
**dropped-connection** sentence instead of the truth. The decoder case
and a reducer arm marking the run `terminal` are now shipped — **but
deliberately with no new reader-facing sentence**, because that
degradation UI is this story's own stated scope, not a byproduct fix.
When you build the honest sentence a failed run should show, the event
is already reaching the frontend correctly; you are writing the
rendering, not the wire.
