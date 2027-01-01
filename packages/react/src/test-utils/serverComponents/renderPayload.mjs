/**
 * The server half: renders `./app.js`'s `App` as a Server Component and
 * writes React's payload to stdout. Run with `--conditions react-server` and
 * `--import ./registerLoader.mjs`, as a React Server Components server runs.
 */
import { createElement } from "react";
import { renderToPipeableStream } from "react-server-dom-parcel/server";
import { App } from "./app.js";

renderToPipeableStream(createElement(App), {
  onError(error) {
    console.error(error);
    process.exitCode = 1;
  },
}).pipe(process.stdout);
