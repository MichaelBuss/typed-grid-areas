/**
 * The plugin in Vite's dev server: the seam is the code the server sends the
 * browser for the fixture app and for the stylesheet it imports.
 */
import { createServer, type ViteDevServer } from "vite";
import typedGridAreas from "./index.ts";

let server: ViteDevServer;

beforeAll(async () => {
  server = await createServer({
    configFile: false,
    envFile: false,
    root: import.meta.dirname,
    logLevel: "silent",
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [typedGridAreas()],
  });
});

afterAll(async () => {
  await server.close();
});

describe("in development", () => {
  it("serves each precompiled definition's CSS as a stylesheet module", async () => {
    const app = await server.transformRequest("/fixtures/precompiled/app.ts");
    const [url = ""] =
      /\/@id\/__x00__virtual:typed-grid-areas\/[\w-]+\.css/.exec(app?.code ?? "") ?? [];

    // As the server's middleware unwraps the URL of a virtual module.
    const stylesheet = await server.transformRequest(url.replace("/@id/__x00__", "\0"));

    expect(stylesheet?.code).toContain("@layer typed-grid-areas");
  });
});
