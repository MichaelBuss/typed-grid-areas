/**
 * The Server Components build, which the `react-server` export condition
 * picks. The grid root uses no hooks a Server Component lacks, so its code
 * stays on the server. In development it also renders `GridSlotCheck`, a
 * Client Component that runs the slot check in the browser.
 */
import { Slot } from "@radix-ui/react-slot";
import { type ReactElement, useId } from "react";
import { gridMarkup } from "typed-grid-areas/adapter";
import type { GridConfig } from "typed-grid-areas";
import { gridComponentFactory, type RootProps, withGridFrame } from "./components.tsx";
import { GridSlotCheck } from "./slotCheck.client.tsx";
import { SLOT_CHECK_ATTRIBUTE } from "./slotCheckOptions.ts";

function createRoot(definition: GridConfig<string>) {
  const markup = gridMarkup(definition);

  // Declared, not returned anonymously, so React Compiler sees a component.
  function Root({ asChild = false, style, "data-area": area, ...props }: RootProps) {
    const id = useId();
    let check: ReactElement | null = null;
    let checkAttributes: Record<string, string> = {};
    // Written out, not `isDevelopment()`, so production builds drop the check.
    try {
      if (process.env.NODE_ENV === "development") {
        check = <GridSlotCheck definition={definition} grid={id} />;
        checkAttributes = { [SLOT_CHECK_ATTRIBUTE]: id };
      }
    } catch (error) {
      // Without a bundler, `process` may not exist: then this isn't development.
      if (!(error instanceof ReferenceError)) {
        throw error;
      }
    }

    const { sizeContainer, grid: gridElement } = markup.elements(area);
    const Comp = asChild ? Slot : "div";
    const grid = <Comp {...props} {...checkAttributes} {...gridElement.attributes} style={style} />;
    return (
      <>
        {withGridFrame(markup, sizeContainer, grid)}
        {check}
      </>
    );
  }

  return Root;
}

export const createGridComponent = gridComponentFactory(createRoot);
