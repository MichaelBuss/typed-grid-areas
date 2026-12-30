import { Component, CSP_NONCE } from "@angular/core";
import { defineLayout } from "typed-grid-areas";
import { GRID_STYLE_ATTRIBUTE, gridMarkup } from "typed-grid-areas/adapter";
import { render } from "vitest-browser-angular";
import { createGrid, TgaArea, TgaGrid } from "./index.ts";

/** The style tags in <head> carrying a definition's CSS. */
function stylesOf(definition: Parameters<typeof gridMarkup>[0]): Array<HTMLStyleElement> {
  const { id } = gridMarkup(definition);
  return Array.from(
    document.head.querySelectorAll<HTMLStyleElement>(`style[${GRID_STYLE_ATTRIBUTE}="${id}"]`),
  );
}

describe("a definition's CSS", () => {
  it("carries the app's CSP nonce when it provides one", async () => {
    const noncedGrid = defineLayout({ areas: ["main"], layouts: [{ template: "main" }] });
    const Nonced = createGrid(noncedGrid);

    @Component({
      imports: [TgaGrid, TgaArea],
      template: `<div [tgaGrid]="Nonced"><main [tgaArea]="Nonced.main"></main></div>`,
    })
    class Page {
      protected readonly Nonced = Nonced;
    }

    await render(Page, { providers: [{ provide: CSP_NONCE, useValue: "r4nd0m" }] });
    const styles = stylesOf(noncedGrid);
    expect(styles).toHaveLength(1);
    expect(styles[0]!.nonce).toBe("r4nd0m");
  });
});
