/**
 * A server-only grid: rendered on the server, never hydrated (`@defer (hydrate
 * never)`, Angular 19+, or a page that skips `provideClientHydration()`). The
 * page is rendered in Node by the `renderServerOnly` command; the grid CSS is
 * in the document it returns.
 */
import { describeServerOnly } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    renderServerOnly: () => Promise<string>;
  }
}

describeServerOnly(() => commands.renderServerOnly());
