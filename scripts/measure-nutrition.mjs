import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const build = (await import("node:fs/promises").then(fs => fs.readFile(".next/BUILD_ID", "utf8"))).trim();
const out = "artifacts/design/" + build;
const origin = "http://127.0.0.1:" + (process.env.NX_TEST_PORT || 3001);
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const report = [];
try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "vi-VN" });
    try {
      await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.goto(origin, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
      const section = page.locator("section[aria-labelledby='nutrition-heading']");
      await section.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const box = await section.boundingBox();
      const summary = await section.locator("summary").first().boundingBox();
      report.push({ width, height, sectionHeight: Math.round(box.height),
        headingThroughSources: Math.round(summary.y + summary.height - box.y),
        text: await section.innerText() });
      await section.screenshot({path: out + "/nutrition-" + width + ".png", animations: "disabled"});
    } finally {
      await page.close();
    }
  }
  await writeFile(out + "/nutrition.json", JSON.stringify({build, report}, null, 2));
  console.log(build, report.map(({width, sectionHeight, headingThroughSources}) => ({ width, sectionHeight, headingThroughSources })));
} finally {
  await browser.close();
}
