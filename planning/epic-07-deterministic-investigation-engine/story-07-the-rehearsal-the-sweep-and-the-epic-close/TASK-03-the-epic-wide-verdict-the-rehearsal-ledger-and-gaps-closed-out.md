# Task 7.7.3 — The epic-wide verdict, the rehearsal ledger, and `docs/GAPS.md` closed out

**Status:** Complete — 2026-12-07. All 57 verdict rows compiled into this story's own `STORY.md` (53 Met, 2 N/A by design, 1 Met in part, 1 Not Met — 7.3 AC 5b, Epic 8's); five contested criteria resolved rather than flagged, one of them by finding the expected disagreement does not exist; Epic 7 registered in `REHEARSAL_LEDGER_EPICS` with a floor of 4 and the fourth row written, unwatched; the `topology.ts` NUL byte repaired, a SECOND file with the same defect found, and both mechanised as `a-source-file-stays-greppable`; Story 7.4 AC 6's record stage closed by `a-workspace-command-is-recorded-only-through-the-event-log`. `pnpm invariants` 104 → 106.
**Story:** [7.7 The Rehearsal, the Sweep, & Epic 7's Close](STORY.md)
**Depends on:** nothing (independent of 7.7.1/7.7.2, though citing 7.7.2's
corrections where relevant)

## Objective

Only one of this epic's six stories (7.6) published a real per-AC verdict
table; the rest are narrative, split across task files and PR bodies, and
two claimed Gate 2 reports don't exist as artefacts in the repository at
all. This task compiles the evidence into one table, resolves the handful
of criteria that genuinely need a fresh verdict rather than a citation,
registers this epic in the mechanical gate that would otherwise never know
it exists, and closes out this epic's own share of `docs/GAPS.md`.

## What the user can see when this lands

Nothing — the record.

## Work

- **The epic-wide verdict table (AC 1)**, against the corrected **56
  criteria / 57 verdict rows** (Gate 1's own correction), citing each
  story's own closing evidence rather than re-measuring it — Epic 6's own
  Task 6.9.3 format (`AC | Verdict | Instrument | Kind | Store`). Five
  criteria need a fresh verdict rather than a citation, because the
  existing records disagree with each other or with the shipped code:
  - **7.1 AC 6**: the task record says the `Investigate` control ships as
    a row at the top of the region's own body; `CLAUDE.md`'s Current State
    says it was "fixed by moving the control into `Panel`'s `meta` slot."
    Read the actual component, verdict the AC, and correct whichever of
    the two live claims is wrong.
  - **7.1 AC 10**: the browser-level half (a dead stream renders "Connection
    lost") is clearly evidenced; the AC's own explicit process-level half
    ("asserted at the process level, a spawned-child restart") has no
    citation anywhere — `pnpm test:process`'s three new tests in Task
    7.1.3 cover the SSE route's shutdown, not this sentence specifically.
    Find the real test or state honestly that it needs a fresh one.
  - **7.2 AC 2**: Story 7.2's own `STORY.md` says a reader "meets no
    visible difference" between `ok`/`refused`/`inapplicable`; Task
    7.3.4's sweep marked the corresponding `docs/GAPS.md` entry
    discharged. What actually ships: identical glyph across all three,
    distinct sentence/mark presence. Verdict as **Met with a named
    limitation** (distinct in text, identical in silhouette, condition
    owned by Epic 8's evidence panel) — defensible on the AC's own words
    and the more honest of the three readings considered at shaping.
  - **7.4 AC 5**: the AC as corrected says "no `set_graph_encoding` tool is
    built"; that same story's own Gate 1 record, ~100 lines below, says it
    "ships as a narrow wrapper around this story's one highlight." Phase 3
    confirmed no such tool exists in the codebase. Verdict the AC and give
    the Gate 1 bullet a dated strike rather than leaving both readings
    standing in one file.
  - **7.4 AC 6**: three of four pipeline stages (validate → permission
    → execute) are invariant-held; the fourth (record) is real and tested
    but has no `pnpm invariants` entry of its own. It's a one-grep claim
    (every `WORKSPACE_COMMAND` outcome reaches a reader only through
    `store.appendEvent`) — write it, with a break, under this story's own
    AC 6 rather than leaving it open by name.
  - Separately confirm **7.3 AC 5b** stays verdicted **Not Met**, owned by
    Epic 8, and say so plainly in the compiled table rather than let
    "twelve of thirteen" round up to all-met.
- **Register Epic 7 in `REHEARSAL_LEDGER_EPICS`** (`scripts/check-invariants.mjs`).
  The row floor must be chosen consciously: **4**, once the new row from
  the bullet below is added (3 existing + 1 new) — not a number carried
  over from reading the file before the new row exists. Follow Epic 6's
  own precedent for a floor raised in the same change that adds the row
  it's counting.
- **Write the fourth rehearsal row** (Gate 1's decision), for Stories
  7.1–7.3's own `Investigate` pipeline against the deployed backend —
  draft already produced at shaping, matching rows 7.4/7.5/7.6's own
  density: what no machine has ever produced (six steps completing
  anywhere), what a sitting would check (whether a ~32ms completion reads
  as a workflow executing or an instant answer wearing a progress UI;
  which steps actually answer against a store with real bars and a live
  trailing window; the correlation tool's two database reads timed inside
  a request a reader is watching, never timed on the deploy tier; whether
  a refused step reads as distinguishable from an answered one to someone
  who hasn't read the story). Leave it unwatched — whether it gets taken
  or waived is Task 7.7.4's Gate 2 question, not this task's to answer.
  **Do not mark Epic 7's close complete in this task** — registering the
  ledger with an unwatched row below its own floor is expected to print a
  waiver-shaped warning or refuse until Task 7.7.4 either takes the
  sitting or waives it explicitly; confirm which, and record the real
  `pnpm invariants` output rather than assuming.
- **`docs/GAPS.md` closed out (AC 6).** ~25 entries belong to this epic's
  own stories; confirm the count. One is already discharged in-epic
  (7.3.4/7.3.5's inapplicability sentence). Mechanise the strong candidate
  found at shaping: the literal NUL byte in `packages/shared/src/topology.ts`
  (and check `return-correlation-selection.ts` for the same byte), which
  makes every plain `grep` over this product's own graph model silently
  find nothing — a `readFileSync(path, "utf8")` scan (never a shell `grep`,
  which **is** the bug) proving the byte's absence, with its own `pnpm
break`. Leave the store-shaped, screen-reader, and reader-judgement
  entries as prose with owners — they are correctly not mechanisable.

## Done when

1. All 56/57 criteria carry a stated verdict with evidence in one table,
   the five contested ones resolved rather than cited ambiguously.
2. Epic 7 is registered in `REHEARSAL_LEDGER_EPICS` with a consciously
   chosen row floor, and the real `pnpm invariants` output after
   registering it is recorded, not assumed.
3. The fourth rehearsal row exists in `LIVE-REHEARSAL.md`, unwatched, with
   the sitting/waiver decision explicitly deferred to Task 7.7.4.
4. The `topology.ts` NUL-byte check is mechanised with its own break.
5. `pnpm verify` and `pnpm invariants` green (or honestly red on the
   rehearsal gate, with the reason stated, if registering the ledger
   surfaces it before Task 7.7.4 resolves the sitting/waiver question).

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

---

## What was done — 2026-12-07

### 1. The epic-wide AC verdict table (AC 1)

Written into this story's own `STORY.md` (`## The epic-wide AC verdict — 56
criteria, 57 rows, Stories 7.1–7.6`), in Epic 6's own Task 6.9.3 format
(`AC | Verdict | Instrument | Kind | Store`), so Task 7.7.4's Gate 2 report
can cite it from the file it will be written in. **57 of 57 rows
verdicted**: 53 Met, two Not applicable by correct design (7.5 AC 5 and 7.6
AC 4, both struck at their own Gate 1), one Met in part and honestly open
(7.2 AC 7, a five-step figure where six were asked for), and **one Not Met
— Story 7.3's AC 5b, owned by Epic 8**, stated plainly rather than rounded
into "twelve of thirteen basically all met."

Story 7.6's rows are **cited verbatim** from its own Gate 2 report, the only
per-AC table any story in this epic published. The other five stories'
rows are compiled from their narrative closing sections and task files;
Stories 7.4's and 7.5's claimed Gate 2 reports exist as PR bodies rather
than as artefacts here, which is the gap this task's own Objective named.

**The five fresh verdicts, and one of them found the task spec's premise
false.**

- **7.1 AC 6 — Met, and no correction was needed.** The task spec expected
  Task 7.1.4's record and `CLAUDE.md`'s Current State to disagree about
  where the `Investigate` control lives. They do not. The shipped component
  is `<Region meta={<Button …>}>` in `SecurityExplorer.tsx` — `Panel`'s
  `meta` slot, which **is** the region's own header — and Task 7.1.4's own
  status line has read "in `Panel`'s own `meta` slot — reversed from the
  body-row fallback this file first shipped with" since the day it closed.
  Grepped the whole tree for the body-row reading: four hits, all of them
  describing it as the **rejected** alternative with its measured cost (6 px
  against 40 px; 601 px against 637 px at 390, where 605 px is available).
  Nothing was amended, because nothing was wrong.
- **7.1 AC 10 — the process-level half genuinely did not exist, a new test
  now covers it, and the first version of that test was VACUOUS.** Task
  7.1.3's three tests cover the SSE route's shutdown **ordering** (the
  stream closer running ahead of the HTTP drain), which is a different
  claim. Added one sibling test in
  `apps/backend/src/index.process.test.ts`.

  **What the first version actually asserted.** It attached with
  `?from=999` — past every seq a run ever emits — to an investigation that
  had **already completed**, so the stream had nothing historical to replay
  and nothing live left to send; `frames` ended up the **empty string**, and
  `expect("").not.toContain("event: INVESTIGATION_COMPLETED")` passed
  trivially. It would have passed identically had the attach failed
  outright, or had the route not existed at all. Found by this task's own
  independent review before the branch was committed, and repaired the same
  day — `CLAUDE.md`'s own _a grep that matches nothing looks exactly like a
  grep that passes_ arriving on an assertion.

  **What the shipped test establishes, stated without overclaiming.** That
  a backend process which **dies mid-investigation** leaves an SSE stream
  that carried that run's own real events and on which **no terminal event
  was ever sent** — the exact and only condition
  `CONNECTION_LOST_SENTENCE` (`use-investigation.ts`) is rendered on — and
  that the investigation's id **404s** after a restart on the same port,
  which is what makes the sentence's second clause (_investigation state
  unknown_) literally true rather than a hedge, given Story 7.1's AC 9
  in-memory-only store. It does **not** establish anything about a graceful
  deploy (that is the shutdown-ordering test beside it), and it does not
  observe a reader's rendering — the browser half stays jsdom.

  **Two changes make it falsifiable.** `?from=0`, so the run's own events
  are replayed and the absence is an absence _within_ real content; and the
  run is genuinely mid-flight when the process dies. **Racing it is
  hopeless, measured rather than assumed**: with no database the whole
  six-step pipeline completes in **under 4.5 ms**, inside the `POST
/investigations` round trip itself — all 30 events, terminal included,
  were already buffered before the attach's own 1.6 ms fetch returned, on 5
  of 5 symbols tried. So the pipeline is **held open** instead, by the one
  mechanism needing no test-only code in the shipping application: a
  database that **accepts and never answers**, a loopback listener rather
  than an unroutable address (`192.0.2.1` would make the test a claim about
  whether somebody's router answers ICMP). That is the same shape
  `database.ts`'s own comment above `CONNECT_TIMEOUT_MS` records as the
  measurement that bought that setting. Measured on this branch: the run
  emits **17 events in its first 14 ms**, stalls **5 s** on the first step
  that reads the store, stalls a second time, and reaches
  `INVESTIGATION_COMPLETED` at **~10 s**. The kill lands ~20 ms in — two
  orders of magnitude of slack against a 5 s window — and that margin is
  **asserted** (`Date.now() - startedAt < CONNECT_TIMEOUT_MS / 2`) rather
  than assumed, so a machine slow enough to break the premise fails naming
  the premise.

  **`SIGKILL` rather than `SIGTERM`**, for two reasons: a process that
  _died_ is what the sentence describes, and with a stalled pool
  `closeDatabasePool` waits out the pending connect, so a graceful shutdown
  here would be a measurement of `SHUTDOWN_TIMEOUT_MS` (measured: exit 0 at
  **4,706 ms** into a 5,000 ms ceiling — a flake waiting to happen) rather
  than of anything AC 10 asks about. The body is read **before** the kill,
  because a reset socket can discard data the kernel has already received,
  which is how the empty-string reading becomes reachable again.

  **Negative-proved in both directions, with the transcripts read rather
  than the verdict line.** Remove the kill: `expected 'id: 1\nevent:
INVESTIGATION_STARTED\n…' not to contain 'event: INVESTIGATION_COMPLETED'`,
  at 10,385 ms. Restore `?from=999`: `expected 'id: 18\nevent:
STEP_STARTED\ndata: {"…' to contain 'event: INVESTIGATION_STARTED'` — the
  stream skipped the run's own start and the positive assertion refuses it.
  Both are assertion failures with the rest of the file still collecting,
  which is the only red that proves a check works. The restart half's own
  negative check is unchanged: with the 404 assertion inverted to 200 the
  run fails with `expected 404 to be 200`. `pnpm test:process` is
  **64 passed (64)**, 3 files, 19.62 s.

- **7.2 AC 2 — Met with a named limitation.** Confirmed at the code level:
  `STEP_GLYPH_STATE` is a total map over `ChecklistStepStatus`
  (`queued`/`running`/`completed`/`failed`), never over a tool's outcome
  kind, so `ok`, `refused` and `inapplicable` all draw `completed`'s own
  check — distinct in **text** (a `refused` row's claim carries
  `UNKNOWN`; since Task 7.3.5 an `inapplicable` row draws its own explicit
  sentence with no confidence mark), identical in **silhouette**. Condition
  and owner cited from Task 7.7.2's sweep: Epic 8's evidence panel.
- **7.4 AC 5 — Met, and the contradicting Gate 1 bullet is struck.** Grepped
  `apps`, `packages`, `e2e` and `scripts`: `set_graph_encoding` occurs in
  exactly **two comments** (`packages/shared/src/workspace-command.ts` and
  its own test) and in no declaration, registry or call site, corroborating
  Task 7.7.2. The Gate 1 bullet in Story 7.4's own `STORY.md` ("ships as a
  narrow wrapper around this story's one highlight") now carries a dated
  strike-through with the reasoning below it left standing, rather than a
  rewrite, so a reader can see the file held two readings of one decision
  for twelve days. **Residual, reported not changed**: those two source
  comments still repeat the "narrow wrapper" phrasing.
- **7.4 AC 6 — the fourth pipeline stage is now invariant-held.** See §3.

### 2. Epic 7 registered in the rehearsal ledger, and the fourth row written

**The row first.** `LIVE-REHEARSAL.md` gained a row labelled **7.1**,
covering Stories 7.1–7.3's `Investigate` pipeline against the **deployed**
backend — this epic's own exit-criterion surface, which had no row at all
while the three stories that decorate it (7.4, 7.5, 7.6) each had one. It
is labelled `7.1` rather than `7.1–7.3` deliberately: the gate's own row
pattern is `/^\|\s*7\.\d+\s*\|/`, and a cell reading `7.1–7.3` would not
match it, so the row would exist and the floor would refuse. It states what
no machine has ever produced (**all six steps completing anywhere** — the
correlation tool is the only step reading `market_bars` and no machine any
of 7.1–7.3 was built on had a database, so Story 7.1's **8.6 ms**/**52.8 ms**
and Story 7.2's **32.0 ms** are all five-of-six loopback readings) and four
things only a sitting returns: whether a ~32 ms completion reads as a
workflow executing or an instant answer wearing a progress UI; which steps
actually answer against a store with real bars and a live trailing window;
the correlation tool's two database reads timed inside a request a reader
is watching, never timed on the deploy tier; and whether a refused step
reads as distinguishable from an answered one to somebody who has not read
the story.

**Left unwatched, deliberately.** No sitting taken and no waiver written —
whether this row is cleared or waived is Task 7.7.4's Gate 2 question, and
the row says so on its own face.

**Then the registration**, in the same change, following Epic 6's own
precedent for a floor raised beside the row it counts:
`REHEARSAL_LEDGER_EPICS` gained `epic: "7"`, `rowPattern: /^\|\s*7\.\d+\s*\|/u`,
**`rowFloor: 4`** (3 existing + the new one, counted off the file after
writing it rather than before), and this story's own `STORY.md` as the close
path. The entry's comment records that this is the **first** such entry
added before an epic's close rather than by it, which is what Story 7.7's
own Description asks for.

**The real output, recorded rather than assumed.** The task spec warned this
might print a waiver-shaped warning or refuse. It does neither:

```
$ node scripts/check-invariants.mjs
    ⚠ Epic 4's rehearsal row 4.7 is WAIVED 2026-10-13 — a dated, owned waiver rather than a watch.
    ⚠ Epic 6's rehearsal row 6.7 is WAIVED 2026-11-13 — a dated, owned waiver rather than a watch.
106 invariants hold.
```

**Why, and it is the gate behaving correctly rather than a hole.** The
unwatched-row refusal engages only once the close story's own `**Status:**`
line reads `complete` or `closed`; this story's reads `Not started`, so the
check counts the four rows against the floor, finds no waiver to report for
Epic 7, and passes. The moment Task 7.7.4 marks this story complete with
row 7.1 still unwatched and unwaived, the gate refuses the close — which is
exactly the mechanism this registration exists to install, and it is now
Task 7.7.4's to satisfy either way. Epic 6's own close recorded the
identical two-condition shape (and is why its break arm belongs to the task
that sets the status, not to this one).

### 3. `docs/GAPS.md` closed out, and two new mechanical checks

**The count.** `docs/GAPS.md` holds **160** `##` entries. **34** reference
`Story 7.`, `Task 7.` or `Epic 7` by name; **29** of them are entries this
epic's own stories created (a contiguous run from _Story 7.1's two <500 ms
figures are loopback-only_ to _The region's zero-state sentence is honest
about THIS PROCESS_), against the task spec's estimate of ~25. The other
five are earlier epics' entries that an Epic-7 task amended. Confirmed the
already-discharged one rather than re-discharging it: _No reader has ever
seen a step's own outcome_ carries Task 7.3.5's own discharge paragraph in
place (`TOOL_INAPPLICABILITY_CLAIMS`, `Sector comparison — it is the sector
benchmark itself`, zero confidence mark).

**The NUL byte: confirmed, repaired, and mechanised — and the repair found a
second file the entry did not know about.** Read both files' raw bytes with
a Node script rather than a shell tool:
`packages/shared/src/topology.ts` carried **one** raw NUL at offset 26,478,
inside Story 6.5's own correlation-pair key (`` `${from}<NUL>${to}` ``) —
a deliberate uniqueness-key separator written as a raw byte rather than as
`\0`. Reproduced the consequence: `grep -n buildTopologyGraph
packages/shared/src/topology.ts` returned **nothing** and exited 1 where
`grep -ac` returned **7**, and `grep -rln SECTORS packages/shared/src` did
not list the file at all.

The entry named `return-correlation-selection.ts` as the sibling to check.
**That file does not exist** (the real sibling, `return-correlation.ts`, is
clean). A walk over every `.ts`/`.tsx`/`.css`/`.mjs`/`.json`/`.sql`/`.md`
file under the three source trees, `e2e/`, `scripts/`, `docs/` and
`planning/` found the real second offender:
**`e2e/specs/overview-degraded-grid.spec.ts`**, whose collision key used raw
NUL, SOH and STX — so the **kept** degraded-grid spec was equally
unsearchable and nobody had noticed.

Both repaired to escape sequences (`\0`, `\u0001`, `\u0002`), producing
byte-identical runtime strings; `grep -c` now returns 7 on `topology.ts`.
`pnpm e2e overview-degraded-grid.spec.ts`: **4 passed (1.9m)**. The
`docs/GAPS.md` entry is struck through as **DISCHARGED AND MECHANISED
2026-12-07**, with the original text left standing beneath it.

**Two new `pnpm invariants` entries, each with a break.** `pnpm invariants`
moves **104 → 106**.

- **`a-source-file-stays-greppable`** — no file under the three shipped
  source trees, `e2e/` or `scripts/` carries a raw C0 control byte (`\t`,
  `\n` and `\r` excepted). A `readFileSync(path, "utf8")` walk, **never a
  shell `grep`**, because a `grep` is exactly what the defect makes lie;
  817 files read, with a collapse anchor refusing a corpus under 200. The
  claim is the whole control-byte class rather than NUL alone, because SOH
  and STX were sitting beside it in the second file. Break:
  `a-source-file-stops-being-greppable`, which plants the byte back into the
  pair key it was originally written in. **Verified by hand rather than
  through `pnpm break`**, because the harness refuses on a dirty target and
  `topology.ts` carries this task's own uncommitted repair: planted, run,
  red for the right reason (an assertion failure naming
  `a-source-file-stays-greppable` and the line, with the other 105 checks
  still collecting — `1 raw C0 control byte(s) in source files (817 file(s)
read): packages/shared/src/topology.ts:547  U+0000`), restored and
  re-checksummed **byte-identical** (`352d90e5…fec10cf` either side).
  Re-verified after the check's own regex was rewritten as a code-point test
  (ESLint's `no-control-regex` makes the regex literal unwritable — a small
  confirmation that the escape is the right spelling everywhere).
- **`a-workspace-command-is-recorded-only-through-the-event-log`** — Story
  7.4's AC 6, closed. Two conjuncts: the literal `type: "WORKSPACE_COMMAND"`
  appears in exactly one shipped file under `apps/backend/src`, **and** every
  occurrence in it sits inside a `store.appendEvent(` call. The second is
  the load-bearing one — a one-file clause alone is green on a second
  channel written inside the same module, which is what a next author fixing
  a dropped frame reaches for first. Break:
  `a-workspace-command-told-to-a-reader-off-the-log`, run through the
  harness: `✓ apps/backend/src/scripted-agent-provider.ts broken → red →
restored byte-identical. matched:
a-workspace-command-is-recorded-only-through-the-event-log`. AC 6's own
  text in Story 7.4's `STORY.md` is amended with a dated note.

**Nothing else was found mechanisable.** The remaining Epic-7 entries are
store-shaped (CI has zero bars and no provider, so four of six tools answer
their refusal arm there for ever), screen-reader-shaped (three of this
epic's own entries are in that standing section), or reader-judgement
(whether a 32 ms run reads as a workflow; whether `Showing 5 of 9` reads as
a cap or a truncation) — correctly prose with owners, as the task spec said.

### Gates

- **`pnpm verify` — green, exit 0.** `106 invariants hold.`;
  `packages/shared` 822 tests / 39 files, `apps/backend` 1,597 / 85,
  `apps/frontend` 2,270 / 116, `test:scripts` 21, `test:process` 64 / 3.
  **No `Unhandled Errors` block anywhere in the run** (grepped, 0 hits)
  rather than only exit 0 read.
- **`pnpm e2e overview-degraded-grid.spec.ts` — 4 passed (1.9m)**, the one
  spec this change touches. Load before the run: `13.01 10.76 7.24` (the
  machine was busy; the run was green regardless).
- **`pnpm test:database` not run** — no file in the data layer was touched;
  the only source changes are one escape character in `packages/shared`, one
  in an e2e spec, and one new process test.
- **Not run, and owned by Task 7.7.4 rather than skipped**: this story's own
  AC 2 (§28's investigation target re-taken on the final tree) and AC 8 (the
  full `pnpm e2e` on the final tree) are that task's, per its own scope.

## For a stakeholder — a status report, 2026-12-07

Nothing changed on any screen. This task compiled the record Epic 7 leaves
behind: all 56 of its acceptance criteria across six stories now carry a
verdict, an instrument and the environment it was taken against, in one
table rather than scattered across twenty task files. One criterion is
honestly **not met** — a greyscale photograph of the confidence mark beside
an anomaly-band chip, which cannot be taken until Epic 8 builds the first
screen that draws both — and the table says so plainly instead of rounding
twelve of thirteen up to all of them.

Four things were found rather than assumed. The disagreement this task was
sent to resolve about where the `Investigate` control lives **did not
exist** — both records had been right since the day the story closed. An
acceptance criterion that asked for a test at the process level **had
never had one**, and now does. A decision recorded two different ways in
one file for twelve days now reads one way, with the wrong reading struck
and dated rather than deleted. And the defect that made this product's own
market-graph source file invisible to every plain text search for eleven
weeks is repaired, mechanised so it cannot come back, and — the part worth
knowing — **a second file had the same defect and nobody had found it**: the
kept degraded-state photograph spec, which this repository has already lost
once.

The mechanical gate that refuses an epic's close over an unwatched
real-session row now knows Epic 7 exists, with four rows and a floor of
four. The fourth row — the one covering the `Investigate` pipeline itself,
the thing this epic was accepted against, which had no row at all — is
written and deliberately left unwatched. Whether somebody sits down and
watches it against the deployed product, or it is waived as a dated and
owned decision, is the next task's question to put to the Product Owner.
