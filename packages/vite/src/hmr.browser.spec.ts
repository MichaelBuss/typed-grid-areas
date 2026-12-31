/**
 * Hot reload in a real browser (#48): Vite's dev server with the plugin, and
 * headless Chromium on its page. Editing a precompiled definition's template
 * must change the grid on the page without a full reload, so the new
 * stylesheet module reaches the browser through the dev server's socket.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import typedGridAreas from "./index.ts";

const dir = join(import.meta.dirname, "fixtures", ".hmr-run");

const html = `<!doctype html><html><body>
<div id="root"></div>
<script type="module" src="/app.ts"></script>
</body></html>`;

/** An app that renders one grid, and re-renders it when its own module is hot-replaced. */
const app = (template: string) => `import { defineLayout } from "typed-grid-areas";
import { gridMarkup } from "typed-grid-areas/adapter";

const grid = defineLayout({ areas: ["a", "b"], layouts: [{ template: "${template}" }] });
const markup = gridMarkup(grid);

const root = document.getElementById("root");
if (root !== null) {
  root.innerHTML = \`<div data-grid-id="\${markup.elements().grid.attributes["data-grid-id"]}" id="grid">
    <p data-area="a">A</p><p data-area="b">B</p></div>\`;
}
import.meta.hot?.accept();
`;

let server: ViteDevServer;
let browser: Browser;
let url = "";

beforeAll(async () => {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(dir, "app.ts"), app("a b"));
  server = await createServer({
    configFile: false,
    envFile: false,
    root: dir,
    logLevel: "silent",
    server: { port: 0, host: "127.0.0.1" },
    optimizeDeps: { noDiscovery: true },
    plugins: [typedGridAreas()],
  });
  await server.listen();
  url = server.resolvedUrls?.local[0] ?? "";
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("hot reload", () => {
  it("applies an edited template's CSS without reloading the page", async () => {
    const page = await browser.newPage();
    await page.goto(url);
    await page.waitForSelector("#grid");
    const areas = () =>
      page.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateAreas");
    expect(await areas()).toBe('"a b"');
    // A full reload would clear this.
    await page.evaluate("window.__loaded = true");

    writeFileSync(join(dir, "app.ts"), app("b a"));
    await page.waitForFunction(
      "getComputedStyle(document.getElementById('grid')).gridTemplateAreas === '\"b a\"'",
    );

    expect(await areas()).toBe('"b a"');
    expect(await page.evaluate("window.__loaded")).toBe(true);
    await page.close();
  });
});
