import {
  CURATED_DEMO_COUNT,
  detectLikelyPackagedProduct,
  findDemoDishDecomposition,
  getDemoSuggestions,
} from "./demo-recipes";
import {
  buildDecomposerSystemPrompt,
  buildDecomposerUserPrompt,
} from "./prompts";
import { RawDishDecompositionSchema } from "./schemas";
import type { RawDishDecomposition } from "@/lib/medical/types";
import { ApiError, upstreamJson } from "@/lib/server/api";

export class OfflineDemoUnmatchedError extends Error {
  readonly code = "OFFLINE_DEMO_UNMATCHED" as const;
  readonly dishName: string;
  readonly suggestedDishes: string[];
  readonly looksLikePackagedProduct: boolean;

  constructor(params: {
    dishName: string;
    suggestedDishes: string[];
    looksLikePackagedProduct: boolean;
  }) {
    super(
      "Chưa có công thức khớp chính xác trong kho mẫu. Hãy chọn món mẫu hoặc nhập thành phần trực tiếp."
    );
    this.name = "OfflineDemoUnmatchedError";
    this.dishName = params.dishName;
    this.suggestedDishes = params.suggestedDishes;
    this.looksLikePackagedProduct = params.looksLikePackagedProduct;
  }
}

export class NonFoodInputError extends Error {
  readonly code = "NON_FOOD_INPUT" as const;
  readonly dishName: string;
  readonly rejectionReasonEn?: string;

  constructor(
    dishName: string,
    rejectionReason?: string,
    rejectionReasonEn?: string
  ) {
    super(rejectionReason || "Đầu vào không phải món ăn hay đồ uống hợp lệ.");
    this.name = "NonFoodInputError";
    this.dishName = dishName;
    this.rejectionReasonEn = rejectionReasonEn;
  }
}

export type AiProviderId = "gemini" | "openai" | "openrouter" | "demo";

export interface ServerAiStatus {
  configuredProvider: AiProviderId;
  hasServerKey: boolean;
  defaultModel: string;
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const AI_MAX_OUTPUT_TOKENS = 4096;

export function getServerAiStatus(): ServerAiStatus {
  const envProvider = (
    process.env.AI_PROVIDER || "demo"
  ).toLowerCase() as AiProviderId;

  if (envProvider === "demo") {
    return {
      configuredProvider: "demo",
      hasServerKey: false,
      defaultModel: "Offline Vietnamese Culinary DB",
    };
  }

  if (envProvider === "openai" && process.env.OPENAI_API_KEY) {
    return {
      configuredProvider: "openai",
      hasServerKey: true,
      defaultModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
    };
  }

  if (envProvider === "openrouter" && process.env.OPENROUTER_API_KEY) {
    return {
      configuredProvider: "openrouter",
      hasServerKey: true,
      defaultModel:
        process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash",
    };
  }

  if (envProvider === "gemini" && process.env.GEMINI_API_KEY) {
    return {
      configuredProvider: "gemini",
      hasServerKey: true,
      defaultModel: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    };
  }

  return {
    configuredProvider: "demo",
    hasServerKey: false,
    defaultModel: `Chế độ Demo Offline (${CURATED_DEMO_COUNT} món & đồ uống chuẩn)`,
  };
}

function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function buildGeminiThinkingConfig(
  model: string
): Record<string, unknown> | undefined {
  const m = model.toLowerCase();
  if (m.includes("3.5-flash-lite") || m.includes("3.1-flash-lite")) {
    return { thinkingLevel: "minimal" };
  }
  if (m.includes("flash")) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

function combineSignalWithTimeout(
  signal: AbortSignal | undefined,
  timeoutMs: number
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!signal) return timeoutSignal;
  return AbortSignal.any([signal, timeoutSignal]);
}

async function callGeminiOnce(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  useThinkingConfig: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; text: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  const thinkingConfig = params.useThinkingConfig
    ? buildGeminiThinkingConfig(params.model)
    : undefined;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
    responseMimeType: "application/json",
    ...(thinkingConfig ? { thinkingConfig } : {}),
  };

  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", "x-goog-api-key": params.apiKey },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: params.systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: params.userPrompt }],
        },
      ],
      generationConfig,
    }),
    signal: combineSignalWithTimeout(params.signal, 30000),
  });

  if (!response.ok) {
    void response.body?.cancel().catch(() => undefined);
    return { ok: false, status: response.status, text: "" };
  }

  const data = (await upstreamJson(response)) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const visibleText = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  const text =
    visibleText ||
    parts
      .filter((p) => typeof p.text === "string")
      .map((p) => p.text)
      .join("");
  return { ok: true, status: response.status, text };
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  signal?: AbortSignal;
}): Promise<{ text: string; usedModel: string }> {
  let attempt = await callGeminiOnce({ ...params, useThinkingConfig: true });
  const usedModel = params.model;

  // If a custom/future model rejects thinkingConfig with HTTP 400, retry once without it.
  if (!attempt.ok && attempt.status === 400) {
    attempt = await callGeminiOnce({ ...params, useThinkingConfig: false });
  }

  if (!attempt.ok) {
    throw new ApiError(attempt.status === 429 ? 429 : 502, "Dịch vụ AI hiện không khả dụng.", attempt.status === 429 ? "RATE_LIMITED" : undefined);
  }
  if (!attempt.text) {
    throw new Error("Gemini API không trả về nội dung JSON.");
  }
  return { text: attempt.text, usedModel };
}

async function callOpenAICompatible(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  extraHeaders?: Record<string, string>;
  signal?: AbortSignal;
}): Promise<string> {
  const response = await fetch(params.endpoint, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      ...(params.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: params.model,
      temperature: 0.2,
      max_tokens: AI_MAX_OUTPUT_TOKENS,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
    signal: combineSignalWithTimeout(params.signal, 30000),
  });


  const data = (await upstreamJson(response)) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("AI API không trả về nội dung.");
  }
  return text;
}

export async function decomposeDish(params: {
  dishName: string;
  servings: number;
  extraNotes?: string;
  forceDemo?: boolean;
  skipCache?: boolean;
  consent?: boolean;
  signal?: AbortSignal;
}): Promise<{
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}> {
  if (params.forceDemo || params.consent !== true) {
    const matched = findDemoDishDecomposition(params.dishName, params.servings);
    if (!matched?.exactMatch || params.extraNotes?.trim()) {
      throw new OfflineDemoUnmatchedError({
        dishName: params.dishName.trim(),
        suggestedDishes: getDemoSuggestions(params.dishName),
        looksLikePackagedProduct: detectLikelyPackagedProduct(params.dishName),
      });
    }
    return {
      decomposition: matched.decomposition,
      sourceMode: "demo_offline",
      providerLabel: `Demo Offline (${CURATED_DEMO_COUNT} món & đồ uống chuẩn)`,
    };
  }

  const { configuredProvider: provider, defaultModel: model } = getServerAiStatus();
  const apiKey = provider === "gemini" ? process.env.GEMINI_API_KEY
    : provider === "openai" ? process.env.OPENAI_API_KEY
    : provider === "openrouter" ? process.env.OPENROUTER_API_KEY
    : undefined;
  if (!apiKey || provider === "demo") {
    throw new ApiError(422, "Máy chủ chưa bật phân tích AI.");
  }

  const systemPrompt = buildDecomposerSystemPrompt();
  const userPrompt = buildDecomposerUserPrompt({
    dishName: params.dishName,
    servings: params.servings,
    extraNotes: params.extraNotes,
  });

  let rawText: string;
  let providerLabel: string;

  try {
    if (provider === "gemini") {
      const gemRes = await callGemini({
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        signal: params.signal,
      });
      rawText = gemRes.text;
      providerLabel = `Google Gemini (${gemRes.usedModel})`;
    } else if (provider === "openai") {
      rawText = await callOpenAICompatible({
        endpoint: "https://api.openai.com/v1/chat/completions",
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        signal: params.signal,
      });
      providerLabel = `OpenAI (${model})`;
    } else {
      rawText = await callOpenAICompatible({
        endpoint: "https://openrouter.ai/api/v1/chat/completions",
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        extraHeaders: {
          "X-Title": "NutriXcel",
        },
        signal: params.signal,
      });
      providerLabel = `OpenRouter (${model})`;
    }
  } catch (upstreamError) {
    if (params.signal?.aborted) {
      throw upstreamError;
    }
    if (!params.extraNotes?.trim()) {
      const fallback = findDemoDishDecomposition(params.dishName, params.servings);
      if (fallback?.exactMatch) {
        return {
          decomposition: fallback.decomposition,
          sourceMode: "demo_offline",
          providerLabel: "Kho chuẩn dự phòng (AI tạm bận)",
        };
      }
    }
    if (upstreamError instanceof ApiError) throw upstreamError;
    throw new ApiError(502, "Dịch vụ AI hiện không khả dụng.");
  }

  let validated: RawDishDecomposition;
  try {
    const parsedJson = JSON.parse(extractJsonString(rawText));
    validated = RawDishDecompositionSchema.parse(parsedJson);
  } catch {
    throw new ApiError(502, "Phản hồi AI không đúng định dạng dữ liệu.");
  }

  if (validated.itemType === "non_food") {
    throw new NonFoodInputError(
      params.dishName.trim(),
      validated.rejectionReason,
      validated.rejectionReasonEn
    );
  }

  // Never retain live free text or results in a shared server cache.
  if (validated.servings !== params.servings) {
    throw new ApiError(502, "Kết quả AI không khớp số khẩu phần.");
  }

  return {
    decomposition: validated,
    sourceMode: "live_ai",
    providerLabel,
  };
}
