/**
 * Packs `@typed-grid-areas/react` and the core the way `npm publish` does,
 * installs both tarballs into a clean project, and checks what a consumer
 * gets: the tarball's files and manifest, and the README's React example
 * type-checking and rendering on stock Node.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import {
  describeDevelopmentCode,
  SLOT_CHECK_MESSAGES,
  VALIDATION_MESSAGES,
} from "@typed-grid-areas/acceptance/bundles";
import {
  createConsumer,
  type Consumer,
  type Manifest,
} from "@typed-grid-areas/acceptance/packaging";

const packageDir = resolve(__dirname, "..");
const coreDir = resolve(packageDir, "..", "core");
const readmePath = resolve(packageDir, "..", "..", "README.md");
const require = createRequire(import.meta.url);
const tsc = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");

let project: Consumer;
let consumer: string;
let files: string[];
let manifest: Manifest;
let core: Manifest;

beforeAll(() => {
  project = createConsumer(packageDir);
  consumer = project.dir;
  core = project.packAndInstall(coreDir, "typed-grid-areas").manifest;
  ({ files, manifest } = project.packAndInstall(packageDir, "@typed-grid-areas/react"));
  for (const name of ["react", "react-dom", "@types/react", "@radix-ui/react-slot"]) {
    project.linkInstalled(name);
  }
}, 120_000);

afterAll(() => {
  project.remove();
});

describe("the packed React adapter", () => {
  it("holds only the build output, LICENSE, README.md, REFERENCE.md and package.json", () => {
    expect(files).toEqual(
      expect.arrayContaining([
        "LICENSE",
        "README.md",
        "REFERENCE.md",
        "package.json",
        "dist/index.js",
        "dist/index.d.ts",
      ]),
    );
    expect(files.filter(path => !path.startsWith("dist/")).sort()).toEqual([
      "LICENSE",
      "README.md",
      "REFERENCE.md",
      "package.json",
    ]);
    expect(files.filter(file => /spec|test-utils|test-setup|acceptance/.test(file))).toEqual([]);
  });

  it("depends on the core it's released with, Radix's Slot, and React 19 as a peer", () => {
    expect(manifest.name).toBe("@typed-grid-areas/react");
    expect(Object.keys(manifest.exports)).toEqual(["."]);
    expect(Object.keys(manifest.dependencies ?? {}).sort()).toEqual([
      "@radix-ui/react-slot",
      "typed-grid-areas",
    ]);
    // The range accepts the core version in the repo (and so the one released alongside).
    expect(satisfiesCaret(core.version, manifest.dependencies!["typed-grid-areas"]!)).toBe(true);
    expect(manifest.peerDependencies).toEqual({ react: ">=19.0.0" });
    expect(manifest.optionalDependencies).toBeUndefined();
  });

  it("runs the README's React example, type-checked, on stock Node", () => {
    const readme = readFileSync(readmePath, "utf8");
    const example = Array.from(
      readme.matchAll(/^```tsx\n([\s\S]*?)^```/gm),
      match => match[1]!,
    ).find(code => code.includes('from "@typed-grid-areas/react"'));
    expect(example).toBeDefined();

    writeFileSync(join(consumer, "example.tsx"), `${example}\nexport { Example };\n`);
    writeFileSync(
      join(consumer, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          module: "nodenext",
          moduleResolution: "nodenext",
          target: "es2022",
          lib: ["es2022", "dom"],
          jsx: "react-jsx",
          strict: true,
          outDir: "out",
          types: [],
        },
        files: ["example.tsx"],
      }),
    );
    let output = "";
    try {
      execFileSync(process.execPath, [tsc, "-p", consumer, "--pretty", "false"], {
        cwd: consumer,
        encoding: "utf8",
      });
    } catch (error) {
      output = String((error as { stdout?: string }).stdout ?? error);
    }
    expect(output).toBe("");

    // A child process, since Vitest's own resolver forgives what Node's doesn't.
    const script = `
      import { createElement } from "react";
      import { renderToString } from "react-dom/server";
      import { Example } from "./out/example.js";
      console.log(renderToString(createElement(Example, { tag: "New" })));
    `;
    const html = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: consumer,
      encoding: "utf8",
    });
    expect(html).toMatch(/<style[^>]*>[^<]*grid-template-areas/);
    expect(html).toMatch(/data-grid-id="[^"]+"/);
    expect(html).toContain('data-area="information"');
    expect(html).toContain('data-area="cardTag"');
  });
});

describe("the packed React adapter in an app's bundle", () => {
  describeDevelopmentCode(
    () => {
      const entry = join(consumer, "app.js");
      writeFileSync(
        entry,
        `import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { defineLayout } from "typed-grid-areas";
import { createGridComponent } from "@typed-grid-areas/react";
const Card = createGridComponent(
  defineLayout({ areas: ["icon?", "info"], layouts: [{ template: "icon info" }] }),
);
createRoot(document.body).render(h(Card, null, h(Card.info, null, "Weekly digest")));
`,
      );
      return entry;
    },
    [...VALIDATION_MESSAGES, ...SLOT_CHECK_MESSAGES],
    { external: ["react", "react-dom", "@radix-ui/react-slot"] },
  );
});

describe("the packed React adapter's Server Components slot check in an app's bundle", () => {
  // A Server Components bundler can ship this Client Component to the browser
  // just because the server build imports it, even in production. Bundled
  // the way such a bundler does: by file, since it isn't a public entry.
  describeDevelopmentCode(
    () => {
      const entry = join(consumer, "slot-check.js");
      writeFileSync(
        entry,
        `import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { GridSlotCheck } from "./node_modules/@typed-grid-areas/react/dist/slotCheck.client.js";
createRoot(document.body).render(
  h(GridSlotCheck, { definition: { areas: ["info"], layouts: [{ template: "info" }] }, grid: "_r_1_" }),
);
`,
      );
      return entry;
    },
    SLOT_CHECK_MESSAGES,
    { external: ["react", "react-dom"] },
  );
});

/** Whether `version` satisfies a caret range `^x.y.z`, as npm reads it for 0.x versions. */
function satisfiesCaret(version: string, range: string): boolean {
  const match = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (match === null) {
    return false;
  }
  const [want, have] = [match.slice(1).map(Number), version.split(".").map(Number)];
  const [wMajor, wMinor, wPatch] = want as [number, number, number];
  const [hMajor, hMinor, hPatch] = have as [number, number, number];
  if (wMajor !== hMajor) {
    return false;
  }
  if (wMajor === 0 && wMinor !== hMinor) {
    return false;
  }
  return hMinor > wMinor || (hMinor === wMinor && hPatch >= wPatch);
}
