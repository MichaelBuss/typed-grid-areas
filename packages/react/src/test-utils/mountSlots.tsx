/** The slot warnings suite's mount, for either build of `createGridComponent`. */
import {
  checkedGrid,
  type MountSlots,
  type SlotState,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-react";
import type { CreateGridComponent } from "../components.tsx";

export function mountSlots(createGridComponent: CreateGridComponent): MountSlots {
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

  return async (state, { ownGrid }) => {
    const { rerender } = await render(<Checked {...state} ownGrid={ownGrid} />);
    return next => rerender(<Checked {...next} ownGrid={ownGrid} />);
  };
}
