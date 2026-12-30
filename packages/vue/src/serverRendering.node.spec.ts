/**
 * `renderGridStyles` across server renders: what the shared server rendering
 * suite (`conformance.node.spec.ts`) doesn't cover.
 */
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { defineLayout } from "typed-grid-areas";
import { gridStyleTags } from "typed-grid-areas/adapter";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createGridComponent, renderGridStyles } from "./index.ts";
import { Cards } from "./test-utils/cards.ts";

const cardStyles = gridStyleTags([preferenceCardGrid, preferenceContentGrid]);

async function renderStyles() {
  const ctx = {};
  await renderToString(createSSRApp(Cards, { count: 1 }), ctx);
  return renderGridStyles(ctx);
}

describe("server rendering", () => {
  it("keeps each request's definitions to itself", async () => {
    const otherGrid = defineLayout({ areas: ["a", "b"], layouts: [{ template: "b a" }] });
    const Other = createGridComponent(otherGrid);
    const ctx = {};
    await renderToString(
      createSSRApp(() => h(Other, () => [h(Other.a), h(Other.b)])),
      ctx,
    );

    expect(renderGridStyles(ctx)).toBe(gridStyleTags([otherGrid]));
    expect(await renderStyles()).toBe(cardStyles);
  });

  it("has no styles for a context nothing rendered with", () => {
    expect(renderGridStyles({})).toBe("");
  });
});
