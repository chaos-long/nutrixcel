import { z } from "zod";
import { IS_STATIC_EXPORT } from "./base-path";
import { RawDishDecompositionSchema } from "./ai/schemas";
import type { AiProviderId, ServerAiStatus } from "./ai/providers";
import type { RawDishDecomposition } from "./medical/types";
import type { LabelNutritionPer100g } from "./medical/label-scanner";

export interface ExtractedDish {
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}

export interface ScannedLabelData {
  productName: string;
  ingredientsText: string;
  nutritionPer100g?: LabelNutritionPer100g;
}

export type LiveAiProvider = Exclude<AiProviderId, "demo">;

export function aiProviderLabel(provider: LiveAiProvider): string {
  const labels = {
    gemini: "Google Gemini",
    openai: "OpenAI",
    openrouter: "OpenRouter (chuyển tiếp tới nhà cung cấp mô hình)",
  };
  return labels[provider];
}

const local: ServerAiStatus = {
  configuredProvider: "demo",
  hasServerKey: false,
  defaultModel: "",
};

const statusSchema = z.object({
  configuredProvider: z.enum(["demo", "openai", "gemini", "openrouter"]),
  hasServerKey: z.boolean(),
  defaultModel: z.string(),
});

export async function getAiStatusClient(signal?: AbortSignal): Promise<ServerAiStatus> {
  if (IS_STATIC_EXPORT) return local;
  const response = await fetch("/api/analyze-dish", { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Không kiểm tra được trạng thái AI.");
  return statusSchema.parse(await response.json());
}

async function submit(path: string, fields: object, signal?: AbortSignal, provider?: LiveAiProvider): Promise<unknown> {
  if (IS_STATIC_EXPORT) throw new Error("Bản tĩnh chỉ hỗ trợ xử lý trên thiết bị.");
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(provider ? { "X-NutriXcel-Provider": provider } : {}),
    },
    body: JSON.stringify(fields),
    cache: "no-store",
    signal,
  }).catch((error: unknown) => {
    if (signal?.aborted) throw error;
    throw new Error("Không thể kết nối. Kiểm tra đường truyền rồi thử lại.");
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = typeof data?.error === "string" ? data.error : "Không thể xử lý yêu cầu.";
    throw new Error(message);
  }
  return data;
}

const dishSchema = z.object({
  decomposition: RawDishDecompositionSchema,
  sourceMode: z.enum(["live_ai", "demo_offline"]),
  providerLabel: z.string(),
});

export async function analyzeDishClient(params: {
  dishName: string;
  servings: number;
  extraNotes?: string;
  consent: true;
  provider: LiveAiProvider;
}, signal?: AbortSignal): Promise<ExtractedDish> {
  if (params.consent !== true) throw new Error("Cần xác nhận trước khi gửi.");
  // Serialize only what the user reviewed, even if a caller passes a wider object.
  const response = await submit("/api/analyze-dish", {
    dishName: params.dishName,
    servings: params.servings,
    extraNotes: params.extraNotes,
    consent: true,
  }, signal, params.provider);
  const parsed = dishSchema.safeParse(response);
  if (!parsed.success || parsed.data.decomposition.itemType === "non_food") {
    throw new Error("Dữ liệu món ăn chưa đủ để kiểm tra.");
  }
  return parsed.data;
}

const metric = z.number().finite().nonnegative().optional();
const labelSchema = z.object({
  productName: z.string(),
  ingredientsText: z.string(),
  nutritionPer100g: z.object({
    caloriesKcal: metric, sodiumMg: metric, sugarG: metric, saturatedFatG: metric,
  }).optional(),
});

export async function scanLabelClient(
  params: { mode: "barcode"; barcode: string; consent: true } |
          { mode: "image"; imageDataUrl: string; consent: true; provider: LiveAiProvider },
  signal?: AbortSignal
): Promise<ScannedLabelData> {
  if (params.consent !== true) throw new Error("Cần xác nhận trước khi gửi.");
  const fields = params.mode === "barcode"
    ? { mode: "barcode", barcode: params.barcode, consent: true }
    : { mode: "image", imageDataUrl: params.imageDataUrl, consent: true };
  const parsed = labelSchema.safeParse(await submit("/api/scan-label", fields, signal, params.mode === "image" ? params.provider : undefined));
  if (!parsed.success) throw new Error("Không đọc được nhãn. Bạn có thể dán thành phần trực tiếp.");
  return parsed.data;
}
