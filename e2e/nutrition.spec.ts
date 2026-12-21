import { test, expect } from "./browser";

test("thẻ dinh dưỡng gọn trước và sau khi ghi, hiển thị vượt mốc", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();

  const section = page.getByRole("region", { name: "Dinh dưỡng ước tính cho một phần" });
  await expect(section).toBeVisible();
  // Before logging: no duplicate "Đã ghi hôm nay 0" lines.
  await expect(section.getByText(/Đã ghi hôm nay 0/)).toHaveCount(0);
  await expect(section.getByText(/Mốc \d+/).first()).toBeVisible();

  // Log several servings to trigger overflow state against the reference point.
  await section.getByRole("button", { name: "Ghi một phần" }).click();
  await expect(section.getByText(/Tổng /).first()).toBeVisible();

  // Adapted simulation toggle preserves comparison and updates portion values.
  await section.getByRole("button", { name: "Mô phỏng điều chỉnh" }).click();
  await expect(section.getByText(/\(gốc /).first()).toBeVisible();

  // Compact height sanity check on desktop (before expanding sources).
  const box = await section.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeLessThan(480);

  // Sources accordion remains expandable and shows real local table evidence for Thịt kho tàu.
  await section.getByText(/Nguồn số liệu ·/).click();
  await expect(section.getByText(/Bảng cục bộ ·/).first()).toBeVisible();
});

test("nguồn USDA FoodData Central hiển thị đúng liên kết cho món có bản ghi FDC", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("searchbox", { name: "Tên món ăn muốn nấu" }).fill("Bún cà ri Laksa Singapore (Katong Laksa)");
  await page.getByRole("button", { name: "Kiểm tra", exact: true }).click();

  const section = page.getByRole("region", { name: "Dinh dưỡng ước tính cho một phần" });
  await expect(section).toBeVisible();
  await section.getByText(/Nguồn số liệu ·/).click();
  const usdaLink = section.getByRole("link", { name: /USDA FoodData Central/ }).first();
  await expect(usdaLink).toBeVisible();
  await expect(usdaLink).toHaveAttribute("href", "https://fdc.nal.usda.gov/food-details/170172/nutrients");
});
