# Task 7.7.1 — The LLM-import invariant, and the orchestrator-level timeout

**Status:** Complete — 2026-12-07. `pnpm invariants` holds **104**
(a new entry, `no-model-sdk-inside-the-investigation-seam`, both clauses
break-verified against clean committed targets); a hung
`calculate_rolling_correlation` read no longer sticks an investigation
`running` forever. An independent review found one real defect — a
self-contradictory reversal trigger in `docs/GAPS.md`, already satisfied
by the gap it named two paragraphs above itself — fixed before commit.
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** nothing (independent of 7.7.2/7.7.3)

## Objective

The epic's own exit criterion ends "No LLM is involved yet" — a claim this
product has never actually checked, only assumed. And one tool this epic
shipped (`calculate_rolling_correlation`) reads the database with no query
timeout anywhere in the backend, which `docs/GAPS.md`'s own hung-tool entry
already named as a reversal trigger that may have already fired. Both are
small, well-scoped, developer-level fixes with no product-judgement call
left open after Gate 1.

## What the user can see when this lands

Nothing visible under ordinary use. Under a genuinely stuck database read,
`Investigate` now degrades that one step with an honest sentence instead of
leaving the investigation `running` forever and the symbol permanently
un-investigable until a backend restart.

## Work

- **The LLM-import invariant (AC 3).** New `pnpm invariants` entry,
  mirroring `no-renderer-type-in-the-graph-model`'s corpus-walk shape
  (seeds + import-closure BFS, a missing-seed guard, a collapse anchor, and
  comment-blanking rather than removal so reported line numbers stay real) —
  **not its corpus**, which this epic's own `EPIC.md` amendment (2026-11-25,
  Task 7.4.1) already recorded cannot reach `apps/backend/src`. Two clauses,
  because an SDK import and a hand-rolled HTTP call are written by different
  authors:
  - **Import specifier**, across three corpus seeds: the six registered
    tools (anchor: `): AnalyticalTool<` in `apps/backend/src`, zero-match
    guarded) plus `get_related_securities` (anchor: its own stable
    `name: "get_related_securities"` string, since it is deliberately not an
    `AnalyticalTool`); the orchestration closure (seed
    `scripted-agent-provider.ts` + `routes/investigations.ts`, walked the
    same way the graph-model check walks `topology.ts` — **deliberately
    excluding `apps/backend/src/index.ts`**, which is where Epic 10's real
    provider will be constructed and is a legitimate site for a
    model-talking import); the shared domain model (seeds
    `packages/shared/src/investigation.ts` + `finding.ts`).
  - **Host literal**, same corpus: refuse `api.openai.com`,
    `api.anthropic.com`, `generativelanguage.googleapis.com`,
    `api.mistral.ai`, `*.openai.azure.com` — a raw `fetch`/`undici` call is
    the obvious way around an import ban.
  - Match on the specifier/host, never on a bare word (`model`, `prompt`,
    `llm` all appear constantly and innocently in this codebase's own
    vocabulary — domain model, graph model). Confirm first that this is
    currently vacuous (no SDK installed anywhere in the workspace — check
    `package.json`s and `pnpm-lock.yaml`) and say so in the check's own
    comment: zero offenders today, the anchors are the entire value of it.
  - **Two `pnpm break` entries**, one per clause, each appending beside a
    real import/call line rather than replacing it (`CLAUDE.md`'s
    2026-10-16 rule).
- **The orchestrator-level timeout.** A deadline around the one tool call
  this epic's own routine `AnalyticalTool.run` loop makes — scoped to
  `calculate_rolling_correlation`'s own database read, or at the
  orchestrator's per-step boundary generally (your call; the per-step
  boundary is more general and catches a future tool with the same gap) —
  that converts a hang into the existing `STEP_FAILED` event with an honest
  sentence, reusing `StepFailureReason`'s vocabulary rather than inventing a
  new reason unless the existing one (`"tool-threw"`) genuinely doesn't fit
  a timeout (it probably needs a second member — check whether
  `StepFailureReason`'s closed one-member vocabulary needs widening, and if
  so, treat that as this task's own small, structural decision rather than
  escalating it).
- **Reword `docs/GAPS.md`'s hung-tool entry's reversal trigger.** It currently
  reads "the first tool whose own read has no timeout of its own," which may
  already be true. State the real residual condition honestly (no general
  per-query timeout anywhere in the backend, accepted as a named standing
  risk per Gate 1) rather than leaving a trigger that cannot fire again.

## Done when

1. The new invariant has two clauses, each independently break-verified,
   and the check states plainly that it is currently vacuous and why that
   is still valuable.
2. `pnpm invariants` is green with the new entry counted (was 103).
3. A test proves a tool call that never resolves is eventually turned into
   a `STEP_FAILED` row with an honest sentence, rather than leaving the
   investigation `running` forever.
4. `docs/GAPS.md`'s hung-tool entry is corrected with a real, unfired
   reversal trigger.
5. `pnpm verify` green.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

---

## What was done — 2026-12-07

**The invariant** — `no-model-sdk-inside-the-investigation-seam`, in
`scripts/check-invariants.mjs`, mirrors `no-renderer-type-in-the-graph-
model`'s four-part shape (missing-seed guard, zero-match anchor guards,
a collapse anchor, comment-blanking rather than deletion) over a corpus
that check's own could never reach: this epic's actual backend
tool/orchestration layer. The corpus is **35 files**, measured rather
than assumed — 6 tool files from the `): AnalyticalTool<` anchor, 1 from
`get_related_securities`' own stable name string, and a 29-file import
closure from four seeds (`scripted-agent-provider.ts`,
`routes/investigations.ts`, `packages/shared/src/investigation.ts`,
`packages/shared/src/finding.ts`). `apps/backend/src/index.ts` is
confirmed unreachable from any of those seeds (dependency direction only
runs the other way) and is additionally excluded by name, with the
reasoning (Epic 10's real provider will be wired there) in the check's
own comment.

Two clauses — a forbidden import specifier, a forbidden model-provider
hostname literal — matching on the specifier/host string rather than any
bare word (`model`/`prompt`/`llm` all appear constantly and innocently
elsewhere in this codebase). **Confirmed vacuous before writing it**:
`grep -niE "openai|anthropic|langchain|llamaindex|mistral|cohere|groq|
ollama|huggingface|tiktoken"` over every workspace `package.json` and
`pnpm-lock.yaml` returned zero matches, both greps exiting 1. Two
`pnpm break` entries, one per clause, each appending beside a real
import/call line rather than replacing it. Both were run twice: once by
hand-planting each clause separately to confirm the failure message
names its own clause and line (`tool-security-snapshot.ts:30`,
`scripted-agent-provider.ts:273` — real file line numbers, confirmed by
the comment-blanking rather than deletion), and once as `pnpm break
<name>` against a clean, committed target after the implementing commit
landed (the host-literal break could not run against a dirty target
during development, since its own target file was mid-edit — this was
caught at review and the break was re-run for real after commit, both
confirmed `✓ broken → red → restored byte-identical`).

**The timeout** — `withDeadline`/`STEP_DEADLINE_MS`/`StepDeadlineExceeded`
in `scripted-agent-provider.ts`. Scoped at the orchestrator's per-step
boundary (general, not narrowed to the one tool that surfaced the gap),
reasoning: every tool call in this product passes through that one loop
already, and a deadline there is the same shape as the `try` it sits
inside, rather than a guarantee one tool's own file holds that the next
tool's author never learns about. `STEP_DEADLINE_MS = 30_000`, derived
rather than chosen: floored above **16.16 s** (Task 3.7.6's own measured
worst-case wait behind a queued `ACCESS EXCLUSIVE` migration lock on the
populated store) and ceilinged below **240,000 ms**
(`INGRESS_IDLE_TIMEOUT_MS`) — 1.86× the floor, an eighth of the ceiling,
roughly 937× Story 7.2's own measured p50 32.0 ms six-step run. A test
asserts the figure sits between both bounds.

`Promise.race` against a `setTimeout` cleared in a `finally` on every
exit path, so a healthy step leaves no dangling timer (confirmed: the
full test suite runs clean with zero `Unhandled` lines and no open-handle
warning). The abandoned promise's eventual settlement cannot surface as
an unhandled rejection, because `Promise.race` has already attached a
handler to it. The failure-reason split (`"tool-threw"` vs
`"tool-timed-out"`) is selected on `error instanceof StepDeadlineExceeded`
— a module-local, unexported class a tool cannot forge — never a string
match. `StepFailureReason` widened from one member to two (`["tool-
threw", "tool-timed-out"] as const`), with the reasoning in its own
docblock: a thrown tool answered, with an error, and its work is over; a
timed-out one answered nothing and its own promise is still pending when
the word is written — collapsing the two would have this product claim a
tool raised something it did not, in the one field that exists to stop a
failure being described loosely. Zero downstream cost: the browser types
the field `string` and reads it nowhere, composing its sentence from
`description` instead.

**The test.** A fake tool whose `run` returns `new Promise(() => {})` —
genuinely never-settling, no artificial delay anywhere in production
code — with `stepDeadlineMs: 5` injected for the test. **Proved red the
intended way**: with the `withDeadline(` call reverted to a bare
`await tool.run(...)`, the test does not fail on a wrong value, it hangs
to vitest's own timeout (`2 failed`, `Test timed out in 5000ms`) —
confirmed independently at review by making the exact edit, running the
file alone, and restoring it with a byte-for-byte comparison afterward.

**A real gap found and recorded, not fixed.** `producer.propose` (the
workspace-command path reaching `RelationshipsCache`'s own database read)
is awaited **outside** the per-step deadline, inside its own narrow
`try`/`catch` that only `warn`s and `continue`s — a hang there still pins
an investigation in the old shape, after the step's own outcome has
already been emitted. Left unfixed deliberately: Gate 1 asked for the
per-step slice, and this path never reaches `STEP_FAILED` at all, so
covering it needs its own test rather than a shared vocabulary word.
Named in `docs/GAPS.md` rather than silently left for the next person to
rediscover.

**One real defect found by independent review, fixed before commit.**
The first draft of `docs/GAPS.md`'s corrected reversal trigger —
"the first `await` in an investigation's own run that is NOT covered by
the orchestrator's per-step deadline" — was already satisfied on the day
it was written, by the exact `producer.propose` gap named two paragraphs
above it in the same entry: the identical flaw ("a trigger whose
condition has already happened will never fire") this task existed to
repair, reproduced inside the repair. Corrected by scoping the trigger to
a step's own outcome (`TOOL_CALL_COMPLETED`/`STEP_COMPLETED`/
`STEP_FAILED`), which today has no exception, and by naming the producer
path as its own separately-owned, already-known residue rather than an
unfired trigger.

### Gates

`pnpm verify` — green, exit 0, both before and after the fix-up:
`104 invariants hold.`; shared 822, backend 1597, frontend 2270, scripts
21, process 63 tests, all passed; zero `Unhandled` lines in the whole log.
`pnpm links` — 695 documents, 2099 cross-file links, 39 anchor links,
0 broken. Both `pnpm break` entries confirmed against clean, committed
targets after the implementing commit: `✓ broken → red → restored
byte-identical`, each naming its own clause's real line.
`pnpm test:database` and `pnpm e2e` not run — nothing in this change
touches the data layer, a route's schema, or any browser-visible surface
(the only wire-visible change, a new `STEP_FAILED.reason` word, is read
by no existing browser spec, confirmed by grep).

## For a stakeholder — a status report, 2026-12-07

This closed two small, independent gaps in Epic 7's own investigation
engine, ahead of the epic's close. First: the epic's own exit criterion
says "no LLM is involved yet," and nothing had ever actually checked
that — now a mechanical guard does, currently passing because there is
nothing to catch, which is the honest, expected state until a real model
provider is wired in by a later epic. Second: one analytical tool reads
the database with no timeout anywhere in the backend, which meant a
genuinely stuck database read would have left an investigation "running"
forever and made that one security permanently un-investigable until a
backend restart — fixed with a 30-second deadline derived from two real
measurements taken elsewhere in this repository, converting a stuck read
into the same honest "this step failed" sentence the product already
shows for other failures. An independent review caught one real
documentation defect (a correction that quietly undid itself) before
anything was committed. One smaller, related gap was found and
deliberately left open rather than fixed, with its own owner named,
because fixing it would have meant a new product decision this task
wasn't scoped to make.
