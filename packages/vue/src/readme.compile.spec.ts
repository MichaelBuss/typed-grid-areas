/**
 * Type-checks the Vue examples of the repo's README and REFERENCE.md with vue-tsc: every `vue` code
 * block, as its own single-file component, and every `js` block importing
 * `@typed-grid-areas/vue`, with the package resolving to this `src/` and
 * `typed-grid-areas` to the built core, as a consumer gets them.
 */
import { join, resolve } from "node:path";
import { codeBlocks, typeCheck } from "@typed-grid-areas/acceptance/readme";

const packageDir = resolve(__dirname, "..");
const markdownPaths = ["README.md", "REFERENCE.md"].map(file =>
  resolve(packageDir, "..", "..", file),
);

describe("the Vue examples of the README and REFERENCE.md", () => {
  it("type-check with vue-tsc", () => {
    const blocks = codeBlocks(markdownPaths).filter(
      ({ info, code }) =>
        info === "vue" || (info === "js" && code.includes('from "@typed-grid-areas/vue"')),
    );
    expect(blocks.filter(({ info }) => info === "vue").length).toBeGreaterThan(0);
    expect(blocks.filter(({ info }) => info === "js").length).toBeGreaterThan(0);

    const output = typeCheck({
      packageDir,
      name: "readme",
      files: blocks.map(({ info, code, file, line }) => [`${file}-line-${line}.${info}`, code]),
      paths: { "@typed-grid-areas/vue": join(packageDir, "src", "index.ts") },
      compilerOptions: { allowJs: true, checkJs: true },
      compiler: join(packageDir, "scripts", "vue-tsc.cjs"),
    });

    expect(output).toBe("");
  }, 60_000);
});
