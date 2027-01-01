/**
 * A server-only grid: rendered on the server, never hydrated (Astro, with a
 * Solid component that has no client directive). The page is rendered in
 * Node by the `renderOnServer` command.
 */
import { describeServerOnly } from "@typed-grid-areas/acceptance/conformance";
import { commands } from "vitest/browser";

describeServerOnly(async () => (await commands.renderOnServer()).document);
