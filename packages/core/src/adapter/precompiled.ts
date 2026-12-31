/**
 * Where a definition's CSS comes from. A precompiled definition (ADR 0008)
 * carries the CSS the build emitted as a stylesheet, so the core's adapter
 * entry puts no style tag on the page for it; adapters never check for one
 * themselves. Any other definition's CSS is generated at runtime.
 *
 * The adapter entry never imports the CSS generator: the generator registers
 * itself here when it loads, which the main entry (and so `defineLayout`)
 * does. An app whose definitions the build plugin all precompiled never
 * imports `defineLayout`, so the generator stays out of its bundle.
 */
import { GridConfig } from "../types.ts";

/**
 * Each precompiled definition, with its CSS when the build kept it in the
 * JavaScript (it does for Lit's shadow roots; elsewhere the stylesheet has it).
 */
const precompiledCss = new WeakMap<GridConfig<string>, string | undefined>();

/** The CSS generator, once it has loaded. */
let generator: ((definition: GridConfig<string>) => string) | undefined;

/**
 * Marks `definition` as precompiled: its CSS is already on the page as a
 * stylesheet. `css` is that CSS, for a shadow root; the build leaves it out
 * where none needs it. Returns the same definition.
 *
 * For a build plugin; apps don't call it.
 */
export function precompiledDefinition<TDefinition extends GridConfig<string>>(
  definition: TDefinition,
  css?: string,
): TDefinition {
  precompiledCss.set(definition, css);
  return definition;
}

/** Whether the build precompiled `definition`: its CSS is already a stylesheet. */
export function isPrecompiled(definition: GridConfig<string>): boolean {
  return precompiledCss.has(definition);
}

/** A precompiled definition's CSS, when the build kept it in the JavaScript. */
export function stylesheetCss(definition: GridConfig<string>): string | undefined {
  return precompiledCss.get(definition);
}

/** Called once by the CSS generator's own module, as it loads. */
export function registerCssGenerator(generate: (definition: GridConfig<string>) => string): void {
  generator = generate;
}

/** A runtime definition's CSS, from the generator. */
export function runtimeCss(definition: GridConfig<string>): string {
  if (generator === undefined) {
    throw new Error(
      "typed-grid-areas: no CSS for this definition. Create it with `defineLayout` " +
        'from "typed-grid-areas", or let @typed-grid-areas/vite precompile it.',
    );
  }
  return generator(definition);
}
