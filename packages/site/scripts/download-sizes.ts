/**
 * Measures the JavaScript a browser downloads for a React page with grids,
 * built three ways with Vite, and writes `src/zeroJsSizes.json` (the Zero
 * JavaScript page reads it). Run it with `npm run sizes -w @typed-grid-areas/site`
 * after `npm run build` at the root.
 *
 * Every build renders the same page: the PreferenceCard and ID card designs.
 * - `none`: no grid library. Plain divs, so the page is React and nothing else.
 * - `runtime`: Client Components, `defineLayout` runs in the browser.
 * - `precompiled`: Client Components, with `@typed-grid-areas/vite`.
 * A Server Component grid is not in any browser bundle, so its cost is the
 * `none` build. `packages/react/src/serverComponents.node.spec.ts` checks that.
 *
 * The same is done for the other frameworks that build with Vite (Svelte, Vue,
 * Preact, Solid, Lit): a page with no grid library, and the same page with one
 * PreferenceCard grid (`others` in the JSON). Angular has its own toolchain:
 * its two pages are built with `ng build` (`buildAngular`), and the result is
 * the same shape.
 *
 * The example apps in `examples/<adapter>-precompiled` are measured as they
 * are (`measurePrecompiledApps`): each is installed from npm and built with its
 * own `npm run build`, once with `typedGridAreas()` and once with that plugin
 * taken out of its `vite.config.ts`. They are built in a folder outside this
 * repo, so the plugin sees only what the app installs (it keeps the CSS text
 * for Lit when `@typed-grid-areas/lit` is installed, and the repo has it).
 *
 * Size is the minified JavaScript Vite writes, raw and gzipped, and the
 * stylesheet when there is one. The
 * library's share is a build minus the `none` build.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, type PluginOption } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import solid from "vite-plugin-solid";
import typedGridAreas from "@typed-grid-areas/vite";

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, "..");
const work = join(site, ".cache", "sizes");

/**
 * The acceptance package's PreferenceCard and ID card, written out here
 * because the Vite plugin only precompiles the source it builds.
 */
const designs = `
const preferenceContent = defineLayout({
  areas: ["icon?", "information", "cardTag?", "children?"],
  layouts: [
    {
      template: "icon cardTag / information information / children children",
      columns: "min-content minmax(0, 1fr)",
      align: { cardTag: { justify: "end" } },
      breakpoints: {
        "@sm": {
          template: "icon information cardTag / children children children",
          columns: "min-content minmax(0, 1fr) auto",
        },
      },
    },
    {
      unless: ["cardTag"],
      template: "icon information / children children",
      columns: "min-content minmax(0, 1fr)",
    },
    {
      when: ["cardTag"],
      unless: ["icon"],
      template: "information cardTag / children children",
      columns: "minmax(0, 1fr) auto",
    },
  ],
});
const Preference = createGridComponent(
  defineLayout({
    areas: ["input?", "content"],
    layouts: [{ template: "input content", columns: "auto minmax(0, 1fr)" }],
  }),
  { nest: { content: createGridComponent(preferenceContent) } },
);
const IdCard = createGridComponent(
  defineLayout({
    areas: ["photo", "identity", "details", "logo?", "qr?", "badge?"],
    mirror: '[data-photo="end"] &',
    layouts: [
      {
        template: "photo+logo photo photo+badge / photo photo photo / photo+identity photo+identity photo+identity / details details qr",
        rows: "40px 80px 40px 60px",
        columns: "60px 1fr 60px",
        breakpoints: {
          "@md": {
            template: "photo photo+badge identity logo / photo photo details qr",
            rows: "40px 120px",
            columns: "100px 40px 1fr 80px",
          },
        },
      },
    ],
  }),
);
`;

type Variant = "none" | "runtime" | "precompiled";

function entry(variant: Variant): string {
  if (variant === "none") {
    return `
import { createRoot } from "react-dom/client";
function Page() {
  return <main><div data-grid="a"><div>icon</div><div>info</div></div><div data-grid="b"><div>info</div></div></main>;
}
createRoot(document.body).render(<Page />);
`;
  }
  return `
import { createRoot } from "react-dom/client";
import { defineLayout } from "typed-grid-areas";
import { createGridComponent } from "@typed-grid-areas/react";

${designs}
function Page() {
  return (
    <main>
      <Preference>
        <Preference.input asChild><label>on</label></Preference.input>
        <Preference.content>
          <Preference.content.icon>i</Preference.content.icon>
          <Preference.content.information>info</Preference.content.information>
          <Preference.content.cardTag>tag</Preference.content.cardTag>
        </Preference.content>
      </Preference>
      <IdCard>
        <IdCard.photo>p</IdCard.photo>
        <IdCard.identity>id</IdCard.identity>
        <IdCard.details>d</IdCard.details>
        <IdCard.badge>b</IdCard.badge>
      </IdCard>
    </main>
  );
}
createRoot(document.body).render(<Page />);
`;
}

type Sizes = { raw: number; gzip: number; css: { raw: number; gzip: number } };

/** Writes `files` into a fresh folder, builds it with Vite, and sums what it wrote. */
async function buildAndSum(
  name: string,
  files: Record<string, string>,
  config: { plugins?: PluginOption[]; oxc?: { jsx: { importSource: string } } } = {},
): Promise<Sizes> {
  const root = join(work, name);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  for (const [file, text] of Object.entries(files)) writeFileSync(join(root, file), text);
  writeFileSync(
    join(root, "index.html"),
    `<div id="app"></div><script type="module" src="./main.${files["main.tsx"] === undefined ? "ts" : "tsx"}"></script>`,
  );
  await build({
    root,
    logLevel: "warn",
    configFile: false,
    resolve: { dedupe: ["react", "react-dom", "preact", "vue", "svelte", "solid-js", "lit"] },
    ...config,
    build: { outDir: "out", emptyOutDir: true, minify: true, cssCodeSplit: false },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const total = (extension: string) => {
    let raw = 0;
    let gzip = 0;
    for (const name of readdirSync(join(root, "out", "assets"))) {
      if (!name.endsWith(extension)) continue;
      const bytes = readFileSync(join(root, "out", "assets", name));
      raw += bytes.length;
      gzip += gzipSync(bytes).length;
    }
    return { raw, gzip };
  };
  return { ...total(".js"), css: total(".css") };
}

async function measure(variant: Variant) {
  return buildAndSum(
    variant,
    { "main.tsx": entry(variant) },
    { plugins: variant === "precompiled" ? typedGridAreas({ inlineCss: false }) : [] },
  );
}

/** The PreferenceCard's two definitions, for every framework but React. */
const definitions = `
import { defineLayout } from "typed-grid-areas";
export const content = defineLayout({
  areas: ["icon?", "information", "cardTag?", "children?"],
  layouts: [
    {
      template: "icon cardTag / information information / children children",
      columns: "min-content minmax(0, 1fr)",
      breakpoints: {
        "@sm": {
          template: "icon information cardTag / children children children",
          columns: "min-content minmax(0, 1fr) auto",
        },
      },
    },
    { unless: ["cardTag"], template: "icon information / children children", columns: "min-content minmax(0, 1fr)" },
  ],
});
export const card = defineLayout({
  areas: ["input?", "content"],
  layouts: [{ template: "input content", columns: "auto minmax(0, 1fr)" }],
});
`;

type Other = {
  none: Record<string, string>;
  grid: Record<string, string>;
  config: () => Parameters<typeof buildAndSum>[2];
};

const others: Record<string, Other> = {
  svelte: {
    config: () => ({ plugins: [svelte()] }),
    none: {
      "main.ts": `import { mount } from "svelte"; import App from "./App.svelte"; mount(App, { target: document.getElementById("app")! });`,
      "App.svelte": `<main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main>`,
    },
    grid: {
      "main.ts": `import { mount } from "svelte"; import App from "./App.svelte"; mount(App, { target: document.getElementById("app")! });`,
      "designs.ts": definitions,
      "App.svelte": `<script module lang="ts">
  import { createGridComponent } from "@typed-grid-areas/svelte";
  import { card, content } from "./designs";
  const Content = createGridComponent(content);
  const Card = createGridComponent(card, { nest: { content: Content } });
</script>
<main>
  <Card>
    <Card.content>
      <Card.content.icon>i</Card.content.icon>
      <Card.content.information>info</Card.content.information>
      <Card.content.cardTag>tag</Card.content.cardTag>
    </Card.content>
  </Card>
</main>`,
    },
  },
  vue: {
    config: () => ({ plugins: [vue()] }),
    none: {
      "main.ts": `import { createApp } from "vue"; import App from "./App.vue"; createApp(App).mount("#app");`,
      "App.vue": `<template><main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main></template>`,
    },
    grid: {
      "main.ts": `import { createApp } from "vue"; import App from "./App.vue"; createApp(App).mount("#app");`,
      "designs.ts": definitions,
      "App.vue": `<script setup lang="ts">
import { createGridComponent } from "@typed-grid-areas/vue";
import { card, content } from "./designs";
const Content = createGridComponent(content);
const Card = createGridComponent(card, { nest: { content: Content } });
</script>
<template>
  <main>
    <Card>
      <Card.content>
        <Card.content.icon>i</Card.content.icon>
        <Card.content.information>info</Card.content.information>
        <Card.content.cardTag>tag</Card.content.cardTag>
      </Card.content>
    </Card>
  </main>
</template>`,
    },
  },
  preact: {
    config: () => ({ oxc: { jsx: { importSource: "preact" } } }),
    none: {
      "main.tsx": `import { render } from "preact";
render(<main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main>, document.getElementById("app")!);`,
    },
    grid: {
      "designs.ts": definitions,
      "main.tsx": `import { render } from "preact";
import { createGridComponent } from "@typed-grid-areas/preact";
import { card, content } from "./designs";
const Content = createGridComponent(content);
const Card = createGridComponent(card, { nest: { content: Content } });
render(
  <main>
    <Card>
      <Card.content>
        <Card.content.icon>i</Card.content.icon>
        <Card.content.information>info</Card.content.information>
        <Card.content.cardTag>tag</Card.content.cardTag>
      </Card.content>
    </Card>
  </main>,
  document.getElementById("app")!,
);`,
    },
  },
  solid: {
    config: () => ({ plugins: [solid()] }),
    none: {
      "main.tsx": `import { render } from "solid-js/web";
render(() => <main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main>, document.getElementById("app")!);`,
    },
    grid: {
      "designs.ts": definitions,
      "main.tsx": `import { render } from "solid-js/web";
import { createGridComponent } from "@typed-grid-areas/solid";
import { card, content } from "./designs";
const Content = createGridComponent(content);
const Card = createGridComponent(card, { nest: { content: Content } });
render(
  () => (
    <main>
      <Card>
        <Card.content>
          <Card.content.icon>i</Card.content.icon>
          <Card.content.information>info</Card.content.information>
          <Card.content.cardTag>tag</Card.content.cardTag>
        </Card.content>
      </Card>
    </main>
  ),
  document.getElementById("app")!,
);`,
    },
  },
  lit: {
    config: () => ({}),
    none: {
      "main.ts": `import { html, LitElement } from "lit";
class Page extends LitElement {
  render() {
    return html\`<main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main>\`;
  }
}
customElements.define("demo-page", Page);
document.getElementById("app")!.append(new Page());`,
    },
    grid: {
      "designs.ts": definitions,
      "main.ts": `import { html, LitElement } from "lit";
import { createGrid, gridStyles } from "@typed-grid-areas/lit";
import { card, content } from "./designs";
const Content = createGrid(content);
const Card = createGrid(card, { nest: { content: Content } });
class Page extends LitElement {
  static styles = [gridStyles(Card)];
  render() {
    return html\`<main>\${Card(html\`\${Card.content(html\`
      <span data-area=\${Card.content.icon}>i</span>
      <div data-area=\${Card.content.information}>info</div>
      <span data-area=\${Card.content.cardTag}>tag</span>\`)}\`)}</main>\`;
  }
}
customElements.define("demo-page", Page);
document.getElementById("app")!.append(new Page());`,
    },
  },
};

async function measureOthers() {
  const result: Record<
    string,
    { none: Sizes; grid: Sizes & { libraryRaw: number; libraryGzip: number } }
  > = {};
  for (const [name, other] of Object.entries(others)) {
    const none = await buildAndSum(`${name}-none`, other.none, other.config());
    const grid = await buildAndSum(`${name}-grid`, other.grid, other.config());
    result[name] = {
      none,
      grid: { ...grid, libraryRaw: grid.raw - none.raw, libraryGzip: grid.gzip - none.gzip },
    };
  }
  return result;
}

const angularMain = {
  none: `import { bootstrapApplication } from "@angular/platform-browser";
import { Component } from "@angular/core";
@Component({
  selector: "app-root",
  template: \`<main><div><div>icon</div><div>info</div></div><div><div>tag</div></div></main>\`,
})
class App {}
bootstrapApplication(App);
`,
  grid: `import { bootstrapApplication } from "@angular/platform-browser";
import { Component } from "@angular/core";
import { createGrid, TgaArea, TgaGrid } from "@typed-grid-areas/angular";
import { card, content } from "./designs";
const Content = createGrid(content);
const Card = createGrid(card, { nest: { content: Content } });
@Component({
  selector: "app-root",
  imports: [TgaGrid, TgaArea],
  template: \`<main>
    <div [tgaGrid]="Card">
      <div [tgaGrid]="Card.content">
        <span [tgaArea]="Card.content.icon">i</span>
        <div [tgaArea]="Card.content.information">info</div>
        <span [tgaArea]="Card.content.cardTag">tag</span>
      </div>
    </div>
  </main>\`,
})
class App {
  protected readonly Card = Card;
}
bootstrapApplication(App);
`,
};

/** Builds one Angular page with `ng build` (production), and sums what it wrote. */
function buildAngular(name: "none" | "grid"): Sizes {
  const root = join(work, `angular-${name}`);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src", "main.ts"), angularMain[name]);
  writeFileSync(join(root, "src", "designs.ts"), definitions);
  // The workspace package ships only its built `dist`: link that as the package.
  mkdirSync(join(root, "node_modules", "@typed-grid-areas"), { recursive: true });
  symlinkSync(
    join(site, "..", "angular", "dist"),
    join(root, "node_modules", "@typed-grid-areas", "angular"),
  );
  writeFileSync(join(root, "src", "index.html"), `<app-root></app-root>`);
  writeFileSync(
    join(root, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ES2022",
        moduleResolution: "bundler",
        strict: true,
        skipLibCheck: true,
      },
      files: ["src/main.ts"],
    }),
  );
  writeFileSync(
    join(root, "angular.json"),
    JSON.stringify({
      version: 1,
      cli: { analytics: false },
      projects: {
        app: {
          projectType: "application",
          root: "",
          sourceRoot: "src",
          architect: {
            build: {
              builder: "@angular/build:application",
              options: {
                browser: "src/main.ts",
                tsConfig: "tsconfig.json",
                index: "src/index.html",
                outputHashing: "none",
              },
            },
          },
        },
      },
    }),
  );
  execFileSync(
    process.execPath,
    [
      join(
        dirname(createRequire(import.meta.url).resolve("@angular/cli/package.json")),
        "bin",
        "ng.js",
      ),
      "build",
      "app",
    ],
    {
      cwd: root,
      stdio: "inherit",
    },
  );
  let raw = 0;
  let gzip = 0;
  const out = join(root, "dist", "app", "browser");
  for (const file of readdirSync(out)) {
    if (!file.endsWith(".js")) continue;
    const bytes = readFileSync(join(out, file));
    raw += bytes.length;
    gzip += gzipSync(bytes).length;
  }
  return { raw, gzip, css: { raw: 0, gzip: 0 } };
}

async function measureAngular() {
  const none = buildAngular("none");
  const grid = buildAngular("grid");
  return {
    none,
    grid: { ...grid, libraryRaw: grid.raw - none.raw, libraryGzip: grid.gzip - none.gzip },
  };
}

/** The minified JavaScript and CSS files a build wrote under `out`, raw and gzipped. */
function sumOutput(out: string): Sizes {
  const total = (extension: string) => {
    let raw = 0;
    let gzip = 0;
    for (const file of readdirSync(out, { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(extension)) continue;
      const bytes = readFileSync(join(out, file));
      raw += bytes.length;
      gzip += gzipSync(bytes).length;
    }
    return { raw, gzip };
  };
  return { ...total(".js"), css: total(".css") };
}

/** True when some file under `out` with this extension contains `text`. */
function outputHas(out: string, extension: string, text: string): boolean {
  return readdirSync(out, { recursive: true, encoding: "utf8" }).some(
    file => file.endsWith(extension) && readFileSync(join(out, file), "utf8").includes(text),
  );
}

/** The plugin's call in an example's `vite.config.ts`; taking it out builds the app in runtime mode. */
const pluginCall = /typedGridAreas\(\),? ?/;

/**
 * Builds every `examples/*-precompiled` app with and without the Vite plugin.
 * Fails when the "with" build still has the CSS code in its JavaScript, or its
 * CSS is not in a stylesheet, so a plugin that stopped working cannot pass
 * as a saving of zero.
 */
function measurePrecompiledApps() {
  const examples = join(site, "..", "..", "examples");
  const apps = readdirSync(examples).filter(name => name.endsWith("-precompiled"));
  const base = mkdtempSync(join(tmpdir(), "tga-sizes-"));
  const run = (cwd: string, ...args: Array<string>) =>
    execFileSync("npm", args, { cwd, stdio: "inherit" });
  const result: Record<string, { with: Sizes; without: Sizes }> = {};
  try {
    for (const app of apps) {
      const root = join(base, app);
      cpSync(join(examples, app), root, {
        recursive: true,
        filter: source => !/node_modules|\/dist$/.test(source),
      });
      run(root, "install", "--include=dev");
      run(root, "run", "build");
      const withPlugin = sumOutput(join(root, "dist"));
      // `generateCss`'s output has `grid-template-areas` in it.
      const cssText = "grid-template-areas";
      const isLit = app.startsWith("lit-");
      if (!outputHas(join(root, "dist"), ".css", cssText)) {
        throw new Error(`${app}: the grid CSS is not in a stylesheet. Is the plugin on?`);
      }
      if (!isLit && outputHas(join(root, "dist"), ".js", cssText)) {
        throw new Error(`${app}: the grid CSS is still in the JavaScript. Is the plugin on?`);
      }
      const config = join(root, "vite.config.ts");
      const source = readFileSync(config, "utf8");
      if (!pluginCall.test(source))
        throw new Error(`${app}: no typedGridAreas() in its vite.config.ts`);
      writeFileSync(config, source.replace(pluginCall, ""));
      rmSync(join(root, "dist"), { recursive: true, force: true });
      run(root, "run", "build");
      if (existsSync(join(root, "dist")) && !outputHas(join(root, "dist"), ".js", cssText)) {
        throw new Error(`${app}: the runtime build has no CSS code either. Is the plugin off?`);
      }
      result[app.replace(/-precompiled$/, "")] = {
        with: withPlugin,
        without: sumOutput(join(root, "dist")),
      };
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
  return result;
}

const none = await measure("none");
const runtime = await measure("runtime");
const precompiled = await measure("precompiled");
const share = (build: Sizes) => ({
  ...build,
  libraryRaw: build.raw - none.raw,
  libraryGzip: build.gzip - none.gzip,
});

writeFileSync(
  join(site, "src", "zeroJsSizes.json"),
  JSON.stringify(
    {
      none,
      runtime: share(runtime),
      precompiled: share(precompiled),
      others: { ...(await measureOthers()), angular: await measureAngular() },
      precompiledApps: measurePrecompiledApps(),
    },
    undefined,
    2,
  ) + "\n",
);
console.log(readFileSync(join(site, "src", "zeroJsSizes.json"), "utf8"));
