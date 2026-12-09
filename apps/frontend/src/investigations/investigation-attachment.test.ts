import { describe, expect, it } from "vitest";

import {
  attachmentCauseOf,
  investigationAttachmentFailure,
  investigationAttachmentSentence,
  type InvestigationAttachmentCause,
} from "./investigation-attachment.js";
import { investigationsFailureSentence } from "./current-investigations.js";

// The workspace route's own three sentences and the one branch that decides
// whether a reader is offered a control (Task 8.1.1).

const CAUSES: readonly InvestigationAttachmentCause[] = [
  "not-held",
  "service",
  "unreachable",
];

describe("attachmentCauseOf", () => {
  it("reads 404 as an id this service does not hold", () => {
    expect(attachmentCauseOf(404)).toBe("not-held");
  });

  // **Exactly 404 and nothing else**, which is the branch's own stated rule.
  // A 400 is a malformed id — a broken link, not an evicted run — and reading
  // it as *we no longer hold this* would tell a reader a comforting falsehood
  // about an address they built wrong.
  it.each([400, 401, 403, 409, 410, 500, 502, 503, 200])(
    "reads %i as the service rather than as an evicted run",
    (status) => {
      expect(attachmentCauseOf(status)).toBe("service");
    },
  );
});

describe("investigationAttachmentSentence", () => {
  it("says what a 404 means plainly, and says that waiting will not help", () => {
    const sentence = investigationAttachmentSentence("not-held");

    // The three clauses AC 4 asks for, each of which the other two do not
    // imply: what is true now, why it can be true of a run the reader watched
    // finish, and that trying again is pointless.
    expect(sentence).toContain("not holding an investigation with that id");
    expect(sentence).toContain("200");
    expect(sentence).toContain(
      "Trying again now would produce the same answer",
    );
  });

  it("never says an error occurred, and never claims the run failed", () => {
    // AC 4's own wording — *one sentence naming the fact plainly (not "an
    // error occurred")* — and AC 5's, which forbids this sentence from being
    // reachable for a stream that merely ended: *never "this investigation
    // failed"*.
    for (const cause of CAUSES) {
      const sentence = investigationAttachmentSentence(cause);
      expect(sentence).not.toMatch(/error/iu);
      expect(sentence).not.toMatch(/failed/iu);
      expect(sentence).not.toMatch(/something went wrong/iu);
    }
  });

  // **The whole point of the `status` field.** A 503 reading as *this run was
  // evicted* is the defect Story 8.1's description names by hand, and the only
  // thing standing between the two is that they are different strings.
  it("gives the three causes three sentences that share no wording", () => {
    const sentences = CAUSES.map((cause) =>
      investigationAttachmentSentence(cause),
    );

    expect(new Set(sentences).size).toBe(CAUSES.length);

    // Stronger than distinctness: no sentence is a substring of another, so
    // one cannot be the other with a clause appended.
    for (const one of sentences) {
      const others = sentences.filter((other) => other !== one);
      for (const other of others) {
        expect(other).not.toContain(one);
      }
    }
  });

  // **Its own nouns, never a copy of the investigations list's three.** *We
  // cannot say what is being investigated* (a region of seven on `/`,
  // describing a list) and *we cannot say whether this investigation exists*
  // (a whole page, describing one run) are different claims about different
  // subjects, and the two surfaces can be reached in one session.
  it("shares no sentence with the investigations-list region", () => {
    const theirs = new Set([
      investigationsFailureSentence("unreachable", false),
      investigationsFailureSentence("answered-badly", true),
      investigationsFailureSentence("answered-badly", false),
    ]);

    for (const cause of CAUSES) {
      expect(theirs.has(investigationAttachmentSentence(cause))).toBe(false);
    }
  });

  // `one-apostrophe-in-the-product-voice`'s rule, asserted where the strings
  // are rather than only in the invariant that sweeps the tree.
  it("spells an apostrophe in the product's own voice", () => {
    for (const cause of CAUSES) {
      expect(investigationAttachmentSentence(cause)).not.toContain("'");
    }
  });
});

describe("investigationAttachmentFailure", () => {
  it("offers no retry for an id this service does not hold", () => {
    expect(investigationAttachmentFailure("not-held", "req-1")).toStrictEqual({
      sentence: investigationAttachmentSentence("not-held"),
      retryable: false,
      requestId: "req-1",
    });
  });

  it("offers a retry for every cause that can answer differently", () => {
    for (const cause of CAUSES.filter((it) => it !== "not-held")) {
      expect(investigationAttachmentFailure(cause, null).retryable).toBe(true);
    }
  });

  it("carries the correlation id through whole, or null where none arrived", () => {
    expect(
      investigationAttachmentFailure("service", "req-abc-123").requestId,
    ).toBe("req-abc-123");
    expect(investigationAttachmentFailure("unreachable", null).requestId).toBe(
      null,
    );
  });
});
