# Task 8.3.3 — The greyscale photograph and the GAPS.md closure

**Status:** Complete — 2026-12-17 — **AC 4 met for real, not waived: the two read as two facts at all four widths, because `grayscale(1)` removes nothing from either — the `Findings` panel is already achromatic.**
**Story:** [8.3 The Band Moves to the Header](STORY.md)
**Depends on:** 8.3.1, 8.3.2

## Objective

AC 4 is the one claim in this story nothing but a looked-at screen can
prove: that the header's band word and a finding row's `ConfidenceMark`
read as two distinguishable facts in `grayscale(1)`, at all four
widths, with both drawn for real. This is also the closing event for
`docs/GAPS.md`'s own Story 7.3 AC 5b entry, open since 2026-11-24 and
twice recorded as unmeasurable on a machine with no database.

**This machine's database is real and populated** (Task 8.2.4 found it
— the Docker daemon was stopped, not absent; 516 securities, ~48M
bars). Attempt the real photograph before considering any waiver.

## What the user can see when this lands

Nothing new — this task is verification and a documentation closure.

## Work

- Start the local database if it is not already running (`pnpm db`,
  then confirm with `pnpm ready`). Find or produce a real security
  with a non-`normal` composite band — `ANOMALY.md` §0 is the place to
  check what this store's own composite generation needs (stored daily
  closes are enough for the excess factor alone, per Epic 5's own
  close). Press `Investigate` on that security, let it reach a
  completed step with a real `ConfidenceMark`, and open
  `/investigations/:id`.
- Photograph the page at 1440/1024/768/390 in `grayscale(1)`, with the
  header's band word and at least one row's `ConfidenceMark` both
  visible in the same screenshot. State plainly, by looking rather
  than arguing, whether the two read as distinguishable facts or as
  one ambiguous scale — this is the actual check AC 4 asks for, not a
  reading of two stylesheets.
- If no non-`normal` band is reachable on this store within reasonable
  effort, say so with the real figures (how many securities were
  checked, what bands were found) and record the honest result —
  including a dated, owned waiver if the photograph genuinely cannot
  be taken — rather than closing AC 4 on the strength of the design
  decision alone.
- Close `docs/GAPS.md`'s Story 7.3 AC 5b entry: mark it discharged,
  with this story's own resolution (the collision dissolved
  structurally, and the photograph confirming the dissolution reads
  correctly) as the closing event. Leave the entry's own history
  standing rather than deleting it.
- Sweep `CLAUDE.md`'s Epic 5 close paragraph and any other live
  reference to AC 5b being owned by "Epic 8" in the abstract — correct
  it to name this story by number now that it is closed.

## Done when

1. The photographs exist (saved under `.probe/` or wherever this
   repo's own convention puts them) and the task record quotes the
   plain-looked-at verdict for each of the four widths.
2. `docs/GAPS.md`'s AC 5b entry reads discharged, with this story
   named as the closing event.
3. `pnpm links` passes (no broken cross-reference from the GAPS.md
   edit).
4. `pnpm invariants` holds, unchanged in count.

## What was done

### The band is REAL, and getting one needed four dead ends named before the live one

The whole task turns on one sentence nobody had written down:
**`/investigations/:id` reads its band off the gateway's own `return`
frame, and that frame has no store-backed fill.** `symbolReturn` in
`index.ts` reads `trailing-window.ts`, which is fed by the live socket
and by nothing else (Story 5.2's Gate 1 decision 3, kept deliberately so
the producer can stay synchronous inside the socket's own callback). So
**out of session there is no band on any machine** — not on CI, not on a
laptop, and **not on the deployment either**. It was 01:22 ET when this
task ran. That is not a limitation of this store; it is the shape of the
feature, and it is why the photograph needed an instrument rather than a
wait.

Four routes were tried, in this order:

| Route                                                             | Result                                                                                                                                                                                                                            |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Read a stored band from `session_composite_scores`                | **Real rows exist** — 485 of them, `elevated` 201, `normal` 162, `high` 106, `extreme` 16, dated 2026-09-11 — but **no surface on this route reads that table.** Dead end.                                                        |
| `MARKET_DATA_PROVIDER=replay` (real stored bars)                  | The correct instrument and it cannot run here: `defaultReplayStart` is `now − 7 days` = **2026-12-10**, and `/diagnostics/freshness` says the store's newest session is **2026-09-11**, 67 behind. The replay would emit nothing. |
| `pnpm backfill --from 2026-12-10 --to 2026-12-10`                 | Would have made the replay work. **Not permitted in this environment** — refused three times, so the vendor was never called.                                                                                                     |
| `MARKET_DATA_PROVIDER=fixture` + `NON_LIVE_MARKET_DATA=permitted` | **This is what produced the photograph.** Local only, in a gitignored `.env`, reverted at the end of the task and confirmed reverted (`{"feed":null}`).                                                                           |

### What is real in the photograph and what is not, stated rather than smoothed

**Real**: the subject (`NVDA`), the store behind it (**48,797,343** `sip`
bars), the baselines the score is ranked against (`return_baselines` 516
rows, `excess_move_baselines` 501, `session_return_percentiles` 485, all
dated 2026-09-11, with **4,620** samples for `NVDA` and 4,377–4,620
across the securities probed), the whole composite path through
`compositeAnomaly`, the band floors, the band word, the six findings,
their claims and their confidence marks. The score came out
**75 of a maximum of 75, band `extreme`**, with the price and excess
factors both `ranked` and the volume factor in its permanent
`no-distribution` state — the deployed common case's own shape, `max 75`.

**Not real**: the current price. It is a seeded random walk from the
fixture stream. **This does not touch what AC 4 asks**, which is whether
two **typographic treatments** read as two facts, and the integer behind
the word changes neither — but the product says so itself in every one
of the eight captures: the status bar reads
`MARKET FEED · SIMULATED · Generated test data. Not a market feed.`

One figure worth keeping for anyone repeating this: the fixture emits one
bar a minute from a fixed `startingMinute`, so the trailing window needs
**six minutes of backend uptime** before a five-minute return can be
measured at all. The band read `no-subject-move` at `observed` 1, 2 and 3
and became `extreme` between `observed` 5 and 6 — about **5.5 minutes**
after the restart.

### The photographs, and the verdict by looking

`e2e/specs/investigation-band-greyscale.spec.ts`, **kept** rather than
thrown away — it produces the eight files and asserts only the two
conditions that make them worth looking at (both facts present at that
width, and zero amber under `main`). `.capture/investigation-band-greyscale/`
holds `1440`, `1024`, `768`, `390` and a `-grey` twin of each.

```
band=extreme marks=6 symbol=NVDA
amber@1440={"ramp":["rgb(240, 221, 164)","rgb(226, 181, 68)","rgb(192, 138, 18)"],"total":0}
amber@1024={"ramp":["rgb(240, 221, 164)","rgb(226, 181, 68)","rgb(192, 138, 18)"],"total":0}
amber@768={"ramp":["rgb(240, 221, 164)","rgb(226, 181, 68)","rgb(192, 138, 18)"],"total":0}
amber@390={"ramp":["rgb(240, 221, 164)","rgb(226, 181, 68)","rgb(192, 138, 18)"],"total":0}
  ✓  1 [chromium] › …investigation-band-greyscale.spec.ts:152:1 › the band word and a confidence mark, photographed together in greyscale (4.6s)

  1 passed (6.9s)
```

**The verdict, per width, from opening the files rather than from the
stylesheets.**

| Width    | What the header reads                           | What a row reads                                    | Verdict                                                                                                                                                                                |
| -------- | ----------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1440** | `NVDA  ANOMALY` … `extreme`, far right          | `✓ Measure move` / `— SUPPORTED Traded at 101.04 …` | **Two facts.** The band sits on `Findings`' own baseline in the header rail; the marks are indented inside rows. Nothing about them reads as two points on one scale.                  |
| **1024** | same, `extreme` at the rail's right edge        | same                                                | **Two facts**, and the shortened gap between `ANOMALY` and `extreme` helps rather than hurts — the label and its value read as one unit for the first time.                            |
| **768**  | `NVDA  ANOMALY   extreme`                       | same                                                | **Two facts.** The closest the two treatments come vertically, ~48 px, and they still do not compete: different case, different indent, one has a leading rule and the other has none. |
| **390**  | `Findings  NVDA  ANOMALY   extreme` on one line | `— SUPPORTED …` wrapping to two lines               | **Two facts.** The header is tight — all four tokens on one line with no wrap and no clipping — and `extreme` is still unmistakably the header's word rather than a seventh row's.     |

**Five differences carry it, and every one of them is visible in the
greyscale files rather than argued from CSS.** Different **level** (header
rail against row interior). Disjoint **vocabularies** —
`normal`/`elevated`/`high`/`extreme` against
`CONFIRMED`/`SUPPORTED`/`POSSIBLE`/`UNKNOWN`, lower case against upper
case, and **no word is in both sets**. Different **geometry** — the band
word carries no leading glyph; every confidence mark is preceded by a
short rule whose weight carries the level, a solid dash for `SUPPORTED`
and a visibly dotted one for `UNKNOWN`, both legible in greyscale at 390.
Different **multiplicity** — one band, six marks. And each is
**labelled** — `ANOMALY` immediately before the band, a visually-hidden
`Confidence` before each mark.

**The sharpest form of the answer is the colour captures beside the grey
ones: they are indistinguishable inside `Findings`.** The whole panel is
already achromatic — the only hue anywhere on the page is the masthead's
crimson accent and the status bar's `SIMULATED` dot — so `grayscale(1)`
removes **nothing** from either fact. A question of the form _does hue
carry this distinction_ has the answer _hue was never carrying it_, which
is `VISUAL-LANGUAGE.md`'s own rule arriving at the one surface that was
suspected of breaking it.

### A real instrument defect, found by this spec's own first run

The first run reported `total: 0` amber at 1440 and **`total: 118`** at
1024, 768 and 390, with the ramp collapsed to a single `rgba(0, 0, 0, 0)`.
That is not the product. The greyscale idiom already in this suite —
`security-amber-conjunction.spec.ts:854-862` and
`overview-degraded-grid.spec.ts:1705-1718` — removes its injected tag by
**scanning every `<style>` for the text `grayscale(1)`**, and under the
Vite dev server that `pnpm e2e` drives, `styles/tokens.css` (line 313)
and `styles/market.css` (line 157) are injected as `<style>` tags whose
**comments** contain that literal. So the cleanup deletes the design
tokens and the market palette, and every capture after the first is taken
against an unstyled page. **It is invisible in the first photograph of a
page and fatal in every one after it.** Repaired here by removing the tag
through its own handle, with the three-colour ramp assertion as the
general guard; the two existing specs are **routed rather than repaired**,
because each needs its own re-photograph to confirm no recorded figure was
taken against a stripped page. `docs/GAPS.md` carries it with an owner.

### The closures

- **`docs/GAPS.md`'s AC 5b entry is discharged**, with Story 8.3 named as
  the closing event and the entry's own history left standing under a
  rule. The part worth reading is that **its queued re-measure will never
  fire**: it pointed at "Epic 8's evidence panel, the first surface that
  will ever put the two in one row", and Story 8.3 decided there should
  be no such row.
- **Two new `docs/GAPS.md` entries**: the fourth characterised browser
  flake (`investigation-workspace.spec.ts`'s `CONNECTION_LOST` strict-mode
  violation, Task 8.3.2's finding, owner _the developer who next touches
  that assertion_ — and the entry's point is that it is **not** load-shaped
  like the other three, so re-running it is not a diagnosis), and the
  greyscale-cleanup defect above.
- **`CLAUDE.md` swept** at both live AC 5b sites — Story 7.3's own
  paragraph and Epic 7's close table — each now naming **Story 8.3** by
  number rather than "Epic 8" in the abstract. The two other `AC 5b`
  occurrences in that file are **Story 4.7's** AC 5b, a different
  criterion, and were correctly left alone.
- **`planning/epic-08-…/EPIC.md`'s** own AC 5b section struck and
  annotated, because its central claim — _your evidence panel is the first
  surface that will ever put them in one row_ — is now false for ever.

## Gates

```
$ pnpm links
715 documents, 2134 cross-file links, 39 anchor links, 0 broken.
```

```
$ pnpm invariants
106 invariants hold.
```

**106, unchanged** — this task adds no invariant, which is correct: AC 4
is a looked-at screen and there is nothing a grep can hold about it. The
run's four `⚠` lines are Epic 7's standing rehearsal waivers (rows 7.1,
7.4, 7.5, 7.6), printed on every run by design and untouched here.

```
$ pnpm typecheck
$ tsc -b
$ pnpm lint
$ eslint . --max-warnings 0
```

Both silent. `pnpm format` ran and is clean.

**And the spec was proved in both arms.** With the fixture provider:
`1 passed`, eight captures. With the provider reverted to `none` — CI's
permanent state and every machine's state out of session:
`1 skipped`. That second run is the one that matters for CI, and it was
taken rather than assumed.

### The full browser suite, and the flake this task documented reproducing in it

`pnpm verify` is green end to end. The full `pnpm e2e` was run because
this task adds a spec:

```
$ uptime
14:51  up 29 days, 5 mins, 2 users, load averages: 22.82 22.80 26.06
…
  2 failed
    [chromium] › e2e/specs/investigation-workspace.spec.ts:307:1 › a stream that stops mid-run says nothing more is arriving, not that the run failed
    [chromium] › e2e/specs/overview-market-topology-live-mark.spec.ts:70:1 › a live burst produces one decaying graph-level mark, and the loop is proved running rather than assumed
  17 skipped
  368 passed (9.8m)
```

**Both are already-documented flakes and neither is a regression**, told
apart by this repository's own protocol rather than asserted: the two
specs were re-run alone and both passed.

```
$ uptime
15:01  up 29 days, 15 mins, 2 users, load averages: 23.02 25.87 26.30
…
  11 passed (11.0s)
```

The first of the two is **the very flake this task wrote a `docs/GAPS.md`
entry for**, reproducing within the hour — which is a better corroboration
of that entry than the one re-run it was written from, and it is recorded
there. The second is the `live-mark` entry already in that file. Note the
load average: **22.82 before the full run**, so the suite was not taken
on a settled machine and the figure is in the contended band both entries
already measure.

## For a stakeholder

A question that has been open since 24 November is closed, and it is
closed in the way that is cheapest to live with: by **not building the
thing that raised it**.

The worry was that two different judgements — _how unusual is this
security today_ and _how well evidenced is this particular claim_ — would
end up side by side on one line and read as a single sliding scale, so
that a reader could not tell "extreme" (a fact about the market) from
"supported" (a fact about our confidence). Nobody could check it, because
no screen in the product had ever drawn the two together.

This story put them in two different places instead — the security's
reading once, at the top, beside its ticker; the confidence of each
finding on its own row. Today somebody opened that page with a real
investigation running against real market history, turned the colour off
entirely, and looked at it at four screen sizes from a wide desktop down
to a phone. The two read as two different things at every size, and the
reason is the plain one: **the page was never using colour to tell them
apart in the first place**, so taking colour away changes nothing.

One thing was found along the way that nobody was looking for: the tool
this project uses to take black-and-white screenshots had been quietly
deleting the page's own styling after its first picture. Any run that
took several pictures of one page was photographing an unstyled page from
the second shot onwards. That is fixed for this check and written down,
with an owner, for the two older checks that have the same habit.

<!-- Amendments from later tasks are appended here as:
## Amended by Task N.M.K — YYYY-MM-DD: <what changed> -->
