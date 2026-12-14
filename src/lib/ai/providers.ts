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
import { normalizeVietnamese } from "@/lib/utils";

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
      `Chế độ Demo Offline hiện chưa có công thức chuẩn cho "${params.dishName}". Hệ thống không tự bịa nguyên liệu để đảm bảo an toàn y khoa — hãy bật Live AI (Gemini miễn phí) hoặc chuyển sang Soi nhãn.`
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

  constructor(dishName: string, reason?: string) {
    super(
      reason?.trim() ||
        `"${dishName}" không phải món ăn hay đồ uống hợp lệ. Vui lòng nhập tên món nấu hoặc đồ uống cụ thể.`
    );
    this.name = "NonFoodInputError";
    this.dishName = dishName;
  }
}

export type AiProviderId = "gemini" | "openai" | "openrouter" | "demo";

export interface CustomAiCredentials {
  provider?: AiProviderId;
  apiKey?: string;
  model?: string;
}

export interface ServerAiStatus {
  configuredProvider: AiProviderId;
  hasServerKey: boolean;
  defaultModel: string;
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash";

// Server-side in-memory LRU cache to make repeated dish lookups near-instant across warm instances.
const MAX_CACHE_ENTRIES = 120;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
interface CachedDecompositionEntry {
  decomposition: RawDishDecomposition;
  providerLabel: string;
  createdAt: number;
}
const decompositionCache = new Map<string, CachedDecompositionEntry>();

export function clearDecompositionCacheForTest(): void {
  decompositionCache.clear();
}

function getCacheKey(params: {
  provider: AiProviderId;
  model: string;
  dishName: string;
  servings: number;
  extraNotes?: string;
}): string {
  return [
    params.provider,
    params.model.toLowerCase(),
    normalizeVietnamese(params.dishName),
    String(params.servings),
    normalizeVietnamese(params.extraNotes ?? ""),
  ].join("|");
}

function readFromCache(key: string): CachedDecompositionEntry | null {
  const hit = decompositionCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.createdAt > CACHE_TTL_MS) {
    decompositionCache.delete(key);
    return null;
  }
  // Refresh LRU recency
  decompositionCache.delete(key);
  decompositionCache.set(key, hit);
  return hit;
}

function writeToCache(key: string, entry: CachedDecompositionEntry): void {
  if (decompositionCache.has(key)) {
    decompositionCache.delete(key);
  }
  decompositionCache.set(key, entry);
  if (decompositionCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = decompositionCache.keys().next().value;
    if (oldestKey) decompositionCache.delete(oldestKey);
  }
}

export function getServerAiStatus(): ServerAiStatus {
  const envProvider = (
    process.env.AI_PROVIDER || "gemini"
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

  if (process.env.GEMINI_API_KEY) {
    return {
      configuredProvider: "gemini",
      hasServerKey: true,
      defaultModel: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    };
  }

  // Fallback check if any key exists even if AI_PROVIDER was left default
  if (process.env.OPENAI_API_KEY) {
    return {
      configuredProvider: "openai",
      hasServerKey: true,
      defaultModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
    };
  }

  if (process.env.OPENROUTER_API_KEY) {
    return {
      configuredProvider: "openrouter",
      hasServerKey: true,
      defaultModel:
        process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash",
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
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([signal, timeoutSignal]);
  }
  return signal;
}

async function callGeminiOnce(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  useThinkingConfig: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; text: string; errText: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

  const thinkingConfig = params.useThinkingConfig
    ? buildGeminiThinkingConfig(params.model)
    : undefined;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: 2048,
    responseMimeType: "application/json",
    ...(thinkingConfig ? { thinkingConfig } : {}),
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
    const errText = await response.text().catch(() => "");
    return { ok: false, status: response.status, text: "", errText };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text =
    parts.find((p) => !p.thought && typeof p.text === "string")?.text ??
    parts.find((p) => typeof p.text === "string")?.text ??
    "";
  return { ok: true, status: response.status, text, errText: "" };
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  signal?: AbortSignal;
}): Promise<{ text: string; usedModel: string }> {
  let attempt = await callGeminiOnce({ ...params, useThinkingConfig: true });
  let usedModel = params.model;

  // If a custom/future model rejects thinkingConfig with HTTP 400, retry once without it.
  if (!attempt.ok && attempt.status === 400) {
    attempt = await callGeminiOnce({ ...params, useThinkingConfig: false });
  }

  if (
    !attempt.ok &&
    (attempt.status === 404 ||
      attempt.status === 429 ||
      attempt.status === 500 ||
      attempt.status === 503) &&
    params.model !== FALLBACK_GEMINI_MODEL
  ) {
    attempt = await callGeminiOnce({
      ...params,
      model: FALLBACK_GEMINI_MODEL,
      useThinkingConfig: true,
    });
    usedModel = FALLBACK_GEMINI_MODEL;
  }

  if (!attempt.ok) {
    throw new Error(
      `Gemini API lỗi (${attempt.status}): ${attempt.errText.slice(0, 180)}`
    );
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
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      ...(params.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: params.model,
      temperature: 0.2,
      max_tokens: 2048,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
    signal: combineSignalWithTimeout(params.signal, 30000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`AI API lỗi (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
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
  customCredentials?: CustomAiCredentials;
  signal?: AbortSignal;
}): Promise<{
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}> {
  if (params.forceDemo) {
    const matched = findDemoDishDecomposition(params.dishName, params.servings);
    if (!matched) {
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

  // Resolve provider + key: optional BYOK header overrides server env
  let provider: AiProviderId = "demo";
  let apiKey = "";
  let model = "";

  if (
    params.customCredentials?.apiKey &&
    params.customCredentials.provider &&
    params.customCredentials.provider !== "demo"
  ) {
    provider = params.customCredentials.provider;
    apiKey = params.customCredentials.apiKey.trim();
    model =
      params.customCredentials.model?.trim() ||
      (provider === "gemini"
        ? DEFAULT_GEMINI_MODEL
        : provider === "openai"
          ? "gpt-4o-mini"
          : "google/gemini-2.5-flash");
  } else {
    const serverStatus = getServerAiStatus();
    provider = serverStatus.configuredProvider;
    model = serverStatus.defaultModel;
    if (provider === "gemini") apiKey = process.env.GEMINI_API_KEY || "";
    if (provider === "openai") apiKey = process.env.OPENAI_API_KEY || "";
    if (provider === "openrouter") apiKey = process.env.OPENROUTER_API_KEY || "";
  }

  if (provider === "demo" || !apiKey) {
    const matched = findDemoDishDecomposition(params.dishName, params.servings);
    if (!matched) {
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

  const cacheKey = getCacheKey({
    provider,
    model,
    dishName: params.dishName,
    servings: params.servings,
    extraNotes: params.extraNotes,
  });
  if (!params.skipCache) {
    const cached = readFromCache(cacheKey);
    if (cached) {
      return {
        decomposition: cached.decomposition,
        sourceMode: "live_ai",
        providerLabel: cached.providerLabel,
      };
    }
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
          "HTTP-Referer": "https://nutrixcel.vercel.app",
          "X-Title": "NutriXcel Clinical Ingredient Guardrail",
        },
        signal: params.signal,
      });
      providerLabel = `OpenRouter (${model})`;
    }
  } catch (upstreamError) {
    // Re-throw user cancellation immediately
    if (
      params.signal?.aborted ||
      (upstreamError instanceof Error && upstreamError.name === "AbortError")
    ) {
      throw upstreamError;
    }
    // If upstream AI has transient overload (503/429/timeout) AND we have an exact curated match, serve it cleanly.
    const curatedFallback = findDemoDishDecomposition(
      params.dishName,
      params.servings
    );
    if (curatedFallback) {
      return {
        decomposition: curatedFallback.decomposition,
        sourceMode: "demo_offline",
        providerLabel: "Kho chuẩn dự phòng (AI tạm bận)",
      };
    }
    throw upstreamError;
  }

  const parsedJson = JSON.parse(extractJsonString(rawText));
  const validated = RawDishDecompositionSchema.parse(parsedJson);

  if (validated.itemType === "non_food") {
    throw new NonFoodInputError(params.dishName.trim(), validated.rejectionReason);
  }

  writeToCache(cacheKey, {
    decomposition: validated,
    providerLabel,
    createdAt: Date.now(),
  });

  return {
    decomposition: validated,
    sourceMode: "live_ai",
    providerLabel,
  };
}
