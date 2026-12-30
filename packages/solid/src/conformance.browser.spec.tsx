import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { JSX } from "solid-js";
import { render } from "solid-js/web";
import { createGridComponent } from "./gridComponent.tsx";
import { Cards } from "./test-utils/serverApp.tsx";

/** Mounts `code` into a fresh container in the document. */
function mount(code: () => JSX.Element) {
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(code, container);
  return { container, dispose };
}

const Outer = createGridComponent(outerGrid, {
  nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
});

async function mountContract() {
  const { container } = mount(() => (
    <Outer class="outer">
      <Outer.input class="input" />
      <Outer.content class="content">
        <Outer.content.title class="title" />
      </Outer.content>
      <Outer.aside class="aside">
        <Outer.aside.icon class="icon" />
        <Outer.aside.info class="info" />
      </Outer.aside>
    </Outer>
  ));
  return container.firstElementChild!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(async count => mount(() => <Cards count={count} />).dispose);
