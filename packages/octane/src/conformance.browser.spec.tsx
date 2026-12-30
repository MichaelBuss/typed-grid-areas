/** @jsxImportSource octane */
import { render } from "@octanejs/testing-library";
import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { createGridComponent } from "./index";
import { Cards } from "./test-utils/Hydrated";

const Outer = createGridComponent(outerGrid, {
  nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
});

async function mountContract() {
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
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(async count => render(<Cards count={count} />).unmount);
