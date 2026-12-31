import { defineLayout } from "../defineLayout.ts";
import { generateCss } from "../generateCss.ts";
import { gridId } from "../engine/gridId.ts";
import {
  createGridStyleCollector,
  definitionCss,
  gridMarkup,
  gridStyleTags,
  insertGridStyle,
  insertServerGridStyle,
  precompiledDefinition,
} from "./index.ts";

const card = defineLayout({
  areas: ["icon?", "info"],
  layouts: [{ template: "icon info" }],
});

const list = defineLayout({
  areas: ["header", "items"],
  layouts: [{ template: "header / items" }],
});

/** A definition as the build plugin hands it over: its CSS already in a stylesheet. */
function precompiled() {
  return precompiledDefinition(
    defineLayout({ areas: ["media", "body"], layouts: [{ template: "media body" }] }),
    ".from-the-stylesheet {}",
  );
}

/** Parses HTML the way a browser parses it inside `<head>`. */
function parseHead(html: string): HTMLHeadElement {
  return new DOMParser().parseFromString(`<!doctype html><head>${html}</head>`, "text/html").head;
}

describe("a precompiled definition", () => {
  it("has no CSS for the adapter to put on the page", () => {
    expect(gridMarkup(precompiled()).css).toBeUndefined();
  });

  it("still renders the same grid id as its runtime twin", () => {
    const definition = precompiled();

    expect(gridMarkup(definition).id).toBe(gridId(definition));
  });

  it("keeps its CSS for shadow roots, which the stylesheet can't reach", () => {
    expect(definitionCss(precompiled())).toBe(".from-the-stylesheet {}");
  });

  it("gets no style tag in the browser", () => {
    const page = document.implementation.createHTMLDocument();

    const style = insertGridStyle(page, precompiled());

    expect({ style, head: page.head.children.length }).toEqual({ style: undefined, head: 0 });
  });

  it("gets no style tag in a server's DOM", () => {
    const page = document.implementation.createHTMLDocument();

    const style = insertServerGridStyle(page, precompiled());

    expect({ style, head: page.head.children.length }).toEqual({ style: undefined, head: 0 });
  });

  it("gets no style tag in server-rendered HTML", () => {
    expect(parseHead(gridStyleTags([card, precompiled()])).children).toHaveLength(1);
  });
});

describe("a precompiled definition whose CSS stayed out of the JavaScript", () => {
  const bare = () =>
    precompiledDefinition(
      defineLayout({ areas: ["media", "body"], layouts: [{ template: "media body" }] }),
    );

  it("still has no CSS for the adapter to put on the page", () => {
    const page = document.implementation.createHTMLDocument();

    expect({ css: gridMarkup(bare()).css, style: insertGridStyle(page, bare()) }).toEqual({
      css: undefined,
      style: undefined,
    });
  });

  it("can't give a shadow root CSS, and says how to get it", () => {
    expect(() => definitionCss(bare())).toThrow("inlineCss");
  });
});

describe("a runtime definition", () => {
  it("has its generated CSS to put on the page", () => {
    expect(gridMarkup(card).css).toBe(generateCss(card));
  });

  it("gives shadow roots the same CSS", () => {
    expect(definitionCss(card)).toBe(generateCss(card));
  });
});

describe("createGridStyleCollector", () => {
  it("tells the first instance of a definition in a render to put its CSS on the page", () => {
    const collector = createGridStyleCollector();

    expect([collector.add(card), collector.add(card), collector.add(list)]).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("treats an identical definition as the same one", () => {
    const collector = createGridStyleCollector();
    collector.add(card);

    expect(
      collector.add(
        defineLayout({ areas: ["icon?", "info"], layouts: [{ template: "icon info" }] }),
      ),
    ).toBe(false);
  });

  it("never asks to put a precompiled definition's CSS on the page", () => {
    expect(createGridStyleCollector().add(precompiled())).toBe(false);
  });

  it("renders one style tag per definition added, in order, skipping precompiled ones", () => {
    const collector = createGridStyleCollector();
    for (const definition of [list, precompiled(), card, list]) {
      collector.add(definition);
    }

    const tags = Array.from(parseHead(collector.toString()).children);

    expect(tags.map(tag => tag.getAttribute("data-typed-grid-areas"))).toEqual([
      gridId(list),
      gridId(card),
    ]);
  });

  it("starts each server render empty", () => {
    createGridStyleCollector().add(card);

    expect(createGridStyleCollector().add(card)).toBe(true);
  });
});
