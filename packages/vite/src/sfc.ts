/**
 * Single-file components (`.vue`, `.svelte`): the `defineLayout` calls live in
 * their `<script>` blocks, so each block is precompiled as a module of its
 * own, in place. Vue and Svelte then compile the component as usual, which is
 * why the plugin has to run before theirs.
 */
import MagicString from "magic-string";
import { type Precompiled, type Problem, precompile } from "./precompile.ts";

export const SFC = /\.(vue|svelte)$/;

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;

function scriptLang(attributes: string): "js" | "jsx" | "ts" | "tsx" {
  const value = /\blang\s*=\s*["']?(\w+)/.exec(attributes)?.[1];
  return value === "ts" || value === "tsx" || value === "jsx" ? value : "js";
}

/** Where `offset` is in `code`: 1-based line, 0-based column. */
function lineBefore(code: string, offset: number): number {
  return code.slice(0, offset).split("\n").length - 1;
}

/** Precompiles each `<script>` block of the component `code` read from `id`. */
export function precompileSfc(
  code: string,
  id: string,
  inlineCss = false,
): Precompiled | undefined {
  if (!code.includes("defineLayout")) {
    return undefined;
  }
  const output = new MagicString(code);
  const stylesheets = new Map<string, string>();
  const fallbacks: Array<Problem> = [];
  const warnings: Array<Problem> = [];
  let changed = false;
  let index = 0;

  for (const block of code.matchAll(SCRIPT)) {
    const [, attributes = "", content = ""] = block;
    if (/\bsrc\s*=/.test(attributes)) {
      continue;
    }
    const start = block.index + block[0].indexOf(">") + 1;
    const result = precompile(content, id, {
      lang: scriptLang(attributes),
      helper: String(index++),
      inlineCss,
    });
    if (result === undefined) {
      continue;
    }
    // Lines in the block, as lines in the file; a block's first line starts after `>`.
    const lines = lineBefore(code, start);
    const shift = (problem: Problem): Problem => ({
      ...problem,
      line: problem.line + lines,
      column:
        problem.line === 1
          ? problem.column + (start - code.lastIndexOf("\n", start - 1) - 1)
          : problem.column,
    });
    fallbacks.push(...result.fallbacks.map(shift));
    warnings.push(...result.warnings.map(shift));
    for (const [key, css] of result.stylesheets) {
      stylesheets.set(key, css);
    }
    if (result.transformed !== undefined) {
      output.overwrite(start, start + content.length, result.transformed.code);
      changed = true;
    }
  }

  return {
    transformed: changed
      ? {
          code: output.toString(),
          map: output.generateMap({ source: id, includeContent: true, hires: true }),
        }
      : undefined,
    stylesheets,
    fallbacks,
    warnings,
  };
}
