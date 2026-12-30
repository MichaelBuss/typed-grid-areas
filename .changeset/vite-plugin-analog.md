---
"@typed-grid-areas/vite": patch
---

Precompiles definitions in Angular apps built with Analog too. Analog's Angular plugin compiles each file from disk and so discarded the precompiled definitions; the plugin now precompiles those modules again after it. `typedGridAreas()` returns its two plugins as an array, which `plugins: [typedGridAreas()]` takes as before.
