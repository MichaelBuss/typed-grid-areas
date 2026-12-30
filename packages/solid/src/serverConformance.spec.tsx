/**
 * The server rendering suite, in the `unit` project: Node, with this
 * package's JSX compiled for the server. Solid puts each definition's CSS in
 * the `<head>` of a document the app renders.
 */
import { checkedGrid, describeServerRendering } from "@typed-grid-areas/acceptance/conformance";
import { renderToString } from "solid-js/web";
import { createGridComponent } from "./gridComponent.tsx";
import { Document } from "./test-utils/serverApp.tsx";

const Checked = createGridComponent(checkedGrid);

describeServerRendering({
  render: async () => renderToString(() => <Document />),
  renderMiswired: async () =>
    renderToString(() => (
      <Checked>
        <span>stray</span>
      </Checked>
    )),
});
