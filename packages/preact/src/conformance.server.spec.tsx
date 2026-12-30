// The CSS goes through a per-render `createGridStyleSheet()` (ADR 0005).
import {
  checkedGrid,
  describeServerRendering,
  SERVER_CARDS,
} from "@typed-grid-areas/acceptance/conformance";
import { renderToString } from "preact-render-to-string";
import { createGridComponent, createGridStyleSheet } from "./index.ts";
import { Cards } from "./test-utils/cards.tsx";

const Checked = createGridComponent(checkedGrid);

function renderPage(app: preact.VNode) {
  const sheet = createGridStyleSheet();
  const body = renderToString(sheet.collect(app));
  return sheet.toString() + body;
}

describeServerRendering({
  render: async () => renderPage(<Cards count={SERVER_CARDS} />),
  renderMiswired: async () =>
    renderPage(
      <Checked>
        <span>stray</span>
      </Checked>,
    ),
});
