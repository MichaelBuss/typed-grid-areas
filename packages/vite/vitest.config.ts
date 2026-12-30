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
    ],
  },
});
