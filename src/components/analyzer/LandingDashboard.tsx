"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/lib/i18n/locale";
import { FeaturedDishGrid } from "./FeaturedDishGrid";
import { RecipePreview } from "./RecipePreview";

export function LandingDashboard({ children, servings, onSelectDish }: {
  children: ReactNode;
  servings: number;
  onSelectDish: (name: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="space-y-4 pt-3 pb-6 sm:space-y-8 sm:pt-7 lg:space-y-10 lg:pt-9">
      <section
        aria-labelledby="landing-heading"
        className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10"
      >
        <div className="min-w-0 space-y-2.5 sm:space-y-4">
          <div className="space-y-1 sm:space-y-2">
            <h1
              id="landing-heading"
              className="font-display text-[2.25rem] font-medium leading-[1.06] tracking-[-0.03em] text-foreground sm:text-[2.75rem] lg:text-[3.5rem]"
            >
              {t("Món này có gì cần lưu ý?", "What should you watch in this dish?")}
            </h1>
            <p className="text-[15px] leading-snug text-muted-foreground sm:text-base sm:leading-relaxed">
              {t(
                "Kiểm tra nguyên liệu theo bệnh nền, thuốc và dị ứng.",
                "Check ingredients against conditions, medications, and allergies."
              )}
            </p>
          </div>
          <div id="landing-search" className="space-y-2.5 pt-0.5 sm:space-y-3 sm:pt-1">
            {children}
          </div>
        </div>
        <RecipePreview servings={servings} onSelect={onSelectDish} />
      </section>
      <FeaturedDishGrid onSelectDish={onSelectDish} />
    </div>
  );
}
