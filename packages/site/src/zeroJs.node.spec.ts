/**
 * The Zero JS page's measured sizes (`zeroJsSizes.json`, written by
 * `scripts/download-sizes.ts`): they are whole bytes, and they tell the story
 * the page writes, in order.
 */
import { sizes } from "./zeroJs.ts";

describe("the Zero JS page's sizes", () => {
  it("count the library's share as each build minus the build with no library", () => {
    expect(sizes.runtime.libraryGzip).toBe(sizes.runtime.gzip - sizes.none.gzip);
    expect(sizes.precompiled.libraryGzip).toBe(sizes.precompiled.gzip - sizes.none.gzip);
  });

  it("show the Vite plugin shrinking the library's JavaScript, and moving CSS out of it", () => {
    expect(sizes.precompiled.libraryGzip).toBeGreaterThan(0);
    expect(sizes.precompiled.libraryGzip).toBeLessThan(sizes.runtime.libraryGzip);
    expect(sizes.precompiled.css.raw).toBeGreaterThan(0);
    expect(sizes.runtime.css.raw).toBe(0);
  });

  it("show the grid adding JavaScript in every other framework", () => {
    for (const [name, other] of Object.entries(sizes.others)) {
      expect(other.grid.libraryGzip, name).toBe(other.grid.gzip - other.none.gzip);
      expect(other.grid.libraryGzip, name).toBeGreaterThan(0);
    }
  });
});
