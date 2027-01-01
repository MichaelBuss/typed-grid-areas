import typedGridAreas from "@typed-grid-areas/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [typedGridAreas(), react()],
});
