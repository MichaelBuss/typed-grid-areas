import { describeHydration, SERVER_CARDS } from "@typed-grid-areas/acceptance/conformance";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { renderGridStyles } from "./index.ts";
import { Cards } from "./test-utils/cards.ts";

describeHydration(async () => {
  // The server's response, rendered here since the browser can run Vue's server renderer too.
  const ctx = {};
  const html = await renderToString(createSSRApp(Cards, { count: SERVER_CARDS }), ctx);
  document.head.insertAdjacentHTML("beforeend", renderGridStyles(ctx));
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);

  return {
    root: container,
    hydrate: async () => {
      const app = createSSRApp(Cards, { count: SERVER_CARDS });
      app.mount(container);
      return () => app.unmount();
    },
  };
});
