import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";
import { createGridComponent } from "./gridComponent.tsx";

const Card = createGridComponent(checkedGrid);

const disposers: Array<() => void> = [];

afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose());
});

describeSlotWarnings(
  async (initial, { ownGrid }) => {
    const [state, setState] = createSignal<SlotState>(initial);
    const slots = () => (
      <>
        <Show when={state().icon}>
          <Card.icon />
        </Show>
        <Show when={state().info}>
          <Card.info />
        </Show>
        <Show when={state().stray}>
          <span>stray</span>
        </Show>
      </>
    );
    const container = document.createElement("div");
    document.body.append(container);
    const dispose = render(
      () => (ownGrid ? <Card as="section">{slots()}</Card> : <Card>{slots()}</Card>),
      container,
    );
    disposers.push(() => {
      dispose();
      container.remove();
    });
    return next => setState(next);
  },
  { remedy: "make it a slot with `as`" },
);
