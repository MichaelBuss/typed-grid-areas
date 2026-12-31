---
"@typed-grid-areas/vite": minor
"typed-grid-areas": minor
---

A precompiled definition no longer carries its CSS text in the JavaScript. The CSS is only a stylesheet now. Lit needs the text for its shadow roots, so the plugin keeps it when `@typed-grid-areas/lit` is installed, or when you set `inlineCss: true`. In the core's adapter entry, `precompiledDefinition(definition, css?)` takes the CSS as an optional second argument.
