import { type GridConfig } from "typed-grid-areas";
import { gridMarkup } from "typed-grid-areas/adapter";
import { beforeEach, describe, expect, it } from "vitest";

import { asideGrid, outerGrid, panelGrid } from "../definitions.ts";

/**
 * Renders `outerGrid` into the document, with `panelGrid` nested into
 * `content` and `asideGrid` into `aside`, and resolves to the outer grid's
 * element. Every slot is rendered except `content`'s optional `icon`. Each
 * grid and slot has its area's name as its class; the outer grid's class is
 * `outer`.
 */
export type MountContract = () => Promise<Element>;

/** The contract's attributes an element carries, of those `definition` uses. */
function contractAttributes(element: Element, definition: GridConfig<string>) {
  const markup = gridMarkup(definition);
  const names = [
    ...Object.keys(markup.elements().grid.attributes),
    ...Object.keys(markup.slot(definition.areas[0]!)),
  ];
  return Object.fromEntries(
    names.flatMap(name => {
      const value = element.getAttribute(name);
      return value === null ? [] : [[name, value]];
    }),
  );
}

/**
 * That `grid` and its wrapper are the elements `gridMarkup` asks for, the
 * user's class on the grid, and its children the slots of `areas` in order,
 * each with its area's class.
 */
function expectGrid(
  grid: Element,
  definition: GridConfig<string>,
  { outerArea, areas }: { outerArea?: string; areas: ReadonlyArray<string> },
) {
  const markup = gridMarkup(definition);
  const { sizeContainer, grid: gridElement } = markup.elements(outerArea);

  expect(contractAttributes(grid, definition)).toEqual(gridElement.attributes);
  expect(grid.classList.contains(outerArea ?? "outer")).toBe(true);
  if (sizeContainer !== undefined) {
    const wrapper = grid.parentElement!;
    expect(contractAttributes(wrapper, definition)).toEqual(sizeContainer.attributes);
    expect(wrapper.children).toHaveLength(1);
    expect(wrapper.classList.length).toBe(0);
    const { containerType, containerName } = getComputedStyle(wrapper);
    expect({ containerType, containerName }).toEqual({
      containerType: sizeContainer.style.containerType,
      containerName: sizeContainer.style.containerName,
    });
  }

  expect(grid.children).toHaveLength(areas.length);
  areas.forEach((area, index) => {
    const child = grid.children[index]!;
    // A nested grid with breakpoints is its size container here: the class is on the grid inside.
    const [gridId] = Object.keys(markup.elements().grid.attributes);
    const classed = child.querySelector(`:scope > [${gridId}]`) ?? child;
    expect(child.getAttribute("data-area")).toBe(markup.slot(area)["data-area"]);
    expect(classed.classList.contains(area), `the class "${area}"`).toBe(true);
  });
}

/** The rendered DOM of a grid, its slots and nested grids (ADR 0002). */
export function describeDomContract(mount: MountContract): void {
  describe("the DOM contract", () => {
    let outer: Element;

    beforeEach(async () => {
      outer = await mount();
    });

    it("renders the grid with your class, and each slot as a direct child marked with its area", () => {
      expectGrid(outer, outerGrid, { areas: ["input", "content", "aside"] });
    });

    it("puts a nested grid's outer area on the grid itself when it has no size container", () => {
      const panel = outer.children[1]!;

      expectGrid(panel, panelGrid, { outerArea: "content", areas: ["title"] });
    });

    it("wraps a grid with breakpoints in its size container, which carries the outer area", () => {
      const aside = outer.children[2]!.firstElementChild!;

      expectGrid(aside, asideGrid, { outerArea: "aside", areas: ["icon", "info"] });
    });
  });
}
