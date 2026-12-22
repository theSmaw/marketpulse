import type { TimeRange } from "@marketpulse/shared";

import { cx } from "../../cx.js";
import { useChartAxis } from "./chart-axis-context.js";
import type {
  ComparisonSeries,
  ComparisonSeriesList,
} from "./chart-geometry.js";
import { comparisonFrame } from "./chart-geometry.js";
import { comparisonAlternative } from "./comparison-alternative.js";
import { usePlotBox } from "./use-plot-box.js";
import { ChartVacancy } from "./ChartVacancy.js";
import styles from "./ComparisonChart.module.css";

// **The first picture `/investigations/:id` has ever drawn** (Task 8.5.3) — `n`
// securities' percent change over one window, on one zero-anchored value axis,
// in the same hand-built SVG the price plot is drawn in.
//
// ## What it is, against the plot it is a sibling of
//
// `VISUAL-LANGUAGE.md`'s own reserved spec — *Epic 8's comparison series* —
// settles every difference, and there are exactly four:
//
//  - **The value axis measures percent change**, not price. One domain for
//    every series, anchored at zero, which is what makes the vertical gap
//    between two lines at any x a real quantity rather than an artefact of two
//    scales.
//  - **The directional wash is gone.** One filled area cannot serve more than
//    one series, so it is a single-series treatment and is dropped the moment a
//    second arrives — structurally, since `ComparisonPlot` has no field for one.
//  - **A legend sits above the plot**, naming each series by its ticker beside a
//    specimen of its own stroke.
//  - **The volume plot is not a comparison and never becomes one.** It stays
//    single-series always, per the same reserved spec; this component draws no
//    volume at all and the route it serves renders none.
//
// What is *unchanged* is everything derived from the **window**: the axis rule,
// the seams, the uncovered ground and the tick labels are the same marks the
// price plot draws, from the same `TimeFrame`, in the same shared stylesheet
// (`chart-marks.module.css`). `CHARTING.md` §14's one rule therefore holds here
// without restating it — *a mark derived from the window runs the full frame; a
// mark derived from the bars stops at the coverage edge*.
//
// ## The axis it hangs on is this route's own, and that is the point
//
// Story 8.5's AC 5 wants the chart's `ChartAxisProvider` **scoped to this
// route**, sharing no state with `/securities/:symbol`'s chart. This component
// does nothing to arrange that and could not: it calls `useChartAxis()`, which
// resolves to the nearest provider, and `chart-axis-context.ts` holds the state
// in a plain React context with no module-level value — so two `<ChartAxis>`
// instances are two isolated frames **by construction** (that file's own
// docblock says so, and a technical-architect pass confirmed it at this story's
// Gate 1). What a reader of this file should not conclude is that the isolation
// is a property of anything written here; it is a property of where the
// provider is rendered, which is why Story 8.5's AC 5 is answered by a
// `pnpm invariants` entry over the route's own files rather than by a component.
//
// ## One series, or two, and never three
//
// Task 8.5.3 drew the subject alone — the `PRICE_MOVE` and `PRICE_OBSERVATION`
// claims, which compare nothing. **Since Task 8.5.4 a comparator arrives
// beside it**: the sector benchmark for a `RELATIVE_MOVE` claim, drawn `10 4`,
// and the correlated security for a `RETURN_CORRELATION` one, drawn `1 4`.
// Which rhythm a comparator takes is decided by the **claim kind** and reaches
// this component on the series itself, so this renderer never asks what a
// finding was about.
//
// The ceiling is a **type** — `ComparisonSeriesList`, a tuple union — rather
// than a check here, because a third series has no rhythm left to draw it with
// and the one failure that must not happen is a third line quietly reusing a
// pattern that already means something. What this component still does **not**
// do is fetch: it is handed `n` series and a window, and who read them is the
// caller's business.

export interface ComparisonChartProps {
  /**
   * The series to draw, **subject first** — one, or one and a comparator, and
   * a third is a compile error (`ComparisonSeriesList`, Task 8.5.4).
   *
   * The order is fixed and never ranked (Story 8.5's design work): it decides
   * the legend's order, which series is drawn solid, and which one the
   * accessible sentence calls the subject. A ranked order would make the
   * subject's own stroke a function of how it happened to perform.
   */
  readonly series: ComparisonSeriesList;

  /**
   * The window that was asked for, for {@link ChartVacancy}'s sentence — or
   * `null` where the answer carries no window at all.
   *
   * A prop rather than read off a `BarSeriesView` here, because this component
   * is handed `n` series and the view is one request's answer: with two
   * securities there are two views and one window, so the window is the thing
   * that belongs on the chart and the views are the caller's.
   */
  readonly requested: TimeRange | null;
}

export function ComparisonChart({ series, requested }: ComparisonChartProps) {
  // **The axis comes from above and the height from this element**, which is
  // `PriceChart`'s own arrangement and the reason this component can be dropped
  // beside another plot on the same axis without either knowing the other
  // exists. The role is `"price"` because that is the authoritative slot in
  // `ChartAxis`' own two-slot precedence and this is the only plot under this
  // route's provider — a plot reporting as `"volume"` here would leave the
  // shared width at its unmeasured fallback for ever.
  const { frame: time, report } = useChartAxis();
  const { chartRef, plotRef, plot } = usePlotBox(report, "price");

  const box = { width: time.width, height: plot.height };
  const frame = comparisonFrame(time, plot.height, series);

  // **No `?? ""` since Task 8.5.4**, which the lint rule insisted on and was
  // right to: `ComparisonSeriesList` has at least one entry in both its arms, so
  // the first position cannot be absent and a fallback there would be dead code
  // standing where a reader would read it as a real state.
  const subject = series[0].symbol;
  const alternative = comparisonAlternative(frame.series, subject);

  return (
    <div
      className={cx(
        styles.chart,
        time.density.compact ? styles.compact : undefined,
      )}
      /*
       * **A published attribute rather than a class**, which is the idiom the
       * comparison region's own absence sentence already uses one level up: a
       * CSS-module class name is whatever the test environment's stub decides
       * it is, and every `<svg>` in this product — every `Icon`, for a start —
       * answers `container.querySelector("svg")`. So the thing a test and a
       * probe locate this picture by is a name this component publishes on
       * purpose.
       */
      data-comparison="chart"
      ref={chartRef}
    >
      {/*
       * **The legend, above the plot** (`VISUAL-LANGUAGE.md`'s reserved spec).
       *
       * `aria-hidden` for the value gutter's own reason, stated one component
       * over: it is a label *on a picture* rather than a fact, and read aloud in
       * document order it is a bare ticker with no sentence around it,
       * immediately before a paragraph that says which series are drawn, which
       * is the subject and what each one did. Nothing is lost by hiding it —
       * that is the test this decision has to pass — and what goes is a
       * duplicate.
       *
       * The specimen is a drawn stroke beside a word, which is
       * `ConfidenceMark`'s own idiom reused rather than invented. It takes the
       * class the series itself is drawn with — **off the frame's own `stroke`
       * field** since Task 8.5.4, so a legend entry and the line it is a key to
       * cannot come to disagree about which of them is dashed.
       */}
      <ul aria-hidden="true" className={styles.legend}>
        {frame.series.map((one) => (
          <li className={styles.entry} key={one.symbol}>
            <svg
              className={styles.specimen}
              focusable="false"
              height={SPECIMEN.height}
              width={SPECIMEN.width}
            >
              <line
                className={strokeClass(one)}
                x1={0}
                x2={SPECIMEN.width}
                y1={SPECIMEN.height / 2}
                y2={SPECIMEN.height / 2}
              />
            </svg>
            {one.symbol}
          </li>
        ))}
      </ul>

      <div className={styles.plot} ref={plotRef}>
        {/*
         * `aria-hidden` with `focusable="false"`, exactly as the price plot's
         * canvas is: the picture is not the evidence here either — the claim it
         * is drawn for sits in the column beside it, with its own evidence
         * ledger — and the paragraph below is what a listener is handed.
         */}
        <svg
          aria-hidden="true"
          className={styles.canvas}
          focusable="false"
          height={box.height}
          width={box.width}
        >
          {/*
           * The uncovered ground first, under everything: a statement about the
           * **frame** rather than about any mark on it. Zero of these on a
           * complete answer, one on the ordinary short one, and one across the
           * whole plot where the window holds nothing — which is the state every
           * gated machine is permanently in, and the state this developer's own
           * store is in for any window inside the last seventy sessions.
           */}
          {time.coverage.uncovered.map((span) => (
            <rect
              className={styles.uncovered}
              height={box.height}
              key={span.from}
              width={span.to - span.from}
              x={span.from}
              y={0}
            />
          ))}
          <g shapeRendering="crispEdges">
            {frame.gridlines.map((gridline) => (
              <line
                className={styles.gridline}
                key={gridline.y}
                x1={0}
                x2={box.width}
                y1={gridline.y}
                y2={gridline.y}
              />
            ))}
            {time.seams.map((x) => (
              <line
                className={styles.seam}
                key={x}
                x1={x}
                x2={x}
                y1={0}
                y2={box.height}
              />
            ))}
            {/*
             * **The zero rule — the datum every line here is measured
             * against.** It takes the price plot's own `--chart-reference` ink
             * and `2 4` rhythm rather than a fourth one, because it is the same
             * *kind* of mark doing the same job: a dashed, quiet, chrome-weight
             * horizontal a reader reads the data against. Story 8.5's design
             * work inventories the three rhythms this plot already spends and
             * allocates the two NEW ones (`10 4`, `1 4`) to comparator series —
             * a fourth rhythm for a reference rule would spend a channel on a
             * distinction that does not exist.
             *
             * **It runs the full frame rather than stopping at the coverage
             * edge**, which is the one place this departs from the price plot's
             * own reference rule and does so under §14's rule rather than
             * against it: that rule is *the price the first bar we hold opened
             * at*, a fact about bars, where this is *no change*, a fact about
             * the axis — true across the whole window including the part of it
             * nothing was answered for.
             */}
            {frame.zero !== null && (
              <line
                className={styles.zero}
                x1={0}
                x2={box.width}
                y1={frame.zero}
                y2={frame.zero}
              />
            )}
            {time.coverage.edges.map((x) => (
              <line
                className={styles.coverageEdge}
                key={x}
                x1={x}
                x2={x}
                y1={0}
                y2={box.height}
              />
            ))}
          </g>
          {/*
           * The series, over everything. **No wash under them and no clip for
           * one**: there is no filled area in this plot at all, and the lines
           * themselves stop where their bars do because a point only exists
           * where a bar was placed — so the coverage clip the price plot needs
           * for its fill has nothing to hold here.
           */}
          {frame.series.map(
            (one) =>
              one.path !== null && (
                <path
                  className={strokeClass(one)}
                  d={one.path}
                  key={one.symbol}
                />
              ),
          )}
        </svg>

        {/*
         * **Why the frame is empty, on the frame it is about** — the same
         * component, condition and grain the price plot uses, reused rather
         * than reworded. `PROVENANCE.md`'s own table puts *why is there no
         * picture* at the per-empty-plot grain and gives it exactly one surface,
         * and a second sentence of this product's invented here would be that
         * rule broken in the direction hardest to notice.
         *
         * `stored` is `"unknown"`, which draws the **window** sentence: this
         * route reads no universe at all, so it cannot say whether the store
         * holds nothing for this security or nothing in this window, and
         * `"unknown"` is the answer that claims least (that prop's own docblock
         * carries the degradation rule). It is passed **explicitly** rather than
         * left to the default, for `subjectUntracked={false}`'s own reason one
         * region over: a required-looking decision written out is one the next
         * caller has to take rather than inherit silently.
         */}
        {requested !== null &&
          time.coverage.covered === null &&
          time.coverage.uncovered.length > 0 && (
            <ChartVacancy
              compact={time.density.compact}
              requested={requested}
              stored="unknown"
              subject="bars"
              symbol={subject}
            />
          )}
      </div>

      {/*
       * **The text alternative, in the picture's own place in reading order** —
       * `chart-alternative.ts`' arrangement, and the content half of the
       * accessible repair Story 8.5's design work names: the stroke channel this
       * chart spends has no textual equivalent anywhere on this page, and
       * `comparison-alternative.ts` is where that sentence is built and
       * reasoned about.
       */}
      {alternative !== null && (
        <p className={styles.visuallyHidden}>{alternative}</p>
      )}

      {/*
       * The time axis — the same labels, from the same frame, as the plot on
       * `/securities/:symbol`. A session boundary carries the date and
       * everything between carries a time, and the row is `--chart-filing-lane`
       * tall above the labels rather than flush, for that token's own stated
       * reason.
       */}
      <div aria-hidden="true" className={styles.axis}>
        {time.ticks.map((tick) => (
          <span
            className={cx(
              styles.timeLabel,
              tick.kind === "session" ? styles.sessionLabel : undefined,
              tick.x === 0 ? styles.firstLabel : undefined,
            )}
            key={`${tick.kind}-${String(tick.x)}`}
            style={{ left: `${String(tick.x)}px` }}
          >
            {tick.label}
          </span>
        ))}
      </div>

      <div aria-hidden="true" className={styles.gutter}>
        {frame.gridlines.map(
          (gridline) =>
            gridline.label !== null && (
              <span
                className={styles.valueLabel}
                key={gridline.y}
                style={{ top: `${String(gridline.y)}px` }}
              >
                {gridline.label}
              </span>
            ),
        )}
      </div>
    </div>
  );
}

/**
 * **The class one series is drawn with, from the frame's own answer** (Task
 * 8.5.4).
 *
 * A total map over the closed vocabulary rather than two ternaries, so a third
 * `ComparatorStroke` is a compile error here — the one other place in this
 * product that a stroke means something — rather than a line silently falling
 * back to the subject's own solid.
 *
 * Both call sites take it: the drawn `<path>` and the legend's specimen, which
 * is what makes the key and the line one decision.
 */
function strokeClass(series: ComparisonSeries): string {
  const classes = {
    solid: styles.series,
    dashed: styles.dashed,
    dotted: styles.dotted,
  } satisfies Record<ComparisonSeries["stroke"], string | undefined>;

  return cx(classes[series.stroke]);
}

/**
 * The legend's drawn stroke, in pixels.
 *
 * Here rather than in the stylesheet because an SVG element's own `width` and
 * `height` are coordinates, and `PriceChart.module.css`' own first comment
 * records the rule: **a computed pixel is data rather than design**, so no
 * stylesheet in this tree carries a coordinate and no module here carries a
 * colour. The box is wide enough that a `10 4` dash — the widest comparator
 * rhythm Story 8.5's design work allocates — shows a gap in it, which is the
 * whole job of a specimen.
 */
const SPECIMEN = { width: 18, height: 8 };
