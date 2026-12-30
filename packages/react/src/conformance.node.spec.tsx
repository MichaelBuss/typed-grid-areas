// React has no server-side collector: React 19 puts each definition's `<style>` in the output itself.
import {
  checkedGrid,
  describeServerRendering,
  SERVER_CARDS,
} from "@typed-grid-areas/acceptance/conformance";
import { renderToString } from "react-dom/server";
import { createGridComponent } from "./gridComponent.tsx";
import { Cards } from "./test-utils/cards.tsx";

const Checked = createGridComponent(checkedGrid);

describeServerRendering({
  render: async () => renderToString(<Cards count={SERVER_CARDS} />),
  renderMiswired: async () =>
    renderToString(
      <Checked>
        <span>stray</span>
      </Checked>,
    ),
});
