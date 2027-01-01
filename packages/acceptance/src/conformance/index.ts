/**
 * The adapter conformance suite: the behaviour every adapter must share
 * (ADR 0002, 0005 and 0006). An adapter supplies only how its framework
 * mounts or renders; each `describe…` function documents what that must
 * render. Behaviour only one framework has stays in that adapter's specs.
 */
export { describeCssOnce, type MountCards } from "./cssOnce.ts";
export { describeDomContract, type MountContract } from "./domContract.ts";
export { describeOutput } from "./output.ts";
export { describeHydration, type ServerPage } from "./hydration.ts";
export { describeServerOnly } from "./serverOnly.ts";
export { describeServerRendering, type ServerRenders } from "./serverRendering.ts";
export { describeSlotWarnings, type MountSlots, type SlotState } from "./slotWarnings.ts";
export * from "../definitions.ts";
export { preferenceCardGrid, preferenceContentGrid } from "../designs.ts";
