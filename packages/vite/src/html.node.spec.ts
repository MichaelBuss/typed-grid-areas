/**
 * The built `index.html` of an app that loads its pages as lazy chunks, as
 * Analog does (#112). Analog server-renders a page into that file, so the
 * page's grid stylesheet must be linked there, not only loaded from
 * JavaScript.
 */
import { resolve } from "node:path";
import { build, type Rolldown } from "vite";
import typedGridAreas from "./index.ts";

type Built = {
  html: string;
  /** Each CSS asset's text, by its file name. */
  css: Map<string, string>;
};

async function buildLazyApp(base = "/"): Promise<Built> {
  const root = resolve(import.meta.dirname, "fixtures", "lazy");
  const result = await build({
    configFile: false,
    envFile: false,
    root,
    base,
    mode: "production",
    logLevel: "silent",
    plugins: [typedGridAreas({ inlineCss: false })],
    build: { write: false, rollupOptions: { input: resolve(root, "index.html") } },
  });
  const outputs: Array<Rolldown.RolldownOutput> = Array.isArray(result) ? result : [];
  if (!Array.isArray(result) && "output" in result) {
    outputs.push(result);
  }
  const files = outputs.flatMap(output => output.output);
  const css = new Map<string, string>();
  let html = "";
  for (const file of files) {
    if (file.type === "asset" && file.fileName.endsWith(".css")) {
      css.set(file.fileName, String(file.source));
    }
    if (file.type === "asset" && file.fileName === "index.html") {
      html = String(file.source);
    }
  }
  return { html, css };
}

function linkedStylesheets(html: string): Array<string> {
  return [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"/g)].map(
    ([, href = ""]) => href,
  );
}

/** The CSS asset that holds a grid with this area, by file name. */
function assetWith(built: Built, area: string): string {
  const found = [...built.css].find(([, css]) => css.includes(`grid-area:${area}`));
  if (found === undefined) {
    throw new Error(`no CSS asset holds the area ${area}`);
  }
  return found[0];
}

describe("an app that loads its pages as lazy chunks", () => {
  let built: Built;

  beforeAll(async () => {
    built = await buildLazyApp();
  });

  it("links the stylesheet of a lazy page whose only CSS is grid CSS", () => {
    expect(linkedStylesheets(built.html)).toContain(`/${assetWith(built, "title")}`);
  });

  it("links the entry's stylesheet once, as Vite does", () => {
    const entry = `/${assetWith(built, "nav")}`;

    expect(linkedStylesheets(built.html).filter(href => href === entry)).toHaveLength(1);
  });

  it("doesn't link a lazy page's stylesheet that holds other CSS too", () => {
    expect(linkedStylesheets(built.html)).not.toContain(`/${assetWith(built, "aside")}`);
  });

  it("links it under the app's base path", async () => {
    const based = await buildLazyApp("/app/");

    expect(linkedStylesheets(based.html)).toContain(`/app/${assetWith(based, "title")}`);
  });
});
