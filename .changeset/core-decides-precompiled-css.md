---
"typed-grid-areas": minor
"@typed-grid-areas/react": patch
"@typed-grid-areas/preact": patch
"@typed-grid-areas/vue": patch
"@typed-grid-areas/solid": patch
"@typed-grid-areas/svelte": patch
"@typed-grid-areas/lit": patch
"@typed-grid-areas/angular": patch
"@typed-grid-areas/octane": patch
---

`typed-grid-areas/adapter` now decides whether a definition's CSS goes on the page. A definition marked with `precompiledDefinition(definition, css)` gets no style tag: `gridMarkup().css` is `undefined` for it, and `insertGridStyle`, `insertServerGridStyle` and `gridStyleTags` skip it. `definitionCss` gives its CSS to shadow roots. `createGridStyleCollector()` collects one server render's style tags, once per definition. Breaking for custom adapters: `gridMarkup().css` and the insert functions' results can now be `undefined`.

Adapters use the core's collector and skip precompiled definitions, ready for the Vite plugin. No change for runtime definitions.
