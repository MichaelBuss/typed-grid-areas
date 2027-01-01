/** A lazy page that also imports a stylesheet of its own. */
import "./styledPage.css";
import { defineLayout } from "typed-grid-areas";

export const styledGrid = defineLayout({
  areas: ["aside", "content"],
  layouts: [{ template: "aside content" }],
});
