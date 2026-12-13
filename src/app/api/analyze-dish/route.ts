import { NextRequest, NextResponse } from "next/server";
import {
  decomposeDish,
  getServerAiStatus,
  type AiProviderId,
} from "@/lib/ai/providers";
import { AnalyzeDishRequestSchema } from "@/lib/ai/schemas";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";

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

    const { decomposition, sourceMode, providerLabel } = await decomposeDish({
      dishName: parsed.data.dishName,
      servings: parsed.data.servings,
      extraNotes: parsed.data.extraNotes,
      forceDemo: parsed.data.forceDemo,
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
    const message =
      error instanceof Error
        ? error.message
        : "Không thể phân tích món ăn lúc này. Vui lòng thử lại.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
