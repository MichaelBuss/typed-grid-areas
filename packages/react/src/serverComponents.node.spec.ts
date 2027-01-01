/**
 * Renders grids as React Server Components from the packed package, the way
 * an app's React Server Components server and its server-side render do:
 *
 * 1. a Node process with the `react-server` condition, and a module hook
 *    that turns each `"use client"` module into a client reference, renders
 *    the app to React's payload (`react-server-dom-parcel`);
 * 2. a Node process with the default conditions turns that payload into
 *    HTML, and renders the same app without Server Components, as today.
 *
 * It catches a wrong export condition, hooks in the server build, a prop
 * the payload can't carry, and HTML that drifts from today's. It doesn't
 * run the browser's side: `serverComponents.development.browser.spec.tsx`
 * does, for the development warnings.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createConsumer, type Consumer } from "@typed-grid-areas/acceptance/packaging";

const packageDir = resolve(__dirname, "..");
const coreDir = resolve(packageDir, "..", "core");
const helpers = resolve(__dirname, "test-utils", "serverComponents");

/** A card with an optional area, holding a nested grid with a breakpoint, rendered twice. */
const APP = `import { createElement as h } from "react";
import { defineLayout } from "typed-grid-areas";
import { createGridComponent } from "@typed-grid-areas/react";

const Content = createGridComponent(
  defineLayout({
    areas: ["icon?", "title"],
    layouts: [{ template: "icon / title", breakpoints: { "@sm": { template: "icon title" } } }],
  }),
);
const Card = createGridComponent(
  defineLayout({ areas: ["input?", "content"], layouts: [{ template: "input content" }] }),
  { nest: { content: Content } },
);

function Item({ title }) {
  return h(
    Card,
    { className: "card" },
    h(Card.content, null, h(Card.content.title, { asChild: true }, h("h2", null, title))),
  );
}

export function App() {
  return h("main", null, h(Item, { title: "Weekly digest" }), h(Item, { title: "Daily digest" }));
}
`;

let project: Consumer;

beforeAll(() => {
  project = createConsumer(packageDir);
  project.packAndInstall(coreDir, "typed-grid-areas");
  project.packAndInstall(packageDir, "@typed-grid-areas/react");
  for (const name of ["react", "react-dom", "@radix-ui/react-slot", "react-server-dom-parcel"]) {
    project.linkInstalled(name);
  }
  for (const file of readdirSync(helpers)) {
    copyFileSync(join(helpers, file), join(project.dir, file));
  }
  writeFileSync(join(project.dir, "app.js"), APP);
}, 120_000);

afterAll(() => {
  project.remove();
});

type Rendered = {
  /** The HTML rendered from the Server Components payload. */
  serverComponents: string;
  /** The HTML rendered without Server Components. */
  classic: string;
  /** The client modules the payload references: what the browser loads for it. */
  clientModules: Array<string>;
};

/** Renders the app both ways, with `NODE_ENV` set to `mode`. */
function render(mode: "production" | "development"): Rendered {
  const options = {
    cwd: project.dir,
    encoding: "utf8" as const,
    env: { ...process.env, NODE_ENV: mode },
  };
  const payload = execFileSync(
    process.execPath,
    ["--conditions", "react-server", "--import", "./registerLoader.mjs", "renderPayload.mjs"],
    options,
  );
  const payloadFile = join(project.dir, `payload.${mode}.txt`);
  writeFileSync(payloadFile, payload);
  const output = execFileSync(process.execPath, ["renderHtml.mjs", payloadFile], options);
  return JSON.parse(output) as Rendered;
}

describe("a grid rendered as a React Server Component", () => {
  let production: Rendered;

  beforeAll(() => {
    production = render("production");
  }, 60_000);

  it("renders the same HTML and CSS as a server render without Server Components", () => {
    expect(production.serverComponents).toContain("grid-template-areas");
    expect(production.serverComponents).toContain('<h2 data-area="title">Weekly digest</h2>');

    expect(production.serverComponents).toBe(production.classic);
  });

  it("references no client module in production, so the browser loads none of its code", () => {
    expect(production.clientModules).toEqual([]);
  });
});

describe("a grid rendered as a React Server Component, in development", () => {
  let development: Rendered;

  beforeAll(() => {
    development = render("development");
  }, 60_000);

  it("references one client module, which checks the grid's slots in the browser", () => {
    expect(development.clientModules).toEqual([
      expect.stringMatching(/\/@typed-grid-areas\/react\/dist\/slotCheck\.client\.js$/),
    ]);
  });

  it("marks each grid for that check, and otherwise renders the same HTML", () => {
    const unmarked = development.serverComponents.replace(/ data-slot-check="[^"]*"/g, "");

    expect(unmarked).toBe(development.classic);
  });
});
