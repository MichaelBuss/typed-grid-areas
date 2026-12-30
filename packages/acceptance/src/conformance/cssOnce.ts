import { type GridConfig } from "typed-grid-areas";
import { GRID_STYLE_ATTRIBUTE, gridMarkup } from "typed-grid-areas/adapter";
import { describe, expect, it } from "vitest";

import { preferenceCardGrid, preferenceContentGrid } from "../designs.ts";
import { precompiled } from "./output.ts";

/**
 * Renders `count` PreferenceCards (`preferenceCardGrid` with
 * `preferenceContentGrid` nested into `content`, holding its `information`
 * slot) into the document, and resolves to a function that unmounts them.
 */
export type MountCards = (count: number) => Promise<() => unknown>;

const styleTags = (definition: GridConfig<string>) =>
  Array.from(document.querySelectorAll("style")).filter(style =>
    style.textContent?.includes(gridMarkup(definition).id),
  );

const definitions: Array<GridConfig<string>> = [preferenceCardGrid, preferenceContentGrid];

/** The core's style tags for `definition`, which most adapters insert (React uses its own). */
const adapterTags = (definition: GridConfig<string>) =>
  document.querySelectorAll(`style[${GRID_STYLE_ATTRIBUTE}="${gridMarkup(definition).id}"]`);

/**
 * A definition's CSS in the browser (ADR 0005); for a precompiled
 * definition, the build's stylesheet instead of the adapter's tag (ADR 0008). `keptAfterUnmount: false`
 * skips that case for an adapter that removes a definition's CSS with its
 * last instance; say why in the spec.
 */
export function describeCssOnce(
  mount: MountCards,
  { keptAfterUnmount = true }: { keptAfterUnmount?: boolean } = {},
): void {
  describe("a definition's CSS", () => {
    it("is in <head> once, however many instances render", async () => {
      await mount(10);
      await mount(1);

      for (const definition of definitions) {
        const tags = styleTags(definition);
        expect(tags).toHaveLength(1);
        expect(tags[0]!.parentElement).toBe(document.head);
      }
    });

    it.runIf(precompiled())(
      "is the build's stylesheet when precompiled: the adapter adds no style tag",
      async () => {
        await mount(1);

        for (const definition of definitions) {
          expect(adapterTags(definition)).toHaveLength(0);
          // Vite's development server puts each imported stylesheet in a tag of its own.
          expect(styleTags(definition).map(tag => tag.hasAttribute("data-vite-dev-id"))).toEqual([
            true,
          ]);
        }
      },
    );

    it.skipIf(!keptAfterUnmount)("stays after every instance unmounts", async () => {
      const unmount = await mount(2);

      await unmount();

      // The instances of the case above may still be mounted: see that it's not less than once.
      for (const definition of definitions) {
        expect(styleTags(definition)).toHaveLength(1);
      }
    });
  });
}
