/**
 * Type-checks every `ts` and `tsx` code block in the repo's README and
 * REFERENCE.md, and in the agent skill the core ships (`packages/core/skills/typed-grid-areas/`, its
 * `references/` included), each as its own module, with
 * `@typed-grid-areas/react` resolving to this package's `src/` and
 * `typed-grid-areas` (and its `/adapter` entry) to the built core, as a
 * consumer gets them.
 */
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { codeBlocks, typeCheck } from "@typed-grid-areas/acceptance/readme";

const packageDir = resolve(__dirname, "..");
const repoDir = resolve(packageDir, "..", "..");
const markdownPaths = [join(repoDir, "README.md"), join(repoDir, "REFERENCE.md")];
const skillDir = join(repoDir, "packages", "core", "skills", "typed-grid-areas");

/** tsc's output for every block of the given Markdown files, each as its own module: empty when all type-check. */
function typeCheckBlocks(name: string, paths: ReadonlyArray<string>): string {
  const files = paths.flatMap(path => {
    const blocks = codeBlocks([path]).filter(({ info }) => info === "ts" || info === "tsx");
    expect(blocks.length, `${path} has code blocks`).toBeGreaterThan(0);
    return blocks.map(({ info, code, file, line }): [string, string] => {
      // Short snippets leave out the import of `defineLayout`.
      const prelude = code.includes('from "typed-grid-areas"')
        ? ""
        : 'import { defineLayout } from "typed-grid-areas";\n';
      // `export {}` keeps each block its own module, even without imports.
      return [`${file}-line-${line}.${info}`, `${prelude}${code}\nexport {};\n`];
    });
  });

  return typeCheck({
    packageDir,
    name,
    files,
    paths: { "@typed-grid-areas/react": join(packageDir, "src", "index.ts") },
  });
}

describe("the README and REFERENCE.md", () => {
  it("have examples whose code type-checks, in each file", () => {
    expect(typeCheckBlocks("readme", markdownPaths)).toBe("");
  });
});

describe("the agent skill", () => {
  it("has examples whose code type-checks, in every file", () => {
    const files = readdirSync(skillDir, { recursive: true, encoding: "utf8" })
      .filter(file => file.endsWith(".md"))
      .map(file => file.replaceAll("\\", "/"))
      .sort();
    expect(files).toEqual(["SKILL.md", "references/errors.md", "references/examples.md"]);
    const paths = files.map(file => join(skillDir, file));
    expect(typeCheckBlocks("skill", paths)).toBe("");
  });
});
