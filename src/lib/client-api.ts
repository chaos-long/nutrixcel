import { IS_STATIC_EXPORT } from "./base-path";
import {
  decomposeDish,
  DEFAULT_GEMINI_MODEL,
  NonFoodInputError,
  OfflineDemoUnmatchedError,
  type AiProviderId,
  type ServerAiStatus,
} from "./ai/providers";
import { CURATED_DEMO_COUNT } from "./ai/demo-recipes";
import { runMedicalGuardrail } from "./medical/guardrail-engine";
import { normalizeVietnamese } from "./utils";
import type {
  ConditionId,
  DishAnalysisResult,
  FamilyMemberProfile,
  MedicationId,
  RawDishDecomposition,
} from "./medical/types";
import type { LabelNutritionPer100g } from "./medical/label-scanner";

const CLIENT_CACHE_STORAGE_KEY = "nutrixcel_dish_cache_v1";
const CLIENT_CACHE_MAX = 30;

interface ClientCachedDish {
  key: string;
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
  savedAt: number;
}

function buildClientCacheKey(params: {
  dishName: string;
  servings: number;
  extraNotes?: string;
  forceDemo?: boolean;
  customAi?: CustomAiHeaders;
}): string {
  const modeTag = params.forceDemo
    ? "demo"
    : params.customAi?.apiKey?.trim()
      ? `byok:${params.customAi.provider || "gemini"}:${params.customAi.model || ""}`
      : "default";
  return [
    modeTag,
    normalizeVietnamese(params.dishName),
    String(params.servings),
    normalizeVietnamese(params.extraNotes ?? ""),
  ].join("|");
}

function readClientDishCache(key: string): ClientCachedDish | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CLIENT_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const entries = JSON.parse(raw) as ClientCachedDish[];
    if (!Array.isArray(entries)) return null;
    return entries.find((e) => e.key === key) ?? null;
  } catch {
    return null;
  }
}

function writeClientDishCache(entry: ClientCachedDish): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(CLIENT_CACHE_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as ClientCachedDish[]) : [];
    const filtered = Array.isArray(prev)
      ? prev.filter((e) => e.key !== entry.key)
      : [];
    filtered.unshift(entry);
    window.sessionStorage.setItem(
      CLIENT_CACHE_STORAGE_KEY,
      JSON.stringify(filtered.slice(0, CLIENT_CACHE_MAX))
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export type AnalyzeDishErrorCode =
  | "OFFLINE_DEMO_UNMATCHED"
  | "NON_FOOD_INPUT"
  | "RATE_LIMITED";

export class AnalyzeDishClientError extends Error {
  readonly code?: AnalyzeDishErrorCode;
  readonly dishName?: string;
  readonly suggestedDishes?: string[];
  readonly looksLikePackagedProduct?: boolean;

  constructor(params: {
    message: string;
    code?: AnalyzeDishErrorCode;
    dishName?: string;
    suggestedDishes?: string[];
    looksLikePackagedProduct?: boolean;
  }) {
    super(params.message);
    this.name = "AnalyzeDishClientError";
    this.code = params.code;
    this.dishName = params.dishName;
    this.suggestedDishes = params.suggestedDishes;
    this.looksLikePackagedProduct = params.looksLikePackagedProduct;
  }
}

export interface CustomAiHeaders {
  provider?: AiProviderId;
  apiKey?: string;
  model?: string;
}

export async function getAiStatusClient(): Promise<ServerAiStatus> {
  if (IS_STATIC_EXPORT) {
    return {
      configuredProvider: "demo",
      hasServerKey: false,
      defaultModel: `Demo Offline (${CURATED_DEMO_COUNT} món chuẩn — nhập key để bật Live AI)`,
    };
  }
  const res = await fetch("/api/analyze-dish");
  if (!res.ok) {
    return {
      configuredProvider: "demo",
      hasServerKey: false,
      defaultModel: "Demo Offline",
    };
  }
  return (await res.json()) as ServerAiStatus;
}

export async function analyzeDishClient(params: {
  dishName: string;
  servings: number;
  conditions: ConditionId[];
  medications: MedicationId[];
  allergies: string[];
  activeMembers: FamilyMemberProfile[];
  extraNotes?: string;
  forceDemo?: boolean;
  skipCache?: boolean;
  customAi?: CustomAiHeaders;
  signal?: AbortSignal;
}): Promise<DishAnalysisResult> {
  const cacheKey = buildClientCacheKey(params);
  if (!params.skipCache) {
    const cached = readClientDishCache(cacheKey);
    if (cached) {
      return runMedicalGuardrail({
        decomposition: cached.decomposition,
        activeConditions: params.conditions,
        activeMedications: params.medications,
        activeAllergies: params.allergies,
        activeMembers: params.activeMembers,
        sourceMode: cached.sourceMode,
        providerLabel: cached.providerLabel,
      });
    }
  }

  if (IS_STATIC_EXPORT) {
    try {
      const { decomposition, sourceMode, providerLabel } = await decomposeDish({
        dishName: params.dishName,
        servings: params.servings,
        extraNotes: params.extraNotes,
        forceDemo: params.forceDemo,
        skipCache: params.skipCache,
        signal: params.signal,
        customCredentials:
          params.customAi?.apiKey && params.customAi.provider
            ? {
                provider: params.customAi.provider,
                apiKey: params.customAi.apiKey,
                model: params.customAi.model,
              }
            : undefined,
      });

      writeClientDishCache({
        key: cacheKey,
        decomposition,
        sourceMode,
        providerLabel,
        savedAt: Date.now(),
      });

      return runMedicalGuardrail({
        decomposition,
        activeConditions: params.conditions,
        activeMedications: params.medications,
        activeAllergies: params.allergies,
        activeMembers: params.activeMembers,
        sourceMode,
        providerLabel,
      });
    } catch (error) {
      if (error instanceof OfflineDemoUnmatchedError) {
        throw new AnalyzeDishClientError({
          message: error.message,
          code: error.code,
          dishName: error.dishName,
          suggestedDishes: error.suggestedDishes,
          looksLikePackagedProduct: error.looksLikePackagedProduct,
        });
      }
      if (error instanceof NonFoodInputError) {
        throw new AnalyzeDishClientError({
          message: error.message,
          code: error.code,
          dishName: error.dishName,
        });
      }
      throw error;
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (params.customAi?.apiKey?.trim()) {
    headers["x-custom-ai-provider"] = params.customAi.provider || "gemini";
    headers["x-custom-ai-key"] = params.customAi.apiKey.trim();
    if (params.customAi.model?.trim()) {
      headers["x-custom-ai-model"] = params.customAi.model.trim();
    }
  }

  const res = await fetch("/api/analyze-dish", {
    method: "POST",
    headers,
    signal: params.signal,
    body: JSON.stringify({
      dishName: params.dishName,
      servings: params.servings,
      conditions: params.conditions,
      medications: params.medications,
      allergies: params.allergies,
      extraNotes: params.extraNotes,
      forceDemo: params.forceDemo,
      skipCache: params.skipCache,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new AnalyzeDishClientError({
      message: data.error || "Không thể phân tích món ăn.",
      code: data.code,
      dishName: data.dishName,
      suggestedDishes: data.suggestedDishes,
      looksLikePackagedProduct: data.looksLikePackagedProduct,
    });
  }
  const result = data as DishAnalysisResult;
  writeClientDishCache({
    key: cacheKey,
    decomposition: {
      dishName: result.dishName,
      itemType: result.itemType,
      servings: result.servings,
      prepTimeMinutes: result.prepTimeMinutes,
      cookTimeMinutes: result.cookTimeMinutes,
      summary: result.summary,
      ingredients: result.ingredients.map((i) => ({
        id: i.id,
        name: i.name,
        amount: i.amount,
        unit: i.unit,
        displayQuantity: i.displayQuantity,
        category: i.category,
        role: i.role,
        purchaseQuery: i.purchaseQuery,
        riskTags: i.riskTags,
        isOptional: i.isOptional,
        aiSuggestedSubstitute: i.aiSuggestedSubstitute,
      })),
      steps: result.steps.map((s) => ({
        stepNumber: s.stepNumber,
        title: s.title,
        instruction: s.instruction,
        relatedIngredientIds: s.relatedIngredientIds,
      })),
    },
    sourceMode: result.sourceMode,
    providerLabel: result.providerLabel,
    savedAt: Date.now(),
  });
  return result;
}

export interface ScannedLabelData {
  productName: string;
  ingredientsText: string;
  nutritionPer100g?: LabelNutritionPer100g;
}

async function lookupBarcodeDirectly(
  barcode: string
): Promise<ScannedLabelData> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    barcode
  )}.json?fields=product_name,product_name_vi,ingredients_text,ingredients_text_vi,nutriments`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Không kết nối được tới cơ sở dữ liệu Open Food Facts.");
  }
  const data = (await res.json()) as {
    status?: number;
    product?: {
      product_name?: string;
      product_name_vi?: string;
      ingredients_text?: string;
      ingredients_text_vi?: string;
      nutriments?: Record<string, number | undefined>;
    };
  };

  if (data.status !== 1 || !data.product) {
    throw new Error(
      "Chưa có dữ liệu cho mã vạch này trong Open Food Facts. Hãy thử tab Ảnh nhãn hoặc dán thành phần trực tiếp."
    );
  }

  const p = data.product;
  const nut = p.nutriments ?? {};
  return {
    productName: p.product_name_vi || p.product_name || `Sản phẩm ${barcode}`,
    ingredientsText: p.ingredients_text_vi || p.ingredients_text || "",
    nutritionPer100g: {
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
    },
  };
}

async function extractImageDirectly(params: {
  imageDataUrl: string;
  customAi?: CustomAiHeaders;
}): Promise<ScannedLabelData> {
  const apiKey = params.customAi?.apiKey?.trim();
  const provider = params.customAi?.provider || "gemini";
  if (!apiKey || provider === "demo") {
    throw new Error(
      "Đọc ảnh nhãn cần nhập Google Gemini API Key (miễn phí) trong mục Cài đặt AI ở góc phải trên."
    );
  }

  const prompt = `Đọc ảnh nhãn thành phần thực phẩm này và trả về DUY NHẤT JSON:
{"productName":"Tên sản phẩm","ingredientsText":"Danh sách thành phần và mã phụ gia INS/E phân cách bằng dấu phẩy","nutritionPer100g":{"caloriesKcal":null,"sodiumMg":null,"sugarG":null,"saturatedFatG":null}}`;

  const match = params.imageDataUrl.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
  );
  if (!match) throw new Error("Định dạng ảnh không hợp lệ.");

  let rawText = "";
  if (provider === "gemini") {
    const model = params.customAi?.model?.trim() || DEFAULT_GEMINI_MODEL;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inline_data: { mime_type: match[1], data: match[2] } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      }
    );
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
    const model =
      params.customAi?.model?.trim() ||
      (provider === "openrouter" ? "google/gemini-2.5-flash" : "gpt-4o-mini");
    const endpoint =
      provider === "openrouter"
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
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
  ) as Partial<ScannedLabelData>;

  return {
    productName: parsed.productName || "Sản phẩm chụp nhãn",
    ingredientsText: parsed.ingredientsText || "",
    nutritionPer100g: parsed.nutritionPer100g,
  };
}

export async function scanLabelClient(
  params:
    | { mode: "barcode"; barcode: string }
    | { mode: "image"; imageDataUrl: string; customAi?: CustomAiHeaders }
): Promise<ScannedLabelData> {
  if (IS_STATIC_EXPORT) {
    if (params.mode === "barcode") {
      return lookupBarcodeDirectly(params.barcode);
    }
    return extractImageDirectly({
      imageDataUrl: params.imageDataUrl,
      customAi: params.customAi,
    });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (params.mode === "image" && params.customAi?.apiKey?.trim()) {
    headers["x-custom-ai-provider"] = params.customAi.provider || "gemini";
    headers["x-custom-ai-key"] = params.customAi.apiKey.trim();
    if (params.customAi.model?.trim()) {
      headers["x-custom-ai-model"] = params.customAi.model.trim();
    }
  }

  const res = await fetch("/api/scan-label", {
    method: "POST",
    headers,
    body: JSON.stringify(
      params.mode === "barcode"
        ? { mode: "barcode", barcode: params.barcode }
        : { mode: "image", imageDataUrl: params.imageDataUrl }
    ),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Không thể xử lý nhãn sản phẩm.");
  }
  return data as ScannedLabelData;
}
