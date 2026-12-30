/**
 * Hydrating server-rendered grids: the client adopts the style tag the server
 * rendered instead of adding a second one.
 */
import { describeHydration } from "@typed-grid-areas/acceptance/conformance";
import { hydrateRoot } from "octane";
import { commands } from "vitest/browser";
import { Hydrated } from "./test-utils/Hydrated";

declare module "vitest/browser" {
  interface BrowserCommands {
    renderOnServer: (path: string, exportName: string) => Promise<{ html: string; css: string }>;
  }
}

describeHydration(async () => {
  const { html, css } = await commands.renderOnServer("src/test-utils/Hydrated.tsx", "Hydrated");
  document.head.insertAdjacentHTML("beforeend", css);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);

  return {
    root: container,
    hydrate: async () => {
      const root = hydrateRoot(container, Hydrated);
      return () => root.unmount();
    },
  };
});
