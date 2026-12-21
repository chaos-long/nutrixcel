import { test, expect } from "./browser";

async function switchLocale(page: import("@playwright/test").Page, target: "vi" | "en") {
  const name = target === "en" ? /Switch to English|Chuyển sang tiếng Anh/ : /Switch to Vietnamese|Chuyển sang tiếng Việt/;
  const visible = page.getByRole("button", { name }).filter({ visible: true }).first();
  if (await visible.count()) {
    await visible.click();
    return;
  }
  await page.getByRole("button", { name: /Open menu|Mở menu/ }).click();
  await page.getByRole("button", { name }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: /Close menu|Đóng menu/ }).click();
}

test("chuyển đổi VI/EN giữ nguyên kết quả phân tích, hồ sơ và lưu sau tải lại", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");

  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  await expect(page.locator("#dish-result")).toContainText("Thịt kho tàu");

  await switchLocale(page, "en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#dish-result")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Blocked ingredients/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Estimated nutrition per serving" })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "What should you watch in this dish?" })).toBeVisible();
});

test("7 tuyến hỗ trợ cả hai ngôn ngữ VI và EN", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const routes = [
    { path: "/", enHeading: /What should you watch in this dish\?/i, viHeading: /Món này có gì cần lưu ý\?/i },
    { path: "/scanner", enHeading: /Scan|Label/i, viHeading: /Soi nhãn/i },
    { path: "/diary", enHeading: /Nutrition diary/i, viHeading: /Nhật ký dinh dưỡng/i },
    { path: "/profile", enHeading: /Profile|BMI/i, viHeading: /Hồ sơ|BMI/i },
    { path: "/medical-sources", enHeading: /Medical sources/i, viHeading: /Nguồn tham khảo/i },
    { path: "/privacy", enHeading: /Privacy|Data/i, viHeading: /Quyền riêng tư|dữ liệu/i },
    { path: "/demo", enHeading: /What stays in the kitchen\?/i, viHeading: /Dữ liệu nào ở lại trong bếp\?/i },
  ];

  // Clear preference so /demo starts in English by default
  await page.goto("/demo");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: routes[6].enHeading })).toBeVisible();

  // Switch to VI inside /demo
  await switchLocale(page, "vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("heading", { name: routes[6].viHeading })).toBeVisible();

  for (const r of routes.slice(0, 6)) {
    await page.goto(r.path);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.getByRole("heading", { level: 1, name: r.viHeading })).toBeVisible();
  }

  await switchLocale(page, "en");
  for (const r of routes.slice(0, 6)) {
    await page.goto(r.path);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: r.enHeading })).toBeVisible();
  }
});

test("kiểm tra món ngoài thư viện bằng tiếng Anh với phản hồi Gemini giả lập", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let postedBody: Record<string, unknown> | null = null;
  let postedProvider: string | undefined;
  await page.route("**/api/analyze-dish", async (route) => {
    const request = route.request();
    if (request.method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          configuredProvider: "gemini",
          hasServerKey: true,
          defaultModel: "gemini-2.5-flash",
        }),
      });
      return;
    }
    postedProvider = request.headers()["x-nutrixcel-provider"];
    postedBody = request.postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        sourceMode: "live_ai",
        providerLabel: "Gemini",
        decomposition: {
          dishName: "Cá hồi nướng thảo mộc",
          dishNameEn: "Herb-Roasted Salmon",
          servings: 2,
          itemType: "cooked_dish",
          prepTimeMinutes: 10,
          cookTimeMinutes: 15,
          summary: "Cá hồi nướng cùng hương thảo và chanh.",
          summaryEn: "Salmon roasted with rosemary and lemon.",
          ingredients: [
            {
              id: "ing-1",
              name: "Cá hồi",
              nameEn: "Salmon fillet",
              amount: 300,
              unit: "g",
              displayQuantity: "300 g",
              displayQuantityEn: "300 g",
              category: "protein",
              purchaseQuery: "Cá hồi",
              role: "Nguyên liệu chính",
              roleEn: "Main protein",
              riskTags: [],
            },
          ],
          steps: [],
        },
      }),
    });
  });

  await page.goto("/");
  await switchLocale(page, "en");
  await page.getByRole("searchbox", { name: "Dish name to check" }).fill("Cá hồi nướng thảo mộc");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(
    page.getByRole("list", { name: "Ingredients recognized from dish name" }).getByRole("listitem")
  ).toHaveText(["Salmon"]);
  await page.getByRole("button", { name: /Extract with AI/i }).click();
  await page.getByRole("button", { name: /Agree and send dish/i }).click();
  await expect.poll(() => postedBody).toMatchObject({
    dishName: "Cá hồi nướng thảo mộc",
    servings: 2,
    consent: true,
  });
  expect(postedProvider).toBe("gemini");
  await page.getByRole("button", { name: /Confirm and check/i }).click();
  await expect(page.locator("#dish-result")).toContainText("Herb-Roasted Salmon");
  await expect(page.getByText(/Salmon fillet/i).first()).toBeVisible();
});

test("không tràn ngang trên 320, 390 và 1440 px ở chế độ tiếng Anh", async ({ page }) => {
  await page.goto("/");
  await switchLocale(page, "en");
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test("hiển thị tên nguyên liệu mua sắm, thành viên mặc định và ngày truy cập nguồn bằng tiếng Anh", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  await expect(page.locator("#dish-result")).toContainText("Thịt kho tàu");

  await switchLocale(page, "en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  const shopping = page.locator("#shopping-result");
  await expect(shopping).toContainText("fresh pork belly");
  await expect(shopping).toContainText("fresh duck eggs");
  await expect(shopping).toContainText("fresh young coconut");
  await expect(shopping).not.toContainText("thịt ba chỉ heo tươi");
  await expect(shopping.getByRole("checkbox", { name: "Already have fresh pork belly" })).toBeVisible();

  const porkRow = shopping.locator("li").filter({ hasText: "fresh pork belly" }).first();
  const shopHref = await porkRow.getByRole("link", { name: /Shop/i }).getAttribute("href");
  expect(shopHref).toBeTruthy();
  expect(decodeURIComponent(shopHref!.replace(/\+/g, " "))).toContain("thịt ba chỉ heo tươi");

  await expect(page.getByRole("region", { name: "Estimated nutrition per serving" })).toContainText(
    "Projected totals are calculated for Sample profile."
  );

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Diary" }).click();
  await expect(page).toHaveURL(/\/diary\/?$/);
  await expect(page.getByText("Illustrative reference for Sample profile")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Illustrative reference for Self")).toBeVisible();

  await page.goto("/medical-sources");
  await expect(page.getByText(/\(accessed 20\/12\/2026\)/).first()).toBeVisible();
  await expect(page.getByText(/truy cập 20\/12\/2026/)).toHaveCount(0);
});
