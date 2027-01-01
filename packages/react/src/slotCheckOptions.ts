/**
 * What both slot checks share: the one in the client build's grid root, and
 * `GridSlotCheck` for Server Components. Not in `slotCheck.client.tsx`: on the
 * server, every export of a `"use client"` module is a client reference.
 */

/** How the slot check tells you to make your own element a slot (ADR 0006). */
export const STRAY_CHILD_REMEDY = "make it a slot with asChild";

/** Marks the grid a `GridSlotCheck` checks, with an id unique on the page. Development only. */
export const SLOT_CHECK_ATTRIBUTE = "data-slot-check";
