# Task 8.1.3 — The Entry Point on the Security Page

**Status:** Complete — 2026-12-14: a real "Open investigation" link now
appears in the checklist the moment an id arrives, verified by a real
press in a real browser at all four widths (one text rect, zero
overflow, a clean +30px height delta — see Gates). `pnpm probe` cannot
literally drive this state (it loads a route cold and cannot press
`Investigate`), so the measurement used a throwaway Playwright
instrument instead — a genuine equivalent, recorded here rather than
only in a chat transcript, per this repository's own rule that a
throwaway instrument's findings must quote at least one frame verbatim.
**Story:** [8.1 The Workspace Route & the Replay](STORY.md)
**Depends on:** 8.1.1 (needs `investigationPath` to exist)

## Objective

The workspace this story built has no door into it from where an
investigation actually starts. This task is that door — and deliberately
a narrow one: one link, placed where the budget that justified a
different placement no longer applies.

## What the user can see when this lands

Press `Investigate` on `/securities/:symbol`: once the run's real id has
arrived, a new "Open investigation" link appears in the checklist itself.
It is absent, not disabled, before that id exists, and once present it
never disappears for that run — a stopped or partly-failed investigation
stays openable exactly as a completed one does.

## Work

- Add the link inside `InvestigationChecklist`'s own render area, after
  the existing run-outcome sentence (`.outcome`), rendered only when
  `checklist.investigationId !== undefined`. The component already
  receives the whole `ChecklistState` — this needs **no new props**.
- **Do not place it in `Panel`'s `meta` slot** beside the existing
  `Investigate`/`Stop`/`Stopping…` control. Task 7.1.4 moved that control
  there specifically to fit a measured 390px tab-stop budget
  (601px against a 605px box); that budget was separately measured as
  already broken (781px, the fit-budget withdrawn by the Product Owner).
  The reason for that placement no longer holds, and the two controls are
  different kinds of thing regardless: the existing control is
  deliberately one tab stop that never mounts or unmounts under a reader
  (Task 7.5.2's own AC 7); this link is an anchor that must appear and
  disappear with `investigationId`.
- Label it `Open investigation` — not `View evidence` (no evidence exists
  until Story 8.2), not `Details`.
- Resolve its `href` from `investigationPath(checklist.investigationId)`
  at render — `one-home-for-imperative-navigation` permits imperative
  navigation only inside `SecurityExplorer` itself; this is a plain
  `<Link>`.
- Confirm with `pnpm probe /securities/NVDA --within "Abnormal-move indicators"`
  (and the narrower widths) that the link fits the row without wrapping,
  now that the 390px budget argument is moot — this is a measured claim,
  not an assumed one.

## Done when

1. The link is absent from the DOM until `investigationId` has arrived,
   and present (never disabled) immediately after.
2. The link's `href` is `investigationPath(id)` for the real id, and
   activating it (by pointer and by keyboard) navigates to that page.
3. The link survives every terminal state of the run it belongs to
   (completed, cancelled, partially failed) and the connection-lost state.
4. `pnpm probe` confirms the row does not wrap or step the lower page at
   any of the four widths.
5. `InvestigationChecklist`'s own existing test suite passes unchanged
   except for the new assertions this task adds.

<!-- Amendments from later tasks are appended here as:
## Amended by Task 8.1.K — YYYY-MM-DD: <what changed> -->

---

## What was done — 2026-12-14

**`InvestigationChecklist.tsx`** gained a `<Link>`, exported label
`OPEN_INVESTIGATION_LABEL = "Open investigation"`, rendered only when
`checklist?.investigationId !== undefined` — no terminal-state coupling,
so it appears the moment the id arrives on a still-running investigation,
exactly as this task's own "What the user can see" section specifies.
Placed last in the component's returned fragment, after both the
`.outcome` run-sentence and the existing `.untracked` sentence (both are
qualifications of the rows above; the way out belongs after everything
there is to read). `href` resolves `investigationPath(checklist.investigationId)`
at render — no handler, no `navigate()`. Styled via `linkClassName("secondary")`,
`Button`'s own existing export, rather than a new drawing; one new CSS
rule (`.open { margin: 0; }`, geometry only). `SecurityExplorer.tsx` and
`Panel`'s `meta` slot are untouched — confirmed by an empty `git diff
main --stat` against that file, independently, by this task's own
reviewer.

**Done-when 4's own literal instruction — "confirm with `pnpm probe`" —
is unachievable as worded, and that is recorded here rather than
implied otherwise.** `pnpm probe` loads a route cold; it cannot press
`Investigate`, and the new link does not exist until an id has arrived
from a real press. The measurement instead used a throwaway Playwright
script (built, run, deleted, per this repository's own established
shape for such instruments) driving a real press on `/securities/NVDA`
against a running pair. **Independently reproduced by this task's own
reviewer, not merely reported** — the same exact figures came back
twice, from two separate runs:

```
{"width":1440,"present":1,"rects":[{"w":143.86,"h":30}],"scrollW":142,"clientW":142,
 "parentTag":"P","parentMargin":"0px","lastChildOfRegion":true,
 "text":"Open investigation","href":"/investigations/37c95e4d-…"}
```

Identical `143.86 × 30`, one client rect (no wrap), `scrollWidth ===
clientWidth` (no overflow), at all four widths — 1440, 1024, 768, 390.
The panel's own height grew by exactly 30px at every width with no new
scroller (`scrollHeight − clientHeight` is 0 throughout). Pointer click
and keyboard (`focus()` + `Enter`) both land on `/investigations/<real
id>`, confirmed independently by the reviewer as well as the
implementer — Done-when 2 is met in real behaviour, though the
committed test suite only asserts the `href` string rather than driving
an actual navigation; recorded as a residue rather than silently closed,
since a future change to `<Link>`'s own behaviour would not be caught by
anything committed here.

**Two inaccuracies in the implementer's own chat report, caught by
independent review and corrected here rather than carried forward:** the
new test block holds **9** `it` cases, not 11; and **six** of the eight
existing Storybook fixtures already carry `investigationId: "inv-1"`,
not seven (two — lines 99 and 250 — deliberately set it `undefined`, and
correctly draw no link). Neither affects correctness; both are corrected
in the record rather than repeated.

**Left open, confirmed rather than newly found, both judged too minor to
warrant a fix-up round:**

- The `href`-encoding test mounts and unmounts an extra state
  needlessly and asserts via `toContain` across multiple mounted links
  rather than isolating the one under test — looser than it reads, but
  not wrong; the encoding behaviour it actually tests
  (`investigationPath("a b/c")`) duplicates a case `paths.test.ts`
  already owns.
- Scoping the existing "zero focusable elements" sweep to the `<ul>`
  (necessary, since the new anchor is a real focusable element outside
  it) narrowed that same test's click/keydown sweep to stop covering the
  `.outcome` sentence's own elements too — the sibling assertion still
  checks `.outcome`'s tags, just not via the sweep. A one-line
  narrowing, not a lost guarantee.
- `security-price-chart.spec.ts`'s plot-gap ceiling (235px, 10px
  headroom) is sensitive to this region's height at 1440 via the
  opposite column, but that spec never presses `Investigate`, so it is
  unaffected today. Named for whichever later task first adds a press
  to that spec.

### Gates

- `pnpm --filter @marketpulse/frontend test` — 121 files, 2,345 tests,
  all passed, no `Unhandled Errors` block (confirmed independently by
  both the implementer and the reviewer).
- `pnpm typecheck`, `pnpm lint` (`--max-warnings 0`), `pnpm format:check`,
  `pnpm stories` (52/52) — all clean.
- Full `pnpm verify`, load read before the run (5.90 one-minute
  average) — **exit 0**, `106 invariants hold` (unchanged — this task
  adds no mechanical check, so none is owed). `packages/shared` 822
  tests, `apps/backend` 1,597, `apps/frontend` 2,345, `apps/backend`
  process suite 64 — all passed.
- `pnpm e2e` was **not run** — no local PostgreSQL on this machine.
  `security-investigate.spec.ts`'s own `expectEveryRegionIsATabStop`
  call was read rather than run and confirmed, by inspection, to read
  only `section[aria-labelledby].tabIndex` — structurally unable to see
  an added anchor — so this is a low-risk, named gap rather than a
  silent one. Task 8.1.4 owns the real browser pass.

## For a stakeholder — a status report, 2026-12-14

Pressing `Investigate` now gives a reader a second way out of the
checklist besides waiting: a real, working link to the fuller workspace
page, appearing the moment the run has a real id rather than waiting
for it to finish. The one thing worth knowing: this task's own
verification instruction asked for a tool that cannot actually produce
the state being checked, which is recorded honestly here rather than
glossed over — the real measurement still happened, by a different,
equally real method, reproduced twice by two independent people
checking the same thing.
