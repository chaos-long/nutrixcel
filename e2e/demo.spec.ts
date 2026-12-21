import { test, expect, evidence } from "./browser";

for (const width of [390, 1440]) {
  test(`English demo isolates the sample and projects only grocery fields at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const requests: string[] = [];
    page.on("request", request => {
      if (request.method() !== "GET" || request.url().includes("/api/")) requests.push(request.url());
    });
    await page.addInitScript(() => {
      const accessed: string[] = [];
      Object.assign(window, { demoStorageLog: accessed });
      for (const method of ["getItem", "setItem", "removeItem", "clear"] as const) {
        const original = Storage.prototype[method];
        Object.defineProperty(Storage.prototype, method, {
          value: function (...args: string[]) {
            if (method === "clear" || args[0]?.startsWith("nutrixcel")) accessed.push(method);
            return Reflect.apply(original, this, args);
          },
        });
      }
    });
    await page.goto("/demo");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "What stays in the kitchen?" })).toBeVisible();
    await expect(page.locator("img")).toHaveCount(0);
    if (width === 390) await page.getByText("8 ingredients", { exact: true }).click();
    const recipe = page.getByRole("table", { name: "Original recipe ingredients and quantities" });
    await expect(recipe.getByRole("row")).toHaveCount(9);
    await expect(recipe.getByRole("row", { name: /Trứng vịt/ })).toContainText("4 pcs");
    if (width === 390) await page.getByText("8 ingredients", { exact: true }).click();
    await evidence(page, `demo-${width}-01-profile`);
    await page.getByRole("button", { name: "Run local check" }).click();
    await expect(page.getByRole("status")).toContainText("2 of 8");
    await expect(page.getByText("Duck eggs", { exact: true })).toHaveCount(0);
    await page.getByLabel("Include an egg allergy").check();
    await expect(page.getByRole("status")).toContainText("3 of 8");
    await expect(page.getByText("Duck eggs", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Preview shopping list" }).click();
    const preview = page.getByRole("list", { name: "Shopping preview" });
    await expect(preview.getByRole("listitem")).toHaveCount(6);
    await expect(preview).not.toContainText(/trứng|đường cát|egg|diabetes|pressure|allergy|blocked/i);
    await expect(preview).toContainText("nước mắm");
    await page.getByRole("button", { name: "Inspect data fields" }).click();
    await expect(page.getByText(/Preview fields · name, quantity/)).toBeVisible();
    await evidence(page, `demo-${width}-02-preview`);
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByLabel("Include an egg allergy").uncheck();
    await page.getByRole("button", { name: "Preview shopping list" }).click();
    await expect(preview).toContainText("trứng vịt");
    await page.getByRole("button", { name: "Reset demo" }).click();
    await expect(page.getByLabel("Include an egg allergy")).not.toBeChecked();
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => Reflect.get(window, "demoStorageLog"))).toEqual([]);
  });
}

for (const [width, height] of [[375, 812], [390, 844], [768, 1024], [1366, 768], [1440, 900], [1920, 1080]]) {
  test(`seven routes fit ${width}×${height} with no client errors`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/demo", "/profile", "/privacy", "/medical-sources", "/diary", "/scanner"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      const { content, viewport, nested, language } = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
        nested: document.querySelectorAll("a button,button a,button button").length,
        language: document.querySelector("main")?.lang || document.documentElement.lang,
      }));
      expect(content, path).toBeLessThanOrEqual(viewport);
      expect(nested, path).toBe(0);
      expect(language).toBe(path === "/demo" ? "en" : "vi");
      if (width === 1440 && path === "/") await evidence(page, "home-1440");
    }
  });
}
