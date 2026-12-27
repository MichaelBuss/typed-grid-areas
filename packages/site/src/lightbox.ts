import { defineLayout } from "typed-grid-areas";

export const lightbox = defineLayout({
  areas: ["stage", "chrome"],
  sizeQueries: {
    landscapeCompact: "(max-height: 500px) and (min-aspect-ratio: 3/2)",
  },
  layouts: [
    {
      template: "stage / chrome",
      rows: "minmax(0, 1fr) auto",
      sizeQueries: {
        landscapeCompact: {
          template: "chrome stage",
          rows: "minmax(0, 1fr)",
          columns: "9rem minmax(0, 1fr)",
        },
      },
    },
  ],
});
