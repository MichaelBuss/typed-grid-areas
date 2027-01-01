import typedGridAreas from "@typed-grid-areas/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [typedGridAreas(), vue()],
});
