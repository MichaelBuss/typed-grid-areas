import { checkStylesheetLink } from "./ssr-stylesheet-link.ts";

const gridCss = "@layer typed-grid-areas { .card { display: grid; } }";
const files: Record<string, string> = { "/assets/home-1.css": gridCss, "/assets/other.css": "a{}" };
const read = (href: string) => files[href];

describe("checkStylesheetLink", () => {
  it("passes when the page links a stylesheet that holds the grid CSS", () => {
    const html = '<head><link rel="stylesheet" href="/assets/home-1.css"/></head>';

    expect(checkStylesheetLink(html, read)).toEqual([]);
  });

  it("reads the link whatever order its attributes come in", () => {
    const html =
      '<link href="/assets/other.css" rel="stylesheet"><link href="/assets/home-1.css" rel="stylesheet" />';

    expect(checkStylesheetLink(html, read)).toEqual([]);
  });

  it("fails when no stylesheet holds the grid CSS", () => {
    const html = '<link rel="stylesheet" href="/assets/other.css">';

    expect(checkStylesheetLink(html, read)).toEqual([
      "no linked stylesheet holds the grid CSS (linked: /assets/other.css)",
    ]);
  });

  it("fails when the page links no stylesheet", () => {
    expect(checkStylesheetLink('<link rel="modulepreload" href="/a.js">', read)).toEqual([
      "the page links no stylesheet",
    ]);
  });

  it("fails when a style tag carries the CSS instead of the stylesheet", () => {
    const html = `<style>${gridCss}</style><link rel="stylesheet" href="/assets/home-1.css">`;

    expect(checkStylesheetLink(html, read)).toEqual([
      "the page has the grid CSS in a style tag (a precompiled definition renders none)",
    ]);
  });
});
