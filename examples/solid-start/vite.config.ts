import { solidStart } from "@solidjs/start/config";
import typedGridAreas from "@typed-grid-areas/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [
    typedGridAreas(),
    solidStart(),
    nitro({ preset: "static", prerender: { routes: ["/"] } }),
  ],
});
