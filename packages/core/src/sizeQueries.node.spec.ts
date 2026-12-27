/**
 * What a precompiled definition is built from (ADR 0008): the CSS and markup,
 * produced in Node with no DOM, as at build time.
 */
import { gridMarkup, gridStyleTags } from "./adapter/index.ts";
import { defineLayout } from "./defineLayout.ts";

const sized = defineLayout({
  areas: ["a", "b"],
  sizeQueries: { short: "(max-height: 300px)" },
  layouts: [{ template: "a / b", sizeQueries: { short: { template: "a b" } } }],
});
const responsive = defineLayout({
  areas: ["a", "b"],
  layouts: [{ template: "a / b", breakpoints: { "@sm": { template: "a b" } } }],
});
const flat = defineLayout({ areas: ["a", "b"], layouts: [{ template: "a b" }] });

describe("CSS and markup produced outside a browser", () => {
  it("include the size query CSS and a `size` container", () => {
    const { id, css, elements } = gridMarkup(sized);
    const query = `@container grid-${id} ((max-height: 300px))`;

    expect(typeof document).toBe("undefined");
    expect(css).toContain(query);
    expect(gridStyleTags([sized])).toContain(query);
    expect(elements().sizeContainer!.style).toMatchObject({
      containerType: "size",
      containerName: `grid-${id}`,
      height: "100%",
    });
    expect(elements().sizeContainer!.styleText).toMatch(/^container-type: size;.* height: 100%;/);
  });

  it("are unchanged for a definition with only breakpoints", () => {
    const { id, css, elements } = gridMarkup(responsive);

    expect(css).toContain(`@container grid-${id} (min-width: 24rem)`);
    expect(css).not.toContain("height");
    expect(elements().sizeContainer!.styleText).toBe(
      `container-type: inline-size; container-name: grid-${id}; display: grid; ` +
        "grid-template-columns: minmax(0, 1fr);",
    );
  });

  it("are unchanged for a definition with neither", () => {
    const { css, elements } = gridMarkup(flat);

    expect(css).not.toContain("@container");
    expect(elements().sizeContainer).toBeUndefined();
  });
});
