import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-preact";
import { createGridComponent } from "./index.ts";
import { Cards } from "./test-utils/cards.tsx";

const Outer = createGridComponent(outerGrid, {
  nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
});

describeDomContract(async () => {
  const { container } = render(
    <Outer class="outer">
      <Outer.input class="input" />
      <Outer.content class="content">
        <Outer.content.title class="title" />
      </Outer.content>
      <Outer.aside class="aside">
        <Outer.aside.icon class="icon" />
        <Outer.aside.info class="info" />
      </Outer.aside>
    </Outer>,
  );
  return container.firstElementChild!;
});

describeCssOnce(async count => render(<Cards count={count} />).unmount);
