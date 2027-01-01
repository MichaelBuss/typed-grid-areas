/**
 * The development warnings of a grid rendered as a Server Component. The
 * browser gets that grid's elements and `GridSlotCheck`, a Client Component;
 * rendering the Server Components build with React DOM gives it exactly
 * those. That the payload carries `GridSlotCheck` and its props is
 * `serverComponents.node.spec.ts`'s part.
 */
import { describeSlotWarnings } from "@typed-grid-areas/acceptance/conformance";
import { createGridComponent } from "./gridComponent.server.tsx";
import { mountSlots } from "./test-utils/mountSlots.tsx";

describe("a grid rendered as a Server Component", () => {
  describeSlotWarnings(mountSlots(createGridComponent), { remedy: "make it a slot with asChild" });
});
