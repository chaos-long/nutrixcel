import { findDemoDishDecomposition } from "./demo-recipes";
import {
  buildDecomposerSystemPrompt,
  buildDecomposerUserPrompt,
} from "./prompts";
import { RawDishDecompositionSchema } from "./schemas";
import type { RawDishDecomposition } from "@/lib/medical/types";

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
      defaultModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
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
    defaultModel: "Chế độ Demo Offline (10 món Việt mẫu)",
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

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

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
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API lỗi (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API không trả về nội dung JSON.");
  }
  return text;
}

async function callOpenAICompatible(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  extraHeaders?: Record<string, string>;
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
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(30000),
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
  customCredentials?: CustomAiCredentials;
}): Promise<{
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}> {
  if (params.forceDemo) {
    const { decomposition } = findDemoDishDecomposition(
      params.dishName,
      params.servings
    );
    return {
      decomposition,
      sourceMode: "demo_offline",
      providerLabel: "Demo Offline (Kho món Việt chuẩn)",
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
        ? "gemini-2.5-flash"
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
    const { decomposition, exactMatch } = findDemoDishDecomposition(
      params.dishName,
      params.servings
    );
    return {
      decomposition,
      sourceMode: "demo_offline",
      providerLabel: exactMatch
        ? "Demo Offline (Kho món Việt chuẩn)"
        : "Demo Offline (Mẫu tổng quát — thêm AI key để tách mọi món)",
    };
  }

  const systemPrompt = buildDecomposerSystemPrompt();
  const userPrompt = buildDecomposerUserPrompt({
    dishName: params.dishName,
    servings: params.servings,
    extraNotes: params.extraNotes,
  });

  let rawText: string;
  let providerLabel: string;

  if (provider === "gemini") {
    rawText = await callGemini({ apiKey, model, systemPrompt, userPrompt });
    providerLabel = `Google Gemini (${model})`;
  } else if (provider === "openai") {
    rawText = await callOpenAICompatible({
      endpoint: "https://api.openai.com/v1/chat/completions",
      apiKey,
      model,
      systemPrompt,
      userPrompt,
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
        "HTTP-Referer": "https://nutrixcel.io.vn",
        "X-Title": "NutriXcel v2 Clinical Ingredient Shield",
      },
    });
    providerLabel = `OpenRouter (${model})`;
  }

  const parsedJson = JSON.parse(extractJsonString(rawText));
  const validated = RawDishDecompositionSchema.parse(parsedJson);

  return {
    decomposition: validated,
    sourceMode: "live_ai",
    providerLabel,
  };
}
