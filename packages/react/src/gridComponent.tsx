import { Slot } from "@radix-ui/react-slot";
import { ComponentPropsWithRef, ReactNode, useCallback, useEffect, useRef } from "react";
import { createSlotCheck, gridMarkup } from "typed-grid-areas/adapter";
import type { GridConfig } from "typed-grid-areas";

/**
 * Props of a slot component (`<Card.icon>`) and of a grid's root component
 * (`<Card>`): anything a `div` takes, plus `asChild`.
 */
export type SlotComponentProps = ComponentPropsWithRef<"div"> & {
  /**
   * Render your own single child element as the slot (or grid) instead of a
   * `div`, with these props merged onto it (Radix `Slot`).
   */
  asChild?: boolean;
};

/** The props of a grid's root component (`<Card>`). */
export type GridComponentProps = SlotComponentProps;

/** A slot component (`<Card.icon>`): renders the element that fills one area. */
export type SlotComponent = (props: SlotComponentProps) => ReactNode;

/**
 * The component a definition renders as: the grid itself, with a static slot
 * component per area, named exactly like the area. An area nested through
 * `nest` is the root component of the nested grid instead, with that grid's
 * slots as its statics (`<Card.content.icon>`).
 */
export type GridComponent<TAreaName extends string, TNest = {}> = ((
  props: GridComponentProps,
) => ReactNode) & {
  readonly [K in TAreaName]: K extends keyof TNest ? TNest[K] : SlotComponent;
};

/** Any grid component, whatever its areas. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGridComponent = GridComponent<any, any>;

/** Options of `createGridComponent`. */
export type GridComponentOptions<TAreaName extends string> = {
  /**
   * Grids nested into areas of this one: `nest: { content: ContentGrid }`
   * makes `<Card.content>` both the `content` slot and the root of
   * `ContentGrid`.
   */
  nest?: { readonly [K in TAreaName]?: AnyGridComponent };
};

type RootProps = GridComponentProps & {
  /** The area of an outer grid this grid fills, when it is nested. */
  "data-area"?: string;
};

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
              strayChildRemedy: "make it a slot with asChild",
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

    return (
      <>
        {/* React 19 hoists this into <head> and emits each href once. A precompiled definition has none. */}
        {markup.css === undefined ? null : (
          <style href={markup.cssKey} precedence="typed-grid-areas">
            {markup.css}
          </style>
        )}
        {sizeContainer === undefined ? (
          grid
        ) : (
          <div {...sizeContainer.attributes} style={sizeContainer.style}>
            {grid}
          </div>
        )}
      </>
    );
  }

  return Root;
}

function createSlotComponent(area: string): SlotComponent {
  function SlotComponent({ asChild = false, ...props }: SlotComponentProps) {
    const Comp = asChild ? Slot : "div";
    return <Comp {...props} data-area={area} />;
  }
  SlotComponent.displayName = area;
  return SlotComponent;
}

/**
 * The component of an area nested through `nest`: the nested grid's root,
 * filling `area`. `Nested` is capitalised because React Compiler renders a
 * lowercase captured variable as a host element (`<nested>`), react/react#35268.
 */
function createNestedRoot(Nested: AnyGridComponent, area: string) {
  function NestedRoot(props: GridComponentProps) {
    return <Nested {...props} data-area={area} />;
  }
  return NestedRoot;
}

/** The statics (one per area) a grid component carries. */
const STATICS = Symbol("typed-grid-areas statics");

type WithStatics = { [STATICS]?: Record<string, unknown> };

/**
 * Defines `statics` on a component. `defineProperty`, because an area may be
 * named like a function's own read-only properties (`name`, `length`).
 */
function withStatics<TComponent extends object>(
  component: TComponent,
  statics: Record<string, unknown>,
): TComponent {
  for (const [key, value] of Object.entries(statics)) {
    Object.defineProperty(component, key, { value, enumerable: true, configurable: true });
  }
  Object.defineProperty(component, STATICS, { value: statics });
  return component;
}

/**
 * Turns a definition into the component it renders as.
 *
 * `<Card>` renders the grid (inside its own size container when the
 * definition has breakpoints) and emits the definition's CSS; `<Card.icon>`
 * renders the slot that fills the `icon` area. Slots accept `className`,
 * `style`, `children`, regular element props, and `asChild` to make your own
 * element the slot.
 *
 * Create grid components at module level, once per definition.
 *
 * @example
 * ```tsx
 * const Card = createGridComponent(
 *   defineLayout({ areas: ["input?", "content"], layouts: [{ template: "input content" }] }),
 *   { nest: { content: ContentGrid } },
 * );
 *
 * <Card>
 *   <Card.input asChild><label>…</label></Card.input>
 *   <Card.content>
 *     <Card.content.icon>…</Card.content.icon>
 *   </Card.content>
 * </Card>
 * ```
 */
export function createGridComponent<
  TAreaName extends string,
  const TNest extends GridComponentOptions<TAreaName>["nest"] = {},
>(
  definition: GridConfig<TAreaName>,
  options: { nest?: TNest } = {},
): GridComponent<TAreaName, TNest> {
  const statics: Record<string, unknown> = {};
  for (const area of definition.areas) {
    const nested = options.nest?.[area] as (AnyGridComponent & WithStatics) | undefined;
    if (nested === undefined) {
      statics[area] = createSlotComponent(area);
      continue;
    }
    statics[area] = withStatics(createNestedRoot(nested, area), nested[STATICS] ?? {});
  }

  return withStatics(createRoot(definition), statics) as unknown as GridComponent<TAreaName, TNest>;
}
