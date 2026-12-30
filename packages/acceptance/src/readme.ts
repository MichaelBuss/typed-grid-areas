/**
 * Type-checking the code blocks of the repo's Markdown. Node-only: import it
 * from a `*.node.spec.ts`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";

export type CodeBlock = {
  /** The fence's info string, such as `tsx solid`. */
  info: string;
  code: string;
  /** The Markdown file's name without `.md`. */
  file: string;
  /** The line the block's fence is on. */
  line: number;
};

/** Every fenced code block of the given Markdown files. */
export function codeBlocks(paths: ReadonlyArray<string>): Array<CodeBlock> {
  return paths.flatMap(path => {
    const markdown = readFileSync(path, "utf8");
    return Array.from(markdown.matchAll(/^```(.*)\n([\s\S]*?)^```/gm), match => ({
      info: match[1]!,
      code: match[2]!,
      file: basename(path, ".md"),
      line: markdown.slice(0, match.index).split("\n").length,
    }));
  });
}

export type TypeCheck = {
  /** The package under check, whose `tsconfig.json` the check extends. */
  packageDir: string;
  /** Names the work directory under the package's `node_modules/.cache`. */
  name: string;
  /** The files to check, as `[name, source]`. */
  files: ReadonlyArray<readonly [string, string]>;
  /** Entries resolved to source, as a consumer's import of the package. */
  paths: Record<string, string>;
  compilerOptions?: Record<string, unknown>;
  /** A compiler that takes `tsc`'s arguments, such as `vue-tsc`; `tsc` by default. */
  compiler?: string;
};

/** The compiler's output for the files, each as its own module: empty when they all type-check. */
export function typeCheck({
  packageDir,
  name,
  files,
  paths,
  compilerOptions,
  compiler,
}: TypeCheck): string {
  const workDir = join(packageDir, "node_modules", ".cache", `typed-grid-areas-${name}`);
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  for (const [file, source] of files) {
    writeFileSync(join(workDir, file), source);
  }
  writeFileSync(
    join(workDir, "tsconfig.json"),
    JSON.stringify({
      extends: join(packageDir, "tsconfig.json"),
      include: [],
      files: files.map(([file]) => file),
      compilerOptions: { types: ["node"], paths: mapPaths(paths), ...compilerOptions },
    }),
  );

  const tsc = join(
    dirname(createRequire(join(packageDir, "package.json")).resolve("typescript/package.json")),
    "bin",
    "tsc",
  );
  try {
    execFileSync(
      process.execPath,
      [compiler ?? tsc, "-p", join(workDir, "tsconfig.json"), "--pretty", "false"],
      { cwd: packageDir, encoding: "utf8" },
    );
    return "";
  } catch (error) {
    return String((error as { stdout?: string }).stdout ?? error);
  }
}

const mapPaths = (paths: Record<string, string>) =>
  Object.fromEntries(Object.entries(paths).map(([entry, source]) => [entry, [source]]));
