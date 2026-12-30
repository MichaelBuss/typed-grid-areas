/**
 * The adapter entry alone, without the main entry: what an app gets when the
 * build plugin has replaced every `defineLayout` call. The CSS generator is
 * then never loaded, so a definition that isn't precompiled has no CSS.
 */
import { gridMarkup, precompiledDefinition } from "./index.ts";

describe("the adapter entry without the main entry", () => {
  it("renders a precompiled definition", () => {
    const definition = precompiledDefinition(
      { areas: ["a"], optionalAreas: [], layouts: [{ cells: [["a"]] }] },
      ".a {}",
    );

    expect(gridMarkup(definition).css).toBeUndefined();
  });

  it("says where a definition's CSS comes from when none can", () => {
    expect(() => gridMarkup({ areas: ["a"], layouts: [{ cells: [["a"]] }] })).toThrow(
      "typed-grid-areas: no CSS for this definition. Create it with `defineLayout`",
    );
  });
});
