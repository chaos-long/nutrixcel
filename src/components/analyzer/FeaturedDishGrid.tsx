"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { FEATURED_DEMO_DISHES, findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { useLocale } from "@/lib/i18n/locale";
import { translateDomainText } from "@/lib/i18n/text";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { cn } from "@/lib/utils";

const filters = [
  { nameVi: "Tất cả", nameEn: "All", categories: [] },
  { nameVi: "Món kho", nameEn: "Braised", categories: ["Món kho"] },
  { nameVi: "Món nước", nameEn: "Soups", categories: ["Món canh", "Món nước"] },
  { nameVi: "Món khác", nameEn: "Other", categories: ["Món gỏi", "Món chiên", "Ăn lành mạnh"] },
];

export function FeaturedDishGrid({ onSelectDish }: { onSelectDish: (name: string) => void }) {
  const { locale, t } = useLocale();
  const [filter, setFilter] = useState(filters[0]);
  const { profile, activeMembers } = useHealthProfile();
  const cards = useMemo(() => FEATURED_DEMO_DISHES.map(dish => {
    if (!profile.conditions.length && !profile.medications.length && !profile.allergies.length) return { dish };
    const data = findDemoDishDecomposition(dish.name, 2);
    if (!data?.exactMatch) return { dish };
    const { counts } = runMedicalGuardrail({
      decomposition: data.decomposition,
      activeConditions: profile.conditions, activeMedications: profile.medications,
      activeAllergies: profile.allergies, activeMembers, sourceMode: "demo_offline", providerLabel: "Mẫu",
    });
    return { dish, counts };
  }), [profile, activeMembers]);

  return (
    <section aria-labelledby="gallery-title" className="border-t-2 border-foreground pt-2.5 sm:pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
        <h2 id="gallery-title" className="font-display text-[1.375rem] font-medium leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
          {t("Món Việt quen thuộc", "Familiar Vietnamese dishes")}
        </h2>
        <div role="group" aria-label={t("Lọc theo loại món", "Filter by dish type")} className="flex flex-wrap gap-x-3 gap-y-1 sm:gap-x-4">
          {filters.map(item => (
            <button
              key={item.nameVi}
              type="button"
              aria-pressed={item === filter}
              onClick={() => setFilter(item)}
              className={cn(
                "min-h-8 border-b-2 pb-0.5 text-xs font-medium transition-colors sm:text-sm",
                item === filter
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t(item.nameVi, item.nameEn)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 grid divide-y divide-border border-t border-border sm:mt-3 md:grid-cols-2 md:gap-x-8 md:divide-y-0">
        {cards.filter(({ dish }) => !filter.categories.length || filter.categories.includes(dish.categoryLabel)).map(({ dish, counts }) => {
          const flagged = counts ? counts.blocked + counts.caution : 0;
          return (
            <button
              key={dish.name}
              type="button"
              onClick={() => onSelectDish(dish.name)}
              className="group flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-muted/60 md:border-b md:border-border md:px-2 md:py-3.5"
            >
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary sm:text-base">
                  {translateDomainText(dish.name, locale)}
                </span>
                <span className="block text-xs leading-snug text-muted-foreground sm:text-[13px]">
                  {translateDomainText(dish.hint, locale)}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-0.5 text-right text-xs tabular-nums text-muted-foreground">
                <span>{dish.totalMinutes} {t("phút", "min")}</span>
                {flagged > 0 && (
                  <span className={cn("font-semibold", counts?.blocked ? "text-blocked" : "text-caution")}>
                    {flagged} {t("cần xem", "to review")}
                  </span>
                )}
              </span>
              <ArrowRight aria-hidden="true" size={16} className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
