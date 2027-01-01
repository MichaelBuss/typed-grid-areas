/**
 * What the client build (`gridComponent.tsx`) and the Server Components build
 * (`gridComponent.server.tsx`) share: the types, the slot components, nesting,
 * and the grid's markup. Each build brings its own grid root.
 */
import { Slot } from "@radix-ui/react-slot";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";
import type { GridConfig } from "typed-grid-areas";
import type { GridMarkup, SizeContainerMarkup } from "typed-grid-areas/adapter";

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

/** The props a grid root takes. */
export type RootProps = GridComponentProps & {
  /** The area of an outer grid this grid fills, when it is nested. */
  "data-area"?: string;
};

/**
 * The definition's CSS and, around `grid`, its size container when it has
 * one. `sizeContainer` is from `markup.elements`.
 */
export function withGridFrame(
  markup: GridMarkup,
  sizeContainer: SizeContainerMarkup | undefined,
  grid: ReactElement,
) {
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

/** Turns a definition into the component it renders as. */
export type CreateGridComponent = {
  /**
   * Turns a definition into the component it renders as.
   *
   * `<Card>` renders the grid (inside its own size container when the
   * definition has breakpoints) and emits the definition's CSS; `<Card.icon>`
   * renders the slot that fills the `icon` area. Slots accept `className`,
   * `style`, `children`, regular element props, and `asChild` to make your own
   * element the slot.
   *
   * Create grid components at module level, once per definition. The same
   * import works in Server Components and in Client Components.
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
  <TAreaName extends string, const TNest extends GridComponentOptions<TAreaName>["nest"] = {}>(
    definition: GridConfig<TAreaName>,
    options?: { nest?: TNest },
  ): GridComponent<TAreaName, TNest>;
};

/** `createGridComponent`, with each grid's root made by `createRoot`. */
export function gridComponentFactory(
  createRoot: (definition: GridConfig<string>) => (props: RootProps) => ReactNode,
): CreateGridComponent {
  return <
    TAreaName extends string,
    const TNest extends GridComponentOptions<TAreaName>["nest"] = {},
  >(
    definition: GridConfig<TAreaName>,
    options: { nest?: TNest } = {},
  ): GridComponent<TAreaName, TNest> => {
    const statics: Record<string, unknown> = {};
    for (const area of definition.areas) {
      const nested = options.nest?.[area] as (AnyGridComponent & WithStatics) | undefined;
      if (nested === undefined) {
        statics[area] = createSlotComponent(area);
        continue;
      }
      statics[area] = withStatics(createNestedRoot(nested, area), nested[STATICS] ?? {});
    }

    return withStatics(createRoot(definition), statics) as unknown as GridComponent<
      TAreaName,
      TNest
    >;
  };
}
