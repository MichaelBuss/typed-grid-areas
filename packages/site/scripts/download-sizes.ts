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
 * Size is the minified JavaScript Vite writes, raw and gzipped, and the
 * stylesheet when there is one. The
 * library's share is a build minus the `none` build.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";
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

async function measure(variant: Variant) {
  const root = join(work, variant);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "main.tsx"), entry(variant));
  writeFileSync(join(root, "index.html"), `<script type="module" src="./main.tsx"></script>`);
  await build({
    root,
    logLevel: "warn",
    configFile: false,
    resolve: { dedupe: ["react", "react-dom"] },
    plugins: variant === "precompiled" ? typedGridAreas({ inlineCss: false }) : [],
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

const none = await measure("none");
const runtime = await measure("runtime");
const precompiled = await measure("precompiled");
const share = (build: { raw: number; gzip: number; css: { raw: number; gzip: number } }) => ({
  ...build,
  libraryRaw: build.raw - none.raw,
  libraryGzip: build.gzip - none.gzip,
});

writeFileSync(
  join(site, "src", "zeroJsSizes.json"),
  JSON.stringify({ none, runtime: share(runtime), precompiled: share(precompiled) }, undefined, 2) +
    "\n",
);
console.log(readFileSync(join(site, "src", "zeroJsSizes.json"), "utf8"));
