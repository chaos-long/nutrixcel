import { test, expect, evidence } from "./browser";
import type { Page } from "@playwright/test";

const sampleDish = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  await expect(page.locator("#dish-result")).toContainText("Thịt kho tàu");
};

async function search(page: Page, text: string) {
  const box = page.getByRole("searchbox");
  await box.fill(text);
  await box.press("Enter");
}

test("món mẫu trên điện thoại có cảnh báo ở màn hình đầu, không gửi hồ sơ", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const posts: string[] = [];
  page.on("request", request => { if (request.method() === "POST") posts.push(request.url()); });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Mở menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Di động" })).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await evidence(page, "recipe-01-home");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  await expect(page.locator("#dish-result")).toBeFocused();
  const warning = page.getByRole("heading", { name: /Nguyên liệu bị chặn/ });
  await expect(warning).toBeInViewport({ ratio: 1 });
  const bounds = await warning.boundingBox();
  expect(bounds?.y).toBeLessThan(844);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const chip = await page.getByRole("button", { name: "Tắt Đái tháo đường" }).boundingBox();
  expect(Math.min(chip!.width, chip!.height)).toBeGreaterThanOrEqual(24);
  await evidence(page, "recipe-02-warning");
  expect(posts).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("nutrixcel")))).toEqual([]);
});


for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`U03 tên và mức cả hai cảnh báo mẫu hiện trọn ở ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const posts: string[] = [];
    page.on("request", request => { if (request.method() === "POST") posts.push(request.url()); });
    await sampleDish(page);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("#dish-result")).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);

    const group = page.getByRole("heading", { level: 3, name: /Nguyên liệu bị chặn/ });
    await expect(group).toContainText("(1)");
    await expect(group).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { level: 3, name: /Cần hạn chế.*\(1\)/ })).toBeAttached();
    await expect(page.getByText(/Chưa có cảnh báo.*\(6\)/)).toBeAttached();
    for (const [name, severity] of [
      ["Đường cát trắng (thắng nước màu & nêm)", "Bị chặn"],
      ["Nước mắm nguyên chất", "Cần hạn chế"],
    ]) {
      const heading = page.getByRole("heading", { level: 4, name, exact: true });
      const row = page.getByRole("article").filter({ has: heading });
      await expect.soft(heading, name).toBeInViewport({ ratio: 1 });
      await expect.soft(row.getByText(severity, { exact: true }), severity).toBeInViewport({ ratio: 1 });
    }
    await evidence(page, `U03-result-${width}`);
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => [localStorage, sessionStorage].flatMap(area =>
      Object.keys(area).filter(k => k.startsWith("nutrixcel"))
    ))).toEqual([]);
  });
}

test("U04 thay đổi tiêu chí và thành viên vẫn giữ đủ cảnh báo cùng nguồn", async ({ page }) => {
  await sampleDish(page);
  const sugar = page.getByRole("heading", { level: 4, name: "Đường cát trắng (thắng nước màu & nêm)" });
  const sugarSubstitute = page.getByRole("switch", { name: /Thay thế Đường cát trắng/ });
  await sugarSubstitute.focus();
  await page.keyboard.press("Space");
  await expect(sugarSubstitute).toBeChecked();
  await page.keyboard.press("Space");
  await expect(sugarSubstitute).not.toBeChecked();
  await page.getByRole("button", { name: "Tắt Đái tháo đường" }).click();
  await expect(sugar).toHaveCount(0);

  await page.getByRole("button", { name: "Chỉnh hồ sơ" }).click();
  const editor = page.getByRole("dialog", { name: "Hồ sơ gia đình" });
  await editor.getByRole("button", { name: /^Đái tháo đường/ }).click();
  await editor.getByRole("button", { name: "Xong" }).click();
  await expect(sugar).toBeVisible();
  await expect(page.getByText(/Bỏ hoàn toàn đường tinh luyện; nếu cần tạo màu kho/)).toBeVisible();
  const sources = page.getByText("Giải thích và nguồn tham khảo", { exact: true }).first();
  await sources.focus();
  await page.keyboard.press("Enter");
  const ada = page.getByRole("button", { name: "ADA 2025", exact: true }).first();
  await ada.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Mở tài liệu gốc" })).toHaveAttribute("href", /^https:\/\//);
  await page.keyboard.press("Escape");
  await expect(ada).toBeFocused();

  await page.getByRole("button", { name: "Chỉnh hồ sơ" }).click();
  await editor.getByRole("textbox", { name: "Tên thành viên" }).fill("Người ăn thử");
  await editor.getByRole("textbox", { name: "Tên thành viên" }).press("Enter");
  await editor.getByRole("tab", { name: /^Dị ứng/ }).click();
  await editor.getByRole("textbox", { name: "Dị ứng thực phẩm" }).fill("nước mắm");
  await editor.getByRole("textbox", { name: "Dị ứng thực phẩm" }).press("Enter");
  await editor.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { level: 3, name: /Nguyên liệu bị chặn.*\(2\)/ })).toBeVisible();
  await expect(page.getByText(/Dị ứng: nước mắm.*Người ăn thử/)).toBeVisible();
  await expect(page.getByText(/Cao huyết áp.*Hồ sơ mẫu/)).toBeVisible();
  await expect(page.getByText(/Đối chiếu nhãn gốc và thông tin dị ứng/).filter({ visible: true })).toBeVisible();
  await expect(page.getByText(/Giảm ít nhất 50–60% lượng gia vị mặn/).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: /Cần hạn chế.*\(1\)/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Chỉnh hồ sơ" }).click();
  await editor.getByRole("button", { name: "Cùng ăn với Người ăn thử" }).click();
  await editor.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { level: 3, name: /Nguyên liệu bị chặn.*\(1\)/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: /Cần hạn chế.*\(1\)/ })).toBeVisible();
  await expect(page.getByText(/Dị ứng: nước mắm.*Người ăn thử/)).toHaveCount(0);
});

test("U04 chưa chọn hồ sơ vẫn yêu cầu chọn tiêu chí trước khi kết luận", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
  await expect(page.locator("#dish-result")).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: /Chọn hồ sơ để kiểm tra/ })).toBeVisible();
  await expect(page.getByText(/Chưa phát hiện cảnh báo theo hồ sơ/)).toHaveCount(0);
});

test("mẫu gần đúng chờ xác nhận và không hiển thị món cũ khi nhập tay", async ({ page }) => {
  await sampleDish(page);
  await page.getByRole("button", { name: "Tìm món khác" }).click();
  await search(page, "Red Bull không đường");
  await expect(page.locator("#dish-result")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Dùng mẫu .*Red Bull/ })).toBeVisible();
  await expect(page.getByText("Nguyên liệu bị chặn", { exact: false })).toHaveCount(0);
  await search(page, "Món thử nghiệm cá nhân");
  await expect(page.getByRole("button", { name: /Dùng mẫu .*Red Bull/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Tự nhập nguyên liệu" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Tên nguyên liệu 1").fill("Gạo trắng");
  await editor.getByLabel("Lượng 1").fill("160");
  await editor.getByRole("button", { name: "Thêm nguyên liệu" }).click();
  await editor.getByLabel("Tên nguyên liệu 2").fill("Hạt thử nghiệm");
  await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
  await expect(page.locator("#dish-result")).toHaveText("Món thử nghiệm cá nhân");
  await page.getByText(/Nguồn số liệu ·/).click();
  await expect(page.getByRole("link", { name: /USDA FoodData Central/ })).toHaveAttribute("href", /169756/);
  await expect(page.getByText(/Hạt thử nghiệm · Ước tính theo nhóm/)).toBeVisible();
  await page.getByRole("button", { name: "Ghi một phần" }).click();
  await page.getByRole("link", { name: "Xem nhật ký" }).click();
  await expect(page.getByText("Món thử nghiệm cá nhân", { exact: true })).toBeVisible();
});

test("sản phẩm nguyên lon không bị giảm đường do bỏ giả định thành phần", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await search(page, "Red Bull");
  await expect(page.locator("#dish-result")).toContainText("Red Bull");
  await expect(page.getByRole("link", { name: "Soi nhãn thực tế" })).toBeVisible();
  await expect(page.getByRole("switch", { name: /Thay thế/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mô phỏng điều chỉnh" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ghi một phần" }).click();
  await page.getByRole("link", { name: "Xem nhật ký" }).click();
  await expect(page.getByText(/Đường 27g/)).toBeVisible();
  await expect(page.getByText(/Loại khỏi mô phỏng ·/)).toHaveCount(0);
});

test("danh sách mua được xem trước, hủy chia sẻ không sao chép, PNG khớp bản xem trước", async ({ page }) => {
  await page.addInitScript(() => {
    const log = { copied: "", shared: "", drawn: [] as string[] };
    Object.assign(window, { shoppingActions: log });
    Object.defineProperty(navigator, "share", { value: async ({ text }: { text: string }) => {
      log.shared = text;
      throw new DOMException("Cancelled", "AbortError");
    }});
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => { log.copied = text; } } });
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args: [number, number, number?]) {
      log.drawn.push(text);
      return draw.call(this, text, ...args);
    };
  });
  const actions = () => page.evaluate(() => Reflect.get(window, "shoppingActions") as {
    copied: string; shared: string; drawn: string[];
  });
  await sampleDish(page);
  await page.getByRole("checkbox", { name: /Đã có sẵn trứng vịt/ }).check();
  await page.getByRole("button", { name: "Xem trước danh sách" }).click();
  const dialog = page.getByRole("dialog");
  const preview = await dialog.locator('[tabindex="0"]').innerText();
  expect(preview).toContain("thịt ba chỉ heo");
  expect(preview).not.toMatch(/trứng vịt|đường cát|tiểu đường|huyết áp|dị ứng|hồ sơ|chặn|thay thế|mẫu|Thịt kho tàu/i);
  expect(await actions()).toEqual({ copied: "", shared: "", drawn: [] });
  await dialog.getByRole("button", { name: "Chia sẻ" }).click();
  expect(await actions()).toMatchObject({ copied: "", shared: preview });
  await dialog.getByRole("button", { name: "Sao chép" }).click();
  expect((await actions()).copied).toBe(preview);
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Tải PNG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("danh-sach-di-cho.png");
  expect(await file.failure()).toBeNull();
  expect((await actions()).drawn.sort()).toEqual(preview.split("\n").flatMap(line => line.split(" — ")).sort());
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("cập nhật mâm cơm và chuyển phiên bản trước khi ghi bữa", async ({ page }) => {
  await sampleDish(page);
  await page.getByRole("button", { name: "Gộp mâm cơm" }).click();
  await page.getByRole("button", { name: "Tất cả món ăn" }).click();
  await page.getByRole("button", { name: /Cá kho tộ/ }).click();
  await page.getByRole("button", { name: "Gộp mâm cơm" }).click();
  await page.getByRole("button", { name: "Cả mâm cơm (2)" }).click();
  await expect(page.getByRole("button", { name: /Bỏ Thịt kho/ })).toBeVisible();
  await page.getByRole("button", { name: /Bỏ Thịt kho/ }).click();
  await expect(page.getByRole("button", { name: "Cả mâm cơm (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Mô phỏng điều chỉnh" }).click();
  await page.getByRole("button", { name: "Ghi một phần" }).click();
  await page.getByRole("link", { name: "Xem nhật ký" }).click();
  await expect(page.getByText(/Loại khỏi mô phỏng ·/)).toBeVisible();
});

test("đánh giá nhãn bằng bàn phím cuộn tới kết quả trên điện thoại", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scanner");
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await page.getByLabel("Bảng thành phần").fill("Đường cát, nước, sữa tươi");
  const action = page.getByRole("button", { name: "Đánh giá nhãn" });
  await action.focus();
  await page.keyboard.press("Enter");
  const heading = page.locator("#scanner-result-heading");
  await expect(heading).toBeFocused();
  await expect(page.getByText("Khuyên KHÔNG MUA", { exact: true })).toBeInViewport({ ratio: 1 });
});

test("API trên loopback nhận đúng origin và từ chối hồ sơ, dữ liệu thừa, gửi sai nguồn", async ({ page, request, baseURL }) => {
  const res = await page.goto("/");
  expect(res?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(res?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  const dish = { dishName: "Thịt kho tàu", servings: 2 };
  const response = await page.evaluate(async data => {
    const http = await fetch("/api/analyze-dish", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
    });
    return { status: http.status, json: await http.json(), cache: http.headers.get("cache-control") };
  }, dish);
  expect(response.status).toBe(200);
  expect(response.cache).toContain("no-store");
  expect(Object.keys(response.json).sort()).toEqual(["decomposition", "providerLabel", "sourceMode"]);
  const headers = { origin: new URL(baseURL!).origin };
  expect((await request.post("/api/analyze-dish", { headers, data: { ...dish, medications: ["statin"] } })).status()).toBe(400);
  expect((await request.post("/api/analyze-dish", { headers, data: { ...dish, consent: true } })).status()).toBe(422);
  expect((await request.post("/api/analyze-dish", { headers: { origin: "https://example.invalid" }, data: dish })).status()).toBe(403);
  expect((await request.post("/api/scan-label", { headers, data: { mode: "barcode", barcode: "12345678" } })).status()).toBe(400);
  const ocr = await request.post("/api/scan-label", { headers, data: { mode: "image", imageDataUrl: "data:image/png;base64,AA==", consent: true } });
  expect(ocr.status()).toBe(422);
  expect(ocr.headers()["cache-control"]).toContain("no-store");
});

test("đổi nguyên liệu không kế thừa dấu đã có của món khác", async ({ page }) => {
  await sampleDish(page);
  const otherItem = page.getByRole("checkbox", { name: /Đã có sẵn tỏi tươi/ });
  await otherItem.check();
  await page.getByRole("checkbox", { name: /Đã có sẵn trứng vịt/ }).check();
  await page.getByRole("button", { name: "Sửa nguyên liệu" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Tên nguyên liệu 2", { exact: true }).fill("Gạo trắng");
  await editor.getByLabel("Lượng 2", { exact: true }).fill("160");
  await editor.getByLabel("Đơn vị 2", { exact: true }).fill("g");
  await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
  await expect(page.getByRole("checkbox", { name: "Đã có sẵn Gạo trắng" })).not.toBeChecked();
  await expect(otherItem).toBeChecked();
  await page.getByRole("button", { name: "Xem trước danh sách" }).click();
  const preview = page.getByRole("dialog").locator('[tabindex="0"]');
  await expect(preview).toContainText("Gạo trắng — 160 g");
  await expect(preview).not.toContainText(/trứng vịt|tỏi tươi/);
});
