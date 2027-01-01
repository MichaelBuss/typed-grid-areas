/**
 * Slot compilation (#49) for Preact, through Vite's server-side module
 * loader with the plugin: the fixture `fixtures/slots-preact/app.tsx` loaded
 * once with slot compilation and once without. The seam is what Preact
 * renders from each case (its HTML) and the vnode type each case makes: a tag
 * name where the slot compiled to a plain element, a function where a
 * component is left.
 */
import { resolve } from "node:path";
import type { VNode } from "preact";
import { renderToString } from "preact-render-to-string";
import { createServer } from "vite";
import typedGridAreas from "./index.ts";

const APP = resolve(import.meta.dirname, "fixtures/slots-preact/app.tsx");

type Cases = Record<string, () => VNode>;

function isCases(value: unknown): value is Cases {
  return typeof value === "object" && value !== null;
}

/** The fixture's cases, as the plugin leaves them with `compileSlots`. */
async function loadCases(compileSlots: boolean): Promise<Cases> {
  const server = await createServer({
    configFile: false,
    envFile: false,
    root: import.meta.dirname,
    logLevel: "silent",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [typedGridAreas({ inlineCss: false, compileSlots })],
  });
  try {
    const module = await server.ssrLoadModule(APP);
    const cases: unknown = module.cases;
    if (!isCases(cases)) {
      throw new Error("the fixture exports no cases");
    }
    return cases;
  } finally {
    await server.close();
  }
}

const map = <T>(cases: Cases, each: (vnode: VNode) => T) =>
  Object.fromEntries(Object.entries(cases).map(([name, render]) => [name, each(render())]));

describe("slot compilation in Preact", () => {
  let compiled: Cases;
  let runtime: Cases;

  beforeAll(async () => {
    [compiled, runtime] = await Promise.all([loadCases(true), loadCases(false)]);
  });

  it("renders the same HTML as the slot components", () => {
    const html = (cases: Cases) => map(cases, renderToString);

    expect(html(compiled)).toEqual(html(runtime));
  });

  it("turns each slot it can resolve into the element it renders, and leaves the rest", () => {
    const kind = (vnode: VNode) => (typeof vnode.type === "string" ? vnode.type : "component");

    expect(map(compiled, kind)).toEqual({
      plain: "div",
      selfClosing: "div",
      asChildFalse: "div",
      nested: "div",
      importedGrid: "div",
      asChildElement: "label",
      asChildClassName: "label",
      asChildSlotClassOnly: "span",
      asChildSlotClassOrder: "span",
      asChildSelfClosing: "img",
      asChildUnsetClass: "span",
      asChildChildClass: "span",
      asChildSameProp: "span",
      asChildHandlerOnSlotOnly: "span",
      asChildHandlerClash: "component",
      asChildComponent: "component",
      asChildExpression: "component",
      spread: "component",
      dataAreaClash: "component",
      runtimeDefinition: "component",
      root: "component",
      nestedRoot: "component",
    });
  });

  it("leaves every slot a component with `compileSlots: false`", () => {
    const kinds = new Set(Object.values(map(runtime, vnode => typeof vnode.type)));

    expect([...kinds]).toEqual(["function"]);
  });
});
