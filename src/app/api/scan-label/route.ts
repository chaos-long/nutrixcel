import { NextRequest } from "next/server";
import sharp from "sharp";
import { z } from "zod";
import { getServerAiStatus, type AiProviderId } from "@/lib/ai/providers";
import type { LabelNutritionPer100g } from "@/lib/medical/label-scanner";
import { ApiError, apiFailure, apiResponse, assertRequestHeaders, assertExpectedProvider, boundedJson, createRateLimiter, upstreamJson } from "@/lib/server/api";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_PIXELS = 12_000_000;
const MAX_BODY_BYTES = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 2048;
const requests = createRateLimiter(20, 60000, 2);

const nutrient = (max: number) => z.number().finite().min(0).max(max).nullish().transform(v => v ?? undefined);
const NutritionSchema = z.object({
  caloriesKcal: nutrient(1000),
  sodiumMg: nutrient(100_000),
  sugarG: nutrient(100),
  saturatedFatG: nutrient(100),
});
const LabelSchema = z.object({
  productName: z.string().trim().max(500).optional().default(""),
  ingredientsText: z.string().max(16000),
  nutritionPer100g: NutritionSchema.nullish().transform(v => v ?? undefined),
});
const ProductSchema = z.object({
  status: z.number(),
  product: z.object({
    product_name: z.string().max(500).optional(),
    product_name_vi: z.string().max(500).optional(),
    brands: z.string().max(500).optional(),
    ingredients_text: z.string().max(16000).optional(),
    ingredients_text_vi: z.string().max(16000).optional(),
    nutriments: z.object({
      "energy-kcal_100g": nutrient(1000),
      "sodium_100g": nutrient(100),
      "salt_100g": nutrient(100),
      "sugars_100g": nutrient(100),
      "saturated-fat_100g": nutrient(100),
    }).optional(),
  }).optional(),
});

async function sanitizeImage(dataUrl: string): Promise<string> {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new ApiError(400, "Chỉ hỗ trợ ảnh PNG, JPEG hoặc WebP hợp lệ.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX_IMAGE_BYTES) throw new ApiError(413, "Ảnh vượt quá 4 MiB.");
  if (bytes.toString("base64") !== match[2]) throw new ApiError(400, "Ảnh base64 không hợp lệ.");

  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "warning" });
    const metadata = await image.metadata();
    if (metadata.format !== match[1] || !metadata.width || !metadata.height ||
        metadata.width * metadata.height > MAX_PIXELS || (metadata.pages ?? 1) !== 1) {
      throw new Error("Invalid image.");
    }
    const sanitized = await image.rotate().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }).jpeg({ quality: 85 }).toBuffer();
    if (sanitized.length > MAX_IMAGE_BYTES) throw new Error("Invalid size.");
    return `data:image/jpeg;base64,${sanitized.toString("base64")}`;
  } catch {
    throw new ApiError(400, "Ảnh không hợp lệ hoặc kích thước ảnh quá lớn.");
  }
}

const ScanLabelRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("barcode"),
    consent: z.literal(true),
    barcode: z.string().trim().regex(/^\d{8,14}$/, "Mã vạch phải gồm 8–14 chữ số."),
  }).strict(),
  z.object({
    mode: z.literal("image"),
    consent: z.literal(true),
    imageDataUrl: z
      .string()
      .startsWith("data:image/", "Vui lòng tải lên tệp ảnh hợp lệ.").max(MAX_BODY_BYTES),
  }).strict(),
]);

async function lookupOpenFoodFacts(barcode: string, signal: AbortSignal) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    barcode
  )}.json?fields=product_name,product_name_vi,brands,ingredients_text,ingredients_text_vi,nutriments`;

  const res = await fetch(url, {
    redirect: "error",
    headers: {
      "User-Agent": "NutriXcel/2.0 (https://github.com/chaos-long/nutrixcel)",
    },
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });

  if (res.status === 404) {
    void res.body?.cancel().catch(() => undefined);
    return null;
  }
  const data = ProductSchema.parse(await upstreamJson(res));

  if (data.status !== 1 || !data.product) {
    return null;
  }

  const p = data.product;
  const nut = p.nutriments;
  const nutritionPer100g: LabelNutritionPer100g = {
    caloriesKcal:
      typeof nut?.["energy-kcal_100g"] === "number"
        ? Math.round(nut?.["energy-kcal_100g"])
        : undefined,
    sodiumMg:
      typeof nut?.["sodium_100g"] === "number"
        ? Math.round(nut?.["sodium_100g"] * 1000)
        : typeof nut?.["salt_100g"] === "number"
          ? Math.round(nut?.["salt_100g"] * 400)
          : undefined,
    sugarG:
      typeof nut?.["sugars_100g"] === "number"
        ? Math.round(nut?.["sugars_100g"] * 10) / 10
        : undefined,
    saturatedFatG:
      typeof nut?.["saturated-fat_100g"] === "number"
        ? Math.round(nut?.["saturated-fat_100g"] * 10) / 10
        : undefined,
  };

  return {
    productName:
      p.product_name_vi ||
      p.product_name ||
      `Sản phẩm mã ${barcode}`,
    brand: p.brands || "",
    ingredientsText: p.ingredients_text_vi || p.ingredients_text || "",
    nutritionPer100g,
  };
}

async function extractLabelFromImage(params: {
  imageDataUrl: string;
  provider: AiProviderId;
  apiKey: string;
  model: string;
  signal: AbortSignal;
}) {
  const prompt = `Đọc ảnh nhãn thành phần thực phẩm này và trả về DUY NHẤT một JSON hợp lệ theo mẫu:
{
  "productName": "Tên sản phẩm nếu thấy trên bao bì (hoặc Sản phẩm chụp nhãn)",
  "ingredientsText": "Toàn bộ danh sách thành phần và mã phụ gia E-number / INS phân cách bằng dấu phẩy, giữ nguyên chính xác ký hiệu INS/E",
  "nutritionPer100g": {
    "caloriesKcal": null,
    "sodiumMg": null,
    "sugarG": null,
    "saturatedFatG": null
  }
}`;

  const match = params.imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Định dạng ảnh base64 không hợp lệ.");
  }
  const mimeType = match[1];
  const base64Data = match[2];

  let rawText = "";

  if (params.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      params.model
    )}:generateContent`;
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", "x-goog-api-key": params.apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.any([params.signal, AbortSignal.timeout(30000)]),
    });
    const data = (await upstreamJson(res)) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    rawText =
      parts.find((p) => !p.thought && typeof p.text === "string")?.text ??
      parts.find((p) => typeof p.text === "string")?.text ??
      "";
  } else {
    const endpoint =
      params.provider === "openrouter"
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
    const res = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: params.imageDataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.any([params.signal, AbortSignal.timeout(30000)]),
    });
    const data = (await upstreamJson(res)) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawText = data.choices?.[0]?.message?.content || "";
  }

  const first = rawText.indexOf("{");
  const last = rawText.lastIndexOf("}");
  const parsed = LabelSchema.parse(JSON.parse(
    first !== -1 && last > first ? rawText.slice(first, last + 1) : rawText
  ));

  return {
    productName: parsed.productName || "Sản phẩm chụp nhãn",
    ingredientsText: parsed.ingredientsText || "",
    nutritionPer100g: parsed.nutritionPer100g || {},
  };
}

export async function POST(request: NextRequest) {
  let release: (() => void) | undefined;
  try {
    assertRequestHeaders(request);
    // Limit in-flight work before parsing any candidate upload.
    release = requests.acquire();
    const parsed = ScanLabelRequestSchema.safeParse(await boundedJson(request, MAX_BODY_BYTES));
    if (!parsed.success) {
      return apiResponse({ error: "Dữ liệu không hợp lệ hoặc chưa đồng ý gửi ra ngoài." }, 400);
    }

    if (parsed.data.mode === "barcode") {
      const product = await lookupOpenFoodFacts(parsed.data.barcode, request.signal);
      if (!product) {
        return apiResponse({ error: "Chưa có dữ liệu mã vạch này. Hãy nhập thành phần trực tiếp." }, 404);
      }
      return apiResponse(product);
    }

    const { configuredProvider: provider, defaultModel: model } = getServerAiStatus();
    const apiKey = provider === "gemini" ? process.env.GEMINI_API_KEY
      : provider === "openai" ? process.env.OPENAI_API_KEY
      : provider === "openrouter" ? process.env.OPENROUTER_API_KEY
      : undefined;
    if (provider === "demo" || !apiKey) {
      return apiResponse({ error: "Máy chủ chưa bật đọc ảnh qua AI. Hãy nhập thành phần trực tiếp." }, 422);
    }

    assertExpectedProvider(request, provider);
    const imageDataUrl = await sanitizeImage(parsed.data.imageDataUrl);
    const extracted = await extractLabelFromImage({ imageDataUrl, provider, apiKey, model, signal: request.signal });
    return apiResponse(extracted);
  } catch (error) {
    return apiFailure(error);
  } finally {
    release?.();
  }
}
