/** A module where a parameter shadows the grid's name: its slots stay components. */
import type { ReactNode } from "react";
import { Media } from "./grids.ts";

function caption(Media: { caption: (props: { children: ReactNode }) => ReactNode }) {
  return <Media.caption>shadowed</Media.caption>;
}

export const shadowed = () => caption(Media);
