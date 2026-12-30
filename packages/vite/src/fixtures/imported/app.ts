import { createGridComponent } from "@typed-grid-areas/react";
import { defineLayout } from "typed-grid-areas";
import { areas } from "./areas.ts";

export const Article = createGridComponent(
  defineLayout({ areas, layouts: [{ template: "title / body" }] }),
);
