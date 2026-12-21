"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { calculateBmiAndTdee, hasAdultMeasurements } from "@/lib/health/bmi-tdee";
import { useLocale } from "@/lib/i18n/locale";
import { formatMemberDisplayName } from "@/lib/i18n/presentation";
import { translateDomainText } from "@/lib/i18n/text";
import type { DishAnalysisResult } from "@/lib/medical/types";
import { getMealSlotLabel, getTodayDateKey, MEAL_SLOT_LABELS, sumMealNutrients, type MealSlot } from "@/lib/nutrition/diary-storage";
import { estimateDishNutrition, getDailyClinicalLimits, METRIC_META } from "@/lib/nutrition/estimator";

export function NutritionImpactCard({ result, acceptedSubstitutes }: {
  result: DishAnalysisResult;
  acceptedSubstitutes: ReadonlySet<string>;
}) {
  const { locale, t } = useLocale();
  const { profile, activeMembers, logMeal } = useHealthProfile();
  const [slot, setSlot] = React.useState<MealSlot>("lunch");
  const [memberId, setMemberId] = React.useState("");
  const [version, setVersion] = React.useState("original");
  const member = activeMembers.find(m => m.id === memberId) ?? activeMembers[0];
  const memberDisplayName = formatMemberDisplayName(member, locale);
  const todayKey = getTodayDateKey();
  const today = sumMealNutrients(profile.mealLogs.filter(m => m.dateKey === todayKey && m.memberId === member.id));
  const packaged = result.itemType === "beverage_packaged";
  const canCompare = !packaged && result.counts.blocked + result.counts.caution > 0;
  const adapted = canCompare && version === "adapted";
  const sim = React.useMemo(() => estimateDishNutrition({
    ingredients: result.ingredients, servings: result.servings, itemType: result.itemType,
    acceptedSubstitutes, activeConditions: result.activeConditions,
  }), [result, acceptedSubstitutes]);
  const nutrients = adapted ? sim.perServingAdapted : sim.perServingOriginal;
  const baseline = getDailyClinicalLimits({
    conditions: member.conditions,
    medications: member.medications,
    suggestedCalories: member.id === "self" && hasAdultMeasurements(profile.biometrics)
      ? calculateBmiAndTdee(profile.biometrics).tdee : undefined,
  });

  function logServing() {
    logMeal({
      dateKey: todayKey, mealSlot: slot, memberId: member.id, dishName: result.dishName,
      servings: 1, nutrients,
      avoidedBlockedNames: adapted ? result.ingredients.filter(i => i.severity === "blocked").map(i => i.name) : [],
    });
    const slotLabel = getMealSlotLabel(slot, locale).toLowerCase();
    toast.success(
      t(
        `Đã ghi một phần vào ${slotLabel} hôm nay.`,
        `Logged one serving for today's ${slotLabel}.`
      )
    );
  }

  const hasPrevious = baseline.priorityMetrics.slice(0, 4).some(key => today[key] > 0);

  return (
    <section className="nx-section min-w-0 space-y-2.5 [overflow-wrap:anywhere]" aria-labelledby="nutrition-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="nutrition-heading" className="nx-heading">
          {t("Dinh dưỡng ước tính cho một phần", "Estimated nutrition per serving")}
        </h2>
        <Link href="/diary" className="nx-link">
          {t("Xem nhật ký →", "View diary →")}
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        {canCompare ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Phiên bản để ước tính và ghi nhật ký", "Version to estimate and log")}>
            <Button size="sm" variant="ghost" className={!adapted ? "h-8 border-b-2 border-primary rounded-none px-2 text-primary font-semibold" : "h-8 rounded-none px-2"} aria-pressed={!adapted} onClick={() => setVersion("original")}>
              {t("Công thức gốc", "Original recipe")}
            </Button>
            <Button size="sm" variant="ghost" className={adapted ? "h-8 border-b-2 border-primary rounded-none px-2 text-primary font-semibold" : "h-8 rounded-none px-2"} aria-pressed={adapted} onClick={() => setVersion("adapted")}>
              {t("Mô phỏng điều chỉnh", "Adapted simulation")}
            </Button>
          </div>
        ) : <span />}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-hidden="true">
          {hasPrevious && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-[2px] bg-neutral" />
              {t("Đã ghi hôm nay", "Logged today")}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[2px] bg-primary" />
            {t("Một phần này", "This serving")}
          </span>
        </div>
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        {packaged
          ? t(
              "Đồ uống đóng gói được tính nguyên trạng. Đối chiếu nhãn thực tế vì thành phần có thể khác nhau.",
              "Packaged drinks are calculated as sold. Check the physical label as formulas may vary."
            )
          : adapted
            ? t(
                "Mô phỏng bỏ thành phần bị chặn, dùng các thay thế bạn đã chọn và ước tính mức giảm cho một số thành phần cần hạn chế. Chỉ ghi khi đúng với bữa ăn của bạn.",
                "Simulation removes blocked items, applies selected swaps, and estimates reductions for cautioned items. Log only if it matches your actual meal."
              )
            : t(
                "Dùng đầy đủ nguyên liệu gốc, kể cả thành phần bị chặn. Các thay thế đã chọn chỉ được tính trong bản mô phỏng.",
                "Uses all original ingredients including blocked items. Selected swaps only apply in the adapted simulation."
              )}
      </p>

      <div className="grid grid-cols-1 gap-x-5 gap-y-2.5 border-t border-border pt-2.5 sm:grid-cols-2" aria-live="polite">
        {baseline.priorityMetrics.slice(0, 4).map(key => {
          const meta = METRIC_META[key];
          const label = translateDomainText(meta.shortLabel, locale);
          const logged = today[key];
          const portion = nutrients[key];
          const ref = baseline[key];
          const total = Math.round((logged + portion) * 10) / 10;
          const totalPercent = Math.round((total / ref) * 100);
          const loggedPercent = Math.min(100, Math.max(0, (logged / ref) * 100));
          const portionPercent = Math.min(100 - loggedPercent, Math.max(0, (portion / ref) * 100));
          const aboveReference = total > ref;
          return (
            <div key={key} className="min-w-0 space-y-1 text-sm tabular-nums">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-medium text-foreground">{label}</span>
                <span className="whitespace-nowrap">
                  <strong className="text-base font-semibold text-foreground">{portion}</strong>{" "}
                  <span className="text-xs text-muted-foreground">{meta.unit}</span>
                  {adapted && (
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      ({t("gốc", "orig")} {sim.perServingOriginal[key]})
                    </span>
                  )}
                </span>
              </div>
              <div aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-[2px] bg-muted">
                <span className="bg-neutral" style={{ width: `${loggedPercent}%` }} />
                <span className={aboveReference ? "bg-caution" : "bg-primary"} style={{ width: `${portionPercent}%` }} />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-muted-foreground">
                <span>
                  {logged > 0
                    ? t(
                        `Tổng ${total}/${ref} ${meta.unit} (đã ghi ${logged})`,
                        `Total ${total}/${ref} ${meta.unit} (logged ${logged})`
                      )
                    : t(
                        `Mốc ${ref} ${meta.unit} · ${totalPercent}%`,
                        `Ref ${ref} ${meta.unit} · ${totalPercent}%`
                      )}
                </span>
                {aboveReference && (
                  <span className="font-medium text-caution">
                    {t("Trên mốc so sánh", "Above reference")}
                  </span>
                )}
              </div>
              <span className="sr-only">
                {logged > 0
                  ? t(
                      `${label}: đã ghi ${logged} ${meta.unit}, phần này ${portion} ${meta.unit}, tổng ${total} trên mốc ${ref} ${meta.unit} (${totalPercent}%).${aboveReference ? " Vượt mốc so sánh." : ""}`,
                      `${label}: logged ${logged} ${meta.unit}, this serving ${portion} ${meta.unit}, total ${total} of ${ref} ${meta.unit} reference (${totalPercent}%).${aboveReference ? " Exceeds reference." : ""}`
                    )
                  : t(
                      `${label}: phần này ${portion} ${meta.unit}, tương đương ${totalPercent}% mốc ${ref} ${meta.unit}.${aboveReference ? " Vượt mốc so sánh." : ""}`,
                      `${label}: this serving ${portion} ${meta.unit}, which is ${totalPercent}% of the ${ref} ${meta.unit} reference.${aboveReference ? " Exceeds reference." : ""}`
                    )}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        {t(
          `Tổng dự kiến tính riêng cho ${member.name}. Mốc so sánh chỉ để minh họa, cần được cá nhân hóa bởi chuyên gia. Số liệu dinh dưỡng là ước tính từ bảng tham khảo.`,
          `Projected totals are calculated for ${memberDisplayName}. Reference points are illustrative only and should be personalized by a clinician. Nutrition values are estimates from reference tables.`
        )}
      </p>

      <details className="group border-t border-border py-2 text-xs leading-5 [overflow-wrap:anywhere]">
        <summary className="flex cursor-pointer list-none items-start gap-2 font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            {t(
              `Nguồn số liệu · ${sim.fallbackIngredients.length} ước tính theo nhóm · ${sim.estimatedQuantities.length} lượng quy đổi`,
              `Data sources · ${sim.fallbackIngredients.length} category estimates · ${sim.estimatedQuantities.length} converted quantities`
            )}
          </span>
          <ChevronDown size={15} className="mt-0.5 shrink-0 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <p className="my-1.5 text-muted-foreground">
          {t(
            "Bảng cục bộ chứa số liệu tham khảo chưa kiểm chứng độc lập. Khi thiếu bản ghi, ứng dụng dùng giá trị trung bình của nhóm nguyên liệu.",
            "The local table contains unverified reference values. When a record is missing, the app falls back to the ingredient category average."
          )}
        </p>
        <ul className="divide-y">
          {sim.nutrientSources.map((source, index) => (
            <li key={index} className="py-1">
              <strong>{translateDomainText(source.name, locale)}</strong> · {source.source === "category"
                ? t("Ước tính theo nhóm", "Category estimate")
                : source.sourceUrl ? <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">
                  USDA FoodData Central {source.recordId} <ExternalLink size={11} className="inline" />
                </a> : t(`Bảng cục bộ · ${source.recordId}`, `Local table · ${source.recordId}`)}
              {!!source.fallbackMetrics?.length && (
                <span>
                  {" · "}
                  {t("Ước tính theo nhóm cho ", "Category estimate for ")}
                  {source.fallbackMetrics.map(key => translateDomainText(METRIC_META[key].shortLabel, locale).toLowerCase()).join(", ")}
                </span>
              )}
              {sim.estimatedQuantities.includes(source.name) && (
                <span> · {t("Khối lượng quy đổi", "Converted weight")}</span>
              )}
            </li>
          ))}
        </ul>
      </details>

      <div className="flex flex-wrap items-end gap-2.5 border-t border-border pt-2.5">
        {activeMembers.length > 1 && <label className="grid min-w-0 max-w-full gap-1 text-xs font-medium">{t("Ghi cho", "Log for")}
          <select className="h-10 w-full max-w-full rounded-md border border-input bg-surface px-2 text-sm" value={member.id} onChange={e => setMemberId(e.target.value)}>
            {activeMembers.map(m => <option key={m.id} value={m.id}>{formatMemberDisplayName(m, locale)}</option>)}
          </select>
        </label>}
        <label className="grid min-w-0 gap-1 text-xs font-medium">{t("Bữa ăn", "Meal")}
          <select className="h-10 rounded-md border border-input bg-surface px-2 text-sm" value={slot} onChange={e => setSlot(e.target.value as MealSlot)}>
            {(Object.keys(MEAL_SLOT_LABELS) as MealSlot[]).map(key => (
              <option key={key} value={key}>{getMealSlotLabel(key, locale)}</option>
            ))}
          </select>
        </label>
        <Button className="h-10" onClick={logServing}>{t("Ghi một phần", "Log one serving")}</Button>
      </div>
    </section>
  );
}
