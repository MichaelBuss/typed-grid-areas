/**
 * Packs `@typed-grid-areas/lit` and the core the way `npm publish` does,
 * installs both tarballs into a clean project with Lit, and checks what a
 * consumer gets: the tarball's files and manifest, and REFERENCE.md's Lit
 * example type-checking and rendering with `@lit-labs/ssr` on stock Node.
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
const referencePath = resolve(packageDir, "..", "..", "REFERENCE.md");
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
  ({ files, manifest } = project.packAndInstall(packageDir, "@typed-grid-areas/lit"));
  for (const name of ["lit", "@lit-labs/ssr"]) {
    project.linkInstalled(name);
  }
}, 120_000);

afterAll(() => {
  project.remove();
});

describe("the packed Lit adapter", () => {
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

  it("depends on the core it's released with only, and Lit 3 as a peer", () => {
    expect(manifest.name).toBe("@typed-grid-areas/lit");
    expect(Object.keys(manifest.exports)).toEqual(["."]);
    expect(Object.keys(manifest.dependencies ?? {})).toEqual(["typed-grid-areas"]);
    // The range accepts the core version in the repo (and so the one released alongside).
    expect(satisfiesCaret(core.version, manifest.dependencies!["typed-grid-areas"]!)).toBe(true);
    expect(manifest.peerDependencies).toEqual({ lit: "^3.0.0" });
    expect(manifest.optionalDependencies).toBeUndefined();
  });

  it("runs REFERENCE.md's Lit example, type-checked, on stock Node", () => {
    const reference = readFileSync(referencePath, "utf8");
    const example = Array.from(
      reference.matchAll(/^```ts lit\n([\s\S]*?)^```/gm),
      match => match[1]!,
    ).find(code => code.includes('from "@typed-grid-areas/lit"'));
    expect(example).toBeDefined();
    expect(example).toContain('customElements.define("preference-card"');

    writeFileSync(join(consumer, "example.ts"), `${example}\nexport {};\n`);
    writeFileSync(
      join(consumer, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          module: "nodenext",
          moduleResolution: "nodenext",
          target: "es2022",
          lib: ["es2022", "dom"],
          strict: true,
          outDir: "out",
          types: [],
        },
        files: ["example.ts"],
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
      import { render } from "@lit-labs/ssr";
      import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
      import { html } from "lit";
      import "./out/example.js";
      console.log(await collectResult(render(html\`<preference-card selectable></preference-card>\`)));
    `;
    const html = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: consumer,
      encoding: "utf8",
    });
    expect(html).toMatch(/<template shadowroot(mode)?="open"/);
    expect(html).toMatch(/<style>[^<]*grid-template-areas/);
    expect(html).toMatch(/data-grid-id="[^"]+"/);
    expect(html).toMatch(/<label[^>]*data-area="input"/);
    expect(html).toContain('data-area="content"');
    expect(html).toContain('data-area="title"');
  });
});

describe("the packed Lit adapter in an app's bundle", () => {
  describeDevelopmentCode(
    () => {
      const entry = join(consumer, "app.js");
      writeFileSync(
        entry,
        `import { html, render } from "lit";
import { defineLayout } from "typed-grid-areas";
import { createGrid } from "@typed-grid-areas/lit";
const Card = createGrid(
  defineLayout({ areas: ["icon?", "info"], layouts: [{ template: "icon info" }] }),
);
render(Card(html\`<div data-area=\${Card.info}>Weekly digest</div>\`), document.body);
`,
      );
      return entry;
    },
    [...VALIDATION_MESSAGES, ...SLOT_CHECK_MESSAGES],
    { external: ["lit"] },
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
