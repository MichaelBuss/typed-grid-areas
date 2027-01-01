/**
 * The example apps in `examples/`, which the Try it page links to: one per
 * stable adapter, each a standalone app on the published packages (never an
 * npm workspace), and a CI workflow that installs, type-checks and builds
 * every one of them on PRs that touch them and after each release.
 */
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { designSource } from "./designs.ts";
import { examples, precompiledExamples, precompiledFolder } from "./examples.ts";
import { repoDir } from "./test-utils/tsc.ts";

const examplesDir = join(repoDir, "examples");
/** The stable adapters, as the Try it page lists them. */
const stable = examples.map(example => example.adapter);
/** The same apps with precompiled definitions: Vite single-page apps. */
const precompiled = precompiledExamples.map(example => precompiledFolder(example.adapter));

type Manifest = {
  name: string;
  private?: boolean;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  workspaces?: Array<string>;
};

const manifest = (path: string): Manifest => JSON.parse(readFileSync(path, "utf8"));

/** A workspace's current version. */
const version = (workspace: string): string =>
  JSON.parse(readFileSync(join(repoDir, "packages", workspace, "package.json"), "utf8")).version;

/** An example's own source files (not its dependencies or build output). */
const sources = (adapter: string) =>
  globSync("src/**/*.{ts,tsx,vue,svelte}", { cwd: join(examplesDir, adapter) }).map(file =>
    readFileSync(join(examplesDir, adapter, file), "utf8"),
  );

/** Meta-framework apps: they check the server-rendered page links the grid stylesheet (#48). */
const ssrApps = ["analog", "nuxt", "react-router", "solid-start", "sveltekit", "tanstack-start"];

describe("the example apps", () => {
  it("are one per stable adapter, and the Try it page links to each", () => {
    const folders = readdirSync(examplesDir, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name);
    expect(folders.sort()).toEqual([...stable, ...precompiled, ...ssrApps].sort());
  });

  describe.each(precompiledExamples.map(example => example.adapter))("%s-precompiled", adapter => {
    const dir = join(examplesDir, precompiledFolder(adapter));
    const pkg = () => manifest(join(dir, "package.json"));

    it("is its plain example plus the Vite plugin, on the current release", () => {
      const plain = manifest(join(examplesDir, adapter, "package.json"));
      const { dependencies = {} } = pkg();
      expect(dependencies["@typed-grid-areas/vite"]).toBe(`^${version("vite")}`);
      expect({ ...dependencies, "@typed-grid-areas/vite": undefined }).toEqual({
        ...plain.dependencies,
        "@typed-grid-areas/vite": undefined,
      });
      expect(pkg().devDependencies).toEqual(plain.devDependencies);
      expect(pkg().scripts).toEqual(plain.scripts);
    });

    it("turns the plugin on in its Vite config, which the sizes script can take out", () => {
      const config = readFileSync(join(dir, "vite.config.ts"), "utf8");
      expect(config).toMatch(/typedGridAreas\(\),? ?/);
    });

    it("keeps the design and the source of the plain example", () => {
      const read = (folder: string) =>
        globSync("src/**/*", { cwd: join(examplesDir, folder) })
          .sort()
          .map(file => [file, readFileSync(join(examplesDir, folder, file), "utf8")]);
      expect(read(precompiledFolder(adapter))).toEqual(read(adapter));
    });

    it("keeps no lockfile", () => {
      expect(existsSync(join(dir, "package-lock.json"))).toBe(false);
    });
  });

  it("are not npm workspaces", () => {
    const root = manifest(join(repoDir, "package.json"));
    const workspaces = (root.workspaces ?? []).flatMap(pattern =>
      globSync(pattern, { cwd: repoDir }),
    );
    expect(workspaces.length).toBeGreaterThan(0);
    for (const dir of workspaces) {
      expect(dir.replaceAll("\\", "/")).not.toMatch(/^examples\b/);
    }
  });

  describe.each(stable)("%s", adapter => {
    const dir = join(examplesDir, adapter);
    const pkg = () => manifest(join(dir, "package.json"));

    it("depends on the current core and adapter through ^ ranges, never the private acceptance package", () => {
      const { dependencies = {}, devDependencies = {} } = pkg();
      const all = { ...dependencies, ...devDependencies };
      // `npm run version` (scripts/sync-version.ts) moves these with each release.
      expect(dependencies["typed-grid-areas"]).toBe(`^${version("core")}`);
      expect(dependencies[`@typed-grid-areas/${adapter}`]).toBe(`^${version(adapter)}`);
      expect(Object.keys(all)).not.toContain("@typed-grid-areas/acceptance");
      for (const [name, range] of Object.entries(all)) {
        expect(range, name).not.toMatch(/^(file|link|workspace):|^\*$/);
      }
    });

    it("is a private app that can be type-checked and built", () => {
      expect(pkg().private).toBe(true);
      expect(Object.keys(pkg().scripts ?? {})).toEqual(
        expect.arrayContaining(["build", "typecheck"]),
      );
    });

    it("defines the PreferenceCard as the acceptance package does: optional areas, a breakpoint, a nested grid", () => {
      const designs = globSync("src/**/designs.ts", { cwd: dir });
      expect(designs).toHaveLength(1);
      const source = readFileSync(join(dir, designs[0]!), "utf8");
      expect(source).toContain(designSource("preferenceCardGrid"));
      expect(source).toContain(designSource("preferenceContentGrid"));
      expect(sources(adapter).join("\n")).toMatch(/nest: \{ content: /);
    });

    it("invites the reader to misspell an area and see the type error", () => {
      expect(sources(adapter).join("\n")).toMatch(/misspell/i);
    });

    it("keeps no lockfile, so CI and StackBlitz install the latest published versions", () => {
      expect(existsSync(join(dir, "package-lock.json"))).toBe(false);
    });
  });
});

type Step = { if?: string; run?: string; uses?: string; with?: Record<string, unknown> };
type Job = {
  needs?: string | Array<string>;
  if?: string;
  uses?: string;
  strategy?: { matrix?: Record<string, Array<string>> };
  defaults?: { run?: { "working-directory"?: string } };
  steps?: Array<Step>;
};
type Workflow = { on: Record<string, { paths?: Array<string> } | null>; jobs: Record<string, Job> };

const workflow = (file: string): Workflow =>
  parse(readFileSync(join(repoDir, ".github", "workflows", file), "utf8"));

describe("the examples workflow", () => {
  const examplesWorkflow = workflow("examples.yml");
  const jobs = Object.values(examplesWorkflow.jobs);

  it("runs on PRs that touch examples/, and when another workflow calls it", () => {
    expect(examplesWorkflow.on.pull_request?.paths).toContain("examples/**");
    expect(Object.keys(examplesWorkflow.on)).toContain("workflow_call");
  });

  it("installs, type-checks and builds every example, each in its own folder", () => {
    const job = examplesWorkflow.jobs.example;
    expect(job!.strategy?.matrix?.example).toEqual([...stable, ...precompiled]);
    expect(job!.defaults?.run?.["working-directory"]).toBe("examples/${{ matrix.example }}");
    const runs = (job!.steps ?? []).flatMap(step => (step.run ? [step.run] : []));
    expect(runs).toEqual(["npm install", "npm run typecheck", "npm run build"]);
  });

  it("builds each meta-framework app and checks its page links the grid stylesheet", () => {
    const job = examplesWorkflow.jobs["ssr-stylesheet"];
    expect(job!.strategy?.matrix?.example).toEqual(ssrApps);
    const runs = (job!.steps ?? []).flatMap(step =>
      step.run !== undefined && step.if === undefined ? [step.run] : [],
    );
    expect(runs).toEqual(["npm install", "npm run check"]);
  });

  it("checks the meta-framework apps with the PR's Vite plugin on a PR, and npm's after a release", () => {
    const steps = examplesWorkflow.jobs["ssr-stylesheet"]!.steps ?? [];
    const prOnly = steps.filter(step => step.if === "github.event_name == 'pull_request'");
    expect(prOnly.map(step => step.run)).toEqual([
      expect.stringContaining("npm pack -w @typed-grid-areas/vite"),
      expect.stringContaining("npm install --no-save"),
    ]);
    expect(examplesWorkflow.on.pull_request?.paths).toContain("packages/vite/**");
  });

  it("skips the Version Packages PR, whose ranges name versions npm doesn't have until it merges", () => {
    expect(jobs[0]!.if).toBe("github.head_ref != 'changeset-release/main'");
  });

  it("runs after each release, once npm shows what was just published", () => {
    const release = workflow("publish.yml");
    const callers = Object.values(release.jobs).filter(
      job => job.uses === "./.github/workflows/examples.yml",
    );
    expect(callers).toHaveLength(1);
    // The examples install from npm, which can show a new version minutes late:
    // they need the release, and the job that waits for npm to show it.
    expect([callers[0]!.needs].flat().sort()).toEqual(["npm-live", "release"]);
    const wait = release.jobs["npm-live"];
    expect(wait?.needs).toBe("release");
    expect(wait?.steps?.map(step => step.run)).toContain("node scripts/wait-for-npm.ts");
    expect(callers[0]!.if).toBe("needs.release.outputs.released == 'true'");
  });
});
