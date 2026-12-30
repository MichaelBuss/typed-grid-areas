/**
 * Development warnings. Tests run in Angular's development mode, as `ng serve`
 * and `ng test` do; `warnings.production.browser.spec.ts` covers production.
 */
import { Component } from "@angular/core";
import { defineLayout } from "typed-grid-areas";
import { render } from "vitest-browser-angular";
import { createGrid, TgaArea, TgaGrid, TgaSizeContainer } from "./index.ts";

const Responsive = createGrid(
  defineLayout({
    areas: ["icon", "info"],
    layouts: [{ template: "info", breakpoints: { "@sm": { template: "icon info" } } }],
  }),
);

/** The warnings logged so far, in order. */
function warnings(): Array<unknown> {
  return vi.mocked(console.warn).mock.calls.map(([message]) => message);
}

describe("in development", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("warns about a grid with breakpoints whose parent isn't its size container", async () => {
    @Component({
      imports: [TgaGrid, TgaArea, TgaSizeContainer],
      template: `
        <div [tgaGrid]="Responsive">
          <span [tgaArea]="Responsive.icon">★</span>
          <p [tgaArea]="Responsive.info">Information</p>
        </div>
        <div tgaSizeContainer>
          <div [tgaGrid]="Responsive">
            <span [tgaArea]="Responsive.icon">★</span>
            <p [tgaArea]="Responsive.info">Information</p>
          </div>
        </div>
      `,
    })
    class Uncontained {
      protected readonly Responsive = Responsive;
    }

    await render(Uncontained);
    expect(warnings()).toEqual([
      "typed-grid-areas: a grid with breakpoints or size queries needs its own size container " +
        "as its parent element. Wrap the grid in an element marked tgaSizeContainer.",
    ]);
  });
});
