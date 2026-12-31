import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import typedGridAreas from "@typed-grid-areas/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [typedGridAreas(), tanstackStart({ prerender: { enabled: true } }), viteReact()],
});
