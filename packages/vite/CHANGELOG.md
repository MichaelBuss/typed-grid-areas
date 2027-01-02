# @typed-grid-areas/vite

## 0.4.0

### Minor Changes

- [#128](https://github.com/MichaelBuss/typed-grid-areas/pull/128) [`b0ab24e`](https://github.com/MichaelBuss/typed-grid-areas/commit/b0ab24eadecdf04c19cf838ed2412b291c6407cc) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - In Preact JSX, the plugin now compiles slot elements into the plain elements they render too: `<Card.icon class="p-2">` becomes `<div class="p-2" data-area="icon">`, so no slot component runs. The DOM is the same. Nested slots and `asChild` around a literal element compile as they do in React, with Preact's merge rules. Where the slot and the child both set a handler or `ref`, a class list that is not a string literal, or a `style` that is not an object literal, the slot stays a component. It is on by default. Turn it off with `typedGridAreas({ compileSlots: false })`.

- [#127](https://github.com/MichaelBuss/typed-grid-areas/pull/127) [`794b413`](https://github.com/MichaelBuss/typed-grid-areas/commit/794b4139019a53d9a8cecaa37f5235c30ba94e90) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - In React JSX, the plugin now compiles slot elements into the plain elements they render: `<Card.icon className="p-2">` becomes `<div className="p-2" data-area="icon">`, so no slot component runs. The DOM is the same. Nested slots (`<Card.content.icon>`) and `asChild` around a literal element (`<label>`) compile too. It applies only where the plugin can tell `Card` comes from `createGridComponent` over a precompiled definition, in the same file or imported from another file of your app. Anything else stays a component, with no warning. It is on by default. Turn it off with `typedGridAreas({ compileSlots: false })`.

### Patch Changes

- [#118](https://github.com/MichaelBuss/typed-grid-areas/pull/118) [`db42b8f`](https://github.com/MichaelBuss/typed-grid-areas/commit/db42b8fabda555583f41a17d557256f3db3bbe65) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now says which frameworks have server-only grids today (React Server Components) and which are not tested yet, and links the measured download sizes.

- [#121](https://github.com/MichaelBuss/typed-grid-areas/pull/121) [`e7840d0`](https://github.com/MichaelBuss/typed-grid-areas/commit/e7840d049003a74c2cb8b4a61f99c7ecc46ae902) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Angular and Lit, and says why TanStack Start and React Router are not listed yet. A test per adapter shows the page lays out with no script.

- [#120](https://github.com/MichaelBuss/typed-grid-areas/pull/120) [`94ac4af`](https://github.com/MichaelBuss/typed-grid-areas/commit/94ac4afabfa08821b630f94e32202b954b7c7d5f) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Svelte, Vue, Preact and Solid, with the setup each needs. A test per adapter shows the page lays out with no script.
- Updated dependencies [[`b0ab24e`](https://github.com/MichaelBuss/typed-grid-areas/commit/b0ab24eadecdf04c19cf838ed2412b291c6407cc), [`794b413`](https://github.com/MichaelBuss/typed-grid-areas/commit/794b4139019a53d9a8cecaa37f5235c30ba94e90), [`db42b8f`](https://github.com/MichaelBuss/typed-grid-areas/commit/db42b8fabda555583f41a17d557256f3db3bbe65), [`e7840d0`](https://github.com/MichaelBuss/typed-grid-areas/commit/e7840d049003a74c2cb8b4a61f99c7ecc46ae902), [`94ac4af`](https://github.com/MichaelBuss/typed-grid-areas/commit/94ac4afabfa08821b630f94e32202b954b7c7d5f)]:
  - typed-grid-areas@0.8.2

## 0.3.1

### Patch Changes

- [#116](https://github.com/MichaelBuss/typed-grid-areas/pull/116) [`76f0b16`](https://github.com/MichaelBuss/typed-grid-areas/commit/76f0b16c4bc3436d755d1f551edce47560b1ace0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain server-only grids, starting with React Server Components.
- Updated dependencies [[`76f0b16`](https://github.com/MichaelBuss/typed-grid-areas/commit/76f0b16c4bc3436d755d1f551edce47560b1ace0)]:
  - typed-grid-areas@0.8.1

## 0.3.0

### Minor Changes

- [#108](https://github.com/MichaelBuss/typed-grid-areas/pull/108) [`42baaa0`](https://github.com/MichaelBuss/typed-grid-areas/commit/42baaa04967d59639d3924e687f9ae45a804d3fb) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - A precompiled definition no longer carries its CSS text in the JavaScript. The CSS is only a stylesheet now. Lit needs the text for its shadow roots, so the plugin keeps it when `@typed-grid-areas/lit` is installed, or when you set `inlineCss: true`. In the core's adapter entry, `precompiledDefinition(definition, css?)` takes the CSS as an optional second argument.

### Patch Changes

- [#115](https://github.com/MichaelBuss/typed-grid-areas/pull/115) [`ff8db62`](https://github.com/MichaelBuss/typed-grid-areas/commit/ff8db62a8e1287b988c62030f8887cdb5594f7b8) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The built `index.html` now links the grid stylesheet of each chunk your app loads with `import()`, when that stylesheet holds only grid CSS. Analog server-renders its lazy pages into that file, so their grids now have their layout before JavaScript runs. A lazy stylesheet with other CSS still loads from JavaScript.
- Updated dependencies [[`57e40b9`](https://github.com/MichaelBuss/typed-grid-areas/commit/57e40b9ec260a194fe01b945ae99274f361f4b1a), [`42baaa0`](https://github.com/MichaelBuss/typed-grid-areas/commit/42baaa04967d59639d3924e687f9ae45a804d3fb)]:
  - typed-grid-areas@0.8.0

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
