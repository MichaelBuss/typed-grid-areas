/**
 * The built Size queries page's lightbox demo, in Chromium: it switches on the
 * box's height and ratio, and its readout says what the grid did.
 */
import { chromium, type Browser, type Page } from "playwright";
import { serveDist } from "./test-utils/serve.ts";

describe("the size queries demo", () => {
  let server: { url: string; close: () => void };
  let browser: Browser;

  beforeAll(async () => {
    server = await serveDist();
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    server?.close();
  });

  async function open(width: number) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors: Array<string> = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (["error", "warning"].includes(message.type())) errors.push(message.text());
    });
    await page.goto(`${server.url}concepts/size-queries/`);
    await page.locator("astro-island:not([ssr]) [data-size-demo]").waitFor();
    const demo = page.locator("[data-size-demo]");
    await expect.poll(() => demo.locator("ul").count()).toBe(1);
    return { page, demo, errors };
  }

  /** Whether the controls sit beside the photo, as laid out. */
  async function sideBySide(page: Page) {
    const box = async (area: string) =>
      (await page.locator(`[data-size-frame] [data-area="${area}"]`).boundingBox())!;
    const [stage, chrome] = [await box("stage"), await box("chrome")];
    return chrome.x + chrome.width <= stage.x + 1;
  }

  const status = (page: Page) => page.locator("[data-size-demo] [role=status]").textContent();

  it("switches on the height alone, and says which query matches", async () => {
    const { page, demo, errors } = await open(1280);
    expect(await sideBySide(page)).toBe(false);
    expect(await status(page)).toContain("No size query matches");

    await demo.getByLabel("Height").fill("360");
    await expect.poll(() => status(page)).toContain("landscapeCompact matches");
    expect(await sideBySide(page)).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  });

  it("stays stacked on a short box that isn't wide enough", async () => {
    const { page, demo } = await open(1280);
    await demo.getByRole("button", { name: "Short, not wide" }).click();
    await expect.poll(() => demo.locator("output").allTextContents()).toEqual(["420px", "360px"]);
    expect(await sideBySide(page)).toBe(false);
    await page.close();
  });

  it("follows the box when its corner is dragged", async () => {
    const { page, demo } = await open(1280);
    const frame = demo.locator("[data-size-frame]");
    const box = (await frame.boundingBox())!;
    await frame.scrollIntoViewIfNeeded();
    const shown = (await frame.boundingBox())!;
    await page.mouse.move(shown.x + box.width - 4, shown.y + box.height - 4);
    await page.mouse.down();
    await page.mouse.move(shown.x + box.width - 4, shown.y + 300, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => status(page)).toContain("landscapeCompact matches");
    expect(await sideBySide(page)).toBe(true);
    await page.close();
  });

  it("can be switched on a phone-sized screen without scrolling sideways", async () => {
    const { page, demo } = await open(390);
    await demo.getByRole("button", { name: "Small and wide" }).click();
    await expect.poll(() => status(page)).toContain("landscapeCompact matches");
    expect(await sideBySide(page)).toBe(true);
    const overflow = await demo
      .locator(".tga-playground-stage")
      .evaluate(stage => stage.scrollWidth - stage.clientWidth);
    expect(overflow).toBe(0);
    await page.close();
  });
});
