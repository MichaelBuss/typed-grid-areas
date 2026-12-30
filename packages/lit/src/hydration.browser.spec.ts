/**
 * Hydration of `@lit-labs/ssr` output with `@lit-labs/ssr-client`: a
 * component whose grids were rendered on the server takes over its
 * declarative shadow root without errors. Hydration support has to load
 * before Lit itself, so it's the first import.
 */
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import { describeHydration } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";
import { defineServerCard, ServerCard } from "./test-utils/serverCard.ts";
import { settle } from "./test-utils/mount.ts";

declare module "vitest/browser" {
  interface BrowserCommands {
    renderOnServer: () => Promise<string>;
  }
}

/** The server's `<server-card>` put into the document, and how to hydrate it. */
async function loadServerCard() {
  const container = document.createElement("div");
  document.body.append(container);
  container.setHTMLUnsafe(await commands.renderOnServer());
  const card = container.querySelector("server-card") as ServerCard;
  const hydrate = async () => {
    defineServerCard();
    await card.updateComplete;
    await settle();
  };
  return { container, card, root: card.shadowRoot!, hydrate };
}

// First, while `<server-card>` isn't defined yet.
describeHydration(async () => {
  const { container, root, hydrate } = await loadServerCard();
  return {
    root,
    hydrate: async () => {
      await hydrate();
      return () => container.remove();
    },
  };
});

describe("a hydrated component", () => {
  it("adopts no further grid sheet, and updates like a client-rendered one", async () => {
    const { container, card, root, hydrate } = await loadServerCard();
    await hydrate();
    // `gridStyles` is in `static styles`.
    const staticSheets = ServerCard.elementStyles.map(style =>
      style instanceof CSSStyleSheet ? style : style.styleSheet,
    );
    expect(root.adoptedStyleSheets).toEqual(staticSheets);

    card.tagged = true;
    await card.updateComplete;
    await settle();

    expect(root.querySelector("[data-area=cardTag]")?.textContent).toBe("New");
    expect(root.adoptedStyleSheets).toEqual(staticSheets);
    container.remove();
  });
});
