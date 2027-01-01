/**
 * Server-renders the hydration app (`serverApp.ts`) in Node, for the browser
 * spec that hydrates it: the `renderOnServer` browser command loads this.
 */
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { bootstrap, PAGE } from "./serverApp.ts";

export function renderOnServer(): Promise<string> {
  return renderApplication(context => bootstrap(context, [provideServerRendering()]), {
    document: PAGE,
    url: "/",
  });
}

/**
 * The same app as a server-only page: no `provideClientHydration()`, so the
 * HTML carries no hydration data and the page needs no script.
 */
export function renderServerOnly(): Promise<string> {
  return renderApplication(context => bootstrap(context, [provideServerRendering()], false), {
    document: PAGE,
    url: "/",
  });
}
