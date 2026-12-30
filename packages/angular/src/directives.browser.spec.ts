import { Component } from "@angular/core";
import { defineLayout } from "typed-grid-areas";
import { render } from "vitest-browser-angular";
import { createGrid, TgaArea, TgaGrid } from "./index.ts";

const cardGrid = defineLayout({
  areas: ["icon?", "info"],
  layouts: [{ template: "icon info" }],
});
const Card = createGrid(cardGrid);

@Component({ selector: "app-info", template: "<ng-content />" })
class Info {}

describe("the grid and slot directives", () => {
  it("work on a native element and on a component host", async () => {
    @Component({
      imports: [TgaGrid, TgaArea, Info],
      template: `
        <section [tgaGrid]="Card" class="card">
          <span [tgaArea]="Card.icon">★</span>
          <app-info [tgaArea]="Card.info">Information</app-info>
        </section>
      `,
    })
    class Example {
      protected readonly Card = Card;
    }

    const { container } = await render(Example);
    const grid = container.querySelector("section")!;
    expect(grid.className).toBe("card");
    expect(Array.from(grid.children, child => child.getAttribute("data-area"))).toEqual([
      "icon",
      "info",
    ]);
    expect(grid.children[1]!.localName).toBe("app-info");
  });
});
