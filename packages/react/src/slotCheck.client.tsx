"use client";
/**
 * The slot check for a grid rendered as a Server Component. The server build
 * renders it next to the grid in development only; it renders nothing and
 * checks the grid after every commit, in the browser. Its body is
 * development-only too, since a bundler may ship this module to the browser
 * just because the server build imports it.
 */
import { useEffect, useRef } from "react";
import { createSlotCheck } from "typed-grid-areas/adapter";
import type { GridConfig } from "typed-grid-areas";
import { SLOT_CHECK_ATTRIBUTE, STRAY_CHILD_REMEDY } from "./slotCheckOptions.ts";

export function GridSlotCheck({
  definition,
  grid,
}: {
  definition: GridConfig<string>;
  /** The grid's `SLOT_CHECK_ATTRIBUTE`. */
  grid: string;
}) {
  const checkSlots = useRef<ReturnType<typeof createSlotCheck>>(undefined);
  useEffect(() => {
    // Written out, not `isDevelopment()`, so production builds drop the check.
    try {
      if (process.env.NODE_ENV === "development") {
        const element = document.querySelector(`[${SLOT_CHECK_ATTRIBUTE}="${CSS.escape(grid)}"]`);
        if (element === null) {
          return;
        }
        if (checkSlots.current === undefined) {
          checkSlots.current = createSlotCheck(definition, {
            strayChildRemedy: STRAY_CHILD_REMEDY,
          });
        }
        checkSlots.current(element).forEach(warning => {
          // eslint-disable-next-line no-console
          console.warn(warning);
        });
      }
    } catch (error) {
      // Without a bundler, `process` may not exist: then this isn't development.
      if (!(error instanceof ReferenceError)) {
        throw error;
      }
    }
  });
  return null;
}
