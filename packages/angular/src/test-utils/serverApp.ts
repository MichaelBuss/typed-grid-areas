/**
 * The app rendered on the server and hydrated in the browser: the conformance
 * suite's PreferenceCards.
 */
import { Component, CSP_NONCE, EnvironmentProviders, Provider } from "@angular/core";
import {
  bootstrapApplication,
  BootstrapContext,
  provideClientHydration,
} from "@angular/platform-browser";
import { SERVER_CARDS } from "@typed-grid-areas/acceptance/definitions";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { createGrid, TgaArea, TgaGrid, TgaSizeContainer } from "../index.ts";

const Card = createGrid(preferenceCardGrid, {
  nest: { content: createGrid(preferenceContentGrid) },
});

export const CARD_TEMPLATE = `
  <div [tgaGrid]="Card">
    <div tgaSizeContainer>
      <div [tgaGrid]="Card.content">
        <div [tgaArea]="Card.content.information">Weekly digest</div>
      </div>
    </div>
  </div>
`;

@Component({
  selector: "app-root",
  imports: [TgaGrid, TgaArea, TgaSizeContainer],
  template: `@for (card of cards; track $index) {
    ${CARD_TEMPLATE}
  }`,
})
export class App {
  protected readonly Card = Card;
  protected readonly cards = Array.from({ length: SERVER_CARDS });
}

/** The page the app renders into, before rendering. */
export const PAGE =
  "<!doctype html><html><head><title>Cards</title><style>.app {}</style></head><body><app-root></app-root></body></html>";

/** The CSP nonce the app provides. */
export const NONCE = "r4nd0m";

export const providers: Array<Provider | EnvironmentProviders> = [
  provideClientHydration(),
  { provide: CSP_NONCE, useValue: NONCE },
];

/**
 * Starts the app (without `provideClientHydration()` when `hydrate` is false, as a
 * server-only page has it); on the server, within `renderApplication`'s context and
 * with `provideServerRendering()` among `serverProviders`.
 */
export function bootstrap(
  context?: BootstrapContext,
  serverProviders: Array<Provider | EnvironmentProviders> = [],
  hydrate = true,
) {
  const appProviders = hydrate ? providers : providers.slice(1);
  return bootstrapApplication(App, { providers: [...appProviders, ...serverProviders] }, context);
}
