---
"@typed-grid-areas/vite": minor
---

In React JSX, the plugin now compiles slot elements into the plain elements they render: `<Card.icon className="p-2">` becomes `<div className="p-2" data-area="icon">`, so no slot component runs. The DOM is the same. Nested slots (`<Card.content.icon>`) and `asChild` around a literal element (`<label>`) compile too. It applies only where the plugin can tell `Card` comes from `createGridComponent` over a precompiled definition, in the same file or imported from another file of your app. Anything else stays a component, with no warning. It is on by default. Turn it off with `typedGridAreas({ compileSlots: false })`.
