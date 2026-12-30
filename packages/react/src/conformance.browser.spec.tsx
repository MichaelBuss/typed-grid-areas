import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-react";
import { createGridComponent } from "./gridComponent.tsx";
import { Cards } from "./test-utils/cards.tsx";

const Outer = createGridComponent(outerGrid, {
  nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
});

async function mountContract() {
  const { container } = await render(
    <Outer className="outer">
      <Outer.input className="input" />
      <Outer.content className="content">
        <Outer.content.title className="title" />
      </Outer.content>
      <Outer.aside className="aside">
        <Outer.aside.icon className="icon" />
        <Outer.aside.info className="info" />
      </Outer.aside>
    </Outer>,
  );
  return container.firstElementChild!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(async count => {
  const { unmount } = await render(<Cards count={count} />);
  return unmount;
});
