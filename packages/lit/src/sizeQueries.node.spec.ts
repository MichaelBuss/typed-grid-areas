/**
 * A server-only grid's first paint: what `@lit-labs/ssr` renders into a declarative shadow root
 * carries the size query CSS and the `size` container, with no client code.
 */
import { render } from "@lit-labs/ssr";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import { html, LitElement } from "lit";
import { html as staticHtml, unsafeStatic } from "lit/static-html.js";
import { defineLayout, type GridConfig, gridId } from "typed-grid-areas";
import { createGrid, gridStyles } from "./index.ts";

const sized = defineLayout({
  areas: ["a", "b"],
  sizeQueries: { short: "(max-height: 300px)" },
  layouts: [{ template: "a / b", sizeQueries: { short: { template: "a b" } } }],
});
const responsive = defineLayout({
  areas: ["a", "b"],
  layouts: [{ template: "a / b", breakpoints: { "@sm": { template: "a b" } } }],
});
const flat = defineLayout({ areas: ["a", "b"], layouts: [{ template: "a b" }] });

let elements = 0;

async function renderOnServer(definition: GridConfig<"a" | "b">) {
  const Grid = createGrid(definition);
  const tag = `size-query-card-${++elements}`;
  customElements.define(
    tag,
    class extends LitElement {
      static override styles = gridStyles(Grid);
      override render() {
        return Grid(html``);
      }
    },
  );
  const name = unsafeStatic(tag);
  const output = await collectResult(render(staticHtml`<${name}></${name}>`));
  const css = /<style>([\s\S]*?)<\/style>/.exec(output)?.[1] ?? "";
  return { html: output.replace(/<style>[\s\S]*?<\/style>/, ""), css };
}

describe("server rendering with size queries", () => {
  it("has the size query CSS and a `size` container in the first paint", async () => {
    const { html, css } = await renderOnServer(sized);
    const id = gridId(sized);

    expect(css).toContain(`@container grid-${id} ((max-height: 300px))`);
    expect(html).toMatch(
      new RegExp(`style="container-type: ?size; ?container-name: ?grid-${id};[^"]*height: ?100%`),
    );
    expect(html).toContain(`data-grid-id="${id}"`);
  });

  it("leaves a definition with only breakpoints as it was", async () => {
    const { html, css } = await renderOnServer(responsive);
    const id = gridId(responsive);

    expect(css).toContain(`@container grid-${id} (min-width: 24rem)`);
    expect(css).not.toContain("height");
    expect(html).toMatch(
      new RegExp(
        `style="container-type: ?inline-size; ?container-name: ?grid-${id}; ?` +
          `display: ?grid; ?grid-template-columns: ?minmax\\(0, 1fr\\);?"`,
      ),
    );
  });

  it("leaves a definition with neither without a size container", async () => {
    const { html, css } = await renderOnServer(flat);

    expect(css).not.toContain("@container");
    expect(html).not.toContain("container-type");
  });
});
