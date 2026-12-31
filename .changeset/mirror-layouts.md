---
"typed-grid-areas": minor
"@typed-grid-areas/vite": patch
---

Mirror a layout with `mirror`: a selector in which `&` is the grid, such as `'[data-controls="right"] &'`. While the grid matches it, every arrangement is drawn with its columns reversed and `justify` start and end swapped. You draw the layout once, and the types still check every area name. The Vite plugin precompiles definitions that use it.
