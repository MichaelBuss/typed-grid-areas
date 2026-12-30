/**
 * Type-checks the Lit examples of the README and REFERENCE.md (every code
 * block fenced `ts lit`, which other packages' checks skip), each as its own module, with
 * `@typed-grid-areas/lit` resolving to this package's `src/` and
 * `typed-grid-areas` to the built core, as a consumer gets them.
 */
import { join, resolve } from "node:path";
import { codeBlocks, typeCheck } from "@typed-grid-areas/acceptance/readme";

const packageDir = resolve(__dirname, "..");
const markdownPaths = ["README.md", "REFERENCE.md"].map(file =>
  resolve(packageDir, "..", "..", file),
);

/** Short snippets leave out the import of `defineLayout`. */
const prelude = (code: string) =>
  code.includes('from "typed-grid-areas"')
    ? ""
    : 'import { defineLayout } from "typed-grid-areas";\n';

describe("the README and REFERENCE.md", () => {
  it("have Lit examples whose code type-checks", () => {
    const blocks = codeBlocks(markdownPaths).filter(({ info }) => info === "ts lit");
    expect(blocks.length).toBeGreaterThan(0);

    const output = typeCheck({
      packageDir,
      name: "lit-readme",
      // `export {}` keeps each block its own module, even without imports.
      files: blocks.map(({ code, file, line }) => [
        `${file}-line-${line}.ts`,
        `${prelude(code)}${code}\nexport {};\n`,
      ]),
      paths: { "@typed-grid-areas/lit": join(packageDir, "src", "index.ts") },
    });

    expect(output).toBe("");
  }, 60_000);
});
