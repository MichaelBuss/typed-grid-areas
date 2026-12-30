import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-vue";
import { h } from "vue";
import { createGridComponent } from "./index.ts";
import { Cards } from "./test-utils/cards.ts";

const Outer = createGridComponent(outerGrid, {
  nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
});

async function mountContract() {
  const { container } = await render(() =>
    h(Outer, { class: "outer" }, () => [
      h(Outer.input, { class: "input" }),
      h(Outer.content, { class: "content" }, () => [h(Outer.content.title, { class: "title" })]),
      h(Outer.aside, { class: "aside" }, () => [
        h(Outer.aside.icon, { class: "icon" }),
        h(Outer.aside.info, { class: "info" }),
      ]),
    ]),
  );
  return container.firstElementChild!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(async count => {
  const { unmount } = await render(Cards, { props: { count } });
  return unmount;
});
