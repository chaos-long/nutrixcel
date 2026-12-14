import { NextRequest, NextResponse } from "next/server";
import {
  decomposeDish,
  getServerAiStatus,
  NonFoodInputError,
  OfflineDemoUnmatchedError,
  type AiProviderId,
} from "@/lib/ai/providers";
import { AnalyzeDishRequestSchema } from "@/lib/ai/schemas";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";

// Lightweight per-IP sliding-window rate limiter to protect shared server AI quota.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_SERVER_AI_REQUESTS_PER_WINDOW = 20;
const ipHits = new Map<string, number[]>();

function checkServerAiRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = ipHits.get(ip) ?? [];
  const fresh = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= MAX_SERVER_AI_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  ipHits.set(ip, fresh);
  // Prevent unbounded growth across long-lived warm instances
  if (ipHits.size > 1000) {
    for (const [key, timestamps] of ipHits) {
      if (timestamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        ipHits.delete(key);
      }
    }
  }
  return true;
}

export async function GET() {
  return NextResponse.json(getServerAiStatus());
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = AnalyzeDishRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dữ liệu đầu vào không hợp lệ.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const customProvider = request.headers.get("x-custom-ai-provider") as
      | AiProviderId
      | null;
    const customApiKey = request.headers.get("x-custom-ai-key") || undefined;
    const customModel = request.headers.get("x-custom-ai-model") || undefined;

    const usingSharedServerKey =
      !parsed.data.forceDemo &&
      !customApiKey &&
      getServerAiStatus().hasServerKey;

    if (usingSharedServerKey) {
      const forwardedFor = request.headers.get("x-forwarded-for");
      const clientIp =
        forwardedFor?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        "unknown";
      if (!checkServerAiRateLimit(clientIp)) {
        return NextResponse.json(
          {
            error:
              "Bạn đã gửi quá 20 yêu cầu AI trong 10 phút. Vui lòng đợi vài phút, chuyển sang chế độ Demo Offline hoặc dùng API key cá nhân trong Cài đặt AI.",
            code: "RATE_LIMITED",
          },
          { status: 429 }
        );
      }
    }

    const { decomposition, sourceMode, providerLabel } = await decomposeDish({
      dishName: parsed.data.dishName,
      servings: parsed.data.servings,
      extraNotes: parsed.data.extraNotes,
      forceDemo: parsed.data.forceDemo,
      skipCache: parsed.data.skipCache,
      signal: request.signal,
      customCredentials:
        customProvider && customApiKey
          ? {
              provider: customProvider,
              apiKey: customApiKey,
              model: customModel,
            }
          : undefined,
    });

    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: parsed.data.conditions,
      activeMedications: parsed.data.medications,
      activeAllergies: parsed.data.allergies,
      sourceMode,
      providerLabel,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof OfflineDemoUnmatchedError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          dishName: error.dishName,
          suggestedDishes: error.suggestedDishes,
          looksLikePackagedProduct: error.looksLikePackagedProduct,
        },
        { status: 422 }
      );
    }
    if (error instanceof NonFoodInputError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          dishName: error.dishName,
        },
        { status: 422 }
      );
    }
    const message =
      error instanceof Error
        ? error.message
        : "Không thể phân tích món ăn lúc này. Vui lòng thử lại.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
