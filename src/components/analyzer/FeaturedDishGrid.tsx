"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { useHealthProfile } from "@/hooks/use-health-profile";
import {
  FEATURED_DEMO_DISHES,
  findDemoDishDecomposition,
} from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { cn } from "@/lib/utils";

interface FeaturedDishGridProps {
  onSelectDish: (dishName: string) => void;
  loading: boolean;
}

/**
 * Modern editorial Vietnamese dish photo gallery (Airbnb / NYT Cooking inspired).
 * Every card live-computes a real-time clinical safety badge against the user's
 * active conditions, medications, and allergies in <1ms.
 */
export function FeaturedDishGrid({
  onSelectDish,
  loading,
}: FeaturedDishGridProps) {
  const { profile } = useHealthProfile();

  const cards = React.useMemo(() => {
    const activeConditions = profile.conditions;
    const activeMedications = profile.medications;
    const activeAllergies = profile.allergies;

    return FEATURED_DEMO_DISHES.flatMap((dish) => {
      const matched = findDemoDishDecomposition(dish.name, 2);
      if (!matched) return [];
      const { decomposition } = matched;
      const audit = runMedicalGuardrail({
        decomposition,
        activeConditions,
        activeMedications,
        activeAllergies,
        sourceMode: "demo_offline",
        providerLabel: "Preview",
      });

      const hasMedFlag = audit.ingredients.some((i) =>
        i.flags.some((f) => f.flagType === "medication")
      );

      return [
        {
          ...dish,
          blocked: audit.counts.blocked,
          caution: audit.counts.caution,
          verdict: audit.verdict,
          hasMedFlag,
        },
      ];
    });
  }, [profile.conditions, profile.medications, profile.allergies]);

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">
            Món Việt phổ biến
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Chọn nhanh một món để xem nguyên liệu bị chặn, cách tách nồi và mua
            nguyên liệu an toàn
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((dish) => {
          const badgeStyle =
            dish.blocked > 0
              ? {
                  dot: "bg-red-500",
                  text: "text-red-700",
                  label: dish.hasMedFlag
                    ? `Kỵ thuốc · Chặn ${dish.blocked}`
                    : `Chặn ${dish.blocked} mục`,
                }
              : dish.caution > 0
                ? {
                    dot: "bg-amber-500",
                    text: "text-amber-800",
                    label: `Lưu ý ${dish.caution} mục`,
                  }
                : {
                    dot: "bg-emerald-500",
                    text: "text-emerald-700",
                    label: "An toàn",
                  };

          return (
            <button
              key={dish.name}
              type="button"
              disabled={loading}
              onClick={() => onSelectDish(dish.name)}
              className="group flex flex-col text-left cursor-pointer disabled:opacity-50 focus:outline-none"
            >
              {/* Crisp 4:3 food photography */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-neutral-100 ring-1 ring-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={dish.imageUrl}
                  alt={dish.name}
                  className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                {/* Live floating safety badge */}
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md shadow-xs">
                  <span className={cn("size-1.5 rounded-full", badgeStyle.dot)} />
                  <span className={badgeStyle.text}>{badgeStyle.label}</span>
                </div>
              </div>

              {/* Clean Airbnb-style card caption */}
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-neutral-900 group-hover:underline decoration-neutral-400 underline-offset-4 truncate">
                  {dish.name}
                </h3>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-neutral-500">
                  <Clock className="size-3" />
                  {dish.totalMinutes}p
                </span>
              </div>
              <p className="mt-0.5 text-xs text-neutral-500 line-clamp-1">
                {dish.hint}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
