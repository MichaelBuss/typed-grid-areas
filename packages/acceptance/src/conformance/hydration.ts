import { type GridConfig } from "typed-grid-areas";
import { gridMarkup } from "typed-grid-areas/adapter";
import { describe, expect, it, vi } from "vitest";

import { preferenceCardGrid, preferenceContentGrid } from "../designs.ts";
import { SERVER_CARDS } from "./serverRendering.ts";

/** A server-rendered page, put into this document. */
export type ServerPage = {
  /** Where its grids are: an element, or a shadow root. */
  root: Element | ShadowRoot;
  /** Hydrates it, resolving once done to a function that disposes of the app. */
  hydrate: () => Promise<() => unknown>;
};

/**
 * Hydration of a page of `SERVER_CARDS` PreferenceCards (see
 * `ServerRenders.render`). `load` puts the server's response into the
 * document as a browser would get it; the suite removes what it added.
 */
export function describeHydration(load: () => Promise<ServerPage>): void {
  describe("hydration", () => {
    it("keeps the server's grids and style tags, adds none, and logs no errors", async () => {
      const before = new Set([...document.head.childNodes, ...document.body.childNodes]);
      const { root, hydrate } = await load();
      const definitions: Array<GridConfig<string>> = [preferenceCardGrid, preferenceContentGrid];
      const styleTags = (definition: GridConfig<string>) =>
        [
          ...new Set([...document.querySelectorAll("style"), ...root.querySelectorAll("style")]),
        ].filter(style => style.textContent?.includes(gridMarkup(definition).id));
      const grids = (definition: GridConfig<string>) =>
        Object.entries(gridMarkup(definition).elements().grid.attributes).flatMap(
          ([name, value]) => [...root.querySelectorAll(`[${name}="${value}"]`)],
        );
      const serverStyles = definitions.map(styleTags);
      const serverGrids = definitions.map(grids);
      expect(serverStyles.map(tags => tags.length)).toEqual([1, 1]);
      expect(serverGrids.map(elements => elements.length)).toEqual([SERVER_CARDS, SERVER_CARDS]);
      const error = vi.spyOn(console, "error");
      const warn = vi.spyOn(console, "warn");

      const dispose = await hydrate();

      try {
        definitions.forEach((definition, index) => {
          const tags = styleTags(definition);
          expect(tags).toHaveLength(1);
          expect(tags[0]).toBe(serverStyles[index]![0]);
          grids(definition).forEach((grid, i) => expect(grid).toBe(serverGrids[index]![i]));
          expect(grids(definition)).toHaveLength(SERVER_CARDS);
        });
        expect(error).not.toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();
      } finally {
        await dispose();
        for (const node of [...document.head.childNodes, ...document.body.childNodes]) {
          if (!before.has(node)) {
            node.remove();
          }
        }
        vi.restoreAllMocks();
      }
    });
  });
}
