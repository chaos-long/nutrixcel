import { expect, test } from "@playwright/test";
import sharp from "sharp";

const EAN13_PARITY: Record<string, string> = {
  "0": "LLLLLL",
  "1": "LLGLGG",
  "2": "LLGGLG",
  "3": "LLGGGL",
  "4": "LGLLGG",
  "5": "LGGLLG",
  "6": "LGGGLL",
  "7": "LGLGLG",
  "8": "LGLGGL",
  "9": "LGGLGL",
};

const L_CODES = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];

const G_CODES = [
  "0100111",
  "0110011",
  "0011011",
  "0100001",
  "0011101",
  "0111001",
  "0000101",
  "0010001",
  "0001001",
  "0010111",
];

const R_CODES = [
  "1110010",
  "1100110",
  "1101100",
  "1000010",
  "1011100",
  "1001110",
  "1010000",
  "1000100",
  "1001000",
  "1110100",
];

function encodeEan13Modules(code: string): string {
  const parity = EAN13_PARITY[code[0]];
  let bits = "0".repeat(11) + "101";
  for (let i = 1; i <= 6; i++) {
    const digit = Number(code[i]);
    bits += parity[i - 1] === "L" ? L_CODES[digit] : G_CODES[digit];
  }
  bits += "01010";
  for (let i = 7; i <= 12; i++) {
    bits += R_CODES[Number(code[i])];
  }
  bits += "101" + "0".repeat(11);
  return bits;
}

function encodeEan8Modules(code: string): string {
  let bits = "0".repeat(11) + "101";
  for (let i = 0; i < 4; i++) {
    bits += L_CODES[Number(code[i])];
  }
  bits += "01010";
  for (let i = 4; i < 8; i++) {
    bits += R_CODES[Number(code[i])];
  }
  bits += "101" + "0".repeat(11);
  return bits;
}

async function renderBarcodeModulesPng(
  modules: string,
  rotateDeg = 0
): Promise<Buffer> {
  const scale = 4;
  const width = modules.length * scale;
  const topMargin = 24;
  const barHeight = 120;
  const height = barHeight + topMargin * 2;
  const raw = Buffer.alloc(width * height * 3, 255);

  for (let m = 0; m < modules.length; m++) {
    if (modules[m] !== "1") continue;
    for (let y = topMargin; y < topMargin + barHeight; y++) {
      for (let dx = 0; dx < scale; dx++) {
        const x = m * scale + dx;
        const offset = (y * width + x) * 3;
        raw[offset] = 0;
        raw[offset + 1] = 0;
        raw[offset + 2] = 0;
      }
    }
  }

  let pipeline = sharp(raw, { raw: { width, height, channels: 3 } });
  if (rotateDeg !== 0) {
    pipeline = pipeline.rotate(rotateDeg);
  }
  return pipeline.png().toBuffer();
}

async function generateEan13Png(code: string, rotateDeg = 0): Promise<Buffer> {
  return renderBarcodeModulesPng(encodeEan13Modules(code), rotateDeg);
}

async function generateEan8Png(code: string): Promise<Buffer> {
  return renderBarcodeModulesPng(encodeEan8Modules(code));
}

const VALID_EAN13 = "8934563138165";
const SECOND_EAN13 = "4006381333931";
const VALID_EAN8 = "96385074";

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).origin !== origin) return route.abort();
    return route.fallback();
  });
});

test("giải mã ảnh EAN-13 cục bộ, yêu cầu đồng ý và chỉ gửi mã số không kèm ảnh", async ({
  page,
}) => {
  const barcodePng = await generateEan13Png(VALID_EAN13);
  const labelRequests: unknown[] = [];

  await page.route("**/api/analyze-dish", async (route) => {
    await route.fulfill({
      json: { configuredProvider: "demo", hasServerKey: false, defaultModel: "" },
    });
  });

  await page.route("**/api/scan-label", async (route) => {
    const body = route.request().postDataJSON();
    labelRequests.push(body);
    await route.fulfill({
      json: {
        productName: "Sản phẩm thử mã vạch",
        ingredientsText: "Nước, đường, muối",
        nutritionPer100g: { sodiumMg: 120, sugarG: 8 },
      },
    });
  });

  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Mã vạch" }).click();

  const photoInput = page.getByLabel("Chụp hoặc chọn ảnh mã vạch");
  await expect(photoInput).toHaveAttribute("capture", "environment");
  await photoInput.setInputFiles({
    name: "ean13-fixture.png",
    mimeType: "image/png",
    buffer: barcodePng,
  });

  await expect(page.getByAltText("Ảnh mã vạch đã chọn để xem trước")).toBeVisible();
  await expect(page.getByText(/Đã đọc mã \(EAN-13\)/)).toBeVisible();
  await expect(page.getByText(VALID_EAN13).first()).toBeVisible();
  expect(labelRequests).toEqual([]);

  const previewBtn = page.getByRole("button", { name: "Xem trước tra mã đã đọc" });
  const dialog = page.getByRole("dialog", { name: "Xác nhận gửi mã vạch" });

  await previewBtn.click();
  await expect(dialog).toContainText(VALID_EAN13);
  await expect(dialog).toContainText("Open Food Facts");
  expect(labelRequests).toEqual([]);

  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(labelRequests).toEqual([]);

  await previewBtn.click();
  await dialog.getByRole("button", { name: "Đồng ý và gửi mã vạch" }).click();

  await expect(page.getByLabel("Bảng thành phần")).toHaveValue("Nước, đường, muối");
  expect(labelRequests).toEqual([
    { mode: "barcode", barcode: VALID_EAN13, consent: true },
  ]);
});

test("ảnh không có mã vạch báo lỗi rõ ràng và dọn trạng thái khi bỏ ảnh hoặc đổi thẻ", async ({
  page,
}) => {
  const blankPng = await sharp({
    create: { width: 120, height: 120, channels: 3, background: "#ffffff" },
  })
    .png()
    .toBuffer();
  const barcodePng = await generateEan13Png(VALID_EAN13);
  const labelRequests: unknown[] = [];

  await page.route("**/api/analyze-dish", async (route) => {
    await route.fulfill({
      json: { configuredProvider: "demo", hasServerKey: false, defaultModel: "" },
    });
  });
  await page.route("**/api/scan-label", async (route) => {
    labelRequests.push(route.request().postDataJSON());
    await route.fulfill({ status: 500, json: {} });
  });

  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Mã vạch" }).click();

  const photoInput = page.getByLabel("Chụp hoặc chọn ảnh mã vạch");
  await photoInput.setInputFiles({
    name: "blank.png",
    mimeType: "image/png",
    buffer: blankPng,
  });

  await expect(
    page.getByRole("main").getByRole("alert")
  ).toContainText("Không đọc được mã vạch");
  await expect(page.getByRole("button", { name: "Xem trước tra mã đã đọc" })).toHaveCount(0);

  await page.getByRole("button", { name: "Bỏ ảnh mã vạch" }).click();
  await expect(page.getByAltText("Ảnh mã vạch đã chọn để xem trước")).toHaveCount(0);

  await photoInput.setInputFiles({
    name: "ean13-fixture.png",
    mimeType: "image/png",
    buffer: barcodePng,
  });
  await expect(page.getByText(/Đã đọc mã \(EAN-13\)/)).toBeVisible();

  await page.getByRole("tab", { name: "Nhãn & Mẫu" }).click();
  await page.getByRole("tab", { name: "Mã vạch" }).click();
  await expect(page.getByAltText("Ảnh mã vạch đã chọn để xem trước")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xem trước tra mã đã đọc" })).toHaveCount(0);
  expect(labelRequests).toEqual([]);
});

test("giải mã ảnh xoay 90 độ, mã EAN-8 và thay thế lựa chọn cũ không gửi ảnh lên máy chủ", async ({
  page,
}) => {
  const rotatedEan13Png = await generateEan13Png(VALID_EAN13, 90);
  const ean8Png = await generateEan8Png(VALID_EAN8);
  const secondEan13Png = await generateEan13Png(SECOND_EAN13);
  const labelRequests: unknown[] = [];

  await page.route("**/api/analyze-dish", async (route) => {
    await route.fulfill({
      json: { configuredProvider: "demo", hasServerKey: false, defaultModel: "" },
    });
  });
  await page.route("**/api/scan-label", async (route) => {
    labelRequests.push(route.request().postDataJSON());
    await route.fulfill({ status: 500, json: {} });
  });

  await page.goto("/scanner");
  await page.getByRole("tab", { name: "Mã vạch" }).click();
  const photoInput = page.getByLabel("Chụp hoặc chọn ảnh mã vạch");

  // 1. 90-degree rotated EAN-13 photo decodes locally with zero uploads
  await photoInput.setInputFiles({
    name: "rotated-ean13.png",
    mimeType: "image/png",
    buffer: rotatedEan13Png,
  });
  await expect(page.getByText(/Đã đọc mã \(EAN-13\)/)).toBeVisible();
  await expect(page.getByText(VALID_EAN13).first()).toBeVisible();
  expect(labelRequests).toEqual([]);

  // 2. Non-EAN13 (EAN-8) photo decodes locally
  await photoInput.setInputFiles({
    name: "ean8-fixture.png",
    mimeType: "image/png",
    buffer: ean8Png,
  });
  await expect(page.getByText(/Đã đọc mã \(EAN-8\)/)).toBeVisible();
  await expect(page.getByText(VALID_EAN8).first()).toBeVisible();
  expect(labelRequests).toEqual([]);

  // 3. Stale selection: rapidly replacing selection settles on the latest barcode only
  await photoInput.setInputFiles({
    name: "first-ean13.png",
    mimeType: "image/png",
    buffer: rotatedEan13Png,
  });
  await photoInput.setInputFiles({
    name: "second-ean13.png",
    mimeType: "image/png",
    buffer: secondEan13Png,
  });
  await expect(page.getByText(/Đã đọc mã \(EAN-13\)/)).toBeVisible();
  await expect(page.getByText(SECOND_EAN13).first()).toBeVisible();
  await expect(page.getByLabel("Mã vạch (8–14 chữ số)")).toHaveValue(SECOND_EAN13);
  expect(labelRequests).toEqual([]);
});
