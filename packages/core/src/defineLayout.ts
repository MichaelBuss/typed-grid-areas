// Loads the CSS generator, which the adapter entry renders runtime definitions with.
import "./generateCss.ts";
import { parseTemplate, parseTracks } from "./template/parseTemplate.ts";
import { BreakpointKeyCheck, DefinitionUnits } from "./template/breakpointTypes.ts";
import { SizeQueriesCheck } from "./template/sizeQueryTypes.ts";
import { ArrangementCheck } from "./template/templateTypes.ts";
import {
  AreaAlignments,
  AreaName,
  BreakpointKey,
  BreakpointLayoutConfig,
  LayoutConfig,
  LayoutDefinition,
  MirrorSelector,
} from "./types.ts";
import { validateGridConfig } from "./validateGridConfig.ts";

/**
 * One arrangement of the areas, as written in a layout or a breakpoint.
 */
export type ArrangementInput<TAreaName extends string> = {
  /**
   * The arrangement drawn as text: rows separated by newlines or `/`, cells
   * by whitespace. `.` is an empty cell and `base+layer` draws `layer` over
   * `base`.
   */
  template: string;
  /** Row track sizes as one CSS track list, one track per template row. */
  rows?: string;
  /** Column track sizes as one CSS track list, one track per template column. */
  columns?: string;
  /** Per-area alignment while this arrangement applies. */
  align?: AreaAlignments<TAreaName>;
};

/**
 * One layout of a `defineLayout` definition.
 */
export type LayoutInput<TAreaName extends string> = ArrangementInput<TAreaName> & {
  /** Areas that must be present for this layout to apply. */
  when?: ReadonlyArray<TAreaName>;
  /** Areas that must be absent for this layout to apply. */
  unless?: ReadonlyArray<TAreaName>;
  /** Arrangements that replace this one once the grid is given at least the breakpoint's width. */
  breakpoints?: Partial<Record<BreakpointKey, ArrangementInput<TAreaName>>>;
  /**
   * Arrangements that replace this one while the named size query matches,
   * after any breakpoint; when several match, the one written last wins.
   */
  sizeQueries?: Partial<Record<string, ArrangementInput<TAreaName>>>;
};

/**
 * The checks one layout must also pass. `TUnits` are the units of every
 * breakpoint in the definition, which each breakpoint key is checked against,
 * and `TQueries` the definition's size queries.
 */
type LayoutCheck<TLayout, TAreaName extends string, TUnits, TQueries> = ArrangementCheck<
  TLayout,
  TAreaName
> &
  (TLayout extends { sizeQueries: infer TUsed }
    ? {
        sizeQueries?: {
          [K in keyof TUsed]: K extends keyof TQueries
            ? ArrangementCheck<TUsed[K], TAreaName>
            : { _unknownSizeQuery: K };
        };
      }
    : unknown) &
  (TLayout extends { breakpoints: infer TBreakpoints }
    ? {
        breakpoints?: {
          [K in keyof TBreakpoints]: ArrangementCheck<TBreakpoints[K], TAreaName> &
            BreakpointKeyCheck<K, TUnits>;
        };
      }
    : unknown);

/** Each layout, intersected with the checks it must also pass. */
type CheckedLayouts<TLayouts, TAreaName extends string, TQueries> = {
  [K in keyof TLayouts]: TLayouts[K] &
    NoInfer<LayoutCheck<TLayouts[K], TAreaName, DefinitionUnits<TLayouts>, TQueries>>;
};

function toArrangement<TAreaName extends string>(
  arrangement: ArrangementInput<TAreaName>,
): BreakpointLayoutConfig<TAreaName> {
  return {
    cells: parseTemplate(arrangement.template) as BreakpointLayoutConfig<TAreaName>["cells"],
    rows: arrangement.rows === undefined ? undefined : parseTracks(arrangement.rows),
    columns: arrangement.columns === undefined ? undefined : parseTracks(arrangement.columns),
    align: arrangement.align,
  };
}

function toArrangements<TAreaName extends string>(
  arrangements: Partial<Record<string, ArrangementInput<TAreaName>>> | undefined,
): Record<string, BreakpointLayoutConfig<TAreaName>> | undefined {
  return arrangements === undefined
    ? undefined
    : Object.fromEntries(
        Object.entries(arrangements).flatMap(([key, arrangement]) =>
          arrangement === undefined ? [] : [[key, toArrangement(arrangement)]],
        ),
      );
}

function toLayout<TAreaName extends string>(
  layout: LayoutInput<TAreaName>,
): LayoutConfig<TAreaName> {
  return {
    ...toArrangement(layout),
    when: layout.when === undefined ? undefined : [...layout.when],
    unless: layout.unless === undefined ? undefined : [...layout.unless],
    breakpoints: toArrangements(layout.breakpoints),
    sizeQueries: toArrangements(layout.sizeQueries),
  };
}

/**
 * Defines a grid: its areas and the layouts that arrange them.
 *
 * Templates, track lists, alignment and conditions are checked against the
 * areas at compile time. The errors name the problem on the offending
 * property, for example `{ _unknownArea: "iconn" }` on `template`, or
 * `{ _columnCountError: { expected: 2; got: 3 } }` on `columns`. In
 * development, what types can't check (areas and layers that aren't
 * rectangles, malformed cells) is reported with `console.warn`, once per
 * definition.
 *
 * @example
 * ```ts
 * const card = defineLayout({
 *   areas: ["icon?", "information", "cardTag?"],
 *   layouts: [
 *     {
 *       template: `
 *         icon        cardTag
 *         information information`,
 *       columns: "min-content minmax(0, 1fr)",
 *       align: { cardTag: { justify: "end" } },
 *       breakpoints: {
 *         "@sm": {
 *           template: "icon information cardTag",
 *           columns: "min-content minmax(0, 1fr) auto",
 *         },
 *       },
 *     },
 *     { unless: ["cardTag"], template: "icon information" },
 *   ],
 * });
 * ```
 */
export function defineLayout<
  const TAreas extends ReadonlyArray<string>,
  const TLayouts extends ReadonlyArray<LayoutInput<AreaName<TAreas[number]>>>,
  const TQueries extends Record<string, string> = {},
>(definition: {
  /** The grid's area names. A trailing `?` marks an area optional. */
  areas: TAreas;
  /** The layouts, in precedence order: when several apply, the later one wins. */
  layouts: CheckedLayouts<TLayouts, AreaName<TAreas[number]>, TQueries>;
  /**
   * Named container queries on the grid's own height or aspect ratio, which
   * layouts give arrangements for. With any, the grid needs a definite height
   * from its parent.
   */
  sizeQueries?: TQueries & SizeQueriesCheck<TQueries>;
  /**
   * A selector in which `&` stands for the grid, such as
   * `'[data-controls="right"] &'`. While the grid matches it, every
   * arrangement is drawn mirrored: each row and the column tracks reversed,
   * and `justify` start and end swapped. Right-to-left pages need no mirror:
   * the browser already mirrors grids there.
   */
  mirror?: MirrorSelector;
}): LayoutDefinition<AreaName<TAreas[number]>> {
  type TAreaName = AreaName<TAreas[number]>;

  const config: LayoutDefinition<TAreaName> = {
    areas: definition.areas.map(area => area.replace(/\?$/, "") as TAreaName),
    optionalAreas: definition.areas
      .filter(area => area.endsWith("?"))
      .map(area => area.slice(0, -1) as TAreaName),
    sizeQueries: definition.sizeQueries,
    mirror: definition.mirror,
    layouts: definition.layouts.map(layout => toLayout<TAreaName>(layout)),
  };

  // Written out, not `isDevelopment()`, so production builds drop the validation.
  try {
    if (process.env.NODE_ENV === "development") {
      for (const warning of validateGridConfig(config)) {
        // eslint-disable-next-line no-console
        console.warn(`defineLayout: ${warning}`);
      }
    }
  } catch (error) {
    // Without a bundler, `process` may not exist: then this isn't development.
    if (!(error instanceof ReferenceError)) {
      throw error;
    }
  }

  return config;
}
