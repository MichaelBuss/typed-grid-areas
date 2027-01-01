/**
 * A server-only grid: rendered on the server, never hydrated (SvelteKit with
 * `csr = false`, Astro). The page is rendered in Node by the `renderOnServer`
 * command; the grid CSS is in the `head` Svelte's renderer returns.
 */
import { describeServerOnly } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";
import "./test-utils/commands.ts";

describeServerOnly(async () => {
  const { head, body } = await commands.renderOnServer("src/fixtures/ServerCards.svelte");
  return `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
});
