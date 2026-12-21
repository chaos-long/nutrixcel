import { NextRequest } from "next/server";
import {
  decomposeDish,
  getServerAiStatus,
  NonFoodInputError,
  OfflineDemoUnmatchedError,
} from "@/lib/ai/providers";
import { AnalyzeDishRequestSchema } from "@/lib/ai/schemas";
import {
  ApiError, apiFailure, apiResponse, assertRequestHeaders, assertExpectedProvider, boundedJson, createRateLimiter,
} from "@/lib/server/api";

const requests = createRateLimiter(20, 60000, 3);

export async function GET() {
  return apiResponse(getServerAiStatus());
}

export async function POST(request: NextRequest) {
  try {
    assertRequestHeaders(request);
    const parsed = AnalyzeDishRequestSchema.safeParse(await boundedJson(request, 8192));
    if (!parsed.success) return apiResponse({ error: "Dữ liệu đầu vào không hợp lệ." }, 400);

    const wantLive = parsed.data.consent === true && !parsed.data.forceDemo;
    if (wantLive) {
      const status = getServerAiStatus();
      if (!status.hasServerKey) {
        return apiResponse({ error: "Máy chủ chưa bật phân tích AI." }, 422);
      }
      assertExpectedProvider(request, status.configuredProvider);
    }

    const release = wantLive ? requests.acquire() : undefined;
    try {
      const result = await decomposeDish({
        ...parsed.data,
        forceDemo: !wantLive,
        signal: request.signal,
      });
      return apiResponse(result);
    } finally {
      release?.();
    }
  } catch (error) {
    if (error instanceof OfflineDemoUnmatchedError) {
      return apiResponse({
        error: error.message,
        code: error.code,
        suggestedDishes: error.suggestedDishes,
        looksLikePackagedProduct: error.looksLikePackagedProduct,
      }, 422);
    }
    if (error instanceof NonFoodInputError) {
      return apiResponse({
        error: error.message,
        code: error.code,
        ...(error.rejectionReasonEn ? { rejectionReasonEn: error.rejectionReasonEn } : {}),
      }, 422);
    }
    return apiFailure(error instanceof ApiError ? error : undefined);
  }
}
