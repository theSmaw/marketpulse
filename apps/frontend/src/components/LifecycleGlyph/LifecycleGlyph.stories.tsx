import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";

import gridStyles from "../stories.module.css";
import { LIFECYCLE_STATES, LifecycleGlyph } from "./LifecycleGlyph.js";
import styles from "./LifecycleGlyph.stories.module.css";

// Five states, four silhouettes, and this is the one place all five are visible
// at once.
//
// It is worth having for the reason `Marker`'s own grid is: the two consuming
// surfaces — `InvestigationChecklist`'s step rows and `/`'s `Current
// investigations` rows — each show the states they happen to produce, in their
// own colours, mixed in with their own words. This shows the **language**.
//
// The one comparison this grid exists for is `queued` beside `cancelled`: they
// are the same silhouette on purpose (see the component's header), they never
// appear in one vocabulary, and a reader of this grid should be able to see
// that at a glance rather than discover it in a diff.
//
// **Named decorator rather than an inline one**, which is the documented TS2883
// idiom: an inline decorator makes `meta`'s inferred type unnameable and fails
// `pnpm build` at exit 2.
const withInk: Decorator = (Story) => (
  <div className={styles.ink}>
    <Story />
  </div>
);

const meta = {
  title: "Status/LifecycleGlyph",
  component: LifecycleGlyph,
  parameters: { layout: "padded" },
  decorators: [withInk],
  args: { state: "running" },
} satisfies Meta<typeof LifecycleGlyph>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Queued: Story = { args: { state: "queued" } };
export const Running: Story = { args: { state: "running" } };
export const Completed: Story = { args: { state: "completed" } };
export const Failed: Story = { args: { state: "failed" } };
export const Cancelled: Story = { args: { state: "cancelled" } };

export const AllPermutations: Story = {
  render: () => (
    <div className={gridStyles.grid}>
      {LIFECYCLE_STATES.map((state) => (
        <Fragment key={state}>
          <span className={gridStyles.label}>{state}</span>
          <span className={styles.ink}>
            <LifecycleGlyph state={state} />
          </span>
        </Fragment>
      ))}
    </div>
  ),
};
