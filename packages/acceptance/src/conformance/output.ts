import { type GridConfig } from "typed-grid-areas";
import { gridMarkup } from "typed-grid-areas/adapter";
import { describe, expect, inject, it } from "vitest";

import { asideGrid, outerGrid, panelGrid } from "../definitions.ts";
import { type MountContract } from "./domContract.ts";

declare module "vitest" {
  interface ProvidedContext {
    /**
     * Set by a project that runs the specs with `@typed-grid-areas/vite`, so
     * every definition is a precompiled definition (ADR 0008).
     */
    precompiled: boolean;
  }
}

/** Whether this project precompiles the definitions (its `provide: { precompiled: true }`). */
export const precompiled = (): boolean => inject("precompiled") === true;

const definitions: Array<GridConfig<string>> = [outerGrid, panelGrid, asideGrid];

/** The element's HTML, one tag per line, without comments (Lit's markers are random). */
function html(element: Element): string {
  return element.outerHTML.replace(/<!--[\s\S]*?-->/g, "").replace(/></g, ">\n<");
}

/** The top-level rules on the element's page (its document or shadow root) that style `definition`. */
function pageRules(element: Element, definition: GridConfig<string>): Array<CSSRule> {
  const root = element.getRootNode();
  const sheets =
    root instanceof Document || root instanceof ShadowRoot
      ? [...root.styleSheets, ...root.adoptedStyleSheets]
      : [];
  const { id } = gridMarkup(definition);
  return sheets.flatMap(sheet => [...sheet.cssRules].filter(rule => rule.cssText.includes(id)));
}

/**
 * The output of the DOM contract's grids is the same whether their
 * definitions are precompiled or created at runtime (#48): the same HTML, the
 * same CSS on the page, in the `typed-grid-areas` cascade layer. The runtime
 * and the precompiled project run the same spec and compare against the same
 * snapshot files, next to the spec, so both must render what they hold.
 * Call it from the spec that calls `describeDomContract`, with its mount.
 */
export function describeOutput(mount: MountContract): void {
  describe(precompiled() ? "precompiled output" : "runtime output", () => {
    it("uses a precompiled definition exactly when the Vite plugin runs", () => {
      const isPrecompiled = definitions.map(definition => gridMarkup(definition).css === undefined);

      expect(isPrecompiled).toEqual(definitions.map(() => precompiled()));
    });

    it("renders the same HTML", async () => {
      const outer = await mount();

      await expect(html(outer)).toMatchFileSnapshot("./__snapshots__/output.html");
    });

    it("puts the same CSS on the page", async () => {
      const outer = await mount();

      const css = definitions
        .flatMap(definition => pageRules(outer, definition))
        .map(rule => rule.cssText);
      await expect(css.join("\n\n")).toMatchFileSnapshot("./__snapshots__/output.css");
    });

    it("puts all of it in the typed-grid-areas cascade layer", async () => {
      const outer = await mount();

      const rules = definitions.flatMap(definition => pageRules(outer, definition));
      const layers = rules.map(rule => (rule instanceof CSSLayerBlockRule ? rule.name : "none"));
      expect(layers).toEqual(definitions.map(() => "typed-grid-areas"));
    });
  });
}
