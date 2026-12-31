import { gridId } from "../engine/gridId.ts";
import { containerType, sizeContainerName } from "../markup.ts";
import { GridConfig, SlotProps } from "../types.ts";
import { isPrecompiled, runtimeCss, stylesheetCss } from "./precompiled.ts";

/** The inline styles of a grid's size container, as camelCase properties. */
export type SizeContainerStyle = {
  containerType: "inline-size" | "size";
  containerName: string;
  display: "grid";
  gridTemplateColumns: "minmax(0, 1fr)";
  /** Set for a `size` container, which gets no height from its content. */
  height?: "100%";
  /** Set for a `size` container, so tall slot content can't make the grid grow past it. */
  gridTemplateRows?: "minmax(0, 1fr)";
};

/** The element a grid with breakpoints or size queries sits inside: its own size container. */
export type SizeContainerMarkup = {
  attributes: { "data-area"?: string };
  /** The styles as an object, for frameworks that take one (React, Vue, Lit's `styleMap`). */
  style: SizeContainerStyle;
  /** The same styles as a `style` attribute's text. */
  styleText: string;
};

/** The elements one grid instance renders, outermost first. */
export type GridElements = {
  /** Present when the definition has breakpoints or size queries; it then wraps the grid. */
  sizeContainer: SizeContainerMarkup | undefined;
  grid: { attributes: { "data-area"?: string; "data-grid-id": string } };
};

/** What an adapter renders for a definition, independent of any framework. */
export type GridMarkup<TAreaName extends string = string> = {
  /** The definition's grid id (`gridId`). */
  id: string;
  /**
   * The definition's CSS (`generateCss`). It belongs on the page once,
   * however many instances render, before its grids lay out.
   *
   * `undefined` for a precompiled definition: its CSS is already on the page
   * as a stylesheet (ADR 0008), so the adapter puts nothing there. A shadow
   * root, which that stylesheet can't reach, takes `definitionCss` instead.
   */
  css: string | undefined;
  /**
   * A key to emit the CSS once by, unique on the page: the same for every
   * instance of the definition (and for an identical definition, whose CSS
   * is identical), different for any other.
   */
  cssKey: string;
  /**
   * The elements of one instance. `outerArea` is the area of an outer grid
   * this grid fills when it is nested; its `data-area` goes on the outermost
   * element.
   */
  elements(outerArea?: string): GridElements;
  /** The attributes of the slot that fills `area`. */
  slot(area: TAreaName): SlotProps;
};

const cache = new WeakMap<GridConfig<string>, GridMarkup<string>>();

/**
 * What a framework adapter renders for a definition: the grid's (and its size
 * container's) attributes and styles, each slot's attributes, and the CSS to
 * put on the page once. Computed once per definition.
 */
export function gridMarkup<TAreaName extends string>(
  config: GridConfig<TAreaName>,
): GridMarkup<TAreaName> {
  const cached = cache.get(config);
  if (cached !== undefined) {
    return cached;
  }

  const id = gridId(config);
  const type = containerType(config);
  const style: SizeContainerStyle | undefined =
    type === undefined
      ? undefined
      : {
          containerType: type,
          containerName: sizeContainerName(id),
          // Lets the grid fill its size container in both axes, as it would its cell.
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          ...(type === "size"
            ? { height: "100%" as const, gridTemplateRows: "minmax(0, 1fr)" as const }
            : {}),
        };
  const styleText =
    style === undefined
      ? ""
      : `container-type: ${style.containerType}; container-name: ${style.containerName}; ` +
        `display: ${style.display}; grid-template-columns: ${style.gridTemplateColumns};` +
        (style.height === undefined ? "" : ` height: ${style.height};`) +
        (style.gridTemplateRows === undefined
          ? ""
          : ` grid-template-rows: ${style.gridTemplateRows};`);

  const markup: GridMarkup<string> = {
    id,
    css: isPrecompiled(config) ? undefined : runtimeCss(config),
    cssKey: `typed-grid-areas-${id}`,
    elements(outerArea) {
      const area = outerArea === undefined ? {} : { "data-area": outerArea };
      if (style === undefined) {
        return { sizeContainer: undefined, grid: { attributes: { ...area, "data-grid-id": id } } };
      }
      // The size container is the outermost element: an outer grid's area goes there.
      return {
        sizeContainer: { attributes: area, style: { ...style }, styleText },
        grid: { attributes: { "data-grid-id": id } },
      };
    },
    slot(area) {
      return { "data-area": area };
    },
  };
  cache.set(config, markup);
  return markup;
}

/**
 * A definition's CSS, precompiled or not, for a root the page's stylesheets
 * can't reach (a shadow root). Anywhere else, put `gridMarkup().css` on the
 * page, which skips precompiled definitions.
 */
export function definitionCss(definition: GridConfig<string>): string {
  if (isPrecompiled(definition)) {
    const css = stylesheetCss(definition);
    if (css === undefined) {
      throw new Error(
        "typed-grid-areas: this precompiled definition has no CSS text for a shadow root. " +
          "Set `inlineCss: true` in the @typed-grid-areas/vite options.",
      );
    }
    return css;
  }
  return runtimeCss(definition);
}
