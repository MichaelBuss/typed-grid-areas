/**
 * Client hydration of a server-rendered page: the server renders the app in
 * Node (the `renderOnServer` command), this page loads that HTML as a
 * browser would, and the client app hydrates it.
 */
import { describeHydration } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";
import { bootstrap } from "./test-utils/serverApp.ts";

declare module "vitest/browser" {
  interface BrowserCommands {
    renderOnServer: () => Promise<string>;
  }
}

/** A copy of a server-rendered node for this page; scripts run, as they would on load. */
function load(node: Node): Node {
  if (node instanceof HTMLScriptElement) {
    const script = document.createElement("script");
    for (const { name, value } of Array.from(node.attributes)) {
      script.setAttribute(name, value);
    }
    script.textContent = node.textContent;
    return script;
  }
  return document.importNode(node, true);
}

/** Puts a server-rendered page's head and body into this page. */
function loadPage(html: string): void {
  const server = new DOMParser().parseFromString(html, "text/html");
  document.head.append(...Array.from(server.head.childNodes, load));
  document.body.append(...Array.from(server.body.childNodes, load));
}

describeHydration(async () => {
  loadPage(await commands.renderOnServer());

  return {
    root: document.querySelector("app-root")!,
    hydrate: async () => {
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      const app = await bootstrap();
      await app.whenStable();
      expect(log).toHaveBeenCalledWith(expect.stringMatching(/^Angular hydrated 1 component\(s\)/));
      expect(log).toHaveBeenCalledWith(expect.stringContaining("0 component(s) were skipped"));
      return () => app.destroy();
    },
  };
});
