import { gridMarkup } from "typed-grid-areas/adapter";
import { describe, expect, it } from "vitest";

import { SERVER_CARDS } from "../definitions.ts";
import { NARROW, preferenceCardGrid, preferenceContentGrid, WIDE } from "../designs.ts";

/**
 * Server-only grids: a page of `SERVER_CARDS` PreferenceCards (see
 * `ServerRenders.render`) rendered on the server, and never hydrated.
 * `renderDocument` resolves to the whole HTML document the server sends, with
 * the grid CSS in its `<head>` the way the adapter puts it there.
 *
 * The page is loaded into a frame that runs no script, so the layout seen is
 * the layout of HTML and CSS alone.
 *
 * The grids are found in `scopeOf(page)`, the page itself unless the framework
 * puts them elsewhere.
 */
export function describeServerOnly(
  renderDocument: () => Promise<string>,
  /**
   * Where the grids and their CSS are, when not in the document itself: the
   * shadow root of a Lit component, for one.
   */
  scopeOf: (page: Document) => ParentNode = page => page,
): void {
  describe("server-only grid", () => {
    it("sends no script, so no code of the library reaches the browser", async () => {
      expect(await renderDocument()).not.toMatch(/<script/i);
    });

    it.each([NARROW, WIDE])("lays out at %ipx with no script running", async width => {
      const html = await renderDocument();
      const frame = document.createElement("iframe");
      // No `allow-scripts`: the frame runs no script, and this page can still read its DOM.
      frame.setAttribute("sandbox", "allow-same-origin");
      frame.style.cssText = `width:${width}px;height:600px;border:0`;
      frame.srcdoc = html;
      const loaded = new Promise(resolve =>
        frame.addEventListener("load", resolve, { once: true }),
      );
      document.body.append(frame);

      try {
        await loaded;
        const page = frame.contentDocument!;
        page.body.style.margin = "0";
        const scope = scopeOf(page);

        for (const definition of [preferenceCardGrid, preferenceContentGrid]) {
          const { id, css, elements } = gridMarkup(definition);
          const styles = [...scope.querySelectorAll("style")].filter(style =>
            style.textContent?.includes(id),
          );
          expect(styles).toHaveLength(1);
          expect(styles[0]!.textContent).toContain(css!);
          const selector = Object.entries(elements().grid.attributes)
            .map(([name, value]) => `[${name}="${value}"]`)
            .join("");
          const grids = [...scope.querySelectorAll(selector)];
          expect(grids).toHaveLength(SERVER_CARDS);
          for (const grid of grids) {
            expect(getComputedStyle(grid).display).toBe("grid");
          }
        }

        // The card has no `input`, so its `content` area takes the whole row,
        // and the content grid's only slot, `information`, takes all of that.
        const cards = scope.querySelectorAll(
          Object.entries(gridMarkup(preferenceCardGrid).elements().grid.attributes)
            .map(([name, value]) => `[${name}="${value}"]`)
            .join(""),
        );
        for (const card of cards) {
          const box = card.getBoundingClientRect();
          expect(box.width).toBe(width);
          const information = card.querySelector('[data-area="information"]')!;
          const inner = information.getBoundingClientRect();
          expect(inner.left).toBe(box.left);
          expect(inner.width).toBe(width);
        }
      } finally {
        frame.remove();
      }
    });
  });
}
