/**
 * An app that loads its pages as lazy chunks, as Analog does: the entry has
 * a definition of its own, and imports each page with `import()`.
 */
import { defineLayout } from "typed-grid-areas";

export const shellGrid = defineLayout({
  areas: ["nav", "main"],
  layouts: [{ template: "nav main", columns: "auto 1fr" }],
});

const page = location.hash === "#styled" ? import("./styledPage.ts") : import("./gridPage.ts");
page.then(loaded => console.log(shellGrid, loaded));
