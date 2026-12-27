import {
  createEvidencedFinding,
  createUnevidencedFinding,
  toFindingId,
  toStepId,
  toTicker,
  toWireFinding,
} from "@marketpulse/shared";

import {
  applyInvestigationEvent,
  optimisticChecklist,
} from "./investigation-checklist-state.js";
import { readInvestigationEvent } from "./investigation-event.js";

import type { StepFinding, ToolRefusal } from "@marketpulse/shared";
import type { StepEvidenceView } from "./investigation-checklist-state.js";

// **Real evidence views, collapsed through the REAL transition** (Task 8.2.3)
// — `src/fixtures/bar-series.ts`' own convention, which this repository states
// as: *a story holds a state the app can reach rather than one somebody typed*.
// The whole chain runs here, with nothing hand-written in the middle:
//
//   createEvidencedFinding / createUnevidencedFinding   (the domain mint)
//     → toWireFinding                                   (the backend's mapper)
//       → JSON.parse(JSON.stringify(…))                 (the socket)
//         → readInvestigationEvent                      (the real decoder)
//           → applyInvestigationEvent                   (the real reducer)
//             → steps[0].evidence                       (a StepEvidenceView)
//
// So a fixture that stops matching what the wire can carry fails to build
// rather than drifting: the decoder refuses a malformed item and the reducer is
// the only thing that mints a `StepEvidenceView` anywhere.
//
// ## Why this file is inside the investigations module and not in `src/fixtures/`
//
// Two of the five stages above are this module's **business**: the decoder and
// the reducer are deliberately not re-exported (see `index.ts`' header), and
// `eslint.config.mjs`' feature-module boundary refuses a deep import from
// outside. A fixture in `src/fixtures/` could therefore only reach them by
// reaching around the boundary or by hand-typing the view — which is the thing
// it exists not to do. The products of the chain are exported through the
// module's own index instead.
//
// ## The source facts are a real run's, verbatim
//
// Task 8.2.1 ran a real `POST /investigations {"symbol":"NVDA"}` against this
// developer's own backend with **no database reachable** (investigation
// `dbe789fc-…`, 2026-12-15T06:39:08Z) and recorded every `FINDING_CREATED`
// frame. That run produces **five** findings, of which **one is evidenced**:
// `MARKET_BREADTH`, whose single item carries `kind`, `source`, `retrievedAt`
// and `rawData` and **nothing else** — no `observedAt`, no `method`, no
// `security`, because breadth is a group fact over the tracked equities. Three
// real absences in one real item, which is the strongest case for AC 3 and the
// exact case AC 5 names, available on any machine.
//
// The other four are refusals with **four distinct words**, all four below.
// The sixth step of that run (`calculate_rolling_correlation` — the seventh
// since Task 8.6.1, and still the only one reading
// `market_bars`) throws rather than refusing with no database, so it produces
// **no finding at all** — `STEP_FAILED`, which is why a row in that state grows
// no disclosure: there is nothing for it to disclose.
//
// ## What is NOT real here, stated rather than implied
//
// The `retrievedAt` instant and the `rawData` reference are the run's own. The
// **ids** are not: `evidenceId` is derived from the finding's id by
// `withStamp`, and the recorded run predates Task 8.2.1's own mint, so its
// frames carry no `evidenceId` at all and would be refused by today's decoder.
// The ids here are therefore minted by the real derivation from a stated
// finding id rather than copied, which is the one place this fixture is a
// reconstruction rather than a recording.
//
// A second fact about the recorded run worth not re-deriving: `market-overview-pass`
// is the **only** source family producible on a storeless machine, because
// `get_market_breadth` reads the retained overview aggregate out of process
// memory. `alpaca:iex`, `alpaca:sip`, `trailing-window` and the
// `<provider>:<feed>` family all need stored bars or baselines and are unit-test
// -only here — `evidence-source.test.ts` covers all five against the real mapper.

/**
 * The step id every fixture here mints against. A real id from the recorded
 * run, reused: the reducer keys `FINDING_CREATED` on the finding's own
 * `stepId`, so one value is what makes each view land on the seeded row.
 *
 * **Through `toStepId` rather than a cast**, and the first draft of this file
 * used `as StepFinding["stepId"]` — which `pnpm invariants`'
 * `two-mint-sites-for-a-finding` went red on, correctly, because that check
 * refuses any shipped line asserting its way into a branded finding type and
 * cannot know whether the asserted field was the id or the whole object. The
 * opaque-id brand has its own one-line mint, exactly as `toFindingId` does.
 */
const FIXTURE_STEP_ID = toStepId("eb844826-b705-4264-8ee5-b8654dca4da3");

function refusalEvidence(
  type: StepFinding["type"],
  claim: string,
  because: ToolRefusal,
): StepEvidenceView {
  return evidenceViewOf(
    createUnevidencedFinding(
      { type, claim, because },
      {
        findingId: toFindingId(`refusal-${because}`),
        stepId: FIXTURE_STEP_ID,
        retrievedAt: new Date("2026-12-15T06:39:08.100Z"),
      },
    ),
  );
}

/**
 * The chain itself — the whole reason this file exists. It throws rather than
 * falling back: a fixture the real decoder refuses is a fixture about nothing,
 * and discovering that at module load is the point.
 */
// **`StepFinding`, not `Finding`** (Task 8.6.3) — every fixture in this file is
// a step's own claim, and the composed arm has no `StepEvidenceView` to build:
// it carries no evidence, no refusal word and no step to land on.
function evidenceViewOf(finding: StepFinding): StepEvidenceView {
  const frame: unknown = JSON.parse(
    JSON.stringify({
      type: "FINDING_CREATED",
      seq: 25,
      investigationId: "dbe789fc-6a8e-45ff-b566-0f1a73095d45",
      finding: toWireFinding(finding),
    }),
  );

  const decoded = readInvestigationEvent(frame);
  if (decoded.kind !== "event" || decoded.event.type !== "FINDING_CREATED") {
    throw new Error("the real decoder refused this fixture's own frame");
  }

  const state = applyInvestigationEvent(
    optimisticChecklist("NVDA"),
    decoded.event,
  );
  const [step] = state.steps;
  if (step?.evidence === undefined) {
    throw new Error("the real reducer wrote no evidence for this fixture");
  }

  return step.evidence;
}

/** The one evidenced finding a real storeless run produces, as the view a
 * surface draws. See this file's header for the transcript it comes from. */
export const BREADTH_EVIDENCE: StepEvidenceView = evidenceViewOf(
  createEvidencedFinding(
    {
      type: "MARKET_BREADTH",
      claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
      confidence: "SUPPORTED",
      evidence: [
        {
          kind: "market_observation",
          source: "market-overview-pass",
          rawData: "market-overview-pass:breadth",
        },
      ],
    },
    {
      findingId: toFindingId("f7165368-d06d-45f0-8966-077696d7d6e2"),
      stepId: FIXTURE_STEP_ID,
      retrievedAt: new Date("2026-12-15T06:39:08.174Z"),
    },
  ),
);

/**
 * **An item carrying every field `Evidence` declares** — the complement of
 * {@link BREADTH_EVIDENCE}, and the one fixture here whose facts no machine in
 * this repository can produce today.
 *
 * It is a real SHAPE rather than a real reading: `tool-return-percentile.ts`
 * writes exactly these fields (a `trailing-window` observation beside an
 * `alpaca:<feed>` baseline with a `method`), and a store with bars is what it
 * takes to see one. Stated plainly rather than presented as a recording —
 * `ANOMALY.md` §0's own rule, that almost every claim in this product is a
 * claim about a *store*.
 */
export const FULL_EVIDENCE: StepEvidenceView = evidenceViewOf(
  createEvidencedFinding(
    {
      type: "PRICE_MOVE",
      claim: "−4.20% over 5 min — 94th of 4,620",
      confidence: "SUPPORTED",
      evidence: [
        {
          kind: "market_observation",
          source: "trailing-window",
          observedAt: new Date("2026-12-15T14:35:00.000Z"),
          security: toTicker("NVDA"),
          rawData: "trailing-window:NVDA",
        },
        {
          kind: "calculated_metric",
          source: "alpaca:sip",
          method: "returnPercentile",
          security: toTicker("NVDA"),
          rawData: "return_baselines:NVDA",
        },
      ],
    },
    {
      findingId: toFindingId("aafe8a58-863e-47eb-b4c3-cf56370894a4"),
      stepId: FIXTURE_STEP_ID,
      retrievedAt: new Date("2026-12-15T06:39:08.120Z"),
    },
  ),
);

/**
 * **The four refusal words that real run produced**, each as the view a
 * surface draws — `nothing-observed` twice over in the transcript, and it is
 * one entry here because the word is what the ledger reads.
 */
export const REFUSAL_EVIDENCE: Readonly<
  Record<
    "nothing-observed" | "no-distribution" | "no-subject-move",
    StepEvidenceView
  >
> = {
  "nothing-observed": refusalEvidence(
    "PRICE_OBSERVATION",
    "Last price — nothing observed to measure",
    "nothing-observed",
  ),
  "no-distribution": refusalEvidence(
    "VOLUME_RATE",
    "Volume rate — no stored distribution to rank against",
    "no-distribution",
  ),
  "no-subject-move": refusalEvidence(
    "RELATIVE_MOVE",
    "Sector comparison — no five-minute move to compare",
    "no-subject-move",
  ),
};
