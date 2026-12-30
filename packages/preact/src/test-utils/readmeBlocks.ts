import { codeBlocks, type CodeBlock } from "@typed-grid-areas/acceptance/readme";
import { resolve } from "node:path";

const repoDir = resolve(__dirname, "..", "..", "..", "..");

/** The repo's README and REFERENCE.md, which every package ships. */
export const markdownPaths = [resolve(repoDir, "README.md"), resolve(repoDir, "REFERENCE.md")];

/** REFERENCE.md, the API reference, where the Preact section is. */
export const referencePath = markdownPaths[1]!;

/**
 * The Preact code blocks of the README and REFERENCE.md, fenced as
 * ` ```tsx preact `: the info string keeps them out of the React adapter's
 * check, which reads every plain ` ```tsx ` block as React. Each names its
 * file (`README`, `REFERENCE`) and the line it starts on.
 */
export function preactReadmeBlocks(): Array<CodeBlock> {
  return codeBlocks(markdownPaths).filter(({ info }) => info === "tsx preact");
}
