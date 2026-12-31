import { parseTracks, trackTokens } from "../template/parseTemplate.ts";
import { Alignment, AreaAlignments, TrackSize } from "../types.ts";
import type { Arrangement } from "./rules.ts";

/** A column track list read right to left, line names included. */
function mirrorTracks(tracks: ReadonlyArray<TrackSize>): Array<TrackSize> {
  return parseTracks(trackTokens(tracks.join(" ")).reverse().join(" "));
}

/** `start` and `end` swap; every other alignment stays. */
function mirrorJustify(justify: Alignment | undefined): Alignment | undefined {
  return justify === "start" ? "end" : justify === "end" ? "start" : justify;
}

/**
 * The arrangement mirrored along the inline axis: each row of cells and the
 * column tracks reversed, and `justify` start and end swapped. Rows and
 * `align` stay as they are.
 */
export function mirrorArrangement(arrangement: Arrangement): Arrangement {
  const align: AreaAlignments<string> | undefined =
    arrangement.align === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(arrangement.align).map(([area, value]) => [
            area,
            value === undefined ? value : { ...value, justify: mirrorJustify(value.justify) },
          ]),
        );
  return {
    ...arrangement,
    cells: arrangement.cells.map(row => [...row].reverse()),
    columns: arrangement.columns === undefined ? undefined : mirrorTracks(arrangement.columns),
    align,
  };
}
