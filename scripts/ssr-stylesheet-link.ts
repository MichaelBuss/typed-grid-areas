#!/usr/bin/env node
// Checks that a server-rendered page links the stylesheet that holds the grid
// CSS of a precompiled definition (#48). Run after an example app's build:
//   node ../../scripts/ssr-stylesheet-link.ts <page.html> <output root>
// `<output root>` is the folder a `/assets/x.css` link is served from.

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The CSS every grid carries: its cascade layer. */
const GRID_CSS = "@layer typed-grid-areas";

function stylesheetHrefs(html: string): Array<string> {
  const hrefs: Array<string> = [];
  for (const [tag = ""] of html.matchAll(/<link\b[^>]*>/g)) {
    if (/\brel=["']?stylesheet\b/.test(tag)) {
      const href = /\bhref=["']?([^"'\s>]+)/.exec(tag)?.[1];
      if (href !== undefined) {
        hrefs.push(href);
      }
    }
  }
  return hrefs;
}

/**
 * The problems with a page's grid stylesheet; none when it is fine.
 * `read` gives a linked stylesheet's text, or `undefined` if it isn't there.
 */
export function checkStylesheetLink(
  html: string,
  read: (href: string) => string | undefined,
): Array<string> {
  const hrefs = stylesheetHrefs(html);
  if (hrefs.length === 0) {
    return ["the page links no stylesheet"];
  }
  const problems: Array<string> = [];
  if (/<style\b[^>]*>[^<]*@layer typed-grid-areas/.test(html)) {
    problems.push(
      "the page has the grid CSS in a style tag (a precompiled definition renders none)",
    );
  }
  if (!hrefs.some(href => read(href)?.includes(GRID_CSS) === true)) {
    problems.push(`no linked stylesheet holds the grid CSS (linked: ${hrefs.join(", ")})`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [page, root] = process.argv.slice(2);
  if (page === undefined || root === undefined) {
    console.error("usage: ssr-stylesheet-link.ts <page.html> <output root>");
    process.exit(2);
  }
  const html = readFileSync(resolve(page), "utf8");
  const problems = checkStylesheetLink(html, href => {
    try {
      return readFileSync(join(resolve(root), href.replace(/^(\.\/|\/)/, "")), "utf8");
    } catch {
      return undefined;
    }
  });
  for (const problem of problems) {
    console.error(`${page}: ${problem}`);
  }
  if (problems.length > 0) {
    process.exit(1);
  }
  console.log(`${page}: links a stylesheet with the grid CSS`);
}
