/**
 * The definitions the conformance suite's mounts render. Imports nothing from
 * Vitest, so server fixtures can use them too; server renders and the CSS
 * suite use the PreferenceCard of `./designs.ts`.
 */
import { defineLayout } from "typed-grid-areas";

/** How many PreferenceCards a server render of the suite renders. */
export const SERVER_CARDS = 3;

/** The slot warnings' grid. */
export const checkedGrid = defineLayout({
  areas: ["icon?", "info"],
  layouts: [{ template: "icon info" }],
});

/** Nested into `outerGrid`'s `content`: no breakpoints, so no size container. */
export const panelGrid = defineLayout({
  areas: ["icon?", "title"],
  layouts: [{ template: "icon title" }],
});

/** Nested into `outerGrid`'s `aside`: breakpoints, so it has a size container. */
export const asideGrid = defineLayout({
  areas: ["icon", "info"],
  layouts: [{ template: "info", breakpoints: { "@sm": { template: "icon info" } } }],
});

/** The DOM contract's outer grid. */
export const outerGrid = defineLayout({
  areas: ["input?", "content", "aside"],
  layouts: [{ template: "input content aside" }],
});
