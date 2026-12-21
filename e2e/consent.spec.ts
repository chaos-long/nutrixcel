import { expect, test, type Page } from "@playwright/test";

const status = {
  configuredProvider: "gemini",
  hasServerKey: true,
  defaultModel: "mô-hình-giả",
};

const fakeLabel = {
  productName: "Sữa thử nghiệm",
  ingredientsText: "Sữa không đường",
  nutritionPer100g: { sodiumMg: 36, sugarG: 0 },
};

// A valid, synthetic one-pixel PNG. No photo or personal data is used.
const imageBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=";
const imageUrl = "data:image/png;base64," + imageBase64;

async function seedProfile(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("nutrixcel_v4_profile", JSON.stringify({
      rememberOnDevice: true,
      profile: {
        fullName: "Người dùng giả",
        members: [{
          id: "self",
          name: "Thành viên giả",
          conditions: ["diabetes"],
          medications: ["metformin"],
          allergies: ["sữa", "đường"],
        }],
        activeMemberIds: ["self"],
        biometrics: { age: 42, weightKg: 60, heightCm: 165 },
      },
    }));
  });
}

function fakeDish(dishName: string, servings: number, ingredientName: string) {
  return {
    sourceMode: "live_ai",
    providerLabel: "AI giả lập",
    decomposition: {
      dishName,
      servings,
      itemType: "cooked_dish",
      summary: "Mô tả công thức giả",
      ingredients: [{
        id: "ingredient-1",
        name: ingredientName,
        amount: 100,
        unit: "g",
        displayQuantity: "100 g",
        category: "dairy",
        role: "Thành phần chính",
        purchaseQuery: ingredientName,
        riskTags: ["full_fat_dairy"],
      }],
      steps: [{
        stepNumber: 1,
        title: "Bước nấu giả",
        instruction: "Trộn thành phần minh họa.",
        relatedIngredientIds: ["ingredient-1"],
      }],
    },
  };
}

async function mockApis(page: Page) {
  const dishRequests: unknown[] = [];
  const labelRequests: unknown[] = [];
  await page.route("**/api/analyze-dish", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: status });
      return;
    }
    expect(route.request().headers()["x-nutrixcel-provider"]).toBe("gemini");
    const body = route.request().postDataJSON();
    dishRequests.push(body);
    await route.fulfill({
      json: fakeDish(body.dishName, body.servings, body.dishName === "Món thử nghiệm thứ hai" ? "Kem sữa giả" : "Sữa nguyên kem"),
    });
  });
  await page.route("**/api/scan-label", async route => {
    const data = route.request().postDataJSON();
    expect(route.request().headers()["x-nutrixcel-provider"]).toBe(data.mode === "image" ? "gemini" : undefined);
    labelRequests.push(data);
    await route.fulfill({ json: fakeLabel });
  });
  return { dishRequests, labelRequests };
}

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  // Prevent any test from making a real request beyond the demo origin.
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin !== origin) return route.abort();
    return route.fallback();
  });
});

test("nhãn trống và thiếu tiêu chí không kết luận an toàn", async ({ page }) => {
  const { labelRequests } = await mockApis(page);
  await page.goto("/scanner");
  const result = page.getByRole("region", { name: "Kết quả đánh giá" });
  const ingredients = page.getByLabel("Bảng thành phần");
  await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
  await expect(result.getByText("Chưa đủ dữ liệu", { exact: true })).toBeVisible();
  await expect(result.getByText("Chưa có danh sách thành phần.")).toBeVisible();
  await expect(result.getByText(/Thiếu dữ liệu dinh dưỡng trên 100g/)).toBeVisible();

  await ingredients.fill("Bột ngô, nước");
  await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
  await expect(result.getByText("Chưa đủ dữ liệu", { exact: true })).toBeVisible();
  await expect(result.getByText(/Chưa chọn tiêu chí sức khỏe/)).toBeVisible();
  await expect(result.getByText("Chưa thấy cảnh báo", { exact: true })).toHaveCount(0);
  expect(labelRequests).toEqual([]);
});

test("Sữa không đường vẫn cảnh báo dị ứng sữa và xóa dữ liệu nhãn", async ({ page }) => {
  await seedProfile(page);
  const { labelRequests } = await mockApis(page);
  await page.goto("/scanner");
  await expect(page.getByRole("button", { name: "Xóa dị ứng sữa" })).toBeVisible();
  const result = page.getByRole("region", { name: "Kết quả đánh giá" });
  const product = page.getByLabel("Tên sản phẩm (không bắt buộc)");
  const ingredients = page.getByLabel("Bảng thành phần");
  await product.fill("Thử nhãn sữa");
  await ingredients.fill("Sữa không đường");
  await page.getByLabel("Đường (g)", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
  await expect(result.getByText("Khuyên KHÔNG MUA")).toBeVisible();
  await expect(result.getByRole("article").filter({ hasText: "Dị ứng: sữa" })).toBeVisible();
  await expect(result.getByRole("article").filter({ hasText: "Dị ứng: đường" })).toHaveCount(0);
  await expect(result.getByText(/Thiếu dữ liệu dinh dưỡng trên 100g/)).toBeVisible();

  await page.getByRole("button", { name: "Xóa dữ liệu nhãn" }).click();
  await expect(product).toBeEmpty();
  await expect(ingredients).toBeEmpty();
  await expect(page.getByLabel("Đường (g)", { exact: true })).toBeEmpty();
  await expect(result.getByText("Chưa đánh giá nhãn")).toBeVisible();
  await expect(result.getByText("Thử nhãn sữa", { exact: true })).toHaveCount(0);
  await expect(result.getByRole("article")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xóa dị ứng sữa" })).toBeVisible();
  expect(labelRequests).toEqual([]);
});

test("OCR chỉ gửi ảnh đã xem trước sau khi xác nhận từng lần", async ({ page }) => {
  await seedProfile(page);
  const { labelRequests } = await mockApis(page);
  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Ảnh nhãn" }).click();
  const input = page.getByLabel("Chọn ảnh mặt sau bao bì");
  await expect(input).toBeEnabled();
  const upload = () => input.setInputFiles({
    name: "nhan-gia.png",
    mimeType: "image/png",
    buffer: Buffer.from(imageBase64, "base64"),
  });
  const preview = page.getByRole("button", { name: "Xem trước gửi ảnh" });
  const dialog = page.getByRole("dialog", { name: "Xác nhận gửi ảnh nhãn" });
  await upload();
  await expect(page.getByAltText("Ảnh nhãn đã chọn để xem trước")).toHaveAttribute("src", imageUrl);
  expect(labelRequests).toEqual([]);
  await preview.click();
  await expect(dialog.getByAltText("Ảnh nhãn sẽ được gửi")).toHaveAttribute("src", imageUrl);
  await expect(dialog).toContainText("Google Gemini");
  expect(labelRequests).toEqual([]);
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(labelRequests).toEqual([]);

  await preview.click();
  await dialog.getByRole("button", { name: "Đồng ý và gửi ảnh" }).click();
  await expect(page.getByLabel("Bảng thành phần")).toHaveValue(fakeLabel.ingredientsText);
  await expect(page.getByText("Chưa đánh giá nhãn")).toBeVisible();
  expect(labelRequests).toEqual([{ mode: "image", imageDataUrl: imageUrl, consent: true }]);

  await page.getByRole("tab", { name: "Ảnh nhãn" }).click();
  await upload();
  await preview.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(labelRequests).toHaveLength(1);
});

test("mã vạch chỉ gửi mã đã xem trước và yêu cầu đồng ý lại", async ({ page }) => {
  await seedProfile(page);
  const { labelRequests } = await mockApis(page);
  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Mã vạch" }).click();
  const input = page.getByLabel("Mã vạch (8–14 chữ số)");
  const preview = page.getByRole("button", { name: "Xem trước tra mã vạch" });
  const dialog = page.getByRole("dialog", { name: "Xác nhận gửi mã vạch" });
  await input.fill("12345678");
  await preview.click();
  await expect(dialog).toContainText("12345678");
  await expect(dialog).toContainText("Open Food Facts");
  expect(labelRequests).toEqual([]);
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(labelRequests).toEqual([]);

  await preview.click();
  await dialog.getByRole("button", { name: "Đồng ý và gửi mã vạch" }).click();
  await expect(page.getByLabel("Bảng thành phần")).toHaveValue(fakeLabel.ingredientsText);
  await expect(page.getByText("Chưa đánh giá nhãn")).toBeVisible();
  expect(labelRequests).toEqual([{ mode: "barcode", barcode: "12345678", consent: true }]);

  await page.getByRole("tab", { name: "Mã vạch" }).click();
  await input.fill("98765432");
  await preview.click();
  await expect(dialog).toContainText("98765432");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(labelRequests).toHaveLength(1);
});

test("AI chỉ chuyển dữ liệu đã xác nhận, cho sửa nguyên liệu và bỏ kết quả cũ", async ({ page }) => {
  await seedProfile(page);
  const { dishRequests } = await mockApis(page);
  await page.goto("/");
  await expect(page.getByText("Dị ứng: sữa", { exact: true })).toBeVisible();
  const search = async (name: string) => {
    await page.getByRole("searchbox", { name: "Tên món ăn muốn nấu" }).fill(name);
    await page.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await page.getByRole("button", { name: "Tách bằng AI" }).click();
  };
  const dialog = page.getByRole("dialog", { name: "Xác nhận gửi tới AI" });
  const editor = page.getByRole("dialog", { name: "Kiểm tra nguyên liệu" });
  const notes = dialog.getByLabel("Ghi chú công thức (tùy chọn)");
  const firstDish = "Món thử nghiệm thứ nhất";
  const secondDish = "Món thử nghiệm thứ hai";
  await search(firstDish);
  await expect(dialog).toContainText(firstDish + " · 2 phần");
  await notes.fill("Ghi chú bị hủy");
  expect(dishRequests).toEqual([]);
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(dishRequests).toEqual([]);

  await page.getByRole("button", { name: "Tách bằng AI" }).click();
  await expect(notes).toBeEmpty();
  await notes.fill("Bớt dầu");
  await dialog.getByRole("button", { name: "Đồng ý và gửi món" }).click();
  await expect(editor.getByLabel("Tên nguyên liệu 1")).toHaveValue("Sữa nguyên kem");
  expect(dishRequests).toEqual([{ dishName: firstDish, servings: 2, extraNotes: "Bớt dầu", consent: true }]);
  await expect(page.locator("#dish-result")).toHaveCount(0);
  await editor.getByLabel("Tên nguyên liệu 1").fill("Đậu phụ");
  await editor.getByRole("button", { name: "Xác nhận và kiểm tra" }).click();
  await expect(page.getByRole("heading", { name: firstDish, exact: true })).toBeVisible();
  await expect(page.getByText("Đã chỉnh sửa trên thiết bị", { exact: true })).toBeVisible();
  await expect(page.getByText("Đậu phụ", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Sữa nguyên kem", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Cách nấu và điều chỉnh", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Tìm món khác" }).click();
  await search(secondDish);
  await expect(notes).toBeEmpty();
  await dialog.getByRole("button", { name: "Đồng ý và gửi món" }).click();
  await expect(editor.getByLabel("Tên nguyên liệu 1")).toHaveValue("Kem sữa giả");
  expect(dishRequests).toEqual([
    { dishName: firstDish, servings: 2, extraNotes: "Bớt dầu", consent: true },
    { dishName: secondDish, servings: 2, consent: true },
  ]);
  await editor.getByRole("button", { name: "Hủy" }).click();
  await expect(editor).toBeHidden();
  await expect(page.locator("#dish-result")).toHaveCount(0);
  await expect(page.getByText("Đậu phụ", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Kem sữa giả", { exact: true })).toHaveCount(0);
});

test("thử lại trạng thái OCR chỉ kiểm tra khả dụng và chưa gửi ảnh", async ({ page }) => {
  const requests: string[] = [];
  await page.route("**/api/**", async route => {
    const request = route.request();
    requests.push(request.method() + " " + new URL(request.url()).pathname);
    if (requests.length === 1) await route.fulfill({ status: 503, json: {} });
    else await route.fulfill({ json: status });
  });
  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Ảnh nhãn" }).click();
  await expect(page.getByText(/Không kiểm tra được trạng thái AI/)).toBeVisible();
  const upload = page.getByLabel("Chọn ảnh mặt sau bao bì");
  await expect(upload).toBeDisabled();
  await page.getByRole("button", { name: "Thử lại kiểm tra AI" }).click();
  await expect(upload).toBeEnabled();
  await expect(page.getByRole("button", { name: "Xem trước gửi ảnh" })).toBeDisabled();
  expect(requests).toEqual(["GET /api/analyze-dish", "GET /api/analyze-dish"]);
});

test("U06: dị ứng '/' đã lưu không gây mâu thuẫn ở soi nhãn và ô nhập báo lỗi hợp lệ", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("u06-seeded")) {
      localStorage.setItem("nutrixcel_v4_profile", JSON.stringify({
        rememberOnDevice: true,
        profile: {
          fullName: "Người dùng thử U06",
          members: [{
            id: "self",
            name: "Thành viên thử",
            conditions: [],
            medications: [],
            allergies: ["/"],
          }],
          activeMemberIds: ["self"],
        },
      }));
      sessionStorage.setItem("u06-seeded", "yes");
    }
  });
  const { labelRequests } = await mockApis(page);
  await page.goto("/scanner");

  const criteriaRegion = page.getByRole("region", { name: "Hồ sơ sức khỏe" });
  const result = page.getByRole("region", { name: "Kết quả đánh giá" });
  await expect(criteriaRegion.getByRole("button", { name: "Xóa dị ứng /" })).toBeVisible();
  await expect(criteriaRegion.getByText("Chưa chọn tiêu chí sức khỏe.")).toBeVisible();
  await expect(criteriaRegion.getByText(/Áp dụng các tiêu chí sức khỏe đang bật/)).toHaveCount(0);

  await page.getByLabel("Bảng thành phần").fill("Sữa, yến mạch");
  await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
  await expect(result.getByText("Chưa đủ dữ liệu", { exact: true })).toBeVisible();
  await expect(result.getByText(/Chưa chọn tiêu chí sức khỏe/)).toBeVisible();
  await expect(result.getByText("Chưa thấy cảnh báo", { exact: true })).toHaveCount(0);

  await page.getByRole("navigation", { name: "Chính" })
    .getByRole("link", { name: "Hồ sơ & BMI" }).click();
  const allergyInput = page.getByLabel("Dị ứng thực phẩm", { exact: true });
  await expect(allergyInput).toBeVisible();
  await expect(page.getByRole("button", { name: "Xóa dị ứng /" })).toBeVisible();

  await allergyInput.fill("...");
  await allergyInput.press("Enter");
  await expect(allergyInput).toHaveAttribute("aria-invalid", "true");
  await expect(allergyInput).toHaveAttribute("aria-describedby", "custom-allergy-error");
  const allergyError = page.locator("#custom-allergy-error");
  await expect(allergyError).toHaveRole("alert");
  await expect(allergyError).toContainText("2 chữ cái");
  await expect(page.getByRole("button", { name: "Xóa dị ứng ..." })).toHaveCount(0);

  await allergyInput.fill("sữa");
  await allergyInput.press("Enter");
  await expect(allergyInput).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByRole("button", { name: "Xóa dị ứng sữa" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Xóa dị ứng /" })).toBeVisible();

  await page.getByRole("navigation", { name: "Chính" })
    .getByRole("link", { name: "Soi nhãn" }).click();
  await expect(criteriaRegion.getByText(/Áp dụng các tiêu chí sức khỏe đang bật/)).toBeVisible();
  await page.getByLabel("Bảng thành phần").fill("Sữa, yến mạch");
  await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
  await expect(result.getByText("Khuyên KHÔNG MUA")).toBeVisible();
  await expect(result.getByRole("article").filter({ hasText: "Dị ứng: sữa" })).toBeVisible();
  await expect(result.getByRole("article").filter({ hasText: "Dị ứng: /" })).toHaveCount(0);
  expect(labelRequests).toEqual([]);
});
