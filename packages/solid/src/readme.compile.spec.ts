/**
 * Type-checks the Solid code blocks in the repo's README and REFERENCE.md (fenced
 * ```` ```tsx solid ````), each as its own module, with
 * `@typed-grid-areas/solid` resolving to this package's `src/` and
 * `typed-grid-areas` (and its `/adapter` entry) to the built core, as a
 * consumer gets them.
 */
import { join, resolve } from "node:path";
import { codeBlocks, typeCheck } from "@typed-grid-areas/acceptance/readme";

const packageDir = resolve(__dirname, "..");
const markdownPaths = ["README.md", "REFERENCE.md"].map(file =>
  resolve(packageDir, "..", "..", file),
);

describe("the README and REFERENCE.md", () => {
  it("have Solid examples whose code type-checks", () => {
    const blocks = codeBlocks(markdownPaths).filter(({ info }) => info === "tsx solid");
    expect(blocks.length).toBeGreaterThan(0);

    const output = typeCheck({
      packageDir,
      name: "solid-readme",
      // `export {}` keeps each block its own module, even without imports.
      files: blocks.map(({ code, file, line }) => [
        `${file}-line-${line}.tsx`,
        `${code}\nexport {};\n`,
      ]),
      paths: { "@typed-grid-areas/solid": join(packageDir, "src", "index.tsx") },
    });

    expect(output).toBe("");
  }, 60_000);
});
