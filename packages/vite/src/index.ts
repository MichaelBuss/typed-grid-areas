/**
 * `@typed-grid-areas/vite`: precompiles each `defineLayout` call it can
 * evaluate at build time (ADR 0008). The call becomes a precompiled
 * definition, its CSS a stylesheet Vite bundles, and the CSS generator stays
 * out of the app's JavaScript.
 */
import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { Plugin } from "vite";
import { CSS_MODULE_PREFIX, type Problem, precompile } from "./precompile.ts";
import { precompileSfc, SFC } from "./sfc.ts";

export type TypedGridAreasOptions = {
  /**
   * Fail the build when a `defineLayout` call can't be precompiled (its
   * argument uses something other than literals and constants declared in
   * the same file), instead of warning and leaving it to run in the browser.
   */
  strict?: boolean;
  /**
   * Also keep each definition's CSS text in the JavaScript. A precompiled
   * definition's CSS is a stylesheet, which a shadow root can't see, so
   * `@typed-grid-areas/lit` needs the text. Defaults to `true` when the
   * project has `@typed-grid-areas/lit` installed, else `false`.
   */
  inlineCss?: boolean;
};

/** Whether `@typed-grid-areas/lit` is installed at `root` or above. */
function hasLit(root: string): boolean {
  for (let dir = root; ; dir = dirname(dir)) {
    if (existsSync(join(dir, "node_modules", "@typed-grid-areas", "lit"))) {
      return true;
    }
    if (dirname(dir) === dir) {
      return false;
    }
  }
}

/** The module ids the CSS modules resolve to, as Vite's convention for virtual modules has them. */
const RESOLVED_PREFIX = `\0${CSS_MODULE_PREFIX}`;

/** Modules the plugin reads: JavaScript, TypeScript and Vue and Svelte components, outside dependencies. */
const SOURCE = /\.[cm]?[jt]sx?$/;

/**
 * The Vite plugin. Put it in `plugins`; it precompiles every definition
 * written with literals and constants declared in the same file.
 *
 * @example
 * ```ts
 * import typedGridAreas from "@typed-grid-areas/vite";
 * import { defineConfig } from "vite";
 *
 * export default defineConfig({ plugins: [typedGridAreas()] });
 * ```
 */
export default function typedGridAreas(options: TypedGridAreasOptions = {}): Array<Plugin> {
  const stylesheets = new Map<string, string>();
  /** The modules whose calls the first pass precompiled. */
  const precompiledModules = new Set<string>();
  let root = process.cwd();
  let inlineCss = options.inlineCss ?? false;

  const isSource = (id: string, file: string) =>
    !id.startsWith("\0") &&
    !file.includes("/node_modules/") &&
    (SOURCE.test(file) || SFC.test(file));

  return [
    {
      name: "typed-grid-areas",
      // Reads the module as written, before TypeScript and JSX are compiled away.
      enforce: "pre",
      configResolved(config) {
        root = config.root;
        inlineCss = options.inlineCss ?? hasLit(root);
      },
      resolveId(source) {
        return source.startsWith(CSS_MODULE_PREFIX) ? `\0${source}` : undefined;
      },
      load(id) {
        if (!id.startsWith(RESOLVED_PREFIX)) {
          return undefined;
        }
        return stylesheets.get(id.slice(RESOLVED_PREFIX.length).replace(/\.css$/, "")) ?? "";
      },
      transform(code, id) {
        const [file = id] = id.split("?");
        if (!isSource(id, file)) {
          return undefined;
        }
        const result = SFC.test(file)
          ? precompileSfc(code, file, inlineCss)
          : precompile(code, file, { inlineCss });
        if (result === undefined) {
          precompiledModules.delete(id);
          return undefined;
        }
        const where = (problem: Problem) =>
          `typed-grid-areas: ${relative(root, file)}:${problem.line}:${problem.column + 1}: ${problem.message}`;
        for (const fallback of result.fallbacks) {
          if (options.strict === true) {
            this.error(`${where(fallback)} (strict: precompile every definition)`);
          }
          this.warn(where(fallback));
        }
        for (const warning of result.warnings) {
          this.warn(where(warning));
        }
        for (const [key, css] of result.stylesheets) {
          stylesheets.set(key, css);
        }
        if (result.transformed === undefined) {
          precompiledModules.delete(id);
        } else {
          precompiledModules.add(id);
        }
        return result.transformed;
      },
    },
    {
      // A plugin that compiles a module from its file, not from the code it is
      // handed (Analog's Angular compiler), undoes the first pass: precompile
      // those modules again. Elsewhere no call is left to precompile, so this
      // changes nothing. The first pass has reported every problem already.
      name: "typed-grid-areas:recompiled",
      enforce: "post",
      transform(code, id) {
        if (!precompiledModules.has(id)) {
          return undefined;
        }
        const [file = id] = id.split("?");
        return (
          SFC.test(file)
            ? precompileSfc(code, file, inlineCss)
            : precompile(code, file, { inlineCss })
        )?.transformed;
      },
    },
  ];
}
