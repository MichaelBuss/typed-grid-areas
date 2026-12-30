/**
 * Precompiled definitions (ADR 0008): their CSS is already on the page as a
 * stylesheet, so the core's adapter entry puts no style tag on the page for
 * them. Adapters never check for one themselves.
 */
import { GridConfig } from "../types.ts";

/** Each precompiled definition's CSS, as the build emitted it. */
const precompiledCss = new WeakMap<GridConfig<string>, string>();

/**
 * Marks `definition` as precompiled: `css` is its CSS, which the build has
 * already put on the page as a stylesheet. Returns the same definition.
 *
 * For a build plugin; apps don't call it.
 */
export function precompiledDefinition<TDefinition extends GridConfig<string>>(
  definition: TDefinition,
  css: string,
): TDefinition {
  precompiledCss.set(definition, css);
  return definition;
}

/** A precompiled definition's CSS, or `undefined` for a runtime definition. */
export function stylesheetCss(definition: GridConfig<string>): string | undefined {
  return precompiledCss.get(definition);
}
