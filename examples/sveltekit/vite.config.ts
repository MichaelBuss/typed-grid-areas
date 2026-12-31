import { sveltekit } from "@sveltejs/kit/vite";
import typedGridAreas from "@typed-grid-areas/vite";
import { defineConfig } from "vite";
export default defineConfig({ plugins: [typedGridAreas(), sveltekit()] });
