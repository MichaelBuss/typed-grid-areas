import { createSlotCheck } from "./adapter/index.ts";
import { defineLayout } from "./defineLayout.ts";
import { mountGrid } from "./test-utils/mountGrid.ts";

const short = "(max-height: 300px)";
const landscape = "(min-aspect-ratio: 3/2)";

const lightbox = defineLayout({
  areas: ["stage", "chrome"],
  sizeQueries: { landscapeCompact: `${short} and ${landscape}` },
  layouts: [
    {
      template: "stage / chrome",
      sizeQueries: {
        landscapeCompact: { template: "chrome stage", columns: "100px 1fr" },
      },
    },
  ],
});

describe("size queries in a real browser", () => {
  const present = ["stage", "chrome"] as const;

  it("switches the arrangement on a short, landscape grid", () => {
    const grid = mountGrid(lightbox, { width: 600, height: 300, present });

    expect(grid.templateAreas()).toBe('"chrome stage"');
    expect(grid.rect("stage")).toMatchObject({ x: 100, width: 500, height: 300 });
  });

  it("keeps the layout's own arrangement on a taller grid of the same width", () => {
    const grid = mountGrid(lightbox, { width: 600, height: 400, present });

    expect(grid.templateAreas()).toBe('"stage" "chrome"');
  });

  it("keeps the layout's own arrangement on a short grid that isn't landscape", () => {
    const grid = mountGrid(lightbox, { width: 400, height: 300, present });

    expect(grid.templateAreas()).toBe('"stage" "chrome"');
  });

  it("lets the query written last win, whatever order they were declared in", () => {
    const definition = defineLayout({
      areas: ["a", "b"],
      sizeQueries: { first: short, second: "(max-height: 500px)" },
      layouts: [
        {
          template: "a b",
          sizeQueries: {
            second: { template: "a / b" },
            first: { template: "b a" },
          },
        },
      ],
    });

    const both = mountGrid(definition, { width: 600, height: 300, present: ["a", "b"] });
    const one = mountGrid(definition, { width: 600, height: 400, present: ["a", "b"] });

    expect(both.templateAreas()).toBe('"b a"');
    expect(one.templateAreas()).toBe('"a" "b"');
  });

  describe("beside breakpoints (@sm = 384px)", () => {
    const definition = defineLayout({
      areas: ["a", "b"],
      sizeQueries: { short },
      layouts: [
        {
          template: "a / b",
          breakpoints: { "@sm": { template: "a b" } },
          sizeQueries: { short: { template: "b a" } },
        },
      ],
    });
    const present = ["a", "b"] as const;

    it("beats a matching breakpoint", () => {
      const grid = mountGrid(definition, { width: 600, height: 300, present });

      expect(grid.templateAreas()).toBe('"b a"');
    });

    it("leaves breakpoints working while no query matches", () => {
      const wide = mountGrid(definition, { width: 600, height: 400, present });
      const narrow = mountGrid(definition, { width: 300, height: 400, present });

      expect(wide.templateAreas()).toBe('"a b"');
      expect(narrow.templateAreas()).toBe('"a" "b"');
    });
  });

  describe("an optional area that is absent", () => {
    const definition = defineLayout({
      areas: ["stage", "chrome", "close?"],
      sizeQueries: { short, narrowShape: "(max-aspect-ratio: 1/1)" },
      layouts: [
        {
          template: "close / stage / chrome",
          breakpoints: { "@sm": { template: "close stage / close chrome" } },
          sizeQueries: {
            short: { template: "chrome stage close", columns: "100px 1fr 40px" },
            narrowShape: { template: "stage / close / chrome" },
          },
        },
      ],
    });
    const present = ["stage", "chrome"] as const;

    it("is left out of the size query's arrangement too", () => {
      const grid = mountGrid(definition, { width: 600, height: 300, present });

      expect(grid.templateAreas()).toBe('"chrome stage"');
      expect(grid.rect("stage")).toMatchObject({ x: 100, width: 500 });
    });

    it("doesn't let a derived breakpoint beat a size query", () => {
      const grid = mountGrid(definition, { width: 600, height: 700, present });

      expect(grid.templateAreas()).toBe('"stage" "chrome"');
    });

    it("keeps the query order in the derived layouts", () => {
      const grid = mountGrid(definition, { width: 200, height: 300, present });

      expect(grid.templateAreas()).toBe('"stage" "chrome"');
    });
  });

  it("applies an override's size queries only while its condition holds", () => {
    const definition = defineLayout({
      areas: ["a", "b", "c"],
      sizeQueries: { short },
      layouts: [
        { template: "a b c" },
        {
          when: ["c"],
          template: "c b a",
          sizeQueries: { short: { template: "c / b / a" } },
        },
      ],
    });

    const holds = mountGrid(definition, { width: 600, height: 300, present: ["a", "b", "c"] });
    const not = mountGrid(definition, { width: 600, height: 300, present: ["a", "b"] });

    expect(holds.templateAreas()).toBe('"c" "b" "a"');
    expect(not.templateAreas()).toBe('"a b c"');
  });

  describe("areas left out", () => {
    const definition = defineLayout({
      areas: ["a", "b", "c"],
      sizeQueries: { short, landscape },
      layouts: [
        {
          template: "a b",
          sizeQueries: {
            short: { template: "a c" },
            landscape: { template: "c b" },
          },
        },
        { when: ["b"], unless: ["a"], template: "b c" },
      ],
    });
    const present = ["a", "b", "c"] as const;

    /** Which slots have a box, at a wrapper size. */
    function shown(width: number, height: number): Array<string> {
      const grid = mountGrid(definition, { width, height, present });
      return present.filter(area => grid.slot(area).getClientRects().length > 0);
    }

    it("are hidden for every combination of matching queries", () => {
      expect(shown(300, 400)).toEqual(["a", "b"]);
      expect(shown(300, 300)).toEqual(["a", "c"]);
      expect(shown(800, 400)).toEqual(["b", "c"]);
      expect(shown(600, 300)).toEqual(["b", "c"]);
    });
  });

  it("measures the grid's own space, not a container above it", () => {
    const grid = mountGrid(lightbox, {
      width: 600,
      height: 300,
      ancestorContainerWidth: 200,
      present,
    });

    expect(grid.templateAreas()).toBe('"chrome stage"');
  });

  describe("content taller than the grid", () => {
    const definition = defineLayout({
      areas: ["stage", "chrome"],
      sizeQueries: { landscapeCompact: `${short} and ${landscape}` },
      layouts: [
        {
          template: "stage / chrome",
          rows: "minmax(0, 1fr) auto",
          sizeQueries: {
            landscapeCompact: {
              template: "chrome stage",
              rows: "minmax(0, 1fr)",
              columns: "100px 1fr",
            },
          },
        },
      ],
    });
    const slotHtml = { stage: '<div style="height: 1000px"></div>' };
    const gridHeight = (grid: { slot: (area: "stage") => HTMLElement }) =>
      (grid.slot("stage").parentElement as HTMLElement).getBoundingClientRect().height;

    it("doesn't make a stacked grid grow past its parent", () => {
      const grid = mountGrid(definition, { width: 600, height: 600, present, slotHtml });

      expect(gridHeight(grid)).toBe(600);
      expect(grid.rect("stage").height).toBe(590);
      expect(grid.rect("chrome")).toMatchObject({ y: 590, height: 10 });
    });

    it("doesn't make a side-by-side grid grow past its parent", () => {
      const grid = mountGrid(definition, { width: 600, height: 300, present, slotHtml });

      expect(gridHeight(grid)).toBe(300);
      expect(grid.rect("stage").height).toBe(300);
      expect(grid.rect("chrome").height).toBe(300);
    });
  });

  describe("the zero-height warning", () => {
    const check = () => createSlotCheck(lightbox, { strayChildRemedy: "make it a slot" });
    const gridIn = (grid: { slot: (area: "stage") => HTMLElement }) =>
      grid.slot("stage").parentElement as HTMLElement;

    it("is given once when the grid's parent gives it no height", () => {
      const grid = mountGrid(lightbox, { width: 600, present });
      const warn = check();

      expect(warn(gridIn(grid))).toEqual([expect.stringContaining("zero height")]);
      expect(warn(gridIn(grid))).toEqual([]);
    });

    it("isn't repeated when the height comes and goes", () => {
      const grid = mountGrid(lightbox, { width: 600, present });
      const parent = grid.outermost.parentElement as HTMLElement;
      const warn = check();

      warn(gridIn(grid));
      parent.style.height = "300px";
      warn(gridIn(grid));
      parent.style.height = "";

      expect(warn(gridIn(grid))).toEqual([]);
    });

    it("isn't given when the parent has a height", () => {
      const grid = mountGrid(lightbox, { width: 600, height: 300, present });

      expect(check()(gridIn(grid))).toEqual([]);
    });

    it("isn't given for a grid that isn't displayed", () => {
      const grid = mountGrid(lightbox, { width: 600, present });
      (grid.outermost.parentElement as HTMLElement).style.display = "none";

      expect(check()(gridIn(grid))).toEqual([]);
    });
  });
});
