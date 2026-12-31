import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    projects: [
      {
        // Real Vite builds of the fixture apps, with the plugin.
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.node.spec.ts"],
          testTimeout: 60_000,
        },
      },
      {
        // Vite's dev server and headless Chromium: hot reload.
        extends: true,
        test: {
          name: "browser",
          environment: "node",
          include: ["src/**/*.browser.spec.ts"],
          testTimeout: 60_000,
        },
      },
    ],
  },
});
