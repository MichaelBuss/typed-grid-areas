/**
 * The client build: what Client Components and apps without Server
 * Components get. The grid root checks its slots in development, after every
 * commit.
 */
import { Slot } from "@radix-ui/react-slot";
import { useCallback, useEffect, useRef } from "react";
import { createSlotCheck, gridMarkup } from "typed-grid-areas/adapter";
import type { GridConfig } from "typed-grid-areas";
import { gridComponentFactory, type RootProps, withGridFrame } from "./components.tsx";
import { STRAY_CHILD_REMEDY } from "./slotCheckOptions.ts";

export type {
  GridComponent,
  GridComponentOptions,
  GridComponentProps,
  SlotComponent,
  SlotComponentProps,
} from "./components.tsx";

function createRoot(definition: GridConfig<string>) {
  const markup = gridMarkup(definition);

  // Declared, not returned anonymously, so React Compiler sees a component.
  function Root({ asChild = false, style, ref, "data-area": area, ...props }: RootProps) {
    const gridRef = useRef<HTMLDivElement | null>(null);
    const composedRef = useCallback(
      (node: HTMLDivElement | null) => {
        gridRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    // In development, check the slots after every commit.
    const checkSlots = useRef<ReturnType<typeof createSlotCheck>>(undefined);
    useEffect(() => {
      // Written out, not `isDevelopment()`, so production builds drop the check.
      try {
        if (process.env.NODE_ENV === "development") {
          if (gridRef.current === null) {
            return;
          }
          // Not `??=` or `for…of`, which React Compiler can't compile here yet.
          if (checkSlots.current === undefined) {
            checkSlots.current = createSlotCheck(definition, {
              strayChildRemedy: STRAY_CHILD_REMEDY,
            });
          }
          checkSlots.current(gridRef.current).forEach(warning => {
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

    const { sizeContainer, grid: gridElement } = markup.elements(area);
    const Comp = asChild ? Slot : "div";
    const grid = <Comp {...props} ref={composedRef} {...gridElement.attributes} style={style} />;
    return withGridFrame(markup, sizeContainer, grid);
  }

  return Root;
}

export const createGridComponent = gridComponentFactory(createRoot);
