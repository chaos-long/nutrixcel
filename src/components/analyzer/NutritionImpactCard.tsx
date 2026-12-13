"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownRight, CalendarCheck2, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { calculateBmiAndTdee } from "@/lib/health/bmi-tdee";
import type { DishAnalysisResult } from "@/lib/medical/types";
import {
  getTodayDateKey,
  MEAL_SLOT_LABELS,
  sumMealNutrients,
  type MealSlot,
} from "@/lib/nutrition/diary-storage";
import {
  estimateDishNutrition,
  getDailyClinicalLimits,
  METRIC_META,
  type ClinicalMetricKey,
} from "@/lib/nutrition/estimator";
import { cn } from "@/lib/utils";

interface NutritionImpactCardProps {
  result: DishAnalysisResult;
  acceptedSubstitutes: ReadonlySet<string>;
}

export function NutritionImpactCard({
  result,
  acceptedSubstitutes,
}: NutritionImpactCardProps) {
  const { profile, activeMembers, logMeal } = useHealthProfile();
  const [slot, setSlot] = React.useState<MealSlot>("lunch");
  const [loggedJustNow, setLoggedJustNow] = React.useState(false);

  const primaryMemberId = activeMembers[0]?.id ?? "self";
  const todayKey = getTodayDateKey();

  const todayLoggedNutrients = React.useMemo(() => {
    const todayMeals = profile.mealLogs.filter(
      (m) => m.dateKey === todayKey && m.memberId === primaryMemberId
    );
    return sumMealNutrients(todayMeals);
  }, [profile.mealLogs, todayKey, primaryMemberId]);

  const suggestedCalories = React.useMemo(() => {
    const b = profile.biometrics;
    if (b.age >= 5 && b.weightKg >= 20 && b.heightCm >= 100) {
      return calculateBmiAndTdee(b).suggestedDailyCalories;
    }
    return 1800;
  }, [profile.biometrics]);

  const limits = React.useMemo(
    () =>
      getDailyClinicalLimits({
        conditions: result.activeConditions,
        medications: result.activeMedications,
        suggestedCalories,
      }),
    [result.activeConditions, result.activeMedications, suggestedCalories]
  );

  const sim = React.useMemo(
    () =>
      estimateDishNutrition({
        ingredients: result.ingredients,
        servings: result.servings,
        acceptedSubstitutes,
        activeConditions: result.activeConditions,
      }),
    [result.ingredients, result.servings, acceptedSubstitutes, result.activeConditions]
  );

  const topMetrics: ClinicalMetricKey[] = limits.priorityMetrics.slice(0, 4);

  const handleLogToday = () => {
    const avoided = result.ingredients
      .filter((i) => i.severity === "blocked")
      .map((i) => i.name);

    for (const member of activeMembers) {
      logMeal({
        dateKey: todayKey,
        mealSlot: slot,
        memberId: member.id,
        dishName: result.dishName,
        servings: 1,
        nutrients: sim.perServingAdapted,
        avoidedBlockedNames: avoided,
      });
    }

    setLoggedJustNow(true);
    toast.success(
      `Đã ghi "${result.dishName}" vào ${MEAL_SLOT_LABELS[slot].toLowerCase()} hôm nay!`
    );
    setTimeout(() => setLoggedJustNow(false), 2500);
  };

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-neutral-900">
            Mô phỏng dinh dưỡng (1 phần ăn) &amp; Tác động ngân sách ngày
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Ước tính từ Bảng thành phần thực phẩm VN · Tự cập nhật khi gạt công
            tắc thay thế
          </p>
        </div>
        <Link
          href="/diary"
          className="text-xs font-semibold text-neutral-700 hover:text-neutral-900 hover:underline shrink-0"
        >
          Xem Nhật ký ngày →
        </Link>
      </div>

      {/* 4 Priority Clinical Metrics Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {topMetrics.map((key) => {
          const meta = METRIC_META[key];
          const orig = sim.perServingOriginal[key];
          const adapted = sim.perServingAdapted[key];
          const delta = sim.deltaPercent[key];
          const limit = limits[key];
          const todayBefore = todayLoggedNutrients[key];
          const projectedTotal = Math.round((todayBefore + adapted) * 10) / 10;
          const pctOfDaily = Math.min(
            140,
            Math.round((projectedTotal / Math.max(1, limit)) * 100)
          );
          const overLimit = projectedTotal > limit;
          const nearLimit = !overLimit && pctOfDaily >= 75;

          return (
            <div
              key={key}
              className="rounded-xl bg-neutral-50/90 p-3.5 space-y-2 tabular-nums"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-neutral-500">
                  {meta.shortLabel}
                </span>
                {delta <= -5 && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    <ArrowDownRight className="size-2.5" />
                    {delta}%
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-neutral-900">
                  {adapted}
                </span>
                <span className="text-xs text-neutral-500">{meta.unit}</span>
                {orig !== adapted && (
                  <span className="text-[11px] line-through text-neutral-400">
                    {orig}
                  </span>
                )}
              </div>

              {/* Projected daily bar */}
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      overLimit
                        ? "bg-red-500"
                        : nearLimit
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                    )}
                    style={{ width: `${Math.min(100, pctOfDaily)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span
                    className={cn(
                      "font-medium",
                      overLimit
                        ? "text-red-600 font-semibold"
                        : nearLimit
                          ? "text-amber-700"
                          : "text-neutral-500"
                    )}
                  >
                    {overLimit
                      ? `Vượt trần (${pctOfDaily}%)`
                      : `Cả ngày: ${projectedTotal}/${limit}`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 1-Click Log into Daily Clinical Budget */}
      <div className="flex flex-col gap-2.5 border-t border-neutral-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 mr-1">
            <CalendarCheck2 className="size-3.5" />
            Ghi vào bữa hôm nay:
          </span>
          {(Object.keys(MEAL_SLOT_LABELS) as MealSlot[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlot(s)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                slot === s
                  ? "bg-neutral-900 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70"
              )}
            >
              {MEAL_SLOT_LABELS[s].replace("Bữa ", "")}
            </button>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant={loggedJustNow ? "secondary" : "default"}
          onClick={handleLogToday}
          className="rounded-xl self-start sm:self-auto"
        >
          {loggedJustNow ? (
            <>
              <Check className="size-3.5 text-emerald-600" />
              Đã lưu vào Nhật ký
            </>
          ) : (
            <>
              <Plus className="size-3.5" />
              Ghi {MEAL_SLOT_LABELS[slot].toLowerCase()}
            </>
          )}
        </Button>
      </div>
    </section>
  );
}
