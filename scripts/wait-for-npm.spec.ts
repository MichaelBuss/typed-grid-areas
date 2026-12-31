import { parseReleaseTag, waitForNpm, type Release } from "./wait-for-npm.ts";

describe("parseReleaseTag", () => {
  it("reads plain and scoped release tags", () => {
    expect(parseReleaseTag("typed-grid-areas@0.6.1")).toEqual({
      name: "typed-grid-areas",
      version: "0.6.1",
    });
    expect(parseReleaseTag("@typed-grid-areas/vite@0.2.0")).toEqual({
      name: "@typed-grid-areas/vite",
      version: "0.2.0",
    });
  });

  it("ignores anything that is not a release tag", () => {
    expect(parseReleaseTag("")).toBeUndefined();
    expect(parseReleaseTag("v1.0.0")).toBeUndefined();
    expect(parseReleaseTag("@scope/name")).toBeUndefined();
  });
});

describe("waitForNpm", () => {
  const core: Release = { name: "typed-grid-areas", version: "0.6.1" };
  const vite: Release = { name: "@typed-grid-areas/vite", version: "0.2.0" };
  const base = { intervalMs: 10, log: () => {} };

  it("returns at once when npm already shows everything", async () => {
    const sleeps: number[] = [];
    const missing = await waitForNpm({
      ...base,
      releases: [core, vite],
      isLive: () => true,
      sleep: async ms => void sleeps.push(ms),
      attempts: 3,
    });
    expect(missing).toEqual([]);
    expect(sleeps).toEqual([]);
  });

  it("polls until a late version shows up", async () => {
    let checks = 0;
    const sleeps: number[] = [];
    const missing = await waitForNpm({
      ...base,
      releases: [core],
      isLive: () => ++checks >= 3,
      sleep: async ms => void sleeps.push(ms),
      attempts: 5,
    });
    expect(missing).toEqual([]);
    expect(sleeps).toEqual([10, 10]);
  });

  it("reports what is still missing when time runs out", async () => {
    const missing = await waitForNpm({
      ...base,
      releases: [core, vite],
      isLive: release => release === core,
      sleep: async () => {},
      attempts: 3,
    });
    expect(missing).toEqual([vite]);
  });
});
