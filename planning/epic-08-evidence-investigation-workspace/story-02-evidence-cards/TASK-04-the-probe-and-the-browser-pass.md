# Task 8.2.4 — The probe and the browser pass

**Status:** Not started
**Story:** [8.2 Evidence Cards](STORY.md)
**Depends on:** 8.2.3 (the component this task verifies)

## Objective

AC 8 and AC 9 are explicitly not provable by a component test — layout
and a CSS Module typo are both invisible below `pnpm probe`. This task
runs the whole assembled feature, on the real route and in Storybook,
and holds the same final-holistic-check discipline Story 8.1's own close
proved is load-bearing: narrow review catches what narrow review can see,
so this task looks at all three prior tasks together, not each in
isolation.

## What the user can see when this lands

Nothing new — this task verifies, it does not add. If it finds a real
defect (the Story 8.1 precedent says to expect one), the fix lands here.

## Work

- Seed a real investigation on the dev pair and probe the workspace route
  with a card expanded and collapsed:
  ```
  pnpm probe /investigations/<real id>
  pnpm probe /investigations/<real id> --viewports 1440x680,1440x500
  ```
  Also probe a Storybook story rendered with a card pre-expanded
  (`<details open>` in the story), since `pnpm probe` cannot click.
  Quote the resolved grid tracks for every new module class
  (`EvidenceLedger`'s, `.toggle`'s, `.row`'s widened areas) and
  `document.scrollHeight`/`clientHeight` collapsed vs. expanded at all
  four widths, verbatim, in this task's own record.
- Confirm AC 8 as Gate 1 settled it: nothing **above** the pressed
  control moves when a card expands. Specifically probe the sixth row's
  expansion at 390×780 against the sticky status bar — the one real
  hazard this shape creates that `AbnormalMove`'s closed-arity ledger
  never had to answer.
- Confirm AC 9 by naming every expected module class in the Done-when
  list below and checking it is actually present in probe's output — a
  typo'd `styles.x` resolves to `undefined`, `cx` drops it silently, and
  the element vanishes from probe output exactly as if it had been
  excluded by probe's own container/flex filter. Use `--all` to rule that
  confusion out.
- Re-run `expectEveryRegionIsATabStop(page, { atLeast: n })` for
  `/investigations/:id` with the new toggle buttons in the tab order, and
  confirm the chevron toggle's own tab stop doesn't shift any existing
  stop's position in a way an existing e2e assertion didn't anticipate.
- New e2e coverage for the toggle's keyboard and pointer behaviour,
  seeded on symbols confirmed unused across the suite
  (`ACN`, `ADSK`, `AKAM`, `CDNS`, `DDOG`, `FICO`, `FTNT`, `GDDY`, `IBM`,
  `INTU`, `PANW`, `PLTR`, `SNPS`, `WDAY`, `ANET` — measured by
  intersecting all curated tickers against every `e2e/` spec file; assert
  each test's own seed count before seeding, per Story 7.6's idempotency
  lesson).
- Run the whole assembled feature once more by hand against both the
  workspace route and the security page, specifically looking for
  anything the three prior tasks' own narrower reviews could not have
  seen together.

## Done when

1. Every `pnpm probe` invocation above is quoted verbatim in this task's
   record, with the named module classes present and their resolved
   tracks.
2. The 390×780 sticky-bar clearance reading is recorded, pass or fail,
   with a figure.
3. `pnpm e2e investigation-workspace.spec.ts` (or a new evidence-specific
   spec) passes, seeded on confirmed-unused symbols.
4. `pnpm verify` passes.
5. Any defect found by this task's own holistic pass is recorded with
   what combination of prior tasks produced it, mirroring Story 8.1's
   own close.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->

## Amended by Task 8.2.1 — 2026-12-15: probe a real run's actual shape,

not an assumed six-card one.

A real investigation on this developer's own machine completes with
**five** `FINDING_CREATED` rows and **one `STEP_FAILED` row**
(`calculate_rolling_correlation`, no database) — not six evidenced or
unevidenced cards. Seed the probe run the same way: one real symbol,
`POST /investigations`, read through to completion, then probe. Confirm
by eye that the failed row draws no chevron toggle at all (nothing to
disclose) and that its existing Story 7.5 treatment is undisturbed by
the new fourth grid area the other rows gained. Only the `MARKET_BREADTH`
row is evidenced on this machine — that is the one row this task can
probe expanded for real against `/investigations/:id`; the other
refusal rows cover AC 4's sentence-with-no-toggle case. The four other
source families remain Storybook/fixture-only for this probe, which is
worth a line in the story's own close rather than something this task
needs to manufacture a database to fix.
