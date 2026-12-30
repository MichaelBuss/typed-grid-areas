/**
 * The component the server-rendering specs render with `@lit-labs/ssr` and
 * hydrate in the browser: the conformance suite's PreferenceCards in one
 * shadow root. Plain TypeScript Node can run without a build (type
 * annotations only), since `renderOnServer.ts` runs it on stock Node.
 */
import { SERVER_CARDS } from "@typed-grid-areas/acceptance/definitions";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { css, html, LitElement, nothing } from "lit";
import { createGrid, gridStyles } from "../index.ts";

export const Card = createGrid(preferenceCardGrid, {
  nest: { content: createGrid(preferenceContentGrid) },
});

export const serverCardTag = "server-card";

export class ServerCard extends LitElement {
  static override styles = [
    gridStyles(Card),
    css`
      :host {
        display: block;
      }
      .gap {
        gap: 4px;
      }
    `,
  ];

  static override properties = { tagged: { type: Boolean } };

  declare tagged: boolean;

  constructor() {
    super();
    this.tagged = false;
  }

  override render() {
    const card = () =>
      Card(
        html`${Card.content(
          html`
            <div data-area=${Card.content.information}>Weekly digest</div>
            ${this.tagged ? html`<span data-area=${Card.content.cardTag}>New</span>` : nothing}
          `,
          { class: "content" },
        )}`,
        { class: "gap" },
      );
    return html`${Array.from({ length: SERVER_CARDS }, card)}`;
  }
}

/** Registers `<server-card>`, once. */
export function defineServerCard(): void {
  if (customElements.get(serverCardTag) === undefined) {
    customElements.define(serverCardTag, ServerCard);
  }
}
