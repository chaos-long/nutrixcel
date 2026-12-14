"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { calculateBmiAndTdee } from "@/lib/health/bmi-tdee";
import { CONDITIONS_MAP } from "@/lib/medical/conditions";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { MEDICATIONS_MAP } from "@/lib/medical/medications";
import {
  getTodayDateKey,
  MEAL_SLOT_LABELS,
  summarizeLast7Days,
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

const QUICK_LOG_DISHES = [
  { name: "Phở bò tái nạm", slot: "breakfast" as MealSlot },
  { name: "Cá kho tộ", slot: "lunch" as MealSlot },
  { name: "Canh chua cá lóc", slot: "lunch" as MealSlot },
  { name: "Ức gà áp chảo bông cải xanh", slot: "dinner" as MealSlot },
];

export default function DiaryPage() {
  const { profile, logMeal, deleteMealLog } = useHealthProfile();
  const [selectedMemberId, setSelectedMemberId] = React.useState(
    profile.activeMemberIds[0] || profile.members[0]?.id || "self"
  );

  React.useEffect(() => {
    if (!profile.members.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(profile.members[0]?.id || "self");
    }
  }, [profile.members, selectedMemberId]);

  const member =
    profile.members.find((m) => m.id === selectedMemberId) ??
    profile.members[0];

  const todayKey = getTodayDateKey();

  const todayMeals = React.useMemo(
    () =>
      profile.mealLogs.filter(
        (l) => l.dateKey === todayKey && l.memberId === member.id
      ),
    [profile.mealLogs, todayKey, member.id]
  );

  const todayTotals = React.useMemo(
    () => sumMealNutrients(todayMeals),
    [todayMeals]
  );

  const summary7d = React.useMemo(
    () => summarizeLast7Days(profile.mealLogs, member.id),
    [profile.mealLogs, member.id]
  );

  const bmiData = React.useMemo(() => {
    const b = profile.biometrics;
    if (b.age >= 5 && b.weightKg >= 20 && b.heightCm >= 100) {
      return calculateBmiAndTdee(b);
    }
    return null;
  }, [profile.biometrics]);

  const limits = React.useMemo(
    () =>
      getDailyClinicalLimits({
        conditions: member.conditions,
        medications: member.medications,
        suggestedCalories: bmiData?.suggestedDailyCalories ?? 1800,
      }),
    [member.conditions, member.medications, bmiData]
  );

  const handleQuickLogSample = (dishName: string, slot: MealSlot) => {
    const matched = findDemoDishDecomposition(dishName, 2);
    if (!matched) return;
    const { decomposition } = matched;
    const audited = runMedicalGuardrail({
      decomposition,
      activeConditions: member.conditions,
      activeMedications: member.medications,
      activeAllergies: member.allergies,
      sourceMode: "demo_offline",
      providerLabel: "Demo",
    });
    const sim = estimateDishNutrition({
      ingredients: audited.ingredients,
      servings: audited.servings,
      acceptedSubstitutes: new Set(),
      activeConditions: member.conditions,
    });
    const avoided = audited.ingredients
      .filter((i) => i.severity === "blocked")
      .map((i) => i.name);

    logMeal({
      dateKey: todayKey,
      mealSlot: slot,
      memberId: member.id,
      dishName: audited.dishName,
      servings: 1,
      nutrients: sim.perServingAdapted,
      avoidedBlockedNames: avoided,
    });
    toast.success(`Đã ghi "${audited.dishName}" vào ${MEAL_SLOT_LABELS[slot].toLowerCase()}.`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      {/* Print-only Clinical Report Header */}
      <div className="hidden print:block border-b border-neutral-300 pb-4 mb-6">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-bold text-neutral-900">
            NUTRIXCEL — PHIẾU THEO DÕI DINH DƯỠNG LÂM SÀNG (7 NGÀY)
          </h1>
          <span className="text-xs text-neutral-500">Ngày xuất: {todayKey}</span>
        </div>
        <p className="mt-1 text-xs text-neutral-700">
          Thành viên: <strong>{member.name}</strong>
          {bmiData ? ` · BMI: ${bmiData.bmi} (${bmiData.asianCategory.label})` : ""}
        </p>
        <p className="text-xs text-neutral-700">
          Bệnh nền:{" "}
          {member.conditions.length > 0
            ? member.conditions.map((c) => CONDITIONS_MAP[c].name).join(", ")
            : "Không"}{" "}
          · Thuốc kê đơn:{" "}
          {member.medications.length > 0
            ? member.medications.map((m) => MEDICATIONS_MAP[m].name).join(", ")
            : "Không"}
        </p>
      </div>

      {/* Screen Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Ngân sách dinh dưỡng ngày &amp; Báo cáo tái khám
          </h1>
          <p className="text-sm text-neutral-500">
            Theo dõi tổng Natri, Đường, Kali, Purin cộng dồn trong ngày theo
            đúng trần bệnh nền — xuất báo cáo 7 ngày mang đi khám bác sĩ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="rounded-full"
          >
            <Printer className="size-3.5" />
            In / Lưu PDF tái khám
          </Button>
          <Link href="/">
            <Button size="sm" className="rounded-full">
              <Plus className="size-3.5" />
              Kiểm duyệt món mới
            </Button>
          </Link>
        </div>
      </header>

      {/* Member selector when household has > 1 member */}
      {profile.members.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <span className="text-xs font-medium text-neutral-500">
            Xem nhật ký của:
          </span>
          {profile.members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMemberId(m.id)}
              className={cn(
                "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                selectedMemberId === m.id
                  ? "bg-neutral-900 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              )}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* Section 1: Today's Clinical Budget Meters */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-neutral-900">
            Hạn mức an toàn hôm nay ({todayKey})
          </h2>
          <span className="text-xs text-neutral-400">
            Trần tự động điều chỉnh theo bệnh nền &amp; thuốc của {member.name}
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {limits.priorityMetrics.map((key: ClinicalMetricKey) => {
            const meta = METRIC_META[key];
            const current = todayTotals[key];
            const max = limits[key];
            const pct = Math.round((current / Math.max(1, max)) * 100);
            const over = current > max;
            const warn = !over && pct >= 75;

            return (
              <div
                key={key}
                className="rounded-2xl border border-neutral-200/80 bg-white p-4 space-y-2.5 tabular-nums"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-700">
                    {meta.label}
                  </span>
                  <Badge
                    variant={over ? "blocked" : warn ? "caution" : "safe"}
                  >
                    {pct}%
                  </Badge>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-neutral-900">
                    {current}
                  </span>
                  <span className="text-xs text-neutral-400">
                    / {max} {meta.unit}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      over
                        ? "bg-red-500"
                        : warn
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                    )}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>

                <p className="text-[11px] text-neutral-500">
                  {limits.reasons[key]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Today's Logged Meals + Quick Demo Logging */}
      <section className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold text-neutral-900">
              Các bữa đã ghi hôm nay ({todayMeals.length})
            </h2>
          </div>

          {todayMeals.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 p-6 text-center space-y-3">
              <p className="text-sm text-neutral-600">
                Chưa có bữa ăn nào được ghi hôm nay. Bạn có thể kiểm duyệt bất kỳ
                món nào ở trang chủ rồi bấm <strong>Ghi vào bữa hôm nay</strong>,
                hoặc bấm thử nhanh bên dưới:
              </p>
              <div className="flex flex-wrap justify-center gap-2 print:hidden">
                {QUICK_LOG_DISHES.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => handleQuickLogSample(d.name, d.slot)}
                    className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50 cursor-pointer"
                  >
                    + {MEAL_SLOT_LABELS[d.slot]}: {d.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-neutral-100">
                {todayMeals.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {MEAL_SLOT_LABELS[entry.mealSlot]}
                        </Badge>
                        <span className="text-sm font-semibold text-neutral-900">
                          {entry.dishName}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 text-xs text-neutral-500 tabular-nums">
                        <span>{entry.nutrients.caloriesKcal} kcal</span>
                        <span>Natri {entry.nutrients.sodiumMg}mg</span>
                        <span>Đường {entry.nutrients.addedSugarG}g</span>
                        <span>Kali {entry.nutrients.potassiumMg}mg</span>
                        <span>Purin {entry.nutrients.purineMg}mg</span>
                      </div>
                      {entry.avoidedBlockedNames.length > 0 && (
                        <p className="text-[11px] text-emerald-700 font-medium">
                          Đã tránh: {entry.avoidedBlockedNames.join(", ")}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteMealLog(entry.id)}
                      className="self-start sm:self-center rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600 cursor-pointer print:hidden"
                      aria-label={`Xóa ${entry.dishName}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3 print:hidden">
                <span className="text-[11px] text-neutral-400 mr-1">
                  Ghi nhanh thêm món:
                </span>
                {QUICK_LOG_DISHES.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => handleQuickLogSample(d.name, d.slot)}
                    className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-200 cursor-pointer"
                  >
                    + {d.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 7-Day Trend & Checkup Summary */}
        <aside className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Tổng hợp 7 ngày gần nhất
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Dữ liệu tóm tắt dùng khi trao đổi với bác sĩ tái khám
            </p>
          </div>

          {/* 7-day Sodium Bar Chart */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-neutral-700">
                Biểu đồ Natri 7 ngày (mg)
              </span>
              <span className="text-[11px] text-neutral-400 tabular-nums">
                Trần: {limits.sodiumMg}mg
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-4">
              {summary7d.days.map((day) => {
                const ratio = Math.min(
                  1,
                  day.totals.sodiumMg / Math.max(1, limits.sodiumMg * 1.2)
                );
                const over = day.totals.sodiumMg > limits.sodiumMg;
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center gap-1 h-full justify-end"
                    title={`${day.shortLabel}: ${day.totals.sodiumMg}mg Natri`}
                  >
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={cn(
                          "w-full rounded-t-md transition-all",
                          day.totals.sodiumMg === 0
                            ? "bg-neutral-100 h-1.5"
                            : over
                              ? "bg-red-500"
                              : "bg-neutral-900"
                        )}
                        style={{
                          height:
                            day.totals.sodiumMg === 0
                              ? "6px"
                              : `${Math.max(14, Math.round(ratio * 100))}%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] tabular-nums text-neutral-400">
                      {day.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <dl className="space-y-2 border-t border-neutral-100 pt-4 text-xs tabular-nums">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Số ngày có ghi nhận</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.activeDayCount} / 7 ngày
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">TB Natri / ngày</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.sodiumMg} mg
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">TB Đường tự do / ngày</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.addedSugarG} g
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">TB Kali / ngày</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.potassiumMg} mg
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Nguyên liệu nguy hiểm đã tránh</dt>
              <dd className="font-bold text-emerald-700">
                {summary7d.totalAvoidedIngredients} lượt chặn
              </dd>
            </div>
          </dl>
        </aside>
      </section>
    </div>
  );
}
