/** @jsxImportSource octane */
// Each definition's CSS travels in the render's `css`.
import { checkedGrid, describeServerRendering } from "@typed-grid-areas/acceptance/conformance";
import { renderToString } from "octane/server";
import { createGridComponent } from "./index";
import { Hydrated } from "./test-utils/Hydrated";

const Checked = createGridComponent(checkedGrid);

describeServerRendering({
  render: async () => {
    const { html, css } = renderToString(Hydrated);
    return css + html;
  },
  renderMiswired: async () =>
    renderToString(() => (
      <Checked>
        <span>stray</span>
      </Checked>
    )),
});
