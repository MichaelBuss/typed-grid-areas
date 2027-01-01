/**
 * A server-only grid: `@lit-labs/ssr` output with declarative shadow DOM,
 * loaded without the client script (no hydration support, and the component
 * is never defined in the page). The page is rendered in Node by the
 * `renderOnServer` command; the grid CSS is in the shadow root.
 */
import { describeServerOnly } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    renderOnServer: () => Promise<string>;
  }
}

describeServerOnly(
  async () =>
    `<!doctype html><html><head></head><body>${await commands.renderOnServer()}</body></html>`,
  page => page.querySelector("server-card")!.shadowRoot!,
);
