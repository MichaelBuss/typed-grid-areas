/**
 * A server-only grid: rendered on the server, never hydrated (Fresh outside
 * its islands, Astro). The server's renderer also runs in the browser, so the
 * page is rendered here.
 */
import { describeServerOnly, SERVER_CARDS } from "@typed-grid-areas/acceptance/conformance";
import { renderToString } from "preact-render-to-string";
import { createGridStyleSheet } from "./index.ts";
import { Cards } from "./test-utils/cards.tsx";

describeServerOnly(async () => {
  const sheet = createGridStyleSheet();
  const body = renderToString(sheet.collect(<Cards count={SERVER_CARDS} />));
  return `<!doctype html><html><head>${sheet.toString()}</head><body>${body}</body></html>`;
});
