/**
 * Server rendering with `render` from `svelte/server`: where the CSS goes,
 * for nested grids too.
 */
import { render } from "svelte/server";
import { gridId } from "typed-grid-areas";
import { gridStyleTags } from "typed-grid-areas/adapter";
import { cardGrid, contentGrid, responsiveGrid } from "./fixtures/grids.ts";
import Markup from "./fixtures/Markup.svelte";

/** How often `text` occurs in `html`. */
const count = (html: string, text: string) => html.split(text).length - 1;

describe("server rendering", () => {
  it("renders every definition's CSS once, nested grids' included", () => {
    const { head } = render(Markup);

    // Card, Responsive, Nested and its content grid; Responsive is also nested.
    expect(count(head, "<style")).toBe(4);
    for (const definition of [cardGrid, contentGrid, responsiveGrid]) {
      expect(count(head, gridStyleTags([definition]))).toBe(1);
    }
  });
});
