import { reactRouter } from "@react-router/dev/vite";
import typedGridAreas from "@typed-grid-areas/vite";
import { defineConfig } from "vite";
export default defineConfig({ plugins: [typedGridAreas(), reactRouter()] });
