/**
 * `typed-grid-areas/adapter`: what every framework adapter builds on to render
 * a definition, free of any framework.
 */
export {
  definitionCss,
  gridMarkup,
  type GridElements,
  type GridMarkup,
  type SizeContainerMarkup,
  type SizeContainerStyle,
} from "./gridMarkup.ts";
export { createSlotCheck, type SlotCheckOptions } from "./slotCheck.ts";
export {
  createGridStyleCollector,
  GRID_STYLE_ATTRIBUTE,
  type GridStyleCollector,
  gridStyleTags,
  insertGridStyle,
  insertServerGridStyle,
} from "./gridStyles.ts";
export { precompiledDefinition } from "./precompiled.ts";
export { isDevelopment } from "../isDevelopment.ts";
