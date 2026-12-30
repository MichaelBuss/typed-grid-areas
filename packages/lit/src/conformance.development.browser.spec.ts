/** A Lit grid is always the `<div>` its function renders, so the own-element case is skipped. */
import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { html, nothing, render } from "lit";
import { createGrid } from "./index.ts";
import { mountInDocument } from "./test-utils/mount.ts";

const Card = createGrid(checkedGrid);

const template = ({ icon, info, stray }: SlotState) =>
  Card(html`
    ${icon ? html`<div data-area=${Card.icon}></div>` : nothing}
    ${info ? html`<div data-area=${Card.info}></div>` : nothing}
    ${stray ? html`<span>stray</span>` : nothing}
  `);

describeSlotWarnings(
  async state => {
    const container = mountInDocument(template(state));
    return next => render(template(next), container);
  },
  { remedy: "make it a slot with data-area=${Grid.<area>}", ownGrid: false },
);
