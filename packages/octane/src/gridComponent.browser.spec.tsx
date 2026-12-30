/** @jsxImportSource octane */
import { render } from "@octanejs/testing-library";
import { defineLayout, gridId } from "typed-grid-areas";
import { createGridComponent } from "./index";
import { OptionalIcon } from "./test-utils/OptionalIcon.tsrx";

/** An element's bounding rect, relative to another element's top-left corner. */
function rectWithin(element: Element, origin: Element) {
  const { x, y } = origin.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  return { x: rect.x - x, y: rect.y - y, width: rect.width, height: rect.height };
}

describe("grid components in a real browser", () => {
  describe("an optional area", () => {
    const definition = defineLayout({
      areas: ["icon?", "info"],
      layouts: [{ template: "icon info", columns: "48px 1fr" }],
    });
    const Card = createGridComponent(definition);

    function FromTsx({ icon }: { icon: boolean }) {
      return (
        <Card data-testid="card">
          {icon && <Card.icon>{"★"}</Card.icon>}
          <Card.info>{"Information"}</Card.info>
        </Card>
      );
    }

    it.each([
      ["a .tsx conditional", FromTsx],
      ["a .tsrx @if", OptionalIcon],
    ])("is absent when %s leaves its slot out, and the derived layout applies", (_, Caller) => {
      const { container, rerender } = render(
        <div style={{ width: 300 }}>
          <Caller icon={true} />
        </div>,
      );
      const card = () => container.querySelector<HTMLElement>("[data-testid=card]")!;
      const info = () => card().querySelector("[data-area=info]")!;
      expect(rectWithin(info(), card())).toMatchObject({ x: 48, width: 252 });

      rerender(
        <div style={{ width: 300 }}>
          <Caller icon={false} />
        </div>,
      );

      expect(card().querySelector("[data-area=icon]")).toBeNull();
      expect(getComputedStyle(card()).gridTemplateAreas).toBe('"info"');
      expect(rectWithin(info(), card())).toMatchObject({ x: 0, width: 300 });
    });
  });

  it("logs nothing about its slots outside development", () => {
    const Card = createGridComponent(
      defineLayout({ areas: ["icon", "info"], layouts: [{ template: "icon info" }] }),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      render(
        <Card>
          <span>stray</span>
        </Card>,
      );

      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});
