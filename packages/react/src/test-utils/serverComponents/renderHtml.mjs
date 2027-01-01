/**
 * The client half, with Node's default conditions. Turns the payload file
 * named in argv[2] into HTML, as an app's server-side render does, and
 * renders `./app.js`'s `App` without Server Components, as apps do today.
 * Prints both as JSON, with the client modules the payload references:
 * `{ serverComponents, classic, clientModules }`.
 */
import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { text } from "node:stream/consumers";
import { createElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { createFromNodeStream } from "react-server-dom-parcel/client";
import { App } from "./app.js";

const payload = readFileSync(process.argv[2], "utf8");

// The payload's rows by id. A client module row (`I`) names its module
// directly, or through a row holding the name (`"$1b"`), as in development.
const rows = new Map(
  Array.from(payload.matchAll(/^(\w+):(.*)$/gm), ([, id, value]) => [id, value]),
);
const clientModules = Array.from(rows.values())
  .filter(value => value.startsWith("I["))
  .map(value => {
    const [id] = JSON.parse(value.slice(1));
    return id.startsWith("$") ? JSON.parse(rows.get(id.slice(1))) : id;
  });

// Parcel's runtime, reduced to what the payload needs: each client module it
// references, loaded up front and found by id.
const modules = new Map();
for (const id of clientModules) {
  modules.set(id, await import(id));
}
const parcelRequire = id => modules.get(id);
parcelRequire.load = async () => {};
parcelRequire.extendImportMap = () => {};
parcelRequire.meta = { publicUrl: "/" };
globalThis.parcelRequire = parcelRequire;

/** The HTML of `element`, once everything in it has loaded. */
async function toHtml(element) {
  const { prelude } = await prerenderToNodeStream(element);
  return text(prelude);
}

const tree = await createFromNodeStream(Readable.from([payload]));
process.stdout.write(
  JSON.stringify({
    serverComponents: await toHtml(tree),
    classic: await toHtml(createElement(App)),
    clientModules,
  }),
);
