/**
 * Packs `@typed-grid-areas/vue` and the core the way `npm publish` does,
 * installs both tarballs into a clean project, and checks what a consumer
 * gets: the tarball's files and manifest, and REFERENCE.md's Vue example
 * type-checking with vue-tsc and server rendering, through the README's
 * server entry, on stock Node.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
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
import ts from "typescript";
import { compileScript, parse } from "vue/compiler-sfc";

const packageDir = resolve(__dirname, "..");
const coreDir = resolve(packageDir, "..", "core");
const referencePath = resolve(packageDir, "..", "..", "REFERENCE.md");
const vueTsc = join(packageDir, "scripts", "vue-tsc.cjs");

let project: Consumer;
let consumer: string;
let files: string[];
let manifest: Manifest;
let core: Manifest;

/** REFERENCE.md's code block in `language` that imports from `@typed-grid-areas/vue`. */
function readmeExample(language: string): string {
  const reference = readFileSync(referencePath, "utf8");
  const example = Array.from(
    reference.matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\``, "gm")),
    match => match[1]!,
  ).find(code => code.includes('from "@typed-grid-areas/vue"'));
  if (example === undefined) {
    throw new Error(`no ${language} example imports @typed-grid-areas/vue`);
  }
  return example;
}

/** Compiles a single-file component to a JavaScript module for server rendering, as a bundler does. */
function compileForServer(source: string): string {
  const { descriptor } = parse(source, { filename: "Example.vue" });
  const { content } = compileScript(descriptor, {
    id: "example",
    inlineTemplate: true,
    templateOptions: { ssr: true, ssrCssVars: [] },
  });
  return ts.transpileModule(content, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

beforeAll(() => {
  project = createConsumer(packageDir);
  consumer = project.dir;
  core = project.packAndInstall(coreDir, "typed-grid-areas").manifest;
  ({ files, manifest } = project.packAndInstall(packageDir, "@typed-grid-areas/vue"));
  project.linkInstalled("vue");
}, 120_000);

afterAll(() => {
  project.remove();
});

describe("the packed Vue adapter", () => {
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
    expect(files.filter(file => /spec|test-utils|\.vue$/.test(file))).toEqual([]);
  });

  it("depends only on the core it's released with, and Vue 3.5 as a peer", () => {
    expect(manifest.name).toBe("@typed-grid-areas/vue");
    expect(manifest.exports).toEqual({
      ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    });
    expect(Object.keys(manifest.dependencies ?? {})).toEqual(["typed-grid-areas"]);
    // The range accepts the core version in the repo (and so the one released alongside).
    expect(satisfiesCaret(core.version, manifest.dependencies!["typed-grid-areas"]!)).toBe(true);
    expect(manifest.peerDependencies).toEqual({ vue: "^3.5.0" });
    expect(manifest.optionalDependencies).toBeUndefined();
  });

  it("type-checks REFERENCE.md's Vue example with vue-tsc", () => {
    writeFileSync(join(consumer, "Example.vue"), readmeExample("vue"));
    writeFileSync(
      join(consumer, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          module: "esnext",
          moduleResolution: "bundler",
          target: "es2022",
          lib: ["es2022", "dom"],
          strict: true,
          noEmit: true,
          types: [],
        },
        files: ["Example.vue"],
      }),
    );

    let output = "";
    try {
      execFileSync(process.execPath, [vueTsc, "-p", consumer, "--pretty", "false"], {
        cwd: consumer,
        encoding: "utf8",
      });
    } catch (error) {
      output = String((error as { stdout?: string }).stdout ?? error);
    }
    expect(output).toBe("");
  }, 60_000);

  it("server-renders REFERENCE.md's Vue example through its server entry", () => {
    writeFileSync(join(consumer, "Example.js"), compileForServer(readmeExample("vue")));
    writeFileSync(join(consumer, "server.js"), readmeExample("js"));

    // A child process, since Vitest's own resolver forgives what Node's doesn't.
    const script = `
      import { createSSRApp } from "vue";
      import Example from "./Example.js";
      import { render } from "./server.js";
      const page = await render(createSSRApp(Example, { selectable: true }));
      console.log(JSON.stringify(page));
    `;
    const { html, head } = JSON.parse(
      execFileSync(process.execPath, ["--input-type=module", "-e", script], {
        cwd: consumer,
        encoding: "utf8",
      }),
    ) as { html: string; head: string };

    expect(head.match(/<style data-typed-grid-areas="[^"]+">/g)).toHaveLength(2);
    expect(head).toContain("grid-template-areas");
    expect(html).toMatch(/^<div class="gap-4" aria-label="Card" data-grid-id="[^"]+">/);
    expect(html).toContain('<label data-area="input">');
    expect(html).toContain('data-area="content"');
    expect(html).toContain('data-area="title"');
  });
});

describe("the packed Vue adapter in an app's bundle", () => {
  describeDevelopmentCode(
    () => {
      const entry = join(consumer, "app.js");
      writeFileSync(
        entry,
        `import { createApp, h } from "vue";
import { defineLayout } from "typed-grid-areas";
import { createGridComponent } from "@typed-grid-areas/vue";
const Card = createGridComponent(
  defineLayout({ areas: ["icon?", "info"], layouts: [{ template: "icon info" }] }),
);
createApp({ render: () => h(Card, null, () => h(Card.info, null, () => "Weekly digest")) }).mount(
  document.body,
);
`,
      );
      return entry;
    },
    [...VALIDATION_MESSAGES, ...SLOT_CHECK_MESSAGES],
    { external: ["vue"] },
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
