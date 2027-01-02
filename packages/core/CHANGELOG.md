# typed-grid-areas

## 0.8.2

### Patch Changes

- [#128](https://github.com/MichaelBuss/typed-grid-areas/pull/128) [`b0ab24e`](https://github.com/MichaelBuss/typed-grid-areas/commit/b0ab24eadecdf04c19cf838ed2412b291c6407cc) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain compiled slots: with the Vite plugin, React and Preact slot elements build into plain elements. The agent skill says how to write slots so they compile.

- [#127](https://github.com/MichaelBuss/typed-grid-areas/pull/127) [`794b413`](https://github.com/MichaelBuss/typed-grid-areas/commit/794b4139019a53d9a8cecaa37f5235c30ba94e90) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain compiled slots: with the Vite plugin, React slot elements build into plain elements. The agent skill says how to write slots so they compile.

- [#118](https://github.com/MichaelBuss/typed-grid-areas/pull/118) [`db42b8f`](https://github.com/MichaelBuss/typed-grid-areas/commit/db42b8fabda555583f41a17d557256f3db3bbe65) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now says which frameworks have server-only grids today (React Server Components) and which are not tested yet, and links the measured download sizes.

- [#121](https://github.com/MichaelBuss/typed-grid-areas/pull/121) [`e7840d0`](https://github.com/MichaelBuss/typed-grid-areas/commit/e7840d049003a74c2cb8b4a61f99c7ecc46ae902) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Angular and Lit, and says why TanStack Start and React Router are not listed yet. A test per adapter shows the page lays out with no script.

- [#120](https://github.com/MichaelBuss/typed-grid-areas/pull/120) [`94ac4af`](https://github.com/MichaelBuss/typed-grid-areas/commit/94ac4afabfa08821b630f94e32202b954b7c7d5f) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Svelte, Vue, Preact and Solid, with the setup each needs. A test per adapter shows the page lays out with no script.

## 0.8.1

### Patch Changes

- [#116](https://github.com/MichaelBuss/typed-grid-areas/pull/116) [`76f0b16`](https://github.com/MichaelBuss/typed-grid-areas/commit/76f0b16c4bc3436d755d1f551edce47560b1ace0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain server-only grids, starting with React Server Components.

## 0.8.0

### Minor Changes

- [#108](https://github.com/MichaelBuss/typed-grid-areas/pull/108) [`42baaa0`](https://github.com/MichaelBuss/typed-grid-areas/commit/42baaa04967d59639d3924e687f9ae45a804d3fb) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - A precompiled definition no longer carries its CSS text in the JavaScript. The CSS is only a stylesheet now. Lit needs the text for its shadow roots, so the plugin keeps it when `@typed-grid-areas/lit` is installed, or when you set `inlineCss: true`. In the core's adapter entry, `precompiledDefinition(definition, css?)` takes the CSS as an optional second argument.

### Patch Changes

- [#110](https://github.com/MichaelBuss/typed-grid-areas/pull/110) [`57e40b9`](https://github.com/MichaelBuss/typed-grid-areas/commit/57e40b9ec260a194fe01b945ae99274f361f4b1a) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The reference now has a short "Precompiling with Vite" note in each adapter's section.

## 0.7.0

### Minor Changes

- [#106](https://github.com/MichaelBuss/typed-grid-areas/pull/106) [`e560939`](https://github.com/MichaelBuss/typed-grid-areas/commit/e560939ccfbe45f2e72236307f78bf5b7f1aa0c0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Mirror a layout with `mirror`: a selector in which `&` is the grid, such as `'[data-controls="right"] &'`. While the grid matches it, every arrangement is drawn with its columns reversed and `justify` start and end swapped. You draw the layout once, and the types still check every area name. The Vite plugin precompiles definitions that use it.

## 0.6.1

### Patch Changes

- [#102](https://github.com/MichaelBuss/typed-grid-areas/pull/102) [`d5cf6f5`](https://github.com/MichaelBuss/typed-grid-areas/commit/d5cf6f59d19968e53344f5d1d09a429369cfb77e) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Agent skill: note that the Vite plugin precompiles `.vue` and `.svelte` scripts, and that it goes before `vue()` or `svelte()`.

## 0.6.0

### Minor Changes

- [#95](https://github.com/MichaelBuss/typed-grid-areas/pull/95) [`8f85cd0`](https://github.com/MichaelBuss/typed-grid-areas/commit/8f85cd0232b0e548a2341cab9208fed866804bc6) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `typed-grid-areas/adapter` now decides whether a definition's CSS goes on the page. A definition marked with `precompiledDefinition(definition, css)` gets no style tag: `gridMarkup().css` is `undefined` for it, and `insertGridStyle`, `insertServerGridStyle` and `gridStyleTags` skip it. `definitionCss` gives its CSS to shadow roots. `createGridStyleCollector()` collects one server render's style tags, once per definition. Breaking for custom adapters: `gridMarkup().css` and the insert functions' results can now be `undefined`.

  Adapters use the core's collector and skip precompiled definitions, ready for the Vite plugin. No change for runtime definitions.

- [#97](https://github.com/MichaelBuss/typed-grid-areas/pull/97) [`84617f2`](https://github.com/MichaelBuss/typed-grid-areas/commit/84617f2183580e46277a9779f0870b8a38baea23) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - New `@typed-grid-areas/vite` plugin: add `typedGridAreas()` to your Vite config and each `defineLayout` call written with literals (or constants declared in the same file) is precompiled at build time. Its CSS ships as a stylesheet, and the CSS-generation code leaves your bundle. Other calls run in the browser as before, with a build warning naming the file and line; `typedGridAreas({ strict: true })` makes that an error.

  The core's adapter entry now loads the CSS generator only with the main entry (`defineLayout`), so an app whose definitions are all precompiled doesn't bundle it. A definition that is neither from `defineLayout` nor precompiled now throws in `gridMarkup` when nothing has loaded the main entry. The agent skill covers the plugin's build warnings.

### Patch Changes

- [#99](https://github.com/MichaelBuss/typed-grid-areas/pull/99) [`8b7a610`](https://github.com/MichaelBuss/typed-grid-areas/commit/8b7a6101381ce699fe882fc0c91bf9f262075a01) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The README, `REFERENCE.md` and the agent skill say what Tailwind v4 users (and anyone with layered CSS) need so their classes beat the grid's: `@layer typed-grid-areas;` at the top of the CSS entry, before `@import "tailwindcss"`.

- [#101](https://github.com/MichaelBuss/typed-grid-areas/pull/101) [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` have a "Zero JavaScript" section: per framework and meta-framework, which mode leaves the CSS-generation code out of your bundle, and the setup it needs.

## 0.5.1

### Patch Changes

- [#92](https://github.com/MichaelBuss/typed-grid-areas/pull/92) [`982ed16`](https://github.com/MichaelBuss/typed-grid-areas/commit/982ed161ee93b7641de448341d66b0ab09e01ffc) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page shows the README again.

## 0.5.0

### Minor Changes

- [#91](https://github.com/MichaelBuss/typed-grid-areas/pull/91) [`83f5961`](https://github.com/MichaelBuss/typed-grid-areas/commit/83f5961e10dc9a0a3527668215a213b1ccc90a40) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Switch a layout on the grid's height or aspect ratio with size queries: declare them by name in `sizeQueries`, and give a layout an arrangement per name. A matching size query beats any breakpoint of its layout, and the one written last wins. A grid with size queries needs a definite height from its parent.

### Patch Changes

- [#78](https://github.com/MichaelBuss/typed-grid-areas/pull/78) [`5bd0b3b`](https://github.com/MichaelBuss/typed-grid-areas/commit/5bd0b3b59ed0a0792bb1a05866314e2da581700e) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The PreferenceCard example in `REFERENCE.md` and the agent skill now gives its tagless layout (`unless: ["cardTag"]`) its own `columns`. Without them the layout had `grid-template-columns: none`, so its two auto columns shared the free width and the icon drifted away from the title as the card widened. Copy the `columns: "min-content minmax(0, 1fr)"` line if you built on that example; a layout of your own that omits `columns` and sets `template` the same way needs it too. The library code is unchanged.

## 0.4.0

### Minor Changes

- [#76](https://github.com/MichaelBuss/typed-grid-areas/pull/76) [`4c6c3e3`](https://github.com/MichaelBuss/typed-grid-areas/commit/4c6c3e3f2cf32b51baa2ba5886409f397716392a) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Breakpoints in a definition now share one unit, so they're always ordered correctly. Previously a breakpoint in a unit other than `px`, `rem` or `em` (such as `"@[20ch]"`) was ordered after all others, so a narrower one could override a wider one and hide areas the wider layout shows.

  Every breakpoint key in every layout of a definition must use the same unit; named sizes (`@xs` to `@7xl`) count as `rem`. An arbitrary key is a plain, non-negative number and one of `px`, `rem`, `em`, `ch`, `ex`, `vw`, `vh`, `vi` or `vb`. `defineLayout` reports `{ _unsupportedBreakpoint: "@[50%]" }` on a key that isn't allowed (percentages, `calc()`, container query units, unknown names) and `{ _mixedBreakpointUnits: "…" }` on every key when units are mixed; in development it also warns about both, including for keys that aren't literals. `ArbitraryBreakpoint` is narrowed to `` `@[${number}${BreakpointUnit}]` ``, and the new `BreakpointUnit` type lists the units.

### Patch Changes

- [#77](https://github.com/MichaelBuss/typed-grid-areas/pull/77) [`4cd6b8a`](https://github.com/MichaelBuss/typed-grid-areas/commit/4cd6b8a56cd058a3e4152ca031313e570e3196ce) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The API reference has a new section, "Accessibility: reading order": keyboard focus follows the DOM while each layout can order the areas differently, and a class with `reading-flow: grid-rows` on the grid makes focus follow the current layout in Chrome and Edge 137+. The agent skill the core ships now suggests it when interactive slots move between layouts. The code is unchanged.

- [#74](https://github.com/MichaelBuss/typed-grid-areas/pull/74) [`d866933`](https://github.com/MichaelBuss/typed-grid-areas/commit/d86693326b7a343cce2ec4bd742c6fb63b2a63bb) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page's picture of a grid template beside the card it lays out now links to its live version on the docs site, where you can hover an area to find it in both, or take a slot out and watch the template redraw. The code is unchanged.

## 0.3.1

### Patch Changes

- [#71](https://github.com/MichaelBuss/typed-grid-areas/pull/71) [`972d48f`](https://github.com/MichaelBuss/typed-grid-areas/commit/972d48f20f46f8b763d52b8d768a1024e078af15) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The package's description on npm now says what it does: describe a grid once, and every combination of slots lays itself out. The agent skill sends your agent to `node_modules/typed-grid-areas/REFERENCE.md` for your adapter's section of the API reference.

- [#71](https://github.com/MichaelBuss/typed-grid-areas/pull/71) [`972d48f`](https://github.com/MichaelBuss/typed-grid-areas/commit/972d48f20f46f8b763d52b8d768a1024e078af15) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page is now a short overview: what CSS grid template areas are and why they're hard to use with slots that come and go, a before and after, one example, why one grid beats nested flexboxes, that the core has no dependencies and is a few kB gzipped, and a table of every framework's package with its install command. The full API reference, every adapter's section included, moved unchanged to `REFERENCE.md`, which ships in the package next to the README: read it at `node_modules/typed-grid-areas/REFERENCE.md` (or your adapter's package) for the version you installed. The code is unchanged.

## 0.3.0

### Minor Changes

- [#43](https://github.com/MichaelBuss/typed-grid-areas/pull/43) [`1007398`](https://github.com/MichaelBuss/typed-grid-areas/commit/100739836f3e71b4654310fa377cc82ae78b2690) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Ship the typed-grid-areas agent skill in the package, versioned with each release. Run `npx @tanstack/intent@latest install` in your project to let your coding agent load it: it walks the agent through writing a layout, converting hand-written `:has()` CSS or layout JavaScript, and debugging type errors and development warnings.

### Patch Changes

- [`63db22d`](https://github.com/MichaelBuss/typed-grid-areas/commit/63db22d3cfffcd59025461e86a8d79bd56d7673d) Thanks [@man-trackunit](https://github.com/man-trackunit)! - The npm page links to the docs site, which explains how layouts are derived and lets you try the library in your browser: the package's homepage is now https://michaelbuss.github.io/typed-grid-areas/, and the README opens with links to the docs and the Try it page. Every link in the README works on npm, and the package is easier to find by searching for CSS grid layouts and your framework. The code is unchanged.

- [#51](https://github.com/MichaelBuss/typed-grid-areas/pull/51) [`cb8e633`](https://github.com/MichaelBuss/typed-grid-areas/commit/cb8e6336f59fdd3def054ac0b7586c622c01fcd9) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Production builds no longer include the development-only checks. The config validation `defineLayout` runs and each grid's slot check, with their warning messages, are now dropped when your bundler (such as Vite or esbuild) builds for production, so they cost nothing in your app's bundle. In development they warn as before, and importing the library without a bundler, where `process` doesn't exist, still works and logs nothing.

## 0.2.0

### Minor Changes

- [#38](https://github.com/MichaelBuss/typed-grid-areas/pull/38) [`5ed302b`](https://github.com/MichaelBuss/typed-grid-areas/commit/5ed302b2e827d291c3949c75aa1105ef9834baff) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Build an adapter for another framework on `typed-grid-areas/adapter`. `gridMarkup(definition)` gives the attributes and styles of the grid, its size container and each slot (including where a nested grid's `data-area` goes), plus the CSS and a key to emit it once by. `insertGridStyle` and `gridStyleTags` put that CSS in `<head>` in the browser and on the server (`insertServerGridStyle` for a server DOM that is serialized, such as Angular's), and `createSlotCheck` returns the development warnings about a mounted grid's slots, worded for your framework. The React adapter now renders through it, unchanged.

- [#38](https://github.com/MichaelBuss/typed-grid-areas/pull/38) [`cdab124`](https://github.com/MichaelBuss/typed-grid-areas/commit/cdab12422cb0bb9d1fb6f6d7ff28ddbaa1de6962) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - **Breaking:** the React adapter has moved to its own package, and `typed-grid-areas/react` is gone. Install `@typed-grid-areas/react` and import `createGridComponent` from it instead; its API is unchanged. `typed-grid-areas` is now framework-free: no `react` peer dependency and no Radix dependency, just the `.` and `./adapter` entries.

## 0.1.0

### Minor Changes

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Describe a grid once with `defineLayout({ areas, layouts })`: area names (`"name?"` marks an optional one), text templates, `rows`/`columns` track lists, per-area `align`, `when`/`unless` conditions and `breakpoints`. Unknown areas, ragged rows, mismatched track counts and unknown `align`, `when` or `unless` names are compile-time errors on the offending property ([#17](https://github.com/MichaelBuss/typed-grid-areas/issues/17)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Draw only the everything-present layout: for every combination of absent optional areas, the library derives a layout that drops their emptied rows and columns, or fills the hole from a neighbouring area. A later layout with a `when` or `unless` condition still overrides a derived one ([#15](https://github.com/MichaelBuss/typed-grid-areas/issues/15)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Stack areas in a template cell with `base+layer`, for example a badge over the corner of a photo. A layer is drawn over the cells it appears in, a missing optional layer leaves no hole, and `--tga-over` names the area underneath so layered content can restyle itself ([#16](https://github.com/MichaelBuss/typed-grid-areas/issues/16)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - When several layouts match, the one declared last wins, and each applied layout sets tracks, placement and alignment for every area, so nothing leaks in from another match. Areas a layout leaves out are hidden while it applies. Slots are marked with `data-area` and placed by generated CSS in the `typed-grid-areas` cascade layer, so your own classes win over everything but hiding ([#14](https://github.com/MichaelBuss/typed-grid-areas/issues/14)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The README covers defining a grid, optional areas and derived layouts, overrides, breakpoints, layers and their effect on track sizing, rendering with React, and complete PreferenceCard and ID card examples ([#18](https://github.com/MichaelBuss/typed-grid-areas/issues/18)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Breakpoints measure the grid's own width: a grid with breakpoints gets its own size container, so it switches layouts on the room it actually has, whatever containers sit above it ([#6](https://github.com/MichaelBuss/typed-grid-areas/issues/6)).

- [#21](https://github.com/MichaelBuss/typed-grid-areas/pull/21) [`819b12b`](https://github.com/MichaelBuss/typed-grid-areas/commit/819b12be0f0b33654806deb6afcf72182b1f6c69) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Render a definition in React with `createGridComponent`: `<Card>` is the grid and every area is a typed slot component named after it (`<Card.icon>`), with `asChild` to make your own element the slot and `nest` for nested grids (`<Card.content.icon>`). CSS is emitted once per definition however many instances render, and development builds warn about missing required slots and stray children. Needs React 19 ([#18](https://github.com/MichaelBuss/typed-grid-areas/issues/18)).

- [#23](https://github.com/MichaelBuss/typed-grid-areas/pull/23) [`f3764d2`](https://github.com/MichaelBuss/typed-grid-areas/commit/f3764d2fdb6b802b5c506561f0e87ab6cda14d7b) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Install from npm with `npm i typed-grid-areas`. The package ships compiled ES modules with type declarations for both `typed-grid-areas` and `typed-grid-areas/react`.
