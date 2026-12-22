import type { Meta, StoryObj } from "@storybook/react-vite";

import { cx } from "../../cx.js";
import { barSeriesFixtureView } from "../../fixtures/bar-series.js";
import type { Simulation } from "../../story-simulation.js";
import { ColourVisionFilters, SIMULATIONS } from "../../story-simulation.js";
import type { BarSeriesView } from "../../market/index.js";
import { ChartAxis } from "./ChartAxis.js";
import type { ComparatorStroke } from "./chart-geometry.js";
import { chartSubject } from "./chart-subject.js";
import type { ComparisonChartProps } from "./ComparisonChart.js";
import { ComparisonChart } from "./ComparisonChart.js";
import styles from "./ChartAxis.stories.module.css";

// **The comparison plot, reviewed where a laptop can actually see it** (Task
// 8.5.3).
//
// This workshop entry is not a convenience. `/investigations/:id` draws this
// chart over whatever `GET /market-data/bars` answers for the subject, and the
// three stores this product has do not agree about that: CI's holds 516
// securities and **zero bars**, so the route draws an honest empty frame there
// for ever; this developer's own store is seventy sessions behind with no
// provider configured, so every window inside the default five sessions is
// answered `empty` there too. The recorded fixtures below are the only place a
// drawn series exists outside a deployment.
//
// ## What to check, and what nothing mechanical can
//
//  - **Does zero read as zero?** The dashed `2 4` rule is the datum every line
//    on this plot is measured against, and the value gutter's own `0.00%` must
//    sit on it. A plot whose zero is off the frame is the defect
//    `percentDomain`'s zero anchor exists to prevent.
//  - **Is the subject's line legible against the grid?** It is the only mark
//    here carrying data, at `--chart-series` against the grid's 1.27:1.
//  - **Does the legend read as a key rather than as a heading?** It is a ticker
//    beside a drawn specimen of its own stroke, above the plot.
//  - **Do the two comparator rhythms survive the plot's own point density?**
//    (Task 8.5.4.) `10 4` is not in doubt; `1 4` is, and it is the one thing on
//    this page that cannot be settled from the numbers — a dotted line whose
//    arc length runs vertically at 0.47 px per bar can fill in towards solid.
//    `DensePair` is the arm for it, and it is drawn over a **second recorded
//    body** rather than over a scaled copy of the subject's, because a copy
//    would have the subject's own turning points and the question is about a
//    real second security's.
//
// What this page **cannot** review is the thing the route is actually for: the
// chart changing subject as a reader's focus moves down the timeline beside it.
// That is a property of two regions on one page and is checked on the route.

const meta = {
  title: "Market/ComparisonChart",
  component: ComparisonChart,
} satisfies Meta<typeof ComparisonChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The chart on its own axis, in a box the width of the route's second column.
 *
 * **Its own `<ChartAxis>`**, which is also the one thing this page demonstrates
 * about Story 8.5's AC 5: the provider is rendered here, so the frame under it
 * is this page's and nothing on the security page can reach it. The isolation
 * is structural — `chart-axis-context.ts` holds a plain React context with no
 * module-level value — and `pnpm invariants` is where the route's own half of
 * that claim is held.
 */
function Plot({
  view,
  width,
  simulation,
  against,
}: {
  readonly view: BarSeriesView;
  readonly width: "wide" | "narrow";
  readonly simulation?: Simulation | undefined;
  /**
   * The comparator, where this arm draws one — a second recorded body and the
   * rhythm its claim kind spends (Task 8.5.4).
   *
   * Absent for the single-series arms, which is the shape the route is in for
   * a `PRICE_MOVE` claim, rather than a two-series call with an empty second
   * entry.
   */
  readonly against?:
    | { readonly view: BarSeriesView; readonly stroke: ComparatorStroke }
    | undefined;
}) {
  const subject = chartSubject(view);
  const comparator = against === undefined ? null : chartSubject(against.view);

  return (
    <div
      className={cx(
        styles[width],
        simulation === undefined ? undefined : SIMULATIONS[simulation],
      )}
    >
      <ChartAxis view={view}>
        <section className={styles.region}>
          <h3 className={styles.heading}>Comparison</h3>
          <ComparisonChart
            requested={subject?.requested ?? null}
            series={
              against === undefined
                ? [{ symbol: SUBJECT, bars: subject?.bars ?? [] }]
                : [
                    { symbol: SUBJECT, bars: subject?.bars ?? [] },
                    {
                      symbol: COMPARATOR,
                      bars: comparator?.bars ?? [],
                      stroke: against.stroke,
                    },
                  ]
            }
          />
        </section>
      </ChartAxis>
    </div>
  );
}

/**
 * The two tickers these recorded bodies belong to.
 *
 * Named constants rather than two literals per story because every arm draws
 * the same pair and the legend is the one place a reader checks which line is
 * which — `full` and `untracked` are NVDA and AMD over the same thirty minutes,
 * and `dense`/`denseComparator` are the same two over the same five sessions.
 */
const SUBJECT = "NVDA";
const COMPARATOR = "AMD";

/** A single-series arm's `args`, which every arm below overrides by rendering.
 * It is a legal one-entry list rather than `[]`, because `[]` stopped being a
 * `ComparisonSeriesList` the moment the ceiling became a tuple union. */
const ONE: ComparisonChartProps = {
  requested: null,
  series: [{ symbol: SUBJECT, bars: [] }],
};

/**
 * **The subject alone, as percent change** — `PRICE_MOVE` and
 * `PRICE_OBSERVATION`'s whole picture, and the first series this region has
 * ever drawn.
 *
 * Thirty minute bars, which is the density at which every mark is individually
 * visible: the line, the zero rule it crosses, the session seam and six
 * percentage labels in the gutter.
 */
export const Subject: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("full")} width="wide" />,
};

/**
 * **The default window at its real density** — 1,950 minute bars normalised to
 * a percentage.
 *
 * Worth looking at for one thing in particular: a percent axis over a month of
 * minutes is a far wider domain than the same bars' price axis looks like, and
 * the nice-number step is doing visible work in the gutter.
 */
export const Dense: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("dense")} width="wide" />,
};

/**
 * **Daily bars**, which is what a long window resolves to — and the one shape
 * in which the first close the whole series is normalised against is a session
 * rather than a minute.
 */
export const Daily: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("daily")} width="wide" />,
};

/**
 * **A short answer**: the line, the coverage edge and the uncovered ground
 * beyond it.
 *
 * The zero rule runs the **full frame** here and the line does not, which is the
 * one place this plot reads `CHARTING.md` §14 differently from the price plot
 * beside it — zero is a fact about the axis and is true across the part of the
 * window nothing was answered for, where the price plot's reference rule is a
 * fact about the first bar it holds and stops where the bars do.
 */
export const Uncovered: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("uncovered")} width="wide" />,
};

/**
 * **The window that holds nothing** — CI's permanent state and this developer's
 * store's state for any recent window.
 *
 * A real, labelled frame with the uncovered ground across the whole of it and
 * `ChartVacancy`'s own sentence on top, which is the same surface and the same
 * words the price plot uses: *why is there no picture* has one home at the
 * per-empty-plot grain, and this region invents no second one.
 */
export const Empty: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("empty")} width="wide" />,
};

/**
 * The same chart at a 1024 viewport, where the density table drops to the
 * compact pair — a shorter plot, a narrower gutter and fewer labels in it.
 */
export const Narrow: Story = {
  args: ONE,
  render: () => <Plot view={barSeriesFixtureView("full")} width="narrow" />,
};

/**
 * **The comparison case proper, dashed** (Task 8.5.4) — the subject and a
 * comparator on one normalised track, which is what a `RELATIVE_MOVE` claim
 * draws.
 *
 * Two real recorded bodies over the same thirty minutes: NVDA (`full`) and AMD
 * (`untracked`, which is a populated 200 for a security the universe stopped
 * tracking and is the only other body in this directory over this exact
 * window). The pair is the picture rather than the prop: **both lines leave
 * zero at the same pixel**, and the vertical gap at any x is the divergence
 * since — which is the whole claim this plot makes and the one thing a reader
 * should check here.
 */
export const Pair: Story = {
  args: ONE,
  render: () => (
    <Plot
      against={{ view: barSeriesFixtureView("untracked"), stroke: "dashed" }}
      view={barSeriesFixtureView("full")}
      width="wide"
    />
  ),
};

/**
 * **The same pair, dotted** — what a `RETURN_CORRELATION` claim draws.
 *
 * Side by side with `Pair` above, this is the whole of the stroke channel: one
 * ink, one weight, two rhythms. What to look for is that `1 4` reads as *a
 * second line* at a glance rather than as a texture on the first — at this
 * density, 30 bars across the plot, it should be unmistakable.
 */
export const PairDotted: Story = {
  args: ONE,
  render: () => (
    <Plot
      against={{ view: barSeriesFixtureView("untracked"), stroke: "dotted" }}
      view={barSeriesFixtureView("full")}
      width="wide"
    />
  ),
};

/**
 * **The dotted rhythm at the density this product actually opens at** — 1,950
 * bars a line, 0.47 px per bar, two real securities over the same five
 * sessions.
 *
 * This is the arm Story 8.5's Gate 1 asked for by name, and the reason it
 * cannot be reasoned about from `1 4` alone: a dash pattern is measured along
 * the **path's own arc length**, and at sub-pixel bar pitch a minute series
 * reverses direction constantly, so most of that arc length runs *vertically*.
 * Enough dots stacked in one pixel column is a solid line with extra steps.
 *
 * Both rhythms are drawn here, one above the other, because the question is
 * comparative: `10 4` is the control, and if the dotted arm has filled in, the
 * two will look the same.
 */
export const DensePair: Story = {
  args: ONE,
  render: () => (
    <div className={styles.stack}>
      <Plot
        against={{
          view: barSeriesFixtureView("denseComparator"),
          stroke: "dotted",
        }}
        view={barSeriesFixtureView("dense")}
        width="wide"
      />
      <Plot
        against={{
          view: barSeriesFixtureView("denseComparator"),
          stroke: "dashed",
        }}
        view={barSeriesFixtureView("dense")}
        width="wide"
      />
    </div>
  ),
};

/**
 * **The chart with the hue taken out**, which is the claim this story exists to
 * confirm rather than to discover: **nothing on this plot is distinguished by
 * colour at all**.
 *
 * Story 8.5's design work spends no hue on a series — every line is
 * `--chart-series` at one weight, and what will tell them apart when there is
 * more than one is the **stroke pattern**. So a greyscale row here should be
 * indistinguishable from the colour one, and anything that is not is something
 * that started spending hue after the decision said it would not.
 *
 * It is worth a row anyway for the reason `ChartAxis.stories.tsx` records: the
 * same kind of token-table claim passed four times against a chart a person
 * could see was wrong (`CHARTING.md` §12.6). **So look at it.**
 */
export const Greyscale: Story = {
  args: ONE,
  render: () => (
    <div className={styles.stack}>
      <Plot
        against={{ view: barSeriesFixtureView("untracked"), stroke: "dashed" }}
        view={barSeriesFixtureView("full")}
        width="wide"
        simulation="greyscale"
      />
      <Plot
        against={{ view: barSeriesFixtureView("untracked"), stroke: "dotted" }}
        view={barSeriesFixtureView("full")}
        width="wide"
        simulation="greyscale"
      />
      <Plot
        view={barSeriesFixtureView("daily")}
        width="wide"
        simulation="greyscale"
      />
    </div>
  ),
};

/**
 * The same two under a deuteranopia simulation, which is what roughly one man
 * in twelve sees. There is nothing here to collapse, for the reason above — and
 * that is the point of running it.
 */
export const Deuteranopia: Story = {
  args: ONE,
  render: () => (
    <div className={styles.stack}>
      <ColourVisionFilters />
      <Plot
        view={barSeriesFixtureView("full")}
        width="wide"
        simulation="deuteranopia"
      />
      <Plot
        view={barSeriesFixtureView("daily")}
        width="wide"
        simulation="deuteranopia"
      />
    </div>
  ),
};
