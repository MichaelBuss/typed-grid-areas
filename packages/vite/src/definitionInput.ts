/**
 * Reads a value evaluated at build time as `defineLayout`'s argument, so the
 * plugin can call the real `defineLayout` with it. A value of another shape
 * is left for the runtime path, which reports it as it does today.
 */
import type {
  Alignment,
  AreaAlignment,
  AreaAlignments,
  LayoutInput,
  MirrorSelector,
} from "typed-grid-areas";
import type { StaticValue } from "./staticValue.ts";

/** `defineLayout`'s argument, with any area names. */
export type DefinitionInput = {
  areas: ReadonlyArray<string>;
  layouts: ReadonlyArray<LayoutInput<string>>;
  sizeQueries?: Record<string, string>;
  mirror?: MirrorSelector;
};

type Arrangement = {
  template: string;
  rows?: string;
  columns?: string;
  align?: AreaAlignments<string>;
};

type Fields = { readonly [key: string]: StaticValue };

const ALIGNMENTS: ReadonlyArray<string> = ["start", "center", "end", "stretch", "baseline"];

function isFields(value: StaticValue | undefined): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAlignment(value: StaticValue | undefined): value is Alignment {
  return typeof value === "string" && ALIGNMENTS.includes(value);
}

function strings(value: StaticValue | undefined): Array<string> | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const result: Array<string> = [];
  for (const item of value) {
    if (typeof item !== "string") {
      return undefined;
    }
    result.push(item);
  }
  return result;
}

/** `undefined` stays absent; anything else must read, or the whole input fails. */
type Read<T> = { ok: true; value: T | undefined } | { ok: false };

function optional<T>(
  value: StaticValue | undefined,
  read: (value: StaticValue) => T | undefined,
): Read<T> {
  if (value === undefined) {
    return { ok: true, value: undefined };
  }
  const result = read(value);
  return result === undefined ? { ok: false } : { ok: true, value: result };
}

function optionalString(value: StaticValue | undefined): Read<string> {
  return optional(value, item => (typeof item === "string" ? item : undefined));
}

function alignments(value: StaticValue): AreaAlignments<string> | undefined {
  if (!isFields(value)) {
    return undefined;
  }
  const result: AreaAlignments<string> = {};
  for (const [area, alignment] of Object.entries(value)) {
    if (!isFields(alignment)) {
      return undefined;
    }
    // In the order written: the definition's grid id hashes it.
    const read: AreaAlignment = {};
    for (const [axis, value] of Object.entries(alignment)) {
      if ((axis !== "justify" && axis !== "align") || !isAlignment(value)) {
        return undefined;
      }
      read[axis] = value;
    }
    result[area] = read;
  }
  return result;
}

function arrangement(value: StaticValue): Arrangement | undefined {
  if (!isFields(value) || typeof value.template !== "string") {
    return undefined;
  }
  const rows = optionalString(value.rows);
  const columns = optionalString(value.columns);
  const align = optional(value.align, alignments);
  if (!rows.ok || !columns.ok || !align.ok) {
    return undefined;
  }
  return {
    template: value.template,
    ...(rows.value === undefined ? {} : { rows: rows.value }),
    ...(columns.value === undefined ? {} : { columns: columns.value }),
    ...(align.value === undefined ? {} : { align: align.value }),
  };
}

function arrangements(value: StaticValue): Record<string, Arrangement> | undefined {
  if (!isFields(value)) {
    return undefined;
  }
  const result: Record<string, Arrangement> = {};
  for (const [key, item] of Object.entries(value)) {
    const read = arrangement(item);
    if (read === undefined) {
      return undefined;
    }
    result[key] = read;
  }
  return result;
}

const LAYOUT_KEYS = new Set([
  "template",
  "rows",
  "columns",
  "align",
  "when",
  "unless",
  "breakpoints",
  "sizeQueries",
]);

function layout(value: StaticValue): LayoutInput<string> | undefined {
  const base = arrangement(value);
  if (base === undefined || !isFields(value)) {
    return undefined;
  }
  if (Object.keys(value).some(key => !LAYOUT_KEYS.has(key))) {
    return undefined;
  }
  const when = optional(value.when, strings);
  const unless = optional(value.unless, strings);
  const breakpoints = optional(value.breakpoints, arrangements);
  const sizeQueries = optional(value.sizeQueries, arrangements);
  if (!when.ok || !unless.ok || !breakpoints.ok || !sizeQueries.ok) {
    return undefined;
  }
  return {
    ...base,
    ...(when.value === undefined ? {} : { when: when.value }),
    ...(unless.value === undefined ? {} : { unless: unless.value }),
    ...(breakpoints.value === undefined ? {} : { breakpoints: breakpoints.value }),
    ...(sizeQueries.value === undefined ? {} : { sizeQueries: sizeQueries.value }),
  };
}

function queries(value: StaticValue): Record<string, string> | undefined {
  if (!isFields(value)) {
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [name, query] of Object.entries(value)) {
    if (typeof query !== "string") {
      return undefined;
    }
    result[name] = query;
  }
  return result;
}

function isMirrorSelector(value: StaticValue): value is MirrorSelector {
  return typeof value === "string" && value.includes("&");
}

function mirrorSelector(value: StaticValue): MirrorSelector | undefined {
  return isMirrorSelector(value) ? value : undefined;
}

/** `value` as `defineLayout`'s argument, or `undefined` when it has another shape. */
export function definitionInput(value: StaticValue): DefinitionInput | undefined {
  if (!isFields(value)) {
    return undefined;
  }
  const {
    areas: areaValue,
    layouts: layoutValues,
    sizeQueries: queryValue,
    mirror: mirrorValue,
    ...rest
  } = value;
  const areas = strings(areaValue);
  if (areas === undefined || !Array.isArray(layoutValues) || Object.keys(rest).length > 0) {
    return undefined;
  }
  const layouts: Array<LayoutInput<string>> = [];
  for (const item of layoutValues) {
    const read = layout(item);
    if (read === undefined) {
      return undefined;
    }
    layouts.push(read);
  }
  const sizeQueries = optional(queryValue, queries);
  const mirror = optional(mirrorValue, mirrorSelector);
  if (!sizeQueries.ok || !mirror.ok) {
    return undefined;
  }
  return {
    areas,
    layouts,
    ...(sizeQueries.value === undefined ? {} : { sizeQueries: sizeQueries.value }),
    ...(mirror.value === undefined ? {} : { mirror: mirror.value }),
  };
}
