import typedGridAreas from "@typed-grid-areas/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [typedGridAreas(), solid()],
});
