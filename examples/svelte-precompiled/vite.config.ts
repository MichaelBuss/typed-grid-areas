import typedGridAreas from "@typed-grid-areas/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [typedGridAreas(), svelte()],
});
