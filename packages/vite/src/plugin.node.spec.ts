/**
 * Production Vite builds of the fixture apps under `fixtures/`, with the
 * plugin, as an app builds them. The seam is the build's output: which
 * modules the JavaScript contains, which CSS assets it emits, and what the
 * build warns about.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { defineLayout, generateCss } from "typed-grid-areas";
import { build, type Plugin, type PluginOption, type Rolldown, transformWithOxc } from "vite";
import typedGridAreas, { type TypedGridAreasOptions } from "./index.ts";

type Built = {
  /** Every module in the JavaScript chunks, by path. */
  modules: Array<string>;
  /** The JavaScript chunks' code, joined. */
  js: string;
  /** The CSS assets' text, joined. */
  css: string;
  /** What the build warned about. */
  warnings: Array<string>;
};

const fixture = (path: string) => resolve(import.meta.dirname, "fixtures", path);

async function buildApp(
  entry: string,
  options?: TypedGridAreasOptions,
  plugins: Array<PluginOption> = [],
): Promise<Built> {
  const warnings: Array<string> = [];
  const result = await build({
    configFile: false,
    envFile: false,
    root: import.meta.dirname,
    mode: "production",
    logLevel: "silent",
    // The workspace has Lit installed, which would turn the CSS text on.
    plugins: [typedGridAreas({ inlineCss: false, ...options }), ...plugins],
    build: {
      write: false,
      minify: true,
      // Compared as the runtime path generates it.
      cssMinify: false,
      rollupOptions: {
        input: entry,
        preserveEntrySignatures: "exports-only",
        external: id => /^(react|react-dom|vue|svelte)(\/|$)/.test(id),
        onwarn: warning => {
          warnings.push(warning.message);
        },
      },
    },
  });
  const outputs: Array<Rolldown.RolldownOutput> = Array.isArray(result) ? result : [];
  if (!Array.isArray(result) && "output" in result) {
    outputs.push(result);
  }
  const files = outputs.flatMap(output => output.output);
  return {
    modules: files.flatMap(file => (file.type === "chunk" ? file.moduleIds : [])),
    js: files.flatMap(file => (file.type === "chunk" ? [file.code] : [])).join("\n"),
    css: files
      .flatMap(file =>
        file.type === "asset" && file.fileName.endsWith(".css") ? [String(file.source)] : [],
      )
      .join("\n"),
    warnings,
  };
}

/** The core's modules that generate CSS: what precompiling leaves out of the bundle. */
const CSS_GENERATION =
  /core\/dist\/(defineLayout|generateCss|validateGridConfig|engine\/(rules|derive|hiding|placement|cells)|template\/parseTemplate)\.js$/;

describe("a build whose definitions are all precompiled", () => {
  let built: Built;

  beforeAll(async () => {
    built = await buildApp(fixture("precompiled/app.ts"));
  });

  it("leaves the CSS-generation code out of the JavaScript", () => {
    expect(built.modules.filter(id => CSS_GENERATION.test(id))).toEqual([]);
  });

  it("emits each definition's CSS, as the runtime path generates it, in a CSS asset", () => {
    const photoGrid = defineLayout({
      areas: ["photo", "caption?"],
      sizeQueries: { short: "(max-height: 20rem)" },
      mirror: '[data-controls="right"] &',
      layouts: [
        {
          template: "photo / caption",
          rows: "minmax(0, 1fr) auto",
          sizeQueries: { short: { template: "photo caption", columns: "1fr 1fr" } },
        },
      ],
    });

    const expected = [preferenceCardGrid, preferenceContentGrid, photoGrid].map(generateCss);

    expect(expected.filter(css => !built.css.includes(css))).toEqual([]);
  });

  it("warns about nothing", () => {
    expect(built.warnings).toEqual([]);
  });

  it("keeps the CSS text out of the JavaScript", () => {
    expect(built.js).not.toContain("display: grid");
  });
});

describe("a build with `inlineCss: true` (for Lit's shadow roots)", () => {
  it("also carries each definition's CSS in the JavaScript", async () => {
    const built = await buildApp(fixture("precompiled/app.ts"), { inlineCss: true });

    expect({
      js: built.js.includes("display: grid"),
      css: built.css.includes("display: grid"),
    }).toEqual({ js: true, css: true });
  });

  it("does so by default where `@typed-grid-areas/lit` is installed", async () => {
    // Not through `buildApp`, which turns it off.
    const result = await build({
      configFile: false,
      envFile: false,
      root: import.meta.dirname,
      logLevel: "silent",
      plugins: [typedGridAreas()],
      build: {
        write: false,
        minify: true,
        rollupOptions: {
          input: fixture("precompiled/app.ts"),
          external: id => /^(react|react-dom)(\/|$)/.test(id),
        },
      },
    });
    const outputs = Array.isArray(result) ? result : "output" in result ? [result] : [];
    const js = outputs
      .flatMap(output => output.output)
      .flatMap(file => (file.type === "chunk" ? [file.code] : []))
      .join("\n");

    expect(js).toContain("display: grid");
  });
});

/**
 * A plugin that compiles each TypeScript module from the file on disk, not
 * from the code earlier plugins hand it, as Analog's Angular plugin
 * (`@analogjs/vite-plugin-angular`) does for every file of its program.
 */
const compilesFromDisk: Plugin = {
  name: "compiles-from-disk",
  async transform(_code, id) {
    if (id.includes("/node_modules/") || !id.endsWith(".ts")) {
      return undefined;
    }
    const { code, map } = await transformWithOxc(readFileSync(id, "utf8"), id);
    return { code, map };
  },
};

describe("a build where another plugin compiles each module from disk (Analog)", () => {
  let built: Built;

  beforeAll(async () => {
    built = await buildApp(fixture("precompiled/app.ts"), {}, [compilesFromDisk]);
  });

  it("still leaves the CSS-generation code out of the JavaScript", () => {
    expect(built.modules.filter(id => CSS_GENERATION.test(id))).toEqual([]);
  });

  it("still emits each definition's CSS in a CSS asset", () => {
    const expected = [preferenceCardGrid, preferenceContentGrid].map(generateCss);

    expect(expected.filter(css => !built.css.includes(css))).toEqual([]);
  });

  it("warns about nothing", () => {
    expect(built.warnings).toEqual([]);
  });
});

describe("a definition whose areas come from another module", () => {
  it("builds for the runtime path, with a warning naming its file and line", async () => {
    const built = await buildApp(fixture("imported/app.ts"));

    expect({
      warnings: built.warnings.filter(warning => warning.includes("imported/app.ts:6")),
      runtime: built.modules.some(id => id.endsWith("core/dist/generateCss.js")),
    }).toEqual({ warnings: [expect.stringContaining("`areas`")], runtime: true });
  });

  it("fails the build with `strict: true`", async () => {
    await expect(buildApp(fixture("imported/app.ts"), { strict: true })).rejects.toThrow(
      "imported/app.ts:6",
    );
  });
});

describe("a Vue single-file component", () => {
  const expected = generateCss(
    defineLayout({ areas: ["title", "body?"], layouts: [{ template: "title / body" }] }),
  );

  it("is precompiled: its CSS is in a CSS asset and the CSS generator stays out", async () => {
    const built = await buildApp(fixture("vue/app.ts"), { strict: true }, [vue()]);

    expect({
      css: built.css.includes(expected),
      generator: built.modules.filter(id => CSS_GENERATION.test(id)),
    }).toEqual({ css: true, generator: [] });
  });

  it("warns, naming the .vue file and line, when areas come from another module", async () => {
    const built = await buildApp(fixture("vue/imported.ts"), {}, [vue()]);

    expect(built.warnings.filter(warning => warning.includes("vue/Imported.vue:5"))).toEqual([
      expect.stringContaining("`areas`"),
    ]);
  });
});

describe("a Svelte component", () => {
  it("is precompiled in its module and instance scripts", async () => {
    const built = await buildApp(fixture("svelte/app.ts"), { strict: true }, [svelte()]);
    const expected = [
      defineLayout({ areas: ["photo", "caption?"], layouts: [{ template: "photo / caption" }] }),
      defineLayout({ areas: ["a", "b?"], layouts: [{ template: "a / b" }] }),
    ].map(generateCss);

    expect({
      css: expected.filter(css => !built.css.includes(css)),
      generator: built.modules.filter(id => CSS_GENERATION.test(id)),
    }).toEqual({ css: [], generator: [] });
  });
});
