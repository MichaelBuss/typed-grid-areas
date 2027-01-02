/**
 * `@typed-grid-areas/vite`: precompiles each `defineLayout` call it can
 * evaluate at build time (ADR 0008). The call becomes a precompiled
 * definition, its CSS a stylesheet Vite bundles, and the CSS generator stays
 * out of the app's JavaScript.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join, posix, relative } from "node:path";
import type { Plugin, Rolldown } from "vite";
import { CSS_MODULE_PREFIX, type Problem, precompile } from "./precompile.ts";
import { precompileSfc, SFC } from "./sfc.ts";
import { compileSlots, JSX_SOURCE } from "./slots.ts";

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
  /**
   * Compile slot elements (`<Card.icon>`) in React and Preact JSX into the plain
   * elements they render (`<div data-area="icon">`), where the plugin can
   * tell `Card` is a grid component over a precompiled definition. The DOM
   * is the same. Defaults to `true`.
   */
  compileSlots?: boolean;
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

/** The package a bare import names: `@scope/name/sub` is `@scope/name`. */
function bareName(source: string): string | undefined {
  const match = /^(@[^/]+\/[^/]+|[^./@][^/]*)/.exec(source);
  return match?.[1];
}

/** The name in the nearest `package.json` above each file, read once per folder. */
function packageNameFinder() {
  const byDir = new Map<string, Promise<string | undefined>>();
  const inDir = (dir: string): Promise<string | undefined> => {
    let name = byDir.get(dir);
    if (name === undefined) {
      name = readFile(join(dir, "package.json"), "utf8").then(
        text => {
          const parsed: unknown = JSON.parse(text);
          return typeof parsed === "object" && parsed !== null && "name" in parsed
            ? typeof parsed.name === "string"
              ? parsed.name
              : undefined
            : undefined;
        },
        () => (dirname(dir) === dir ? undefined : inDir(dirname(dir))),
      );
      byDir.set(dir, name);
    }
    return name;
  };
  return { of: (file: string) => inDir(dirname(file)) };
}

/** The module ids the CSS modules resolve to, as Vite's convention for virtual modules has them. */
const RESOLVED_PREFIX = `\0${CSS_MODULE_PREFIX}`;

/** Modules the plugin reads: JavaScript, TypeScript and Vue and Svelte components, outside dependencies. */
const SOURCE = /\.[cm]?[jt]sx?$/;

/** Whether a stylesheet's text is only grid CSS: `@layer typed-grid-areas { … }` blocks. */
function isGridCssOnly(css: string): boolean {
  let rest = css;
  for (;;) {
    const start = /^\s*@layer\s+typed-grid-areas\s*\{/.exec(rest);
    if (start === null) {
      return rest.trim() === "" && css.trim() !== "";
    }
    let depth = 1;
    let index = start[0].length;
    for (; index < rest.length && depth > 0; index++) {
      depth += rest[index] === "{" ? 1 : rest[index] === "}" ? -1 : 0;
    }
    if (depth > 0) {
      return false;
    }
    rest = rest.slice(index);
  }
}

/**
 * The stylesheets of the chunks an HTML entry loads with `import()`, at any
 * depth, that hold only grid CSS. Vite loads them from JavaScript, so a page
 * server-rendered into that HTML (Analog's) shows its grids without layout
 * until the script runs. Grid CSS only applies to its own grids, so linking
 * it early changes nothing else; a stylesheet with other CSS stays lazy.
 */
function lazyGridStylesheets(
  bundle: Rolldown.OutputBundle,
  entry: Rolldown.OutputChunk,
): Array<string> {
  const eager = new Set<string>();
  const lazy = new Set<string>();
  const seen = new Set<string>();
  const visit = (chunk: Rolldown.OutputChunk, isLazy: boolean) => {
    const key = `${chunk.fileName}:${isLazy}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    for (const css of chunk.viteMetadata?.importedCss ?? []) {
      (isLazy ? lazy : eager).add(css);
    }
    for (const [imports, lazyImport] of [
      [chunk.imports, isLazy],
      [chunk.dynamicImports, true],
    ] as const) {
      for (const fileName of imports) {
        const imported = bundle[fileName];
        if (imported?.type === "chunk") {
          visit(imported, lazyImport);
        }
      }
    }
  };
  visit(entry, false);
  return [...lazy].filter(fileName => {
    const asset = bundle[fileName];
    return !eager.has(fileName) && asset?.type === "asset" && isGridCssOnly(String(asset.source));
  });
}

/** Whether Vite's `base` is relative (`./` or empty), so URLs in HTML are relative to the page. */
const isRelativeBase = (base: string) => base === "" || base.startsWith(".");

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
  let base = "/";
  const packageNames = packageNameFinder();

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
      // After the definitions are precompiled, still before JSX is compiled away.
      name: "typed-grid-areas:compile-slots",
      enforce: "pre",
      async transform(code, id) {
        const [file = id] = id.split("?");
        if (options.compileSlots === false || !isSource(id, file) || !JSX_SOURCE.test(file)) {
          return undefined;
        }
        const context = this;
        const resolve = async (source: string, importer: string) => {
          const resolved = await context.resolve(source, importer, { skipSelf: true });
          return resolved == null || resolved.id.startsWith("\0") ? undefined : resolved;
        };
        return compileSlots(code, file, {
          async load(source, importer) {
            const resolved = await resolve(source, importer);
            const [resolvedFile = ""] = resolved?.id.split("?") ?? [];
            if (
              resolved === undefined ||
              resolved.external === true ||
              resolved.external === "absolute" ||
              !isSource(resolved.id, resolvedFile) ||
              !SOURCE.test(resolvedFile)
            ) {
              return undefined;
            }
            // A change to the grid's module compiles this one again.
            context.addWatchFile(resolvedFile);
            return { id: resolvedFile, code: await readFile(resolvedFile, "utf8") };
          },
          async packageOf(source, importer) {
            const resolved = await resolve(source, importer);
            const [resolvedFile = ""] = resolved?.id.split("?") ?? [];
            return isAbsolute(resolvedFile) ? packageNames.of(resolvedFile) : bareName(source);
          },
        });
      },
    },
    {
      // Links the grid stylesheets of lazy chunks in the built HTML (#112).
      name: "typed-grid-areas:link-lazy-css",
      apply: "build",
      configResolved(config) {
        base = config.base;
      },
      transformIndexHtml: {
        order: "post",
        handler(html, { path, bundle, chunk }) {
          if (bundle === undefined || chunk === undefined) {
            return undefined;
          }
          const hrefs = lazyGridStylesheets(bundle, chunk).map(fileName =>
            isRelativeBase(base) ? posix.relative(posix.dirname(path), fileName) : base + fileName,
          );
          return hrefs
            .filter(href => !html.includes(`href="${href}"`))
            .map(href => ({
              tag: "link",
              attrs: { rel: "stylesheet", crossorigin: true, href },
              injectTo: "head",
            }));
        },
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
