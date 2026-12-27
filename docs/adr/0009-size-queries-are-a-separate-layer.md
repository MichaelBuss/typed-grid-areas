---
status: accepted
---

# Height and aspect ratio are size queries, a layer above breakpoints

Some layouts must switch on the grid's height or aspect ratio, which a width breakpoint can't express (#81). We add **size queries**: a definition declares named container queries (`sizeQueries`), and a layout gives an arrangement per name. Breakpoints stay width-only, sorted and in one unit. A size query applies after every breakpoint of its layout; when several match, the one written last wins. We chose a separate layer so each layer has one ordering rule. Query text can't be ranked by value, so mixing it into breakpoint keys would need two ordering rules under one name.

Using `sizeQueries` makes the grid's size container (ADR 0002) a `size` container instead of `inline-size`, for the whole definition. A `size` container gets no height from its content, so the grid needs a definite height from its parent. The wrapper is also `height: 100%`: a block parent with a height would otherwise leave it at zero. Its row is `minmax(0, 1fr)`: an `auto` row would let tall content make the grid grow past it. In the browser in development, a grid whose container measures zero height warns once.

Derived layouts carry the size-query arrangements of the layout they come from, with the same areas left out.

## Considered options

- **Raw container queries as breakpoint keys** (`"@(max-height: 500px)"`): the smallest API, but one key silently changes the container type, and breakpoints would need two ordering rules. Typos would be caught only at runtime.
- **Sugar keys** (`@h-[500px]`, `@ratio-[3/2]`): typed, but min-only, so "short and wide" needs a second key and a `501px` override. A max form with combined keys would be a small query language of our own.
- **Width plus ratio keys, to keep sorting**: such rules don't nest, so a width sort gives an arbitrary order.

## Consequences

- Whether the wrapper is `size` or `inline-size` depends on whether the definition has `sizeQueries`. It then also applies to the definition's breakpoints, which keep working.
- Server-only and precompiled grids can't measure height, so they get no warning.
- The one-unit rule for breakpoints is untouched. Size queries have no unit to order.
