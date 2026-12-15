import { describe, expect, it } from "vitest";

import {
  EVIDENCE_ABSENCE_READS,
  NO_EVIDENCE_RECORDED,
  describeEvidenceAbsence,
} from "./evidence-absence.js";
import { TOOL_REFUSAL_CLAIMS } from "./finding-claim.js";
import { TOOL_REFUSALS } from "./investigation.js";

describe("describeEvidenceAbsence", () => {
  it("answers every word in the closed vocabulary with a sentence", () => {
    for (const refusal of TOOL_REFUSALS) {
      const sentence = describeEvidenceAbsence(refusal);

      expect(sentence).toContain(NO_EVIDENCE_RECORDED);
      expect(sentence.endsWith(".")).toBe(true);
      // The slug itself never reaches a reader for a word we DO know.
      expect(sentence).not.toContain(refusal);
    }
  });

  it("reads the four real refusal words Task 8.2.1's own run produced", () => {
    // Verbatim from that task's transcript: `nothing-observed` ×2,
    // `no-distribution`, `no-subject-move`.
    expect(describeEvidenceAbsence("nothing-observed")).toBe(
      "No observation reached this process, so this step recorded no evidence.",
    );
    expect(describeEvidenceAbsence("no-distribution")).toBe(
      "No stored distribution was read, so this step recorded no evidence.",
    );
    expect(describeEvidenceAbsence("no-subject-move")).toBe(
      "No move was read for this security, so this step recorded no evidence.",
    );
  });

  it("is a SECOND grammar rather than the claim's own, for every word", () => {
    // The module's whole argument, as a test: the claim says *what question
    // went unanswered*, and it is drawn on the line directly above the ledger.
    // A sentence here equal to that clause would be one fact with two homes on
    // one row — which is the defect `STEP_FAILED_SENTENCE` already paid for
    // once by composing itself from the row's own description.
    for (const refusal of TOOL_REFUSALS) {
      expect(describeEvidenceAbsence(refusal)).not.toContain(
        TOOL_REFUSAL_CLAIMS[refusal],
      );
    }
  });

  it("carries a word it has not met verbatim rather than guessing one", () => {
    expect(describeEvidenceAbsence("some-fifteenth-word")).toBe(
      "This step recorded no evidence — some-fifteenth-word.",
    );
  });

  it("holds one phrase per refusal and no more", () => {
    expect(Object.keys(EVIDENCE_ABSENCE_READS)).toHaveLength(
      TOOL_REFUSALS.length,
    );
  });
});
