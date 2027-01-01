/**
 * A server-only grid: rendered on the server, never hydrated (Nuxt server
 * components, Astro). Vue's server renderer also runs in the browser, so the
 * page is rendered here. The CSS goes in the `<head>` through the app's
 * `renderGridStyles(ctx)` (ADR 0005).
 */
import { describeServerOnly, SERVER_CARDS } from "@typed-grid-areas/acceptance/conformance";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { renderGridStyles } from "./index.ts";
import { Cards } from "./test-utils/cards.ts";

describeServerOnly(async () => {
  const ctx = {};
  const body = await renderToString(createSSRApp(Cards, { count: SERVER_CARDS }), ctx);
  return `<!doctype html><html><head>${renderGridStyles(ctx)}</head><body>${body}</body></html>`;
});
