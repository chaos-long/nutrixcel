"use client";

import { ArrowRight } from "lucide-react";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { useLocale } from "@/lib/i18n/locale";
import { formatLocalizedUnit, getDishDisplayName, getIngredientDisplayName } from "@/lib/i18n/presentation";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { cn } from "@/lib/utils";

export function RecipePreview({ servings, onSelect }: {
  servings: number;
  onSelect: (name: string) => void;
}) {
  const { locale, t } = useLocale();
  const recipe = findDemoDishDecomposition("Phở bò tái nạm", servings)?.decomposition;
  if (!recipe) return null;
  const { counts } = runMedicalGuardrail({
    decomposition: recipe,
    activeConditions: ["hypertension"], activeMedications: [], activeAllergies: [],
    sourceMode: "demo_offline", providerLabel: "Công thức mẫu",
  });
  const flagged = counts.blocked + counts.caution;

  return (
    <aside
      aria-labelledby="recipe-preview-title"
      className="border-t-2 border-foreground pt-2.5 sm:rounded-lg sm:border sm:border-t-2 sm:border-border sm:border-t-foreground sm:bg-surface sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            {t("Hồ sơ ví dụ · Tăng huyết áp", "Sample profile · Hypertension")}
          </p>
          <h2 id="recipe-preview-title" className="font-display text-xl font-medium leading-tight text-foreground sm:text-2xl">
            {getDishDisplayName(recipe, locale)}
          </h2>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <span className="block text-sm font-semibold text-foreground">{recipe.servings} {t("phần", recipe.servings === 1 ? "serving" : "servings")}</span>
          <span className="block text-xs font-medium text-caution">{flagged}/{counts.total} {t("cần xem", "to review")}</span>
        </div>
      </div>

      <dl className="mt-2 divide-y divide-border/80 border-t border-border sm:mt-3">
        {recipe.ingredients.slice(0, 4).map((item, idx) => (
          <div
            key={item.id}
            className={cn(
              "items-baseline justify-between gap-3 py-1.5 text-sm sm:py-2",
              idx >= 2 ? "hidden sm:flex" : "flex"
            )}
          >
            <dt className="min-w-0 truncate text-foreground">{getIngredientDisplayName(item, locale)}</dt>
            <dd className="shrink-0 whitespace-nowrap font-medium tabular-nums text-foreground">
              {item.amount} {formatLocalizedUnit(item.unit, item.amount, locale)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-1.5 flex items-center justify-between border-t border-border/80 pt-1.5 sm:mt-2 sm:pt-2.5">
        <button
          type="button"
          onClick={() => onSelect(recipe.dishName)}
          className="nx-link gap-1.5"
          aria-label={t(
            `Xem đủ ${recipe.ingredients.length} nguyên liệu của công thức mẫu`,
            `View all ${recipe.ingredients.length} ingredients in the sample recipe`
          )}
        >
          {t(`Xem đủ ${recipe.ingredients.length} nguyên liệu`, `View all ${recipe.ingredients.length} ingredients`)} <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
