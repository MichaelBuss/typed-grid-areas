import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Which of `checkedGrid`'s slots are rendered, and whether a stray child is. */
export type SlotState = { icon: boolean; info: boolean; stray: boolean };

/**
 * Renders `checkedGrid` into the document with, in this order and only when
 * the state says so: the `icon` slot, the `info` slot, and a
 * `<span>stray</span>` as a direct child. With `ownGrid`, the grid is your own
 * `<section>`. Resolves to a function that updates the same instance.
 */
export type MountSlots = (
  state: SlotState,
  options: { ownGrid: boolean },
) => Promise<(next: SlotState) => unknown>;

const missingInfo =
  'typed-grid-areas: no slot for the required area "info". Render its slot component, or ' +
  'declare the area optional ("info?").';

const allFine: SlotState = { icon: false, info: true, stray: false };

/** Lets a check deferred past the render (effects, mutation observers) run. */
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

/**
 * The development warnings about how a grid's slots are wired. Run it where
 * the framework's development checks are on. `remedy` is the adapter's way to
 * make your own element a slot (ADR 0006). `ownGrid: false` skips the case for
 * a framework where the grid can't be your own element; say why in the spec.
 */
export function describeSlotWarnings(
  mount: MountSlots,
  { remedy, ownGrid = true }: { remedy: string; ownGrid?: boolean },
): void {
  /** The warning about the stray `<span>` when it follows one slot. */
  const straySpan =
    "typed-grid-areas: <span> at index 1 is a direct child of the grid but not one of its " +
    `slots (icon, info). Put it inside a slot, or ${remedy}.`;

  describe("slot warnings", () => {
    const warnings = () => vi.mocked(console.warn).mock.calls.map(([message]) => message);

    beforeEach(() => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    async function render(state: SlotState, ownGrid = false) {
      const update = await mount(state, { ownGrid });
      await settle();
      return async (next: SlotState) => {
        await update(next);
        await settle();
      };
    }

    it("warns once when a required area's slot isn't rendered", async () => {
      await render({ icon: true, info: false, stray: false });

      expect(warnings()).toEqual([missingInfo]);
    });

    it("warns once about a direct child that isn't a slot, naming the remedy", async () => {
      await render({ icon: false, info: true, stray: true });

      expect(warnings()).toEqual([straySpan]);
    });

    it("doesn't warn when only optional slots are absent", async () => {
      await render(allFine);

      expect(warnings()).toEqual([]);
    });

    it("warns once per set of problems, and again after an update changes the set", async () => {
      const update = await render(allFine);

      await update({ icon: false, info: false, stray: false });
      expect(warnings()).toEqual([missingInfo]);

      // The slots change, the problems don't.
      await update({ icon: true, info: false, stray: false });
      expect(warnings()).toEqual([missingInfo]);

      await update({ icon: true, info: false, stray: true });
      expect(warnings()).toEqual([missingInfo, missingInfo, straySpan]);

      await update({ icon: true, info: false, stray: true });
      expect(warnings()).toHaveLength(3);
    });

    it.skipIf(!ownGrid)("checks your own element as the grid", async () => {
      const update = await render({ icon: false, info: false, stray: false }, true);
      expect(warnings()).toEqual([missingInfo]);

      await update({ icon: false, info: true, stray: true });
      expect(warnings()).toEqual([missingInfo, straySpan]);
    });
  });
}
