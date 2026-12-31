import typedGridAreas from "@typed-grid-areas/vite";
export default defineNuxtConfig({
  compatibilityDate: "2026-01-01",
  vite: { plugins: [typedGridAreas()] },
});
