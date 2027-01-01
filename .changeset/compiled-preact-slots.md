---
"@typed-grid-areas/vite": minor
---

In Preact JSX, the plugin now compiles slot elements into the plain elements they render too: `<Card.icon class="p-2">` becomes `<div class="p-2" data-area="icon">`, so no slot component runs. The DOM is the same. Nested slots and `asChild` around a literal element compile as they do in React, with Preact's merge rules. Where the slot and the child both set a handler or `ref`, a class list that is not a string literal, or a `style` that is not an object literal, the slot stays a component. It is on by default. Turn it off with `typedGridAreas({ compileSlots: false })`.
