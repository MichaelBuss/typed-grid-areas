# @typed-grid-areas/vite

## 0.2.1

### Patch Changes

- [#106](https://github.com/MichaelBuss/typed-grid-areas/pull/106) [`e560939`](https://github.com/MichaelBuss/typed-grid-areas/commit/e560939ccfbe45f2e72236307f78bf5b7f1aa0c0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Mirror a layout with `mirror`: a selector in which `&` is the grid, such as `'[data-controls="right"] &'`. While the grid matches it, every arrangement is drawn with its columns reversed and `justify` start and end swapped. You draw the layout once, and the types still check every area name. The Vite plugin precompiles definitions that use it.
- Updated dependencies [[`e560939`](https://github.com/MichaelBuss/typed-grid-areas/commit/e560939ccfbe45f2e72236307f78bf5b7f1aa0c0)]:
  - typed-grid-areas@0.7.0

## 0.2.0

### Minor Changes

- [#102](https://github.com/MichaelBuss/typed-grid-areas/pull/102) [`d5cf6f5`](https://github.com/MichaelBuss/typed-grid-areas/commit/d5cf6f59d19968e53344f5d1d09a429369cfb77e) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Precompile `defineLayout` calls inside the `<script>` blocks of `.vue` and `.svelte` files. List `typedGridAreas()` before `vue()` or `svelte()`.

### Patch Changes

- Updated dependencies [[`d5cf6f5`](https://github.com/MichaelBuss/typed-grid-areas/commit/d5cf6f59d19968e53344f5d1d09a429369cfb77e)]:
  - typed-grid-areas@0.6.1

## 0.1.0

### Minor Changes

- [#97](https://github.com/MichaelBuss/typed-grid-areas/pull/97) [`84617f2`](https://github.com/MichaelBuss/typed-grid-areas/commit/84617f2183580e46277a9779f0870b8a38baea23) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - New `@typed-grid-areas/vite` plugin: add `typedGridAreas()` to your Vite config and each `defineLayout` call written with literals (or constants declared in the same file) is precompiled at build time. Its CSS ships as a stylesheet, and the CSS-generation code leaves your bundle. Other calls run in the browser as before, with a build warning naming the file and line; `typedGridAreas({ strict: true })` makes that an error.

  The core's adapter entry now loads the CSS generator only with the main entry (`defineLayout`), so an app whose definitions are all precompiled doesn't bundle it. A definition that is neither from `defineLayout` nor precompiled now throws in `gridMarkup` when nothing has loaded the main entry. The agent skill covers the plugin's build warnings.

### Patch Changes

- [#99](https://github.com/MichaelBuss/typed-grid-areas/pull/99) [`8b7a610`](https://github.com/MichaelBuss/typed-grid-areas/commit/8b7a6101381ce699fe882fc0c91bf9f262075a01) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The README, `REFERENCE.md` and the agent skill say what Tailwind v4 users (and anyone with layered CSS) need so their classes beat the grid's: `@layer typed-grid-areas;` at the top of the CSS entry, before `@import "tailwindcss"`.

- [#101](https://github.com/MichaelBuss/typed-grid-areas/pull/101) [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Precompiles definitions in Angular apps built with Analog too. Analog's Angular plugin compiles each file from disk and so discarded the precompiled definitions; the plugin now precompiles those modules again after it. `typedGridAreas()` returns its two plugins as an array, which `plugins: [typedGridAreas()]` takes as before.

- [#101](https://github.com/MichaelBuss/typed-grid-areas/pull/101) [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` have a "Zero JavaScript" section: per framework and meta-framework, which mode leaves the CSS-generation code out of your bundle, and the setup it needs.
- Updated dependencies [[`8f85cd0`](https://github.com/MichaelBuss/typed-grid-areas/commit/8f85cd0232b0e548a2341cab9208fed866804bc6), [`8b7a610`](https://github.com/MichaelBuss/typed-grid-areas/commit/8b7a6101381ce699fe882fc0c91bf9f262075a01), [`84617f2`](https://github.com/MichaelBuss/typed-grid-areas/commit/84617f2183580e46277a9779f0870b8a38baea23), [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27)]:
  - typed-grid-areas@0.6.0
