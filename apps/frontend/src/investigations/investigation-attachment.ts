// **What the workspace route says when it could not attach to a run** (Task
// 8.1.1) — the pure half, so every sentence and the status→cause mapping are
// provable without rendering anything.
//
// `current-investigations.ts`' own split, one surface over: the sentences sit
// together in one function and the component renders one rather than deciding
// it, which is `topologyFailureSentence`'s shape and `UniverseTable.failedCopy`'s
// before that. The recorded reason is unchanged — a single *something went
// wrong* sends two thirds of its readers somewhere useless.

/**
 * **Why the stream never opened.** Three causes, and the first is the one this
 * story exists for.
 *
 * The split is **not** cosmetic: it decides whether a reader is offered a
 * control. A `not-held` answer will never become a 200, so retrying is a
 * button that cannot help; the other two are ordinary transient states where
 * it can. Story 8.1's own description states the product rule — *a 503 must
 * never read as "this run was evicted"* — and this type is where the two stop
 * being able to share wording.
 */
export type InvestigationAttachmentCause =
  /**
   * A **404**: this backend does not hold an investigation with that id.
   *
   * Indistinguishable by construction from an id that never existed — the
   * store is a 200-entry in-memory map with process lifetime and nothing
   * records that an eviction happened — so the sentence names both
   * possibilities rather than claiming the one it cannot know.
   */
  | "not-held"
  /** Any other status the service answered with: a 5xx, or an ok response
   * carrying no body at all. The service is there and could not open the
   * stream. */
  | "service"
  /** Nothing answered at the address — the `fetch` itself threw. A service
   * that is starting up looks exactly like this. */
  | "unreachable";

/**
 * **The three things this route says when it has no run to draw** — the
 * sentence, whether there is a control, and the reference.
 *
 * `CurrentInvestigationsFailure`'s field set deliberately, minus its
 * `retrying`.
 *
 * **Amended: that omission's reasoning was wrong and the state exists, one
 * level up.** It read *here a retry puts the whole page back into attaching,
 * which the cover already says* — and putting the page back into `attaching`
 * is precisely the defect an independent review found: it unmounted the
 * control the reader had just pressed, dropping focus to `<body>`, and
 * re-showed a cover under a panel headed `Findings`. A retry now keeps this
 * failure on screen and `InvestigationAttachment`'s own `failed` arm carries
 * the `retrying` flag — on the **state** rather than in this record, because
 * it is a fact about an action rather than about a response, which is
 * `toRetryingInvestigationsListView`'s own rule.
 */
export interface InvestigationAttachmentFailure {
  /** One of {@link investigationAttachmentSentence}'s three. */
  readonly sentence: string;
  /** Whether asking again is worth offering — so whether there is a button.
   * `false` for `not-held` and only for `not-held`. */
  readonly retryable: boolean;
  /** The whole correlation id, or `null` where nothing arrived to carry one —
   * which is every `unreachable` case, because there was no response to read a
   * header off. */
  readonly requestId: string | null;
}

/**
 * **What a status the stream never opened on means** (Task 8.1.1).
 *
 * Read off `response.status` rather than off a sentence, which is the whole
 * point of `DecodedInvestigationEvent`'s `unopened` arm carrying the number:
 * a surface that told a 404 from a 503 by matching `"stream answered 404"`
 * would be deciding a product question from a diagnostic string.
 *
 * **Exactly 404 is `not-held`, and nothing else is.** Not `>= 400`, not the
 * 4xx class: a 400 from this route would be a malformed id — a bug in whatever
 * built the address, not an evicted run — and reading it as *we no longer hold
 * this* would tell a reader a comforting falsehood about their own broken
 * link. It is `service` with a retry, which is wrong in the direction that
 * only wastes a press.
 */
export function attachmentCauseOf(
  status: number,
): InvestigationAttachmentCause {
  return status === 404 ? "not-held" : "service";
}

/**
 * **What this route says, per cause** (Task 8.1.1).
 *
 * **Its own nouns, never a copy of the investigations list's three.** *We
 * cannot say what is being investigated* (a region of seven on `/`, describing
 * a list) and *we cannot say whether this investigation exists* (a whole page,
 * describing one run) are different sentences about different subjects, and
 * `investigationsFailureSentence`'s own docblock makes exactly this argument
 * for not sharing with the topology's.
 *
 * **The raw status is nowhere near this screen.** `requestId` is the only
 * internal identifier this product shows — the number is a discriminator for
 * the branch above and never a figure a reader meets.
 */
export function investigationAttachmentSentence(
  cause: InvestigationAttachmentCause,
): string {
  if (cause === "not-held") {
    // **The fact, plainly, and not "an error occurred"** (Story 8.1's AC 4).
    // Three clauses, each of which a reader needs and none of which the other
    // two imply: what is true now, why it can be true of a run they watched
    // finish, and that waiting will not help. The last is the half that is
    // easy to leave out — with no control on screen, a reader who is not told
    // so waits for a page that never comes good, which is the omission
    // `investigationsFailureSentence` records one surface over.
    //
    // It claims **nothing about whether this run ever existed**, because
    // nothing in this product knows: an evicted id and a mistyped one are one
    // answer by construction.
    // **It says `held in memory` rather than `live in memory`, and that is a
    // defect this task's own test caught rather than a style choice.** `live`
    // is this product's reserved word for the market feed, with one home in
    // the status bar — which is on screen, a few centimetres below, on this
    // very route. A sentence using it for *not written to a database* puts two
    // meanings of one word on one screen, which is the collision
    // `one-home-for-the-feed-words` exists to prevent at the producer and
    // nothing was guarding at the prose.
    return "This service is not holding an investigation with that id. Investigations are kept in memory only for as long as the service is running, and only the most recent 200 are kept at all — so a run that has finished, or one started before the service last restarted, is gone rather than hidden. Trying again now would produce the same answer.";
  }

  if (cause === "unreachable") {
    return "Nothing answered at the service’s address, so we cannot say whether this investigation exists. A service that is starting up looks exactly like this.";
  }

  return "The service answered and could not open this investigation’s event stream. This is usually brief.";
}

/** The whole record, from the cause and whatever correlation id arrived with
 * it. One function so no call site decides `retryable` for itself — the
 * coupling between *which cause* and *is there a button* is the product rule
 * Story 8.1 settled, and a component re-deriving it is a second copy of it. */
export function investigationAttachmentFailure(
  cause: InvestigationAttachmentCause,
  requestId: string | null,
): InvestigationAttachmentFailure {
  return {
    sentence: investigationAttachmentSentence(cause),
    retryable: cause !== "not-held",
    requestId,
  };
}
