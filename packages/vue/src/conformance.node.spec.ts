import {
  checkedGrid,
  describeServerRendering,
  SERVER_CARDS,
} from "@typed-grid-areas/acceptance/conformance";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createGridComponent, renderGridStyles } from "./index.ts";
import { Cards } from "./test-utils/cards.ts";

const Checked = createGridComponent(checkedGrid);

describeServerRendering({
  render: async () => {
    const ctx = {};
    const html = await renderToString(createSSRApp(Cards, { count: SERVER_CARDS }), ctx);
    return renderGridStyles(ctx) + html;
  },
  renderMiswired: () =>
    renderToString(
      createSSRApp(() => h(Checked, () => [h("span", "stray")])),
      {},
    ),
});
