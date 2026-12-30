/**
 * Server rendering with `renderApplication`, as `@angular/ssr` runs it.
 */
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { Window } from "happy-dom";
import { defineLayout, type GridConfig } from "typed-grid-areas";
import { GRID_STYLE_ATTRIBUTE, gridMarkup, gridStyleTags } from "typed-grid-areas/adapter";
import { createGrid, TgaArea, TgaGrid, TgaSizeContainer } from "./index.ts";
import { bootstrap, NONCE, PAGE } from "./test-utils/serverApp.ts";

let html: string;
let page: Document;
/** What was logged while rendering, by console method. */
let logged: Record<"warn" | "error" | "log" | "info", Array<unknown>>;

beforeAll(async () => {
  const methods = ["warn", "error", "log", "info"] as const;
  const spies = methods.map(method => vi.spyOn(console, method).mockImplementation(() => {}));
  try {
    html = await renderApplication(context => bootstrap(context, [provideServerRendering()]), {
      document: PAGE,
      url: "/",
    });
  } finally {
    logged = Object.fromEntries(
      methods.map((method, index) => [
        method,
        spies[index]!.mock.calls.map(([message]) => message),
      ]),
    ) as typeof logged;
    vi.restoreAllMocks();
  }
  page = new Window().document as unknown as Document;
  page.write(html);
});

describe("server rendering", () => {
  it("puts the CSS in <head> with the nonce, ahead of the app's styles", () => {
    const styles = Array.from(page.head.querySelectorAll("style"));
    const grids = [preferenceCardGrid, preferenceContentGrid].map(definition =>
      gridMarkup(definition),
    );
    expect(styles.map(style => style.getAttribute(GRID_STYLE_ATTRIBUTE))).toEqual([
      ...grids.map(grid => grid.id),
      null,
    ]);
    for (const [index, grid] of grids.entries()) {
      expect(styles[index]!.textContent).toBe(grid.css);
      expect(styles[index]!.getAttribute("nonce")).toBe(NONCE);
    }
  });

  /** Server-renders a page holding only one grid of `definition`, into `document`. */
  async function renderAlone(definition: GridConfig<"a">, document = PAGE): Promise<string> {
    const Only = createGrid(definition);

    @Component({
      selector: "app-root",
      imports: [TgaGrid, TgaArea],
      template: `<div [tgaGrid]="Only"><p [tgaArea]="Only.a">A</p></div>`,
    })
    class Page {
      protected readonly Only = Only;
    }

    return renderApplication(
      context => bootstrapApplication(Page, { providers: [provideServerRendering()] }, context),
      { document, url: "/" },
    );
  }

  it("has the size query CSS and a `size` container in the first paint", async () => {
    const definition = defineLayout({
      areas: ["a"],
      sizeQueries: { short: "(max-height: 300px)" },
      layouts: [{ template: "a", sizeQueries: { short: { template: "a", rows: "10px" } } }],
    });
    const Sized = createGrid(definition);

    @Component({
      selector: "app-root",
      imports: [TgaSizeContainer, TgaGrid, TgaArea],
      template: `<div tgaSizeContainer>
        <div [tgaGrid]="Sized"><p [tgaArea]="Sized.a">A</p></div>
      </div>`,
    })
    class Page {
      protected readonly Sized = Sized;
    }

    const rendered = new Window().document as unknown as Document;
    rendered.write(
      await renderApplication(
        context => bootstrapApplication(Page, { providers: [provideServerRendering()] }, context),
        { document: PAGE, url: "/" },
      ),
    );

    const { id } = gridMarkup(definition);
    expect(rendered.head.querySelector(`style[${GRID_STYLE_ATTRIBUTE}]`)!.textContent).toContain(
      `@container grid-${id} ((max-height: 300px))`,
    );
    const container = rendered.querySelector(`[data-grid-id="${id}"]`)!.parentElement!;
    expect(container.getAttribute("style")).toMatch(
      new RegExp(`^container-type: size; container-name: grid-${id};.* height: 100%;`),
    );
  });

  it("keeps CSS containing </style> inside its tag, escaped as the core renders it", async () => {
    const hostile = defineLayout({
      areas: ["a"],
      layouts: [{ template: "a", columns: "1fr/*</style><script>alert(1)</script>*/" }],
    });

    const html = await renderAlone(hostile);

    const rendered = new Window().document as unknown as Document;
    rendered.write(html);
    expect(rendered.querySelector("script")).toBeNull();
    expect(rendered.head.querySelectorAll(`style[${GRID_STYLE_ATTRIBUTE}]`)).toHaveLength(1);
    // The same tag the core renders for a server-rendered <head>, so the CSS text
    // hydration reuses is the one every other adapter puts on the page.
    expect(html).toContain(gridStyleTags([hostile]));
  });

  it("puts the CSS ahead of a stylesheet link whatever the case of its rel", async () => {
    const page =
      '<!doctype html><html><head><title>Cards</title><link rel="Stylesheet" href="app.css"></head>' +
      "<body><app-root></app-root></body></html>";
    const definition = defineLayout({ areas: ["a"], layouts: [{ template: "a" }] });

    const rendered = new Window().document as unknown as Document;
    rendered.write(await renderAlone(definition, page));

    expect(
      Array.from(rendered.head.children, element =>
        element.hasAttribute(GRID_STYLE_ATTRIBUTE) ? "grid" : element.localName,
      ),
    ).toEqual(["title", "grid", "link"]);
  });

  it("renders without errors", () => {
    expect(logged.error).toEqual([]);
  });
});
