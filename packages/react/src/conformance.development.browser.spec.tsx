import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-react";
import { createGridComponent } from "./gridComponent.tsx";

const Card = createGridComponent(checkedGrid);

function Checked({ icon, info, stray, ownGrid }: SlotState & { ownGrid: boolean }) {
  const slots = (
    <>
      {icon && <Card.icon />}
      {info && <Card.info />}
      {stray && <span>stray</span>}
    </>
  );
  return ownGrid ? (
    <Card asChild>
      <section>{slots}</section>
    </Card>
  ) : (
    <Card>{slots}</Card>
  );
}

describeSlotWarnings(
  async (state, { ownGrid }) => {
    const { rerender } = await render(<Checked {...state} ownGrid={ownGrid} />);
    return next => rerender(<Checked {...next} ownGrid={ownGrid} />);
  },
  { remedy: "make it a slot with asChild" },
);
