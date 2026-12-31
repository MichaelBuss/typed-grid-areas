---
status: accepted
---

# Mirroring is one selector on the definition

Some layouts must swap left and right because of something set higher up the page, for example `<html data-controls="right">` (#94). Until now the only way was to flip `direction` on the grid and reset it on every slot.

A definition takes one new option, `mirror`: a selector in which `&` stands for the grid, such as `'[data-controls="right"] &'`. While the grid matches it, every arrangement is drawn mirrored: each template row and the column tracks are reversed, and `justify: "start"` and `"end"` swap. This holds for every layout, breakpoint, size query and derived layout. Rows, `align` and hiding do not change.

Mirroring is logical: it flips the inline axis, whatever the text direction. A grid in a right-to-left page is already mirrored by the browser, so it needs no `mirror` for that. With `mirror` too, it flips back.

## Why

- Nothing is written twice, and the templates the types check are the only templates. The mirrored ones come from them.
- One string, on the definition. It does not add a new ordering layer next to breakpoints and size queries (ADR 0009).
- The mirrored rules come after all other rules, in the same order, so the mirror of the arrangement that would apply is the one that applies.

## Considered options

- **Named selector conditions per layout** (idea A in #94): general, but a third ordering layer, and the mirrored templates are written by hand.
- **Document the `direction` trick**: no API, but slots must reset `direction`, and it clashes with real right-to-left content.
- **`mirror: true` plus a fixed attribute** (`[data-mirror]`): smaller still, but the page then has to set our attribute instead of its own.

## Consequences

- A definition with `mirror` emits about twice the rules. Definitions without it are unchanged.
- The `&` is checked at compile time. A grid in a shadow root only matches ancestors inside that shadow root.
- A `repeat()` of mixed tracks is one track to us, so it is not reversed inside.
