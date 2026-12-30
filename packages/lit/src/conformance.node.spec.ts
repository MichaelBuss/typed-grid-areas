// The CSS travels in `static styles`, so in the component's declarative shadow root.
import { render } from "@lit-labs/ssr";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import { checkedGrid, describeServerRendering } from "@typed-grid-areas/acceptance/conformance";
import { html } from "lit";
import { createGrid } from "./index.ts";
import { defineServerCard } from "./test-utils/serverCard.ts";

defineServerCard();
const Checked = createGrid(checkedGrid);

describeServerRendering({
  render: () => collectResult(render(html`<server-card></server-card>`)),
  renderMiswired: () => collectResult(render(Checked(html`<span>stray</span>`))),
});
