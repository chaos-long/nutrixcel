"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { calculateBmiAndTdee, hasAdultMeasurements } from "@/lib/health/bmi-tdee";
import { useLocale } from "@/lib/i18n/locale";
import { formatMemberDisplayName } from "@/lib/i18n/presentation";
import { translateDomainText } from "@/lib/i18n/text";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import {
  getMealSlotLabel,
  getTodayDateKey,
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
  const { locale, t } = useLocale();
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
    if (member.id === "self" && hasAdultMeasurements(b)) {
      return calculateBmiAndTdee(b);
    }
    return null;
  }, [profile.biometrics, member.id]);

  const limits = React.useMemo(
    () =>
      getDailyClinicalLimits({
        conditions: member.conditions,
        medications: member.medications,
        suggestedCalories: bmiData?.tdee ?? 1800,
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
      itemType: audited.itemType,
      ingredients: audited.ingredients,
      servings: audited.servings,
      acceptedSubstitutes: new Set(),
      activeConditions: member.conditions,
    });

    logMeal({
      dateKey: todayKey,
      mealSlot: slot,
      memberId: member.id,
      dishName: audited.dishName,
      servings: 1,
      nutrients: sim.perServingOriginal,
      avoidedBlockedNames: [],
    });
    const displayDish = translateDomainText(audited.dishName, locale);
    const slotLabel = getMealSlotLabel(slot, locale).toLowerCase();
    toast.success(
      t(
        `Đã ghi "${audited.dishName}" vào ${slotLabel}.`,
        `Logged "${displayDish}" for ${slotLabel}.`
      )
    );
  };

  return (
    <div className="nx-wrap space-y-6 py-6 sm:py-8">
      <section className="hidden print:block">
        <h1 className="text-xl font-bold">
          {t("NutriXcel · Nhật ký dinh dưỡng 7 ngày", "NutriXcel · 7-day nutrition diary")}
        </h1>
        <p className="my-3 text-sm">
          {t(
            "Tổng ước tính theo ngày từ các bữa đã ghi. Dấu gạch ngang là ngày chưa ghi bữa nào.",
            "Estimated daily totals from logged meals. A dash indicates no meals were logged."
          )}
        </p>
        <table className="w-full text-right text-xs tabular-nums">
          <thead><tr>
            <th scope="col" className="text-left">{t("Ngày", "Date")}</th>
            {Object.entries(METRIC_META).map(([key, meta]) => (
              <th key={key} scope="col" className="p-2">
                {translateDomainText(meta.shortLabel, locale)} ({meta.unit})
              </th>
            ))}
          </tr></thead>
          <tbody>{summary7d.days.map(day => (
            <tr key={day.dateKey} className="border-t">
              <th scope="row" className="text-left">{day.dateKey}</th>
              {(Object.keys(METRIC_META) as ClinicalMetricKey[]).map(key => (
                <td key={key} className="p-2">{day.meals.length ? day.totals[key] : "—"}</td>
              ))}
            </tr>
          ))}</tbody>
        </table>
      </section>

      {/* Screen Header */}
      <header className="flex flex-col gap-4 border-t-2 border-foreground pt-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div className="space-y-1.5">
          <h1 className="nx-title text-foreground">
            {t("Nhật ký dinh dưỡng", "Nutrition diary")}
          </h1>
          <p className="max-w-lg text-sm leading-6 text-muted-foreground">
            {t(
              "Các số liệu là ước tính. Bản in chỉ gồm tổng theo ngày trong 7 ngày gần nhất.",
              "All values are estimates. Printouts include only daily totals from the last 7 days."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="size-3.5" aria-hidden="true" />
            {t("In / Lưu PDF", "Print / Save PDF")}
          </Button>
          <Button asChild size="sm">
            <Link href="/">
              <Plus className="size-3.5" aria-hidden="true" />
              {t("Kiểm tra món mới", "Check a dish")}
            </Link>
          </Button>
        </div>
      </header>

      {/* Member selector when household has > 1 member */}
      {profile.members.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <span className="text-xs font-medium text-neutral-500">
            {t("Xem nhật ký của:", "Viewing diary for:")}
          </span>
          {profile.members.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={selectedMemberId === m.id}
              onClick={() => setSelectedMemberId(m.id)}
              className={cn(
                "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                selectedMemberId === m.id
                  ? "bg-neutral-900 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              )}
            >
              {formatMemberDisplayName(m, locale)}
            </button>
          ))}
        </div>
      )}

      {/* Section 1: Today's Clinical Budget Meters */}
      <section className="space-y-3 print:hidden">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-neutral-900">
            {t(`Tổng ước tính hôm nay (${todayKey})`, `Estimated totals today (${todayKey})`)}
          </h2>
          <span className="text-xs text-neutral-400">
            {t(`Mốc so sánh minh họa cho ${member.name}`, `Illustrative reference for ${formatMemberDisplayName(member, locale)}`)}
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
                    {translateDomainText(meta.label, locale)}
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

                <div className="h-1.5 w-full overflow-hidden bg-muted">
                  <div
                    className={cn(
                      "h-full transition-all",
                      over
                        ? "bg-blocked"
                        : warn
                          ? "bg-caution"
                          : "bg-primary"
                    )}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>

                <p className="text-[11px] text-neutral-500">
                  {key === "caloriesKcal" && bmiData
                    ? t("Theo TDEE ước tính", "Based on estimated TDEE")
                    : t("Mốc giả định, cần đối chiếu với chuyên gia", "Illustrative reference; consult a clinician")}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Today's Logged Meals + Quick Demo Logging */}
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] items-start print:hidden">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold text-neutral-900">
              {t(`Các bữa đã ghi hôm nay (${todayMeals.length})`, `Meals logged today (${todayMeals.length})`)}
            </h2>
          </div>

          {todayMeals.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 p-6 text-center space-y-3">
              <p className="text-sm text-neutral-600">
                {t(
                  "Bạn chưa ghi bữa nào hôm nay. Ghi nhanh một phần theo công thức mẫu gốc hoặc kiểm tra món ở trang chủ.",
                  "No meals logged today. Quick-log a sample serving or check a dish on the home page."
                )}
              </p>
              <div className="flex flex-wrap justify-center gap-2 print:hidden">
                {QUICK_LOG_DISHES.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => handleQuickLogSample(d.name, d.slot)}
                    className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50 cursor-pointer"
                  >
                    + {getMealSlotLabel(d.slot, locale)}: {translateDomainText(d.name, locale)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-neutral-100">
                {todayMeals.map((entry) => {
                  const displayDishName = translateDomainText(entry.dishName, locale);
                  return (
                    <li
                      key={entry.id}
                      className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">
                            {getMealSlotLabel(entry.mealSlot, locale)}
                          </Badge>
                          <span className="text-sm font-semibold text-neutral-900">
                            {displayDishName}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 text-xs text-neutral-500 tabular-nums">
                          <span>{entry.nutrients.caloriesKcal} kcal</span>
                          <span>{t("Natri", "Sodium")} {entry.nutrients.sodiumMg}mg</span>
                          <span>{t("Đường", "Sugar")} {entry.nutrients.addedSugarG}g</span>
                          <span>{t("Kali", "Potassium")} {entry.nutrients.potassiumMg}mg</span>
                          <span>{t("Purin", "Purine")} {entry.nutrients.purineMg}mg</span>
                        </div>
                        {entry.avoidedBlockedNames.length > 0 && (
                          <p className="text-[11px] text-emerald-700 font-medium">
                            {t("Loại khỏi mô phỏng", "Excluded in simulation")} ·{" "}
                            {entry.avoidedBlockedNames.map(n => translateDomainText(n, locale)).join(", ")}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteMealLog(entry.id)}
                        className="self-start sm:self-center rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600 cursor-pointer print:hidden"
                        aria-label={t(`Xóa ${entry.dishName}`, `Remove ${displayDishName}`)}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3 print:hidden">
                <span className="text-[11px] text-neutral-400 mr-1">
                  {t("Ghi nhanh một phần mẫu gốc", "Quick-log a sample serving")}
                </span>
                {QUICK_LOG_DISHES.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => handleQuickLogSample(d.name, d.slot)}
                    className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-200 cursor-pointer"
                  >
                    + {translateDomainText(d.name, locale)}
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
              {t("Tổng hợp 7 ngày gần nhất", "Last 7 days summary")}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {t("Trung bình chỉ tính các ngày đã ghi bữa.", "Averages include only days with logged meals.")}
            </p>
          </div>

          {/* 7-day Sodium Bar Chart */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-neutral-700">
                {t("Biểu đồ Natri 7 ngày (mg)", "7-day sodium chart (mg)")}
              </span>
              <span className="text-[11px] text-neutral-400 tabular-nums">
                {t("Mốc", "Ref")} {limits.sodiumMg} mg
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
                    title={`${day.shortLabel}: ${day.totals.sodiumMg}mg ${t("Natri", "Sodium")}`}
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
              <dt className="text-neutral-500">{t("Số ngày có ghi nhận", "Logged days")}</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.activeDayCount} / 7 {t("ngày", "days")}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">{t("TB Natri / ngày", "Avg. sodium / day")}</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.sodiumMg} mg
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">{t("TB Đường tự do / ngày", "Avg. added sugar / day")}</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.addedSugarG} g
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">{t("TB Kali / ngày", "Avg. potassium / day")}</dt>
              <dd className="font-semibold text-neutral-900">
                {summary7d.averages.potassiumMg} mg
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">{t("Thành phần loại khỏi mô phỏng", "Items excluded in simulation")}</dt>
              <dd className="font-bold text-emerald-700">
                {summary7d.totalAvoidedIngredients} {t("lượt", "items")}
              </dd>
            </div>
          </dl>
        </aside>
      </section>
    </div>
  );
}
