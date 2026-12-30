import { describeHydration, SERVER_CARDS } from "@typed-grid-areas/acceptance/conformance";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Cards } from "./test-utils/cards.tsx";

describeHydration(async () => {
  // React 19 puts the style tags ahead of the markup; a framework sends them in `<head>`.
  const server = renderToString(<Cards count={SERVER_CARDS} />);
  const styles = /^(?:<style[^>]*>[\s\S]*?<\/style>)+/.exec(server)![0];
  document.head.insertAdjacentHTML("beforeend", styles);
  const container = document.createElement("div");
  container.innerHTML = server.slice(styles.length);
  document.body.append(container);

  return {
    root: container,
    hydrate: async () => {
      // Without this, React reports a mismatch with `reportError`, not the console.
      const root = hydrateRoot(container, <Cards count={SERVER_CARDS} />, {
        onRecoverableError: error => console.error(error),
      });
      await new Promise(resolve => setTimeout(resolve, 50));
      return () => root.unmount();
    },
  };
});
