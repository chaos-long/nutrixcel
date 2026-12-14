"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, KeyRound, ScanBarcode } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActiveConditionsBar } from "@/components/analyzer/ActiveConditionsBar";
import { AdaptedRecipeSteps } from "@/components/analyzer/AdaptedRecipeSteps";
import { AnalysisLoadingState } from "@/components/analyzer/AnalysisLoadingState";
import { DishSearchBox } from "@/components/analyzer/DishSearchBox";
import { FeaturedDishGrid } from "@/components/analyzer/FeaturedDishGrid";
import { IngredientAuditList } from "@/components/analyzer/IngredientAuditList";
import { NutritionImpactCard } from "@/components/analyzer/NutritionImpactCard";
import { VerdictBanner } from "@/components/analyzer/VerdictBanner";
import { AiSettingsDialog } from "@/components/layout/AiSettingsDialog";
import { ShoppingListPanel } from "@/components/shopping/ShoppingListPanel";
import { useHealthProfile } from "@/hooks/use-health-profile";
import {
  CURATED_DEMO_COUNT,
  findDemoDishDecomposition,
} from "@/lib/ai/demo-recipes";
import {
  analyzeDishClient,
  AnalyzeDishClientError,
  type AnalyzeDishErrorCode,
} from "@/lib/client-api";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import type { MealTrayDishEntry } from "@/lib/medical/meal-tray";
import type {
  DishAnalysisResult,
  RawDishDecomposition,
} from "@/lib/medical/types";

interface StructuredAnalysisError {
  message: string;
  code?: AnalyzeDishErrorCode;
  dishName?: string;
  suggestedDishes?: string[];
  looksLikePackagedProduct?: boolean;
}

interface RawLoadedDish {
  id: string;
  decomposition: RawDishDecomposition;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}

interface RawTrayItem extends RawLoadedDish {
  acceptedSubstituteIds: string[];
}

export default function HomePage() {
  const { profile, activeMembers, recordRecentDish } = useHealthProfile();
  const [loading, setLoading] = React.useState(false);
  const [pendingDishName, setPendingDishName] = React.useState<string | null>(
    null
  );
  const abortRef = React.useRef<AbortController | null>(null);
  const [error, setError] = React.useState<StructuredAnalysisError | null>(null);
  const [rawDish, setRawDish] = React.useState<RawLoadedDish | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);
  const [acceptedSubstitutes, setAcceptedSubstitutes] = React.useState<
    Set<string>
  >(() => new Set());
  const [rawMealTray, setRawMealTray] = React.useState<RawTrayItem[]>([]);

  const analysisResult: DishAnalysisResult | null = React.useMemo(() => {
    if (!rawDish) return null;
    return runMedicalGuardrail({
      decomposition: rawDish.decomposition,
      activeConditions: profile.conditions,
      activeMedications: profile.medications,
      activeAllergies: profile.allergies,
      activeMembers,
      sourceMode: rawDish.sourceMode,
      providerLabel: rawDish.providerLabel,
    });
  }, [
    rawDish,
    profile.conditions,
    profile.medications,
    profile.allergies,
    activeMembers,
  ]);

  const evaluatedMealTray: MealTrayDishEntry[] = React.useMemo(() => {
    return rawMealTray.map((item) => ({
      trayItemId: item.id,
      acceptedSubstituteIds:
        rawDish && item.id === rawDish.id
          ? Array.from(acceptedSubstitutes)
          : item.acceptedSubstituteIds,
      result: runMedicalGuardrail({
        decomposition: item.decomposition,
        activeConditions: profile.conditions,
        activeMedications: profile.medications,
        activeAllergies: profile.allergies,
        sourceMode: item.sourceMode,
        providerLabel: item.providerLabel,
      }),
    }));
  }, [
    rawMealTray,
    rawDish,
    acceptedSubstitutes,
    profile.conditions,
    profile.medications,
    profile.allergies,
  ]);

  const inMealTray = Boolean(
    rawDish && rawMealTray.some((item) => item.id === rawDish.id)
  );

  const handleCancelAnalyze = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setPendingDishName(null);
    toast.info("Đã hủy yêu cầu phân tích.");
  }, []);

  const handleAnalyze = async (params: {
    dishName: string;
    servings: number;
    extraNotes?: string;
    preferInstantCurated?: boolean;
    skipCache?: boolean;
  }) => {
    // Instant 0ms fast-path for clicks on the 8 curated homepage photo cards
    if (params.preferInstantCurated && !params.extraNotes?.trim()) {
      const curated = findDemoDishDecomposition(params.dishName, params.servings);
      if (curated) {
        abortRef.current?.abort();
        setLoading(false);
        setPendingDishName(null);
        setError(null);
        const providerLabel = `Demo Offline (${CURATED_DEMO_COUNT} món & đồ uống chuẩn)`;
        const dishId = `${curated.decomposition.dishName.toLowerCase()}-${curated.decomposition.servings}`;
        setRawDish({
          id: dishId,
          decomposition: curated.decomposition,
          sourceMode: "demo_offline",
          providerLabel,
        });
        setAcceptedSubstitutes(new Set());
        recordRecentDish(curated.decomposition.dishName);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setPendingDishName(params.dishName.trim());
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const result = await analyzeDishClient({
        dishName: params.dishName,
        servings: params.servings,
        conditions: profile.conditions,
        medications: profile.medications,
        allergies: profile.allergies,
        activeMembers,
        extraNotes: params.extraNotes,
        forceDemo: params.skipCache ? false : profile.customAi.forceDemo,
        skipCache: params.skipCache,
        signal: controller.signal,
        customAi: profile.customAi.apiKey.trim()
          ? {
              provider: profile.customAi.provider,
              apiKey: profile.customAi.apiKey.trim(),
              model: profile.customAi.model.trim() || undefined,
            }
          : undefined,
      });
      if (controller.signal.aborted) return;

      const decomposition: RawDishDecomposition = {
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
      };

      const dishId = `${result.dishName.toLowerCase()}-${result.servings}`;
      setRawDish({
        id: dishId,
        decomposition,
        sourceMode: result.sourceMode,
        providerLabel: result.providerLabel,
      });
      setAcceptedSubstitutes(new Set());
      recordRecentDish(result.dishName);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (result.counts.blocked > 0) {
        toast.warning(
          `Đã chặn ${result.counts.blocked} nguyên liệu không an toàn với hồ sơ hiện tại.`
        );
      }
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        return;
      }
      if (err instanceof AnalyzeDishClientError) {
        setError({
          message: err.message,
          code: err.code,
          dishName: err.dishName,
          suggestedDishes: err.suggestedDishes,
          looksLikePackagedProduct: err.looksLikePackagedProduct,
        });
        if (err.code !== "OFFLINE_DEMO_UNMATCHED") {
          toast.error(err.message);
        }
      } else {
        const msg =
          err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định.";
        setError({ message: msg });
        toast.error(msg);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
        setPendingDishName(null);
      }
    }
  };

  const toggleSubstitute = React.useCallback((ingredientId: string) => {
    setAcceptedSubstitutes((prev) => {
      const next = new Set(prev);
      if (next.has(ingredientId)) next.delete(ingredientId);
      else next.add(ingredientId);
      return next;
    });
  }, []);

  const handleToggleMealTray = () => {
    if (!rawDish) return;
    setRawMealTray((prev) => {
      const exists = prev.some((i) => i.id === rawDish.id);
      if (exists) {
        toast.info(`Đã bỏ "${rawDish.decomposition.dishName}" khỏi mâm cơm.`);
        return prev.filter((i) => i.id !== rawDish.id);
      }
      if (prev.length >= 4) {
        toast.error("Mỗi mâm cơm gộp tối đa 4 món.");
        return prev;
      }
      toast.success(
        `Đã thêm "${rawDish.decomposition.dishName}" vào mâm cơm (${prev.length + 1} món).`
      );
      return [
        ...prev,
        {
          ...rawDish,
          acceptedSubstituteIds: Array.from(acceptedSubstitutes),
        },
      ];
    });
  };

  const handleRemoveFromTray = (trayItemId: string) => {
    setRawMealTray((prev) => prev.filter((i) => i.id !== trayItemId));
  };

  const renderErrorPanel = (centered = false) => {
    if (!error) return null;

    if (error.code === "OFFLINE_DEMO_UNMATCHED") {
      return (
        <div
          className={`rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5 sm:p-6 space-y-4 ${
            centered ? "mx-auto max-w-3xl text-left" : ""
          }`}
        >
          <div className="space-y-1.5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900">
              Chưa có dữ liệu chuẩn cho &ldquo;{error.dishName}&rdquo; ở chế độ
              Demo Offline
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Để đảm bảo an toàn y khoa, NutriXcel không tự đoán hay bịa nguyên
              liệu khi chưa kết nối AI. Bạn có thể bật Live AI (dùng Google
              Gemini key miễn phí) để phân tích bất kỳ món ăn hay đồ uống nào.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AiSettingsDialog
              trigger={
                <Button type="button" size="sm" className="rounded-full">
                  <KeyRound className="size-3.5" />
                  Bật Live AI (Gemini miễn phí)
                </Button>
              }
            />
            {error.looksLikePackagedProduct && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <Link href="/scanner">
                  <ScanBarcode className="size-3.5" />
                  Soi nhãn &amp; mã vạch sản phẩm
                </Link>
              </Button>
            )}
          </div>

          {error.suggestedDishes && error.suggestedDishes.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200/70 pt-3">
              <p className="text-xs font-medium text-neutral-500">
                Hoặc thử nhanh món/đồ uống đã kiểm duyệt sẵn trong kho offline:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {error.suggestedDishes.map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={loading}
                    onClick={() => handleAnalyze({ dishName: name, servings: 2 })}
                    className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <Alert
        variant={error.code === "NON_FOOD_INPUT" ? "caution" : "blocked"}
        className={centered ? "mx-auto max-w-3xl" : undefined}
      >
        <AlertCircle className="size-4" />
        <div>
          <AlertTitle>
            {error.code === "NON_FOOD_INPUT"
              ? "Đầu vào không phải món ăn hoặc đồ uống"
              : "Không thể phân tích món ăn"}
          </AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </div>
      </Alert>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {!analysisResult ? (
        /* DISCOVERY VIEW: Centered airy hero + 8 studio-lit Vietnamese dish photo cards */
        <div className="space-y-12 py-10 sm:py-14">
          <section className="space-y-6 text-center">
            <div className="space-y-3">
              <h1 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-neutral-900 sm:text-5xl leading-[1.15]">
                Kiểm duyệt món ăn trước khi vào bếp
              </h1>
              <p className="mx-auto max-w-xl text-sm sm:text-base text-neutral-500 leading-relaxed">
                Chọn món bạn muốn nấu — tự động chặn nguyên liệu kỵ bệnh nền &amp;
                tương tác thuốc có dẫn nguồn y khoa.
              </p>
            </div>

            <ActiveConditionsBar />

            <div className="pt-1">
              <DishSearchBox onAnalyze={handleAnalyze} loading={loading} />
            </div>
          </section>

          {renderErrorPanel(true)}

          {loading && pendingDishName ? (
            <AnalysisLoadingState
              dishName={pendingDishName}
              onCancel={handleCancelAnalyze}
            />
          ) : (
            <FeaturedDishGrid
              onSelectDish={(name) =>
                handleAnalyze({
                  dishName: name,
                  servings: 2,
                  preferInstantCurated: true,
                })
              }
              loading={loading}
            />
          )}
        </div>
      ) : (
        /* AUDIT & COOKING VIEW */
        <div className="space-y-6 py-6 sm:py-8">
          <div className="flex flex-col gap-4 border-b border-neutral-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                abortRef.current?.abort();
                setLoading(false);
                setPendingDishName(null);
                setRawDish(null);
              }}
              className="self-start rounded-full px-3 text-neutral-600"
            >
              <ArrowLeft className="size-4" />
              Tất cả món ăn
            </Button>
            <ActiveConditionsBar />
          </div>

          <DishSearchBox
            onAnalyze={handleAnalyze}
            loading={loading}
            initialDish={pendingDishName ?? analysisResult.dishName}
          />

          {renderErrorPanel(false)}

          {loading && pendingDishName ? (
            <AnalysisLoadingState
              dishName={pendingDishName}
              onCancel={handleCancelAnalyze}
            />
          ) : (
            <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_360px] items-start">
              <div className="space-y-6 min-w-0">
                <VerdictBanner
                  result={analysisResult}
                  inMealTray={inMealTray}
                  onAddToMealTray={handleToggleMealTray}
                  loading={loading}
                  onReanalyzeWithAi={() =>
                    handleAnalyze({
                      dishName: analysisResult.dishName,
                      servings: analysisResult.servings,
                      skipCache: true,
                    })
                  }
                />

              <NutritionImpactCard
                result={analysisResult}
                acceptedSubstitutes={acceptedSubstitutes}
              />

              <Tabs defaultValue="all" className="w-full">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="all">Toàn bộ</TabsTrigger>
                  <TabsTrigger value="ingredients">
                    Thành phần ({analysisResult.counts.total})
                  </TabsTrigger>
                  <TabsTrigger value="steps">
                    {analysisResult.steps.length > 0
                      ? `Cách nấu (${analysisResult.steps.length} bước)`
                      : "Lưu ý sử dụng"}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-8">
                  <IngredientAuditList
                    ingredients={analysisResult.ingredients}
                    acceptedSubstitutes={acceptedSubstitutes}
                    onToggleSubstitute={toggleSubstitute}
                  />
                  <AdaptedRecipeSteps
                    steps={analysisResult.steps}
                    ingredients={analysisResult.ingredients}
                    acceptedSubstitutes={acceptedSubstitutes}
                    familySplitGuide={analysisResult.familySplitGuide}
                    itemType={analysisResult.itemType}
                  />
                </TabsContent>

                <TabsContent value="ingredients">
                  <IngredientAuditList
                    ingredients={analysisResult.ingredients}
                    acceptedSubstitutes={acceptedSubstitutes}
                    onToggleSubstitute={toggleSubstitute}
                  />
                </TabsContent>

                <TabsContent value="steps">
                  <AdaptedRecipeSteps
                    steps={analysisResult.steps}
                    ingredients={analysisResult.ingredients}
                    acceptedSubstitutes={acceptedSubstitutes}
                    familySplitGuide={analysisResult.familySplitGuide}
                    itemType={analysisResult.itemType}
                  />
                </TabsContent>
              </Tabs>

              <p className="border-t border-neutral-100 pt-4 text-xs text-neutral-400 leading-relaxed">
                {analysisResult.disclaimer}
              </p>
            </div>

              <ShoppingListPanel
                dishName={analysisResult.dishName}
                servings={analysisResult.servings}
                activeConditions={analysisResult.activeConditions}
                activeMedications={analysisResult.activeMedications}
                ingredients={analysisResult.ingredients}
                acceptedSubstitutes={acceptedSubstitutes}
                onToggleSubstitute={toggleSubstitute}
                mealTray={evaluatedMealTray}
                onRemoveFromTray={handleRemoveFromTray}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
