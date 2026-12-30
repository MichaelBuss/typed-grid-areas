/**
 * Hydrating what the server rendered: the app's HTML and the style tags its
 * document's `<head>` got, rendered in Node by the `renderOnServer` command.
 */
import { describeHydration } from "@typed-grid-areas/acceptance/conformance";
import { hydrate } from "solid-js/web";
import { commands } from "vitest/browser";
import { App } from "./test-utils/serverApp.tsx";

describeHydration(async () => {
  const { styles, app, hydrationScript } = await commands.renderOnServer();
  document.head.insertAdjacentHTML("beforeend", styles);
  const script = document.createElement("script");
  script.textContent = hydrationScript;
  document.head.append(script);
  const container = document.createElement("div");
  container.innerHTML = app;
  document.body.append(container);

  return { root: container, hydrate: async () => hydrate(() => <App />, container) };
});
