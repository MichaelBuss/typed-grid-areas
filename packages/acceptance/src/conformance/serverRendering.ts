import { gridMarkup } from "typed-grid-areas/adapter";
import { afterEach, describe, expect, it, vi } from "vitest";

import { preferenceCardGrid, preferenceContentGrid } from "../designs.ts";

/** How many PreferenceCards a server render of the suite renders. */
export const SERVER_CARDS = 3;

export type ServerRenders = {
  /**
   * One request: `SERVER_CARDS` PreferenceCards (`preferenceCardGrid` with
   * `preferenceContentGrid` nested into `content`, holding its `information`
   * slot), resolving to everything the response carries, CSS and HTML.
   */
  render: () => Promise<string>;
  /** Renders `checkedGrid` with no slots and a stray `<span>`. */
  renderMiswired: () => Promise<unknown>;
};

const count = (text: string, part: string) => text.split(part).length - 1;

function expectCssOncePerDefinition(response: string) {
  for (const definition of [preferenceCardGrid, preferenceContentGrid]) {
    const { css, elements } = gridMarkup(definition);
    expect(count(response, css!)).toBe(1);
    for (const [name, value] of Object.entries(elements().grid.attributes)) {
      expect(count(response, `${name}="${value}"`)).toBe(SERVER_CARDS);
    }
  }
}

/** Server rendering: what each response carries, and what it logs. */
export function describeServerRendering({ render, renderMiswired }: ServerRenders): void {
  describe("server rendering", () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    });

    it("puts each definition's CSS in the response once, however many instances render", async () => {
      expectCssOncePerDefinition(await render());
    });

    it("puts it there again for the next request", async () => {
      await render();

      expectCssOncePerDefinition(await render());
    });

    it("logs nothing, even in development with slots wired wrong", async () => {
      vi.stubEnv("NODE_ENV", "development");
      const [warn, error, log, info] = (["warn", "error", "log", "info"] as const).map(method =>
        vi.spyOn(console, method).mockImplementation(() => {}),
      );

      await renderMiswired();
      await new Promise(resolve => setTimeout(resolve));

      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect([...log!.mock.calls, ...info!.mock.calls].join()).not.toContain("typed-grid-areas");
    });
  });
}
