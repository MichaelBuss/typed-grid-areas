/** The PreferenceCards the conformance suite renders, on the server and in the browser. */
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { defineComponent, h } from "vue";
import { createGridComponent } from "../index.ts";

const Card = createGridComponent(preferenceCardGrid, {
  nest: { content: createGridComponent(preferenceContentGrid) },
});

export const Cards = defineComponent({
  props: { count: { type: Number, required: true } },
  setup: props => () =>
    Array.from({ length: props.count }, () =>
      h(Card, () => [h(Card.content, () => [h(Card.content.information, () => "Weekly digest")])]),
    ),
});
