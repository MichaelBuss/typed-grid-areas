/**
 * Type-checks every Preact code block in the repo's README and REFERENCE.md
 * (fenced ` ```tsx preact `), each as its own module, with `@typed-grid-areas/preact`
 * resolving to this package's `src/` and `typed-grid-areas` (and its
 * `/adapter` entry) to the built core, as a consumer gets them.
 */
import { join, resolve } from "node:path";
import { typeCheck } from "@typed-grid-areas/acceptance/readme";
import { preactReadmeBlocks } from "./test-utils/readmeBlocks.ts";

const packageDir = resolve(__dirname, "..");

describe("the README and REFERENCE.md", () => {
  it("have Preact examples whose code type-checks", () => {
    const blocks = preactReadmeBlocks();
    expect(blocks.length).toBeGreaterThan(0);

    const output = typeCheck({
      packageDir,
      name: "preact-readme",
      // `export {}` keeps each block its own module, even without imports.
      files: blocks.map(({ code, file, line }) => [
        `${file}-line-${line}.tsx`,
        `${code}\nexport {};\n`,
      ]),
      paths: { "@typed-grid-areas/preact": join(packageDir, "src", "index.ts") },
    });

    expect(output).toBe("");
  }, 60_000);
});
