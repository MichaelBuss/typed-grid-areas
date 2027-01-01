---
"@typed-grid-areas/vite": patch
---

The built `index.html` now links the grid stylesheet of each chunk your app loads with `import()`, when that stylesheet holds only grid CSS. Analog server-renders its lazy pages into that file, so their grids now have their layout before JavaScript runs. A lazy stylesheet with other CSS still loads from JavaScript.
