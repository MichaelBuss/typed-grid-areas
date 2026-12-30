import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-vue";
import { defineComponent, h, type PropType } from "vue";
import { createGridComponent } from "./index.ts";

const Card = createGridComponent(checkedGrid);

const Checked = defineComponent({
  props: {
    state: { type: Object as PropType<SlotState>, required: true },
    ownGrid: Boolean,
  },
  setup: props => () => {
    const { icon, info, stray } = props.state;
    const slots = () => [
      icon ? h(Card.icon) : null,
      info ? h(Card.info) : null,
      stray ? h("span", "stray") : null,
    ];
    return props.ownGrid
      ? h(Card, { asChild: true }, () => [h("section", slots())])
      : h(Card, slots);
  },
});

describeSlotWarnings(
  async (state, { ownGrid }) => {
    const { rerender } = await render(Checked, { props: { state, ownGrid } });
    return next => rerender({ state: next });
  },
  { remedy: "make it a slot with as-child" },
);
