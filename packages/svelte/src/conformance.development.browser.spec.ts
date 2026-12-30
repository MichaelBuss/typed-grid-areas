import { describeSlotWarnings } from "@typed-grid-areas/acceptance/conformance";
import { tick } from "svelte";
import { render } from "vitest-browser-svelte";
import Checked from "./fixtures/Checked.svelte";

describeSlotWarnings(
  async (state, { ownGrid }) => {
    const { rerender } = await render(Checked, { ...state, ownGrid });
    await tick();
    return async next => {
      await rerender({ ...next, ownGrid });
      await tick();
    };
  },
  { remedy: "make it a slot with a `child` snippet" },
);
