import typedGridAreas from "@typed-grid-areas/vite";
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [typedGridAreas(), preact()],
});
