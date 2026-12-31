import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import nitro from "@analogjs/vite-plugin-nitro";
import typedGridAreas from "@typed-grid-areas/vite";
import { defineConfig } from "vite";

export default defineConfig({
  build: { target: ["es2020"] },
  resolve: { mainFields: ["module"] },
  plugins: [
    typedGridAreas(),
    analog({ ssr: true, prerender: { routes: ["/"] } }),
    angular(),
    nitro({ static: true }),
  ],
});
