---
"@typed-grid-areas/vite": minor
"typed-grid-areas": minor
---

New `@typed-grid-areas/vite` plugin: add `typedGridAreas()` to your Vite config and each `defineLayout` call written with literals (or constants declared in the same file) is precompiled at build time. Its CSS ships as a stylesheet, and the CSS-generation code leaves your bundle. Other calls run in the browser as before, with a build warning naming the file and line; `typedGridAreas({ strict: true })` makes that an error.

The core's adapter entry now loads the CSS generator only with the main entry (`defineLayout`), so an app whose definitions are all precompiled doesn't bundle it. A definition that is neither from `defineLayout` nor precompiled now throws in `gridMarkup` when nothing has loaded the main entry. The agent skill covers the plugin's build warnings.
