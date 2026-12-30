import { describeServerRendering } from "@typed-grid-areas/acceptance/conformance";
import { render } from "svelte/server";
import Checked from "./fixtures/Checked.svelte";
import ServerCards from "./fixtures/ServerCards.svelte";

describeServerRendering({
  render: async () => {
    const { head, body } = render(ServerCards);
    return head + body;
  },
  renderMiswired: async () => render(Checked, { props: { info: false, stray: true } }),
});
