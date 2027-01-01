/** A lazy page whose only CSS is a precompiled definition's. */
import { defineLayout } from "typed-grid-areas";

export const pageGrid = defineLayout({
  areas: ["title", "body"],
  layouts: [{ template: "title / body" }],
});
