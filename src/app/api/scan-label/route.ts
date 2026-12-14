import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerAiStatus, type AiProviderId } from "@/lib/ai/providers";
import type { LabelNutritionPer100g } from "@/lib/medical/label-scanner";

const ScanLabelRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("barcode"),
    barcode: z.string().trim().regex(/^\d{8,14}$/, "Mã vạch phải gồm 8–14 chữ số."),
  }),
  z.object({
    mode: z.literal("image"),
    imageDataUrl: z
      .string()
      .startsWith("data:image/", "Vui lòng tải lên tệp ảnh hợp lệ."),
  }),
]);

async function lookupOpenFoodFacts(barcode: string) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    barcode
  )}.json?fields=product_name,product_name_vi,brands,ingredients_text,ingredients_text_vi,nutriments`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "NutriXcel/3.0 (https://nutrixcel.vercel.app)",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error("Không kết nối được tới cơ sở dữ liệu mã vạch Open Food Facts.");
  }

  const data = (await res.json()) as {
    status?: number;
    product?: {
      product_name?: string;
      product_name_vi?: string;
      brands?: string;
      ingredients_text?: string;
      ingredients_text_vi?: string;
      nutriments?: Record<string, number | undefined>;
    };
  };

  if (data.status !== 1 || !data.product) {
    return null;
  }

  const p = data.product;
  const nut = p.nutriments ?? {};
  const nutritionPer100g: LabelNutritionPer100g = {
    caloriesKcal:
      typeof nut["energy-kcal_100g"] === "number"
        ? Math.round(nut["energy-kcal_100g"])
        : undefined,
    sodiumMg:
      typeof nut["sodium_100g"] === "number"
        ? Math.round(nut["sodium_100g"] * 1000)
        : typeof nut["salt_100g"] === "number"
          ? Math.round(nut["salt_100g"] * 400)
          : undefined,
    sugarG:
      typeof nut["sugars_100g"] === "number"
        ? Math.round(nut["sugars_100g"] * 10) / 10
        : undefined,
    saturatedFatG:
      typeof nut["saturated-fat_100g"] === "number"
        ? Math.round(nut["saturated-fat_100g"] * 10) / 10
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
    )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Gemini Vision lỗi (${res.status}).`);
    const data = (await res.json()) as {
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
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Vision API lỗi (${res.status}).`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawText = data.choices?.[0]?.message?.content || "";
  }

  const first = rawText.indexOf("{");
  const last = rawText.lastIndexOf("}");
  const parsed = JSON.parse(
    first !== -1 && last > first ? rawText.slice(first, last + 1) : rawText
  ) as {
    productName?: string;
    ingredientsText?: string;
    nutritionPer100g?: LabelNutritionPer100g;
  };

  return {
    productName: parsed.productName || "Sản phẩm chụp nhãn",
    ingredientsText: parsed.ingredientsText || "",
    nutritionPer100g: parsed.nutritionPer100g || {},
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = ScanLabelRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    if (parsed.data.mode === "barcode") {
      const product = await lookupOpenFoodFacts(parsed.data.barcode);
      if (!product) {
        return NextResponse.json(
          {
            error:
              "Chưa có dữ liệu cho mã vạch này trong Open Food Facts. Bạn có thể chuyển sang tab chụp ảnh nhãn hoặc dán thành phần trực tiếp.",
          },
          { status: 404 }
        );
      }
      return NextResponse.json(product, { status: 200 });
    }

    // Image Vision OCR mode
    const customProvider = request.headers.get("x-custom-ai-provider") as
      | AiProviderId
      | null;
    const customApiKey = request.headers.get("x-custom-ai-key") || "";
    const customModel = request.headers.get("x-custom-ai-model") || "";

    let provider: AiProviderId = "demo";
    let apiKey = "";
    let model = "";

    if (customProvider && customProvider !== "demo" && customApiKey) {
      provider = customProvider;
      apiKey = customApiKey;
      model =
        customModel ||
        (provider === "gemini"
          ? "gemini-3.5-flash-lite"
          : provider === "openai"
            ? "gpt-4o-mini"
            : "google/gemini-2.5-flash");
    } else {
      const status = getServerAiStatus();
      provider = status.configuredProvider;
      model = status.defaultModel;
      if (provider === "gemini") apiKey = process.env.GEMINI_API_KEY || "";
      if (provider === "openai") apiKey = process.env.OPENAI_API_KEY || "";
      if (provider === "openrouter")
        apiKey = process.env.OPENROUTER_API_KEY || "";
    }

    if (provider === "demo" || !apiKey) {
      return NextResponse.json(
        {
          error:
            "Tính năng đọc ảnh nhãn tự động cần cấu hình GEMINI_API_KEY (miễn phí) trong .env.local hoặc mục Cài đặt AI. Bạn vẫn có thể dùng tab Dán thành phần / Nhãn mẫu VN ngay lập tức!",
        },
        { status: 422 }
      );
    }

    const extracted = await extractLabelFromImage({
      imageDataUrl: parsed.data.imageDataUrl,
      provider,
      apiKey,
      model,
    });
    return NextResponse.json(extracted, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể xử lý nhãn sản phẩm.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
