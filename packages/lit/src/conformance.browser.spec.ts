import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { html, nothing, render } from "lit";
import { createGrid } from "./index.ts";
import { Card } from "./test-utils/serverCard.ts";
import { mountInDocument, settle } from "./test-utils/mount.ts";

const Outer = createGrid(outerGrid, {
  nest: { content: createGrid(panelGrid), aside: createGrid(asideGrid) },
});

async function mountContract() {
  const container = mountInDocument(
    Outer(
      html`
        <div data-area=${Outer.input} class="input"></div>
        ${Outer.content(html`<div data-area=${Outer.content.title} class="title"></div>`, {
          class: "content",
        })}
        ${Outer.aside(
          html`<div data-area=${Outer.aside.icon} class="icon"></div>
            <div data-area=${Outer.aside.info} class="info"></div>`,
          { class: "aside" },
        )}
      `,
      { class: "outer" },
    ),
  );
  await settle();
  return container.firstElementChild!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

describeCssOnce(async count => {
  const card = () =>
    Card(html`${Card.content(html`<div data-area=${Card.content.information}></div>`)}`);
  const container = mountInDocument(html`${Array.from({ length: count }, card)}`);
  await settle();
  return () => render(nothing, container);
});
