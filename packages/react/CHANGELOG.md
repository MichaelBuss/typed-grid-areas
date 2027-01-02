# @typed-grid-areas/react

## 0.2.1

### Patch Changes

- [#128](https://github.com/MichaelBuss/typed-grid-areas/pull/128) [`b0ab24e`](https://github.com/MichaelBuss/typed-grid-areas/commit/b0ab24eadecdf04c19cf838ed2412b291c6407cc) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain compiled slots: with the Vite plugin, React and Preact slot elements build into plain elements. The agent skill says how to write slots so they compile.

- [#127](https://github.com/MichaelBuss/typed-grid-areas/pull/127) [`794b413`](https://github.com/MichaelBuss/typed-grid-areas/commit/794b4139019a53d9a8cecaa37f5235c30ba94e90) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` explain compiled slots: with the Vite plugin, React slot elements build into plain elements. The agent skill says how to write slots so they compile.

- [#118](https://github.com/MichaelBuss/typed-grid-areas/pull/118) [`db42b8f`](https://github.com/MichaelBuss/typed-grid-areas/commit/db42b8fabda555583f41a17d557256f3db3bbe65) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now says which frameworks have server-only grids today (React Server Components) and which are not tested yet, and links the measured download sizes.

- [#121](https://github.com/MichaelBuss/typed-grid-areas/pull/121) [`e7840d0`](https://github.com/MichaelBuss/typed-grid-areas/commit/e7840d049003a74c2cb8b4a61f99c7ecc46ae902) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Angular and Lit, and says why TanStack Start and React Router are not listed yet. A test per adapter shows the page lays out with no script.

- [#120](https://github.com/MichaelBuss/typed-grid-areas/pull/120) [`94ac4af`](https://github.com/MichaelBuss/typed-grid-areas/commit/94ac4afabfa08821b630f94e32202b954b7c7d5f) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `REFERENCE.md` now lists server-only grids for Svelte, Vue, Preact and Solid, with the setup each needs. A test per adapter shows the page lays out with no script.
- Updated dependencies [[`b0ab24e`](https://github.com/MichaelBuss/typed-grid-areas/commit/b0ab24eadecdf04c19cf838ed2412b291c6407cc), [`794b413`](https://github.com/MichaelBuss/typed-grid-areas/commit/794b4139019a53d9a8cecaa37f5235c30ba94e90), [`db42b8f`](https://github.com/MichaelBuss/typed-grid-areas/commit/db42b8fabda555583f41a17d557256f3db3bbe65), [`e7840d0`](https://github.com/MichaelBuss/typed-grid-areas/commit/e7840d049003a74c2cb8b4a61f99c7ecc46ae902), [`94ac4af`](https://github.com/MichaelBuss/typed-grid-areas/commit/94ac4afabfa08821b630f94e32202b954b7c7d5f)]:
  - typed-grid-areas@0.8.2

## 0.2.0

### Minor Changes

- [#116](https://github.com/MichaelBuss/typed-grid-areas/pull/116) [`76f0b16`](https://github.com/MichaelBuss/typed-grid-areas/commit/76f0b16c4bc3436d755d1f551edce47560b1ace0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `createGridComponent` now works in React Server Components, through the same import. The `react-server` export condition picks a build that ships none of the adapter's code to the browser, and renders the same HTML and CSS. In development, a small Client Component runs the slot check in the browser, so a Server Component grid warns as a Client Component grid does.

### Patch Changes

- Updated dependencies [[`76f0b16`](https://github.com/MichaelBuss/typed-grid-areas/commit/76f0b16c4bc3436d755d1f551edce47560b1ace0)]:
  - typed-grid-areas@0.8.1

## 0.1.8

### Patch Changes

- Updated dependencies [[`57e40b9`](https://github.com/MichaelBuss/typed-grid-areas/commit/57e40b9ec260a194fe01b945ae99274f361f4b1a), [`42baaa0`](https://github.com/MichaelBuss/typed-grid-areas/commit/42baaa04967d59639d3924e687f9ae45a804d3fb)]:
  - typed-grid-areas@0.8.0

## 0.1.7

### Patch Changes

- [#106](https://github.com/MichaelBuss/typed-grid-areas/pull/106) [`e560939`](https://github.com/MichaelBuss/typed-grid-areas/commit/e560939ccfbe45f2e72236307f78bf5b7f1aa0c0) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` document `mirror`, which swaps a layout's left and right under a selector you choose.
- Updated dependencies [[`e560939`](https://github.com/MichaelBuss/typed-grid-areas/commit/e560939ccfbe45f2e72236307f78bf5b7f1aa0c0)]:
  - typed-grid-areas@0.7.0

## 0.1.6

### Patch Changes

- [#95](https://github.com/MichaelBuss/typed-grid-areas/pull/95) [`8f85cd0`](https://github.com/MichaelBuss/typed-grid-areas/commit/8f85cd0232b0e548a2341cab9208fed866804bc6) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - `typed-grid-areas/adapter` now decides whether a definition's CSS goes on the page. A definition marked with `precompiledDefinition(definition, css)` gets no style tag: `gridMarkup().css` is `undefined` for it, and `insertGridStyle`, `insertServerGridStyle` and `gridStyleTags` skip it. `definitionCss` gives its CSS to shadow roots. `createGridStyleCollector()` collects one server render's style tags, once per definition. Breaking for custom adapters: `gridMarkup().css` and the insert functions' results can now be `undefined`.

  Adapters use the core's collector and skip precompiled definitions, ready for the Vite plugin. No change for runtime definitions.

- [#97](https://github.com/MichaelBuss/typed-grid-areas/pull/97) [`84617f2`](https://github.com/MichaelBuss/typed-grid-areas/commit/84617f2183580e46277a9779f0870b8a38baea23) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` document the new Vite plugin, `@typed-grid-areas/vite`, which precompiles definitions so their CSS ships as a stylesheet.

- [#99](https://github.com/MichaelBuss/typed-grid-areas/pull/99) [`8b7a610`](https://github.com/MichaelBuss/typed-grid-areas/commit/8b7a6101381ce699fe882fc0c91bf9f262075a01) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The README, `REFERENCE.md` and the agent skill say what Tailwind v4 users (and anyone with layered CSS) need so their classes beat the grid's: `@layer typed-grid-areas;` at the top of the CSS entry, before `@import "tailwindcss"`.

- [#101](https://github.com/MichaelBuss/typed-grid-areas/pull/101) [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The bundled README and `REFERENCE.md` have a "Zero JavaScript" section: per framework and meta-framework, which mode leaves the CSS-generation code out of your bundle, and the setup it needs.
- Updated dependencies [[`8f85cd0`](https://github.com/MichaelBuss/typed-grid-areas/commit/8f85cd0232b0e548a2341cab9208fed866804bc6), [`8b7a610`](https://github.com/MichaelBuss/typed-grid-areas/commit/8b7a6101381ce699fe882fc0c91bf9f262075a01), [`84617f2`](https://github.com/MichaelBuss/typed-grid-areas/commit/84617f2183580e46277a9779f0870b8a38baea23), [`0982dee`](https://github.com/MichaelBuss/typed-grid-areas/commit/0982dee0fac3f7b53dc686f2e3307b957c81ff27)]:
  - typed-grid-areas@0.6.0

## 0.1.5

### Patch Changes

- [#92](https://github.com/MichaelBuss/typed-grid-areas/pull/92) [`982ed16`](https://github.com/MichaelBuss/typed-grid-areas/commit/982ed161ee93b7641de448341d66b0ab09e01ffc) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page shows the README again.
- Updated dependencies [[`982ed16`](https://github.com/MichaelBuss/typed-grid-areas/commit/982ed161ee93b7641de448341d66b0ab09e01ffc)]:
  - typed-grid-areas@0.5.1

## 0.1.4

### Patch Changes

- [#78](https://github.com/MichaelBuss/typed-grid-areas/pull/78) [`5bd0b3b`](https://github.com/MichaelBuss/typed-grid-areas/commit/5bd0b3b59ed0a0792bb1a05866314e2da581700e) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The PreferenceCard example in `REFERENCE.md` and the agent skill now gives its tagless layout (`unless: ["cardTag"]`) its own `columns`. Without them the layout had `grid-template-columns: none`, so its two auto columns shared the free width and the icon drifted away from the title as the card widened. Copy the `columns: "min-content minmax(0, 1fr)"` line if you built on that example; a layout of your own that omits `columns` and sets `template` the same way needs it too. The library code is unchanged.

- [#91](https://github.com/MichaelBuss/typed-grid-areas/pull/91) [`29fa464`](https://github.com/MichaelBuss/typed-grid-areas/commit/29fa464e7731a4939e753846d04732abdb8add2e) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The docs now cover size queries, which switch a layout on the grid's height or aspect ratio.
- Updated dependencies [[`5bd0b3b`](https://github.com/MichaelBuss/typed-grid-areas/commit/5bd0b3b59ed0a0792bb1a05866314e2da581700e), [`83f5961`](https://github.com/MichaelBuss/typed-grid-areas/commit/83f5961e10dc9a0a3527668215a213b1ccc90a40)]:
  - typed-grid-areas@0.5.0

## 0.1.3

### Patch Changes

- [#77](https://github.com/MichaelBuss/typed-grid-areas/pull/77) [`4cd6b8a`](https://github.com/MichaelBuss/typed-grid-areas/commit/4cd6b8a56cd058a3e4152ca031313e570e3196ce) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The API reference has a new section, "Accessibility: reading order": keyboard focus follows the DOM while each layout can order the areas differently, and a class with `reading-flow: grid-rows` on the grid makes focus follow the current layout in Chrome and Edge 137+. The agent skill the core ships now suggests it when interactive slots move between layouts. The code is unchanged.

- [#74](https://github.com/MichaelBuss/typed-grid-areas/pull/74) [`d866933`](https://github.com/MichaelBuss/typed-grid-areas/commit/d86693326b7a343cce2ec4bd742c6fb63b2a63bb) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page's picture of a grid template beside the card it lays out now links to its live version on the docs site, where you can hover an area to find it in both, or take a slot out and watch the template redraw. The code is unchanged.
- Updated dependencies [[`4c6c3e3`](https://github.com/MichaelBuss/typed-grid-areas/commit/4c6c3e3f2cf32b51baa2ba5886409f397716392a), [`4cd6b8a`](https://github.com/MichaelBuss/typed-grid-areas/commit/4cd6b8a56cd058a3e4152ca031313e570e3196ce), [`d866933`](https://github.com/MichaelBuss/typed-grid-areas/commit/d86693326b7a343cce2ec4bd742c6fb63b2a63bb)]:
  - typed-grid-areas@0.4.0

## 0.1.2

### Patch Changes

- [#71](https://github.com/MichaelBuss/typed-grid-areas/pull/71) [`972d48f`](https://github.com/MichaelBuss/typed-grid-areas/commit/972d48f20f46f8b763d52b8d768a1024e078af15) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The npm page is now a short overview: what CSS grid template areas are and why they're hard to use with slots that come and go, a before and after, one example, why one grid beats nested flexboxes, that the core has no dependencies and is a few kB gzipped, and a table of every framework's package with its install command. The full API reference, every adapter's section included, moved unchanged to `REFERENCE.md`, which ships in the package next to the README: read it at `node_modules/typed-grid-areas/REFERENCE.md` (or your adapter's package) for the version you installed. The code is unchanged.
- Updated dependencies [[`972d48f`](https://github.com/MichaelBuss/typed-grid-areas/commit/972d48f20f46f8b763d52b8d768a1024e078af15), [`972d48f`](https://github.com/MichaelBuss/typed-grid-areas/commit/972d48f20f46f8b763d52b8d768a1024e078af15)]:
  - typed-grid-areas@0.3.1

## 0.1.1

### Patch Changes

- [`63db22d`](https://github.com/MichaelBuss/typed-grid-areas/commit/63db22d3cfffcd59025461e86a8d79bd56d7673d) Thanks [@man-trackunit](https://github.com/man-trackunit)! - The npm page links to the docs site, which explains how layouts are derived and lets you try the library in your browser: the package's homepage is now https://michaelbuss.github.io/typed-grid-areas/, and the README opens with links to the docs and the Try it page. Every link in the README works on npm, and the package is easier to find by searching for CSS grid layouts and your framework. The code is unchanged.

- [#51](https://github.com/MichaelBuss/typed-grid-areas/pull/51) [`cb8e633`](https://github.com/MichaelBuss/typed-grid-areas/commit/cb8e6336f59fdd3def054ac0b7586c622c01fcd9) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Production builds no longer include the development-only checks. The config validation `defineLayout` runs and each grid's slot check, with their warning messages, are now dropped when your bundler (such as Vite or esbuild) builds for production, so they cost nothing in your app's bundle. In development they warn as before, and importing the library without a bundler, where `process` doesn't exist, still works and logs nothing.

- [#52](https://github.com/MichaelBuss/typed-grid-areas/pull/52) [`bf6ba82`](https://github.com/MichaelBuss/typed-grid-areas/commit/bf6ba829afb1a2960159ccfb3520c15367b590d9) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - Grid components work with React Compiler and in Strict Mode. If your app compiles this package's source with React Compiler, nested grids (`nest`) now render as the inner grid instead of an unknown `<nested>` element, and the compiler optimizes every grid, slot and nested-grid component instead of skipping the grid's root. Rendered markup and types are unchanged.
- Updated dependencies [[`1007398`](https://github.com/MichaelBuss/typed-grid-areas/commit/100739836f3e71b4654310fa377cc82ae78b2690), [`63db22d`](https://github.com/MichaelBuss/typed-grid-areas/commit/63db22d3cfffcd59025461e86a8d79bd56d7673d), [`cb8e633`](https://github.com/MichaelBuss/typed-grid-areas/commit/cb8e6336f59fdd3def054ac0b7586c622c01fcd9)]:
  - typed-grid-areas@0.3.0

## 0.1.0

### Minor Changes

- [#38](https://github.com/MichaelBuss/typed-grid-areas/pull/38) [`cdab124`](https://github.com/MichaelBuss/typed-grid-areas/commit/cdab12422cb0bb9d1fb6f6d7ff28ddbaa1de6962) Thanks [@MichaelBuss](https://github.com/MichaelBuss)! - The React adapter, formerly `typed-grid-areas/react`, as a package of its own: `npm i typed-grid-areas @typed-grid-areas/react`, then `import { createGridComponent } from "@typed-grid-areas/react"`. Same API and behaviour as before: a component per definition, a slot component per area, `asChild`, `nest`, the CSS hoisted once per definition, and the development warnings. Needs React 19 or later.

### Patch Changes

- Updated dependencies [[`5ed302b`](https://github.com/MichaelBuss/typed-grid-areas/commit/5ed302b2e827d291c3949c75aa1105ef9834baff), [`cdab124`](https://github.com/MichaelBuss/typed-grid-areas/commit/cdab12422cb0bb9d1fb6f6d7ff28ddbaa1de6962)]:
  - typed-grid-areas@0.2.0
