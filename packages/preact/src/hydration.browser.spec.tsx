import { describeHydration, SERVER_CARDS } from "@typed-grid-areas/acceptance/conformance";
import { hydrate, render } from "preact";
import { renderToString } from "preact-render-to-string";
import { createGridStyleSheet } from "./index.ts";
import { Cards } from "./test-utils/cards.tsx";

describeHydration(async () => {
  // The server's response, rendered here since the browser can run Preact's server renderer too.
  const sheet = createGridStyleSheet();
  const body = renderToString(sheet.collect(<Cards count={SERVER_CARDS} />));
  document.head.insertAdjacentHTML("beforeend", sheet.toString());
  const container = document.createElement("div");
  container.innerHTML = body;
  document.body.append(container);

  return {
    root: container,
    hydrate: async () => {
      hydrate(<Cards count={SERVER_CARDS} />, container);
      return () => render(null, container);
    },
  };
});
