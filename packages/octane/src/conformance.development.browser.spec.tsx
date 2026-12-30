/** @jsxImportSource octane */
import { render } from "@octanejs/testing-library";
import {
  checkedGrid,
  describeSlotWarnings,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { createGridComponent } from "./index";

const Card = createGridComponent(checkedGrid);

function Checked({ icon, info, stray, ownGrid }: SlotState & { ownGrid: boolean }) {
  return (
    <Card render={ownGrid ? <section /> : undefined}>
      {icon && <Card.icon />}
      {info && <Card.info />}
      {stray && <span>stray</span>}
    </Card>
  );
}

describeSlotWarnings(
  async (state, { ownGrid }) => {
    const { rerender } = render(<Checked {...state} ownGrid={ownGrid} />);
    return next => rerender(<Checked {...next} ownGrid={ownGrid} />);
  },
  { remedy: "make it a slot with render={<element />}" },
);
