/**
 * In Angular every grid is already your own element (`[tgaGrid]` on it), which
 * the other cases cover, so the own-element case is skipped.
 */
import { Component, signal } from "@angular/core";
import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-angular";
import { createGrid, TgaArea, TgaGrid } from "./index.ts";

const Card = createGrid(checkedGrid);

/** What the next `Checked` is created with. */
let initialState: SlotState;

@Component({
  imports: [TgaGrid, TgaArea],
  template: `
    <div [tgaGrid]="Card">
      @if (state().icon) {
        <div [tgaArea]="Card.icon"></div>
      }
      @if (state().info) {
        <div [tgaArea]="Card.info"></div>
      }
      @if (state().stray) {
        <span>stray</span>
      }
    </div>
  `,
})
class Checked {
  protected readonly Card = Card;
  readonly state = signal<SlotState>(initialState);
}

describeSlotWarnings(
  async state => {
    // The first change detection is the one `render` waits for, so the state is set up front.
    initialState = state;
    const { fixture, componentClassInstance } = await render(Checked);
    await fixture.whenStable();
    return async next => {
      componentClassInstance.state.set(next);
      await fixture.whenStable();
    };
  },
  { remedy: "make it a slot with [tgaArea]", ownGrid: false },
);
