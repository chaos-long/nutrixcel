"use client";

import * as React from "react";
import Link from "next/link";
import { ScanBarcode, Split } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type {
  AdaptedRecipeStep,
  AuditedIngredient,
  FamilySplitGuide,
  ItemType,
} from "@/lib/medical/types";
import { cn } from "@/lib/utils";

interface AdaptedRecipeStepsProps {
  steps: AdaptedRecipeStep[];
  ingredients: AuditedIngredient[];
  acceptedSubstitutes: ReadonlySet<string>;
  familySplitGuide: FamilySplitGuide | null;
  itemType?: ItemType;
}

export function AdaptedRecipeSteps({
  steps,
  ingredients,
  acceptedSubstitutes,
  familySplitGuide,
  itemType = "cooked_dish",
}: AdaptedRecipeStepsProps) {
  const [completedSteps, setCompletedSteps] = React.useState<Set<number>>(
    () => new Set()
  );

  React.useEffect(() => {
    setCompletedSteps(new Set());
  }, [steps]);

  const ingredientById = React.useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const toggleStep = (num: number) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  if (steps.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-5 space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-neutral-900">
            {itemType === "beverage_packaged"
              ? "Sản phẩm đóng gói — Không cần bước nấu"
              : "Thực phẩm dùng trực tiếp"}
          </h3>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Thành phần phía trên được đối chiếu theo công thức thương mại phổ
            biến. Để kiểm tra chính xác phụ gia INS/E-number và định lượng đường,
            natri in trên lon/hộp thực tế bạn đang cầm, hãy dùng công cụ Soi nhãn.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href="/scanner">
            <ScanBarcode className="size-3.5" />
            Mở Soi nhãn &amp; Mã vạch
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-base font-bold text-neutral-900">
          Hướng dẫn nấu đã điều chỉnh
        </h3>
        <span className="text-xs tabular-nums text-neutral-400">
          Hoàn thành {completedSteps.size}/{steps.length} bước
        </span>
      </div>

      {/* Family Split-Cooking highlight */}
      {familySplitGuide && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <Split className="size-3.5" />
            Mẹo nấu 1 mâm cho cả nhà — {familySplitGuide.headline}
          </div>
          <p className="text-xs text-neutral-700 leading-relaxed">
            {familySplitGuide.instructions}
          </p>
        </div>
      )}

      <ol className="space-y-3">
        {steps.map((step) => {
          const isDone = completedSteps.has(step.stepNumber);
          const isSplitPoint =
            familySplitGuide?.canSplit &&
            familySplitGuide.splitBeforeStepNumber === step.stepNumber;

          return (
            <li
              key={step.stepNumber}
              className={cn(
                "rounded-2xl border border-neutral-200/80 p-5 transition-colors",
                isDone ? "bg-neutral-50/80" : "bg-white"
              )}
            >
              {isSplitPoint && (
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                  <Split className="size-3" />
                  Điểm tách nồi: Múc riêng phần người bệnh trước bước này
                </div>
              )}

              <div className="flex items-start gap-3.5">
                <Checkbox
                  checked={isDone}
                  onCheckedChange={() => toggleStep(step.stepNumber)}
                  className="mt-0.5"
                  aria-label={`Hoàn thành bước ${step.stepNumber}`}
                />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-neutral-100 text-xs font-bold tabular-nums text-neutral-700">
                      {step.stepNumber}
                    </span>
                    <h4
                      className={cn(
                        "text-sm font-semibold",
                        isDone
                          ? "line-through text-neutral-400"
                          : "text-neutral-900"
                      )}
                    >
                      {step.title}
                    </h4>
                  </div>

                  <p
                    className={cn(
                      "text-sm leading-relaxed",
                      isDone ? "text-neutral-400" : "text-neutral-600"
                    )}
                  >
                    {step.instruction}
                  </p>

                  {step.adaptations.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {step.adaptations.map((adapt) => {
                        const ing = ingredientById.get(adapt.ingredientId);
                        const usingSub =
                          ing &&
                          acceptedSubstitutes.has(ing.id) &&
                          ing.recommendedSubstitute;

                        return (
                          <div
                            key={`${step.stepNumber}-${adapt.ingredientId}`}
                            className={cn(
                              "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                              usingSub
                                ? "bg-emerald-50/80 text-emerald-950"
                                : adapt.severity === "blocked"
                                  ? "bg-red-50/70 text-red-950"
                                  : "bg-amber-50/70 text-amber-950"
                            )}
                          >
                            {usingSub && ing.recommendedSubstitute ? (
                              <>
                                <span className="font-semibold">
                                  Đã thay {ing.name} →{" "}
                                  {ing.recommendedSubstitute.name}:
                                </span>{" "}
                                {ing.recommendedSubstitute.cookingTip}
                              </>
                            ) : (
                              adapt.note
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
