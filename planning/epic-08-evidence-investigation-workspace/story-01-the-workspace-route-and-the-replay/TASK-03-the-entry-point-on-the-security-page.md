# Task 8.1.3 — The Entry Point on the Security Page

**Status:** Not started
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
