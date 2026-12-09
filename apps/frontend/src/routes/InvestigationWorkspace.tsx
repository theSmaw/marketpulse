import { Link } from "react-router";

import { linkClassName } from "../components/Button/Button.js";
import { PageHeader } from "../components/PageHeader/PageHeader.js";
import { PATHS } from "./paths.js";
import styles from "./routes.module.css";

// PRODUCT_SPEC.md §8.2 — "Why might this be happening?", and the spec calls it
// the core product.
//
// **It stopped being a `Placeholder` on 2026-12-09 (Task 8.1.1), and it did not
// become a list.** The real workspace is `/investigations/:id`, one run read in
// depth; this address has no id after it, so what it owes a reader is **where
// an investigation comes from** — which is a stated absence, Story 8.1's own
// Gate 1 decision 3, and the shape `Market topology` and `Current
// investigations` already use for one: a sentence, a destination, no retry
// control.
//
// ## Why not a list of investigations here
//
// `/`'s `Current investigations` region already lists up to five with a stated
// denominator (Story 7.6). A second list at this address would be a second home
// for one fact, which is ADR 0029's own rule — *one fact has one home* — and
// the duplication this product has had to delete twice already (the bar panel's
// own feed line, the search note's second sentence).
//
// ## And this one DOES point at another surface's control
//
// `current-investigations.ts`' `NO_INVESTIGATIONS` deliberately refuses to say
// *press Investigate on a security page*, because that region sits on a screen
// where no such control exists — the defect the defaulted search note shipped
// once, whose reversal trigger was *the second sentence in the product pointing
// at another surface's control*.
//
// That trigger does not fire here, and the difference is the **link**. The
// sentence below does not ask a reader to go and find a control: it names the
// screen, carries a real `<Link>` to it, and the control is on the screen the
// link opens. A reader following it arrives where `Investigate` is. The refused
// version was a sentence with nothing to click.
//
// The anchor carries `Button`'s classes through `linkClassName` rather than
// being a `<button>` with an `onClick` that navigates — `NotFound`'s own
// recorded reason, and `one-home-for-imperative-navigation` is what keeps it
// true across three trees: an anchor styled as a control keeps middle-click,
// copy-link-address and the status bar; a button that navigates has none of
// them.
export function InvestigationWorkspace() {
  return (
    <div className={styles.route}>
      {/*
       * **The title is unchanged, and that is on purpose.** It is the
       * masthead's own label for this destination (`AppHeader`'s `NAV_ITEMS`),
       * so the page a reader lands on names itself the way the thing they
       * pressed did. It is also what `App.test.tsx`'s *every declared path has
       * a distinct `<h1>`* walk identifies this route by, and what two deployed
       * browser specs assert by name.
       *
       * The `eyebrow` is gone with the `Placeholder`: an eyebrow on a screen
       * whose title already says what it is, is decoration
       * (`PageHeaderProps.eyebrow`'s own rule), and the word `Placeholder`
       * above a page that now says something real would be the one reading it
       * must not have.
       */}
      <PageHeader
        title="Investigation Workspace"
        description="An investigation is one security’s unusual behaviour, read against the evidence for it — the steps that were run, what each one found, and how confident the finding is. Every investigation starts from a security’s own page, and this screen is where one is read in full."
      />
      <p className={styles.actions}>
        <Link className={linkClassName("secondary")} to={PATHS.securities}>
          Go to Security Explorer
        </Link>
      </p>
    </div>
  );
}
