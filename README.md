# typed-grid-areas

[![Docs](https://img.shields.io/badge/Docs-read-2563eb?style=for-the-badge)](https://michaelbuss.github.io/typed-grid-areas/)
[![Try it in your browser](https://img.shields.io/badge/Try_it-in_your_browser-16a34a?style=for-the-badge)](https://michaelbuss.github.io/typed-grid-areas/try-it/)
[![npm version](https://img.shields.io/npm/v/typed-grid-areas?style=for-the-badge)](https://www.npmjs.com/package/typed-grid-areas)
[![Bundle size](https://img.shields.io/bundlejs/size/typed-grid-areas?style=for-the-badge)](https://bundlejs.com/?q=typed-grid-areas)
[![License: MIT](https://img.shields.io/npm/l/typed-grid-areas?style=for-the-badge)](https://github.com/MichaelBuss/typed-grid-areas/blob/main/LICENSE)

**Describe a grid once. Every combination of slots lays itself out.**

**Zero-dependency core** · **a few kB gzipped** · **built on web standards**: CSS grid, `:has()`, container queries and cascade layers

![The PreferenceCard example rendered with four different combinations of slots, each laid out without any CSS written for it](https://raw.githubusercontent.com/MichaelBuss/typed-grid-areas/main/docs/images/hero.png)

## Grid template areas, in one picture

CSS can draw a layout as text. With
[`grid-template-areas`](https://developer.mozilla.org/en-US/docs/Web/CSS/grid-template-areas)
you name a grid's regions and write the names down the way the regions sit
on screen; each child then takes its region by name. The template is a
picture of the component:

[![A template whose area names, icon, title, tag and body, are laid out in the same shape and colours as the card they arrange](https://raw.githubusercontent.com/MichaelBuss/typed-grid-areas/main/docs/images/areas.png)](https://michaelbuss.github.io/typed-grid-areas/#grid-template-areas-in-one-picture)

[Try it live](https://michaelbuss.github.io/typed-grid-areas/#grid-template-areas-in-one-picture): hover an area to find it in both, or untick a slot to watch the picture redraw.

## Simple on paper, hard in practice

- **The names are unchecked strings.** A typo, in the template or on a
  child, quietly puts the child somewhere else. Nothing reports it.
- **One picture fits one set of children.** Leave out the tag and its cells
  stay behind as an empty column. Every combination of optional slots needs
  its own picture behind a `:has()` rule, and every breakpoint multiplies
  them. For a card with an optional icon and tag:

```css
.card {
  display: grid;
  grid-template-areas: "icon information cardTag";
  grid-template-columns: min-content minmax(0, 1fr) auto;
}
.card:not(:has(> .icon)) {
  grid-template-areas: "information cardTag";
  grid-template-columns: minmax(0, 1fr) auto;
}
.card:not(:has(> .cardTag)) {
  grid-template-areas: "icon information";
  grid-template-columns: min-content minmax(0, 1fr);
}
.card:not(:has(> .icon, > .cardTag)) {
  grid-template-areas: "information";
  grid-template-columns: minmax(0, 1fr);
}
/* …and a grid-area rule for each slot */
```

## With typed-grid-areas

Draw the picture once, with every slot present. The library derives the
other three, checks every area name at compile time, and writes the CSS:

```tsx
import { defineLayout } from "typed-grid-areas";
import { createGridComponent } from "@typed-grid-areas/react";

const Card = createGridComponent(
  defineLayout({
    areas: ["icon?", "information", "cardTag?"],
    layouts: [
      {
        template: "icon information cardTag",
        columns: "min-content minmax(0, 1fr) auto",
      },
    ],
  }),
);

function Example({ tag }: { tag?: string }) {
  return (
    <Card className="gap-2">
      <Card.icon>★</Card.icon>
      <Card.information>Weekly digest</Card.information>
      {tag && <Card.cardTag>{tag}</Card.cardTag>}
    </Card>
  );
}
```

Without a tag, the card lays out as `icon information`; nothing in your code
handles that case. A misspelled area or a ragged row is a compile error.

## Why one grid, not nested flexboxes

- **One flat grid.** Every slot is a direct child, placed by name: no
  wrapper divs that only exist to group things for one layout. A new
  arrangement is a new picture, not new markup.
- **It follows what's actually rendered.** `:has()` sees which slots are in
  the page. No `hasIcon` or `compact` props to keep your state and your
  classes in step.
- **Hard to break by accident.** Every area name is type-checked, every
  combination of slots has a layout, even the one nobody tried, and the
  generated CSS has zero specificity, so your own classes win (Tailwind v4 needs [one line](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#tailwind-v4-and-other-cascade-layers)).
- **Breakpoints follow the grid's own width**, not the viewport's, so a grid
  behaves the same wherever it's placed. [Size queries](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#size-queries-height-and-aspect-ratio) add height and aspect ratio, and a [mirror](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#mirroring-mirror) swaps left and right.
- **Easy to read, for people and agents.** The template is the layout. Type
  errors name the problem where you wrote it, and an agent skill ships with
  the package.
- **Pure CSS at runtime, in any framework.** No JavaScript lays anything
  out. Adapters for React, Vue, Svelte, Solid, Preact, Angular, Lit and
  Octane, and a framework-free core.

## Frameworks

| Framework             | Install                                            | Reference                                                                                                                                                 |
| --------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                 | `npm i typed-grid-areas @typed-grid-areas/react`   | [Rendering with React](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-react-grid-components)                       |
| Vue                   | `npm i typed-grid-areas @typed-grid-areas/vue`     | [Rendering with Vue](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-vue-typed-grid-areasvue)                       |
| Svelte                | `npm i typed-grid-areas @typed-grid-areas/svelte`  | [Rendering with Svelte](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-svelte-typed-grid-areassvelte)              |
| Solid                 | `npm i typed-grid-areas @typed-grid-areas/solid`   | [Rendering with Solid](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-solid-typed-grid-areassolid)                 |
| Preact                | `npm i typed-grid-areas @typed-grid-areas/preact`  | [Rendering with Preact](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-preact-typed-grid-areaspreact)              |
| Angular               | `npm i typed-grid-areas @typed-grid-areas/angular` | [Rendering with Angular](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-angular-grid-directives)                   |
| Lit                   | `npm i typed-grid-areas @typed-grid-areas/lit`     | [Rendering with Lit](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-lit-grid-template-functions)                   |
| Octane (experimental) | `npm i typed-grid-areas @typed-grid-areas/octane`  | [Rendering with Octane](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#rendering-with-octane-typed-grid-areasoctane-experimental) |
| Vite build plugin     | `npm i typed-grid-areas @typed-grid-areas/vite`    | [Precompiling with Vite](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#precompiling-with-vite-typed-grid-areasvite)              |
| No framework          | `npm i typed-grid-areas`                           | [Without React](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#without-react-typed-grid-areasadapter)                             |

## Zero JavaScript

The layout is CSS: no script places anything. Add the
[Vite plugin](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#precompiling-with-vite-typed-grid-areasvite)
and each definition is precompiled when you build: its CSS ships as a
stylesheet, and the code that writes CSS leaves your bundle. In React, it
also compiles slots like `<Card.icon>` into plain elements. A grid in a
React Server Component ships no JavaScript at all. [What each framework ships](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md#zero-javascript).

## Agent skill

The core ships a skill that walks coding agents through writing, converting
and debugging layouts. Enable it with [TanStack Intent](https://tanstack.com/intent):

```sh
npx @tanstack/intent@latest install
```

## Learn more

- [Docs](https://michaelbuss.github.io/typed-grid-areas/): how it works, the concepts, and live examples.
- [Try it in your browser](https://michaelbuss.github.io/typed-grid-areas/try-it/): a playground, and an example app per framework.
- [The full API reference](https://github.com/MichaelBuss/typed-grid-areas/blob/main/REFERENCE.md):
  every option, every adapter and the Vite plugin. It also ships in every package, matching the version you installed: `node_modules/typed-grid-areas/REFERENCE.md`.
