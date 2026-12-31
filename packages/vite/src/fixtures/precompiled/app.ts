/**
 * An app whose every definition the plugin can precompile: the acceptance
 * designs, all literals, and one here whose areas and size query are
 * constants declared in this file, and which is mirrored.
 */
import { createGridComponent } from "@typed-grid-areas/react";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { defineLayout } from "typed-grid-areas";

const areas = ["photo", "caption?"] as const;
const short = "(max-height: 20rem)";

export const photoGrid = defineLayout({
  areas,
  sizeQueries: { short },
  mirror: '[data-controls="right"] &',
  layouts: [
    {
      template: `photo / caption`,
      rows: "minmax(0, 1fr) auto",
      sizeQueries: { short: { template: "photo caption", columns: "1fr 1fr" } },
    },
  ],
});

export const PreferenceCard = createGridComponent(preferenceCardGrid);
export const PreferenceContent = createGridComponent(preferenceContentGrid);
export const Photo = createGridComponent(photoGrid);
