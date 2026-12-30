/** The PreferenceCard the conformance suite renders. */
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { createGridComponent } from "../lib/index.ts";

export const Card = createGridComponent(preferenceCardGrid, {
  nest: { content: createGridComponent(preferenceContentGrid) },
});
