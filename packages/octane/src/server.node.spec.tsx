/** @jsxImportSource octane */
/**
 * Where `octane/server` puts the CSS: in the render's `css` (leading a
 * stream's shell), never inline in the markup. The shared server rendering
 * suite (`conformance.node.spec.tsx`) covers the rest.
 */
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { renderToReadableStream, renderToString } from "octane/server";
import { generateCss, gridId } from "typed-grid-areas";
import { Hydrated } from "./test-utils/Hydrated";

const definitions = [preferenceCardGrid, preferenceContentGrid];

describe("server rendering", () => {
  it("returns the CSS in css, and no <style> in html", () => {
    const { html, css } = renderToString(Hydrated);

    for (const definition of definitions) {
      expect(css).toContain(`data-octane="typed-grid-areas-${gridId(definition)}"`);
    }
    expect(html).not.toContain("<style");
  });

  it("leads a stream's shell with the CSS, before the first grid", async () => {
    const stream = await renderToReadableStream(Hydrated);
    const shell = await new Response(stream).text();

    const firstGrid = shell.search(/<[a-z]+ [^>]*data-grid-id="/);
    expect(firstGrid).toBeGreaterThan(-1);
    for (const definition of definitions) {
      const style = shell.indexOf(`data-octane="typed-grid-areas-${gridId(definition)}"`);
      expect(style).toBeGreaterThan(-1);
      expect(style).toBeLessThan(firstGrid);
      expect(shell.split(generateCss(definition))).toHaveLength(2);
    }
  });
});
