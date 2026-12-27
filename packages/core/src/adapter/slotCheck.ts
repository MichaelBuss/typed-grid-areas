import { containerType, sizeContainerName } from "../markup.ts";
import { GridConfig } from "../types.ts";
import { gridMarkup } from "./gridMarkup.ts";

/** Options of `createSlotCheck`. */
export type SlotCheckOptions = {
  /**
   * How to make your own element a slot in this adapter's framework, worded
   * to complete "Put it inside a slot, or …": "make it a slot with asChild",
   * "make it a slot with a `child` snippet".
   */
  strayChildRemedy: string;
};

/**
 * A grid instance's development check: given the mounted grid element, the
 * warnings to log about how it is wired, each prefixed `typed-grid-areas: `.
 * Those are required areas with no slot among the grid's direct children,
 * direct children that aren't one of its slots, and, for a definition with
 * size queries, a size container with no height.
 *
 * A set of slot problems is reported once: checking again returns no warnings
 * until the set changes. The height warning is given once. Create one check
 * per grid instance.
 *
 * The check runs wherever it's called; gate it on your framework's own
 * development flag, or read `process.env.NODE_ENV` at the call site as
 * `isDevelopment()` documents, so production builds drop the check.
 */
export function createSlotCheck(
  config: GridConfig<string>,
  { strayChildRemedy }: SlotCheckOptions,
): (grid: Element) => Array<string> {
  let lastReported = "";
  let heightReported = false;
  return grid => {
    let warnings = slotWarnings(grid, config, strayChildRemedy);
    const key = warnings.join("\n");
    if (key === lastReported) {
      warnings = [];
    }
    lastReported = key;
    if (!heightReported && hasNoHeight(grid, config)) {
      heightReported = true;
      warnings.push(
        "the grid's size container has zero height, so its size queries can't work. A grid " +
          "with size queries gets no height from its content: give its parent a definite height.",
      );
    }
    return warnings.map(warning => `typed-grid-areas: ${warning}`);
  };
}

/**
 * Whether the grid sits in its own `size` container and that container is
 * laid out with zero height. Not when nothing is laid out (a hidden or
 * detached grid, or a DOM without layout).
 */
function hasNoHeight(grid: Element, config: GridConfig<string>): boolean {
  const container = grid.parentElement;
  const view = grid.ownerDocument.defaultView;
  return (
    containerType(config) === "size" &&
    container !== null &&
    view !== null &&
    view.getComputedStyle(container).containerName === sizeContainerName(gridMarkup(config).id) &&
    container.getClientRects().length > 0 &&
    container.clientHeight === 0
  );
}

function slotWarnings(
  grid: Element,
  config: GridConfig<string>,
  strayChildRemedy: string,
): Array<string> {
  const children = Array.from(grid.children);
  const rendered = new Set(children.map(child => child.getAttribute("data-area")));
  const optional = new Set(config.optionalAreas ?? []);

  const missing = config.areas
    .filter(area => !optional.has(area) && !rendered.has(area))
    .map(
      area =>
        `no slot for the required area "${area}". Render its slot component, or declare the ` +
        `area optional ("${area}?").`,
    );

  const strays = children.flatMap((child, index) => {
    const area = child.getAttribute("data-area");
    if (area !== null && config.areas.includes(area)) {
      return [];
    }
    return [
      `<${child.tagName.toLowerCase()}> at index ${index} is a direct child of the grid but not ` +
        `one of its slots (${config.areas.join(", ")}). Put it inside a slot, or ` +
        `${strayChildRemedy}.`,
    ];
  });

  return [...missing, ...strays];
}
