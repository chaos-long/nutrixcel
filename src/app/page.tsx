"use client";

import * as React from "react";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActiveConditionsBar } from "@/components/analyzer/ActiveConditionsBar";
import { AdaptedRecipeSteps } from "@/components/analyzer/AdaptedRecipeSteps";
import { DishSearchBox } from "@/components/analyzer/DishSearchBox";
import { FeaturedDishGrid } from "@/components/analyzer/FeaturedDishGrid";
import { IngredientAuditList } from "@/components/analyzer/IngredientAuditList";
import { NutritionImpactCard } from "@/components/analyzer/NutritionImpactCard";
import { VerdictBanner } from "@/components/analyzer/VerdictBanner";
import { ShoppingListPanel } from "@/components/shopping/ShoppingListPanel";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import type { MealTrayDishEntry } from "@/lib/medical/meal-tray";
import type {
  DishAnalysisResult,
  RawDishDecomposition,
} from "@/lib/medical/types";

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
  const [error, setError] = React.useState<string | null>(null);
  const [rawDish, setRawDish] = React.useState<RawLoadedDish | null>(null);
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

  const handleAnalyze = async (params: {
    dishName: string;
    servings: number;
    extraNotes?: string;
  }) => {
    setLoading(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (profile.customAi.apiKey.trim()) {
        headers["x-custom-ai-provider"] = profile.customAi.provider;
        headers["x-custom-ai-key"] = profile.customAi.apiKey.trim();
        if (profile.customAi.model.trim()) {
          headers["x-custom-ai-model"] = profile.customAi.model.trim();
        }
      }

      const res = await fetch("/api/analyze-dish", {
        method: "POST",
        headers,
        body: JSON.stringify({
          dishName: params.dishName,
          servings: params.servings,
          conditions: profile.conditions,
          medications: profile.medications,
          allergies: profile.allergies,
          extraNotes: params.extraNotes,
          forceDemo: profile.customAi.forceDemo,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể phân tích món ăn.");
      }

      const result = data as DishAnalysisResult;
      const decomposition: RawDishDecomposition = {
        dishName: result.dishName,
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
      const msg =
        err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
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

          {error && (
            <Alert variant="blocked" className="mx-auto max-w-3xl">
              <AlertCircle className="size-4" />
              <div>
                <AlertTitle>Không thể phân tích món ăn</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <FeaturedDishGrid
            onSelectDish={(name) => handleAnalyze({ dishName: name, servings: 2 })}
            loading={loading}
          />
        </div>
      ) : (
        /* AUDIT & COOKING VIEW */
        <div className="space-y-6 py-6 sm:py-8">
          <div className="flex flex-col gap-4 border-b border-neutral-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRawDish(null)}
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
            initialDish={analysisResult.dishName}
          />

          {error && (
            <Alert variant="blocked">
              <AlertCircle className="size-4" />
              <div>
                <AlertTitle>Không thể phân tích món ăn</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_360px] items-start">
            <div className="space-y-6 min-w-0">
              <VerdictBanner
                result={analysisResult}
                inMealTray={inMealTray}
                onAddToMealTray={handleToggleMealTray}
              />

              <NutritionImpactCard
                result={analysisResult}
                acceptedSubstitutes={acceptedSubstitutes}
              />

              <Tabs defaultValue="all" className="w-full">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="all">Toàn bộ</TabsTrigger>
                  <TabsTrigger value="ingredients">
                    Nguyên liệu ({analysisResult.counts.total})
                  </TabsTrigger>
                  <TabsTrigger value="steps">
                    Cách nấu ({analysisResult.steps.length} bước)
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
        </div>
      )}
    </div>
  );
}
