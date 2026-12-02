import { Icon } from "../Icon/Icon.js";
import { Marker } from "../Marker/Marker.js";

// **One home for *what a lifecycle state looks like*** — extracted from
// `InvestigationChecklist`'s own `StepGlyph` on 2026-12-02 (Task 7.6.1),
// rather than copied into the second surface that needed it.
//
// ## Why an extraction and not a second mapping
//
// `/`'s `Current investigations` region draws one row per investigation with a
// glyph and a word; the checklist draws one row per **step** with a glyph and a
// word. The two vocabularies are deliberately separate — `Investigation` and
// `Step` are two status unions and always have been — but the **silhouettes**
// are one language, and a second author remembering it is exactly the cost
// `Marker`'s own header describes paying three times over. `DirectionGlyph` is
// this repository's precedent: it was **extracted** from `PriceChange` for
// `Unusual`'s row rather than respelled.
//
// So this owns the shape per state and nothing else. Each consumer keeps its
// own status union, its own words and its own mapping onto the five states
// here — which is the division `Marker` already draws one level down, moved up
// by exactly one step.
//
// ## Four silhouettes for five states, and the collision is deliberate
//
// `queued` and `cancelled` both draw `dashed`, which is `Marker`'s own meaning
// for it — *not yet*, *did not happen*. The two never appear in one
// vocabulary: `queued` exists only on a `Step` and `cancelled` only reaches a
// glyph at the investigation level, so no surface draws both. **The word beside
// it is what distinguishes them in every state**, which is this product's
// standing rule rather than this component's preference — colour is never the
// sole encoding of anything, and neither is a silhouette.
//
// ## Shape and nothing else
//
// No member here sets a colour: `Icon` draws in `currentColor` and `Marker`'s
// tones come from `--marker-color`, which the **consumer** sets on the element
// carrying its own state class. So the five states are distinguishable in
// greyscale, and a consumer that forgets the token renders an invisible marker
// — a cost `Marker`'s header already states, and the workshop is the check.

/**
 * The lifecycle states this product draws a glyph for, across both
 * granularities.
 *
 * It is the **union** of `StepStatus` and `InvestigationStatus`' own drawable
 * members rather than either one of them, and it is spelled out here rather
 * than derived: a derived union would silently grow a member the day either
 * vocabulary does, and what a new state looks like is a decision rather than a
 * consequence. `awaiting_user` is deliberately absent — it has no producer
 * anywhere in this epic, and its consumer maps it onto one of these rather than
 * this component guessing a silhouette for a state nothing can reach.
 */
export const LIFECYCLE_STATES = [
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
] as const;

export type LifecycleState = (typeof LIFECYCLE_STATES)[number];

/**
 * One state's silhouette.
 *
 * A `switch` with a `never` default rather than a map or nested ternaries: a
 * sixth state is a compile error here naming itself, which is the totality
 * check `STEP_STATUS_LABEL`'s own `satisfies Record<…>` idiom provides one
 * layer up. It was two nested ternaries in `StepGlyph` until `failed` arrived,
 * which is the shape that silently draws a running step's ring for a status
 * nobody considered.
 */
export function LifecycleGlyph({ state }: { readonly state: LifecycleState }) {
  switch (state) {
    case "queued":
      return <Marker shape="dashed" />;
    case "running":
      return <Marker shape="ring" />;
    case "completed":
      return <Icon name="check" />;
    case "failed":
      return <Icon name="alert" />;
    case "cancelled":
      return <Marker shape="dashed" />;
    default: {
      const unhandled: never = state;
      return unhandled;
    }
  }
}
