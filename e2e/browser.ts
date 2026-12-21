import { test as base, expect, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

export const test = base.extend({
  page: async ({ page, context, baseURL }, runTest) => {
    const problems: string[] = [];
    const origin = new URL(baseURL!).origin;
    page.on("pageerror", error => problems.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400 && !response.url().includes("/api/")) {
        problems.push(`${response.status()} ${new URL(response.url()).pathname}`);
      }
    });
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      problems.push(`Unexpected network request to ${url.origin}`);
      return route.abort();
    });
    await runTest(page);
    expect(problems).toEqual([]);
  },
});

export async function evidence(page: Page, id: string) {
  if (process.env.NX_EVIDENCE !== "1") return;
  const directory = "artifacts/verification";
  await mkdir(directory, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${directory}/${id}.png`, animations: "disabled" });
  await writeFile(`${directory}/${id}.aria.txt`, await page.locator("body").ariaSnapshot());
}

export { expect };
