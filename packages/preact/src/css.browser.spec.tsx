/**
 * The definition's CSS in the browser (ADR 0005): one style tag per
 * definition in `<head>`, there before any slot content lays out.
 */
import { useLayoutEffect, useRef } from "preact/hooks";
import { render } from "vitest-browser-preact";
import { defineLayout, gridId } from "typed-grid-areas";
import { GRID_STYLE_ATTRIBUTE } from "typed-grid-areas/adapter";
import { createGridComponent } from "./index.ts";

function styleTags(definition: Parameters<typeof gridId>[0]): Array<HTMLStyleElement> {
  return Array.from(
    document.querySelectorAll<HTMLStyleElement>(
      `style[${GRID_STYLE_ATTRIBUTE}="${gridId(definition)}"]`,
    ),
  );
}

describe("the definition's CSS in the browser", () => {
  it("is on the page before a slot's content runs its layout effect", () => {
    const definition = defineLayout({
      areas: ["icon", "info"],
      layouts: [{ template: "info icon", columns: "1fr 12px" }],
    });
    const Card = createGridComponent(definition);
    const measured: Array<number> = [];

    function Measure() {
      const ref = useRef<HTMLSpanElement>(null);
      useLayoutEffect(() => {
        measured.push(ref.current!.parentElement!.getBoundingClientRect().width);
      }, []);
      return <span ref={ref} />;
    }

    render(
      <div style={{ width: "300px" }}>
        <Card>
          <Card.icon>
            <Measure />
          </Card.icon>
          <Card.info />
        </Card>
      </div>,
    );

    expect(measured).toEqual([12]);
  });
});
