import { defineLayout } from "./defineLayout.ts";
import { mountGrid } from "./test-utils/mountGrid.ts";

/** A viewer: the sidebar goes on the side the page names with `data-controls`. */
const viewer = defineLayout({
  areas: ["sidebar?", "stage", "close"],
  mirror: '[data-controls="right"] &',
  layouts: [
    {
      template: "sidebar stage+close",
      rows: "100px",
      columns: "[edge] 40px [middle] 1fr",
      align: { close: { justify: "start", align: "start" } },
    },
  ],
});

/** Mounts the viewer 300px wide, inside an element with `data-controls` set to `controls`. */
function mountViewer(
  controls: string | undefined,
  present: ReadonlyArray<"sidebar" | "stage" | "close">,
) {
  const grid = mountGrid(viewer, { width: 300, present });
  if (controls !== undefined) {
    grid.outermost.parentElement?.setAttribute("data-controls", controls);
  }
  return grid;
}

describe("mirroring in a real browser", () => {
  it("lays the grid out as written while the mirror selector doesn't match", () => {
    const grid = mountViewer("left", ["sidebar", "stage", "close"]);

    expect(grid.rect("sidebar")).toMatchObject({ x: 0, width: 40 });
    expect(grid.rect("stage")).toMatchObject({ x: 40, width: 260 });
  });

  it("swaps the columns and their track sizes while it matches", () => {
    const grid = mountViewer("right", ["sidebar", "stage", "close"]);

    expect(grid.rect("stage")).toMatchObject({ x: 0, width: 260 });
    expect(grid.rect("sidebar")).toMatchObject({ x: 260, width: 40 });
  });

  it("swaps start and end alignment while it matches", () => {
    const close = "<span style='display: block; width: 20px; height: 20px'></span>";
    const written = mountGrid(viewer, {
      width: 300,
      present: ["stage", "close"],
      slotHtml: { close },
    });
    const mirrored = mountViewer("right", ["stage", "close"]);
    mirrored.slot("close").innerHTML = close;

    expect(written.rect("close").x).toBe(0);
    expect(mirrored.rect("close").x).toBe(300 - mirrored.rect("close").width);
  });

  it("mirrors the derived layouts too", () => {
    const grid = mountViewer("right", ["stage", "close"]);

    expect(grid.templateAreas()).toBe('"stage"');
    expect(grid.rect("stage")).toMatchObject({ x: 0, width: 300 });
  });

  it("mirrors a breakpoint's arrangement, and keeps the breakpoint winning over the base", () => {
    const panel = defineLayout({
      areas: ["a", "b", "c"],
      mirror: "[data-flip] &",
      layouts: [
        {
          template: "a / b / c",
          breakpoints: { "@sm": { template: "a b c", columns: "10px 20px 1fr" } },
        },
      ],
    });
    const grid = mountGrid(panel, { width: 400, present: ["a", "b", "c"] });
    grid.outermost.parentElement?.setAttribute("data-flip", "");

    expect(grid.templateAreas()).toBe('"c b a"');
    expect(grid.rect("a")).toMatchObject({ x: 390, width: 10 });
  });

  it("mirrors a layer's cells with its base", () => {
    const card = defineLayout({
      areas: ["photo", "badge"],
      mirror: "[data-flip] &",
      layouts: [{ template: "photo photo+badge", rows: "80px", columns: "100px 40px" }],
    });
    const grid = mountGrid(card, { width: 140, present: ["photo", "badge"] });
    grid.outermost.parentElement?.setAttribute("data-flip", "");

    expect(grid.rect("badge")).toMatchObject({ x: 0, width: 40 });
  });
});
