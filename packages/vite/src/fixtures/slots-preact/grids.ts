/** Grid components another module imports, one through a re-export. */
import { createGridComponent } from "@typed-grid-areas/preact";
import { defineLayout } from "typed-grid-areas";

export const Media = createGridComponent(
  defineLayout({ areas: ["image", "caption?"], layouts: [{ template: "image / caption" }] }),
);

export { preferenceContentGrid as contentGrid } from "@typed-grid-areas/acceptance/designs";
