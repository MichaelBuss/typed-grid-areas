import { describeSlotWarnings } from "@typed-grid-areas/acceptance/conformance";
import { createGridComponent } from "./gridComponent.tsx";
import { mountSlots } from "./test-utils/mountSlots.tsx";

describeSlotWarnings(mountSlots(createGridComponent), { remedy: "make it a slot with asChild" });
