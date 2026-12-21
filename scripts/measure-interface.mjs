import "./doctor.mjs";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin = `http://127.0.0.1:${process.env.NX_TEST_PORT || 3107}`;
const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const directory = `artifacts/design/${build}`;
await mkdir(directory, { recursive: true });

async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${directory}/${name}.png`, animations: "disabled" });
  await writeFile(`${directory}/${name}.aria.txt`, await page.locator("body").ariaSnapshot());
  const session = await page.context().newCDPSession(page);
  try {
    const { data } = await session.send("Page.captureScreenshot", { format: "webp", quality: 94 });
    await writeFile(`${directory}/${name}.webp`, Buffer.from(data, "base64"));
  } finally {
    await session.detach();
  }
}

async function measure(browser, width, height, save) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "vi-VN", serviceWorkers: "block" });
  const unexpected = [];
  try {
    await page.route("**/*", route => {
      const req = route.request();
      if (new URL(req.url()).origin === origin && req.method() === "GET") return route.continue();
      unexpected.push(req.resourceType());
      return route.abort();
    });
    await page.addInitScript(() => {
      new PerformanceObserver(list => {
        window.homeLcp = list.getEntries().at(-1).startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      document.addEventListener("click", () => performance.mark("select"), true);
      document.addEventListener("focusin", event => {
        if (event.target.id === "dish-result") performance.measure("result", "select");
      });
    });
    await page.goto(origin, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const dish = page.getByRole("button", { name: /Thịt kho tàu/ });
    const home = await page.evaluate(() => {
      const resources = performance.getEntriesByType("resource");
      const bytes = ext => resources.filter(r => new URL(r.name).pathname.endsWith(ext))
        .reduce((sum, r) => sum + r.encodedBodySize, 0);
      return { lcpMs: window.homeLcp, fontBytes: bytes(".woff2"), cssBytes: bytes(".css"), jsBytes: bytes(".js") };
    });
    const dishBounds = await dish.boundingBox();
    const firstDishY = dishBounds.y;
    const firstDishBottom = firstDishY + dishBounds.height;
    assert.ok(firstDishBottom <= height, "First recipe must fit in the viewport");
    if (save) await capture(page, `home-${width}`);
    await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
    await dish.click();
    await page.locator("#dish-result:focus").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const resultMs = await page.evaluate(() => performance.getEntriesByName("result", "measure").at(-1).duration);
    const warningRow = page.getByRole("heading", { level: 4, name: "Nước mắm nguyên chất", exact: true });
    const bounds = await warningRow.boundingBox();
    const warningY = bounds.y;
    const warningBottom = warningY + bounds.height;
    assert.ok(warningBottom <= height && await page.evaluate(() => window.scrollY === 0),
      "Both warnings must be visible before scrolling");
    if (save) await capture(page, `result-${width}`);
    assert.deepEqual(unexpected, []);
    assert.ok(home.lcpMs > 0 && home.fontBytes > 0 && home.cssBytes > 0 && home.jsBytes > 0);
    return { ...home, resultMs, firstDishY, firstDishBottom, warningY, warningBottom };
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch();
try {
  const report = { build, chromium: browser.version(), viewports: {} };
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const runs = [];
    for (let i = 0; i < 5; ++i) runs.push(await measure(browser, width, height, i === 0));
    const median = Object.fromEntries(Object.keys(runs[0]).map(key => {
      const values = runs.map(run => run[key]).sort((a, b) => a - b);
      return [key, Math.round(values[2] * 10) / 10];
    }));
    report.viewports[width] = { height, median, runs };
    console.log(width, median);
  }
  await writeFile(`${directory}/metrics.json`, JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser.close();
}
