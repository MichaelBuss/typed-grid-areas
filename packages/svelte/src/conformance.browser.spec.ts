/**
 * Svelte removes a definition's CSS from `<head>` with its last instance (its
 * own `<svelte:head>` behaviour, see `gridComponent.browser.spec.ts`), so
 * "stays after every instance unmounts" is skipped.
 */
import {
  describeCssOnce,
  describeDomContract,
  describeOutput,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-svelte";
import Cards from "./fixtures/Cards.svelte";
import Contract from "./fixtures/Contract.svelte";

async function mountContract() {
  const { container } = await render(Contract);
  return container.firstElementChild!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(
  async count => {
    const { unmount } = await render(Cards, { count });
    return unmount;
  },
  { keptAfterUnmount: false },
);
