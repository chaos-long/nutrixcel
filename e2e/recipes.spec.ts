import { test, expect, evidence } from "./browser";
import type { Page } from "@playwright/test";

async function submit(page: Page, name: string) {
  const search = page.getByRole("searchbox");
  await search.fill(name);
  await search.press("Enter");
}


for (const [width, height] of [[375, 812], [390, 844]]) {
  test(`U01 tìm món và trọn hàng món đầu hiện ở màn hình ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const search = page.getByRole("searchbox");
    const form = page.locator("form").filter({ has: search });
    const gallery = page.getByRole("region", { name: "Món Việt quen thuộc" });
    await expect(search).toBeInViewport({ ratio: 1 });
    await expect(form.getByRole("button", { name: "Giảm khẩu phần" })).toBeInViewport({ ratio: 1 });
    await expect(form.getByText("2 phần", { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(form.getByRole("button", { name: "Tăng khẩu phần" })).toBeInViewport({ ratio: 1 });
    await expect(form.getByRole("button", { name: "Kiểm tra" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Dùng hồ sơ mẫu" })).toBeInViewport({ ratio: 1 });
    await expect(gallery.getByRole("button").filter({ hasText: "Thịt kho tàu" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await evidence(page, `U01-home-${width}`);
  });
}

test("bảng mẫu thay đổi theo khẩu phần và thực đơn lọc được mà không tải ảnh", async ({ page }) => {
  const images: string[] = [];
  page.on("request", req => { if (req.resourceType() === "image") images.push(req.url()); });
  await page.goto("/");
  await expect(page.locator("img")).toHaveCount(0);
  const recipe = page.getByRole("complementary", { name: "Phở bò tái nạm" });
  await expect(recipe).toContainText("500 g");
  await page.getByRole("button", { name: "Tăng khẩu phần" }).click();
  await expect(recipe).toContainText("3 phần");
  await expect(recipe).toContainText("750 g");
  await page.getByRole("button", { name: "Món kho", exact: true }).click();
  const gallery = page.getByRole("region", { name: "Món Việt quen thuộc" });
  await expect(gallery.getByRole("button", { name: /Cá kho tộ/ })).toBeVisible();
  await expect(gallery.getByRole("button", { name: /Gỏi bưởi/ })).toHaveCount(0);
  await recipe.getByRole("button", { name: /Xem đủ 8 nguyên liệu/ }).click();
  await expect(page.locator("#dish-result")).toHaveText("Phở bò tái nạm");
  await expect(page.getByText("3 phần", { exact: true }).first()).toBeVisible();
  expect(images).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`món ngoài thư viện chờ xác nhận và định lượng tại ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const sent: string[] = [];
    page.on("request", req => { if (req.method() !== "GET") sent.push(req.url()); });
    await page.goto("/");
    await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
    await submit(page, "Gà xào sả ớt");
    const found = page.getByRole("list", { name: "Nguyên liệu nhận ra từ tên món" });
    await expect(found.getByRole("listitem")).toHaveText(["Gà", "Sả", "Ớt"]);
    await expect(page.locator("#dish-result")).toHaveCount(0);
    await evidence(page, `custom-${width}-01-draft`);
    await page.getByRole("button", { name: "Xem và bổ sung nguyên liệu" }).click();
    const editor = page.getByRole("dialog");
    await expect(editor.getByLabel("Tên nguyên liệu 1")).toHaveValue("Gà");
    await expect(editor.getByLabel("Lượng 1")).toBeEmpty();
    await expect(editor.getByLabel("Tên nguyên liệu 3")).toHaveValue("Ớt");
    await expect(editor.getByLabel("Tên nguyên liệu 4")).toHaveCount(0);
    expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await editor.getByRole("button", { name: "Thêm nguyên liệu" }).click();
    await editor.getByLabel("Tên nguyên liệu 4").fill("Đường cát trắng");
    await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
    await expect(page.locator("#dish-result")).toHaveText("Gà xào sả ớt");
    await expect(page.getByRole("heading", { name: /Nguyên liệu bị chặn/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ghi một phần" })).toHaveCount(0);
    await evidence(page, `custom-${width}-02-confirmed`);
    await page.getByRole("button", { name: "Bổ sung định lượng" }).click();
    for (const [i, value] of ["250", "15", "5", "10"].entries()) {
      await editor.getByLabel(`Lượng ${i + 1}`).fill(value);
    }
    await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
    await expect(page.getByRole("button", { name: "Ghi một phần" })).toBeVisible();
    await page.getByRole("button", { name: "Tìm món khác" }).click();
    await submit(page, "Cơm rang tôm không trứng");
    await expect(found.getByRole("listitem")).toHaveText(["Cơm", "Tôm"]);
    await expect(page.locator("#dish-result")).toHaveCount(0);
    await submit(page, "Sting dâu");
    await expect(found).toHaveCount(0);
    await expect(page.getByText(/Với đồ đóng gói/)).toBeVisible();
    expect(sent).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("nutrixcel")))).toEqual([]);
  });
}

test("dán công thức địa phương chưa có trong thư viện rồi sửa trước khi kiểm tra", async ({ page }) => {
  await page.goto("/");
  await submit(page, "Bánh xèo miền Tây");
  await expect(page.getByRole("list", { name: "Nguyên liệu nhận ra từ tên món" })).toHaveCount(0);
  await page.getByRole("button", { name: "Tự nhập nguyên liệu" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByText("Dán danh sách nguyên liệu").click();
  const list = editor.getByLabel("Danh sách nguyên liệu");
  await list.fill("0g tôm, 100g bột gạo");
  await expect(editor.getByRole("button", { name: "Xác nhận và kiểm tra" })).toBeDisabled();
  await editor.getByRole("button", { name: "Tách thành từng dòng" }).click();
  await expect(editor.getByRole("alert")).toContainText("mục 1");
  await expect(editor.getByLabel("Tên nguyên liệu 1")).toBeEmpty();
  await list.fill("100 g bột gạo, 80 g tôm, 50 ml nước cốt dừa");
  await editor.getByRole("button", { name: "Tách thành từng dòng" }).click();
  await expect(editor.getByLabel("Tên nguyên liệu 2")).toHaveValue("tôm");
  await expect(editor.getByLabel("Lượng 1")).toHaveValue("100");
  await expect(editor.getByLabel("Đơn vị 3")).toHaveValue("ml");
  await editor.getByLabel("Lượng 2").fill("95");
  await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
  await expect(page.locator("#dish-result")).toHaveText("Bánh xèo miền Tây");
  await expect(page.getByText("95 g", { exact: true }).first()).toBeVisible();
});

for (const width of [320, 375, 1440]) {
  test(`tên nguyên liệu dài đọc được và Escape trả focus tại ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await page.goto("/");
    await submit(page, "Cá hồi áp chảo sốt chanh");
    const open = page.getByRole("button", { name: "Xem và bổ sung nguyên liệu" });
    await open.focus();
    await open.press("Enter");
    const editor = page.getByRole("dialog");
    const first = editor.getByLabel("Tên nguyên liệu 1");
    await expect(first).toHaveValue("Cá hồi");
    await expect(editor.getByLabel("Tên nguyên liệu 2")).toHaveValue("Chanh");
    await page.keyboard.press("Escape");
    await expect(editor).toBeHidden();
    await expect(open).toBeFocused();
    await open.press("Enter");
    await editor.getByText("Dán danh sách nguyên liệu").click();
    await editor.getByLabel("Danh sách nguyên liệu").fill("20 ml dầu ô liu nguyên chất");
    await editor.getByRole("button", { name: "Tách thành từng dòng" }).click();
    const last = editor.getByLabel("Tên nguyên liệu 3");
    await expect(last).toHaveValue("dầu ô liu nguyên chất");
    const layout = await last.evaluate(el => ({ available: el.clientWidth, content: el.scrollWidth }));
    expect(layout.content).toBeLessThanOrEqual(layout.available);
    expect(layout.available).toBeGreaterThan(180);
    expect(await editor.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 375) await evidence(page, "custom-375-editor");
    await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
    await expect(page.locator("#dish-result")).toBeFocused();
    const edit = page.getByRole("button", { name: "Sửa nguyên liệu" });
    await edit.focus();
    await edit.press("Enter");
    await expect(editor).toBeVisible();
    await editor.getByRole("button", { name: "Hủy" }).click();
    await expect(edit).toBeFocused();
  });
}

test("từ kết quả trên điện thoại có thể đi thẳng đến dinh dưỡng và danh sách mua", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  const navigation = page.getByRole("navigation", { name: "Đi đến nội dung phân tích" });
  await navigation.getByRole("link", { name: "Đi chợ" }).click();
  const basket = page.getByRole("complementary", { name: "Danh sách đi chợ" });
  await expect(basket.getByRole("button", { name: "Xem trước danh sách" })).toBeInViewport();
  await basket.getByRole("button", { name: "Xem trước danh sách" }).click();
  await expect(page.getByRole("dialog", { name: "Danh sách sẽ chia sẻ" })).toBeVisible();
  await page.keyboard.press("Escape");
  await navigation.getByRole("link", { name: "Dinh dưỡng & nhật ký" }).click();
  await expect(page.getByRole("heading", { name: "Dinh dưỡng ước tính cho một phần" })).toBeInViewport();
});
