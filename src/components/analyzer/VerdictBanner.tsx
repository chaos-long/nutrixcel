"use client";

import Link from "next/link";
import { Check, Clock, Package, Plus, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDishImageUrl } from "@/lib/ai/demo-recipes";
import type { DishAnalysisResult } from "@/lib/medical/types";
import { cn } from "@/lib/utils";

interface VerdictBannerProps {
  result: DishAnalysisResult;
  inMealTray: boolean;
  onAddToMealTray: () => void;
  onReanalyzeWithAi?: () => void;
  loading?: boolean;
}

export function VerdictBanner({
  result,
  inMealTray,
  onAddToMealTray,
  onReanalyzeWithAi,
  loading = false,
}: VerdictBannerProps) {
  const imageUrl = getDishImageUrl(result.dishName);

  const verdictBadge =
    result.verdict === "high_risk"
      ? { dot: "bg-red-500", bg: "bg-red-50 text-red-700", label: "Rủi ro cao" }
      : result.verdict === "needs_modification"
        ? {
            dot: "bg-amber-500",
            bg: "bg-amber-50 text-amber-800",
            label: "Cần điều chỉnh",
          }
        : {
            dot: "bg-emerald-500",
            bg: "bg-emerald-50 text-emerald-700",
            label: "An toàn",
          };

  return (
    <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {imageUrl && (
          <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-neutral-100 ring-1 ring-black/5 sm:aspect-square sm:w-28">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={result.dishName}
              className="size-full object-cover"
            />
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  verdictBadge.bg
                )}
              >
                <span className={cn("size-1.5 rounded-full", verdictBadge.dot)} />
                {verdictBadge.label}
              </span>
              {result.itemType === "beverage_packaged" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">
                  <Package className="size-3" />
                  Đồ uống / Đóng gói
                </span>
              ) : result.prepTimeMinutes + result.cookTimeMinutes > 0 ? (
                <span className="inline-flex items-center gap-1 text-xs text-neutral-500 tabular-nums">
                  <Clock className="size-3.5" />
                  {result.prepTimeMinutes + result.cookTimeMinutes} phút
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-xs text-neutral-500 tabular-nums">
                <Users className="size-3.5" />
                {result.servings} phần
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  result.sourceMode === "live_ai"
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                    : "border-neutral-200 bg-neutral-50 text-neutral-600"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    result.sourceMode === "live_ai"
                      ? "bg-emerald-500"
                      : "bg-neutral-400"
                  )}
                />
                {result.sourceMode === "live_ai"
                  ? `Live AI · ${result.providerLabel}`
                  : "Kho chuẩn Offline"}
              </span>
              {result.sourceMode === "demo_offline" && onReanalyzeWithAi && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={onReanalyzeWithAi}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="size-3" />
                  Tách lại bằng Live AI
                </button>
              )}
            </div>

            <Button
              type="button"
              variant={inMealTray ? "secondary" : "outline"}
              size="sm"
              onClick={onAddToMealTray}
              className="rounded-full"
            >
              {inMealTray ? (
                <>
                  <Check className="size-3.5 text-emerald-600" />
                  Đã trong mâm cơm
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  Gộp mâm cơm
                </>
              )}
            </Button>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900">
            {result.dishName}
          </h2>
          <p className="text-sm font-medium text-neutral-800">
            {result.verdictHeadline}
          </p>
          <p className="text-sm text-neutral-500 leading-relaxed">
            {result.verdictSummary}
          </p>
          {result.summary && (
            <p className="text-xs text-neutral-400 leading-relaxed pt-0.5">
              {result.summary}
            </p>
          )}
        </div>
      </div>

      {/* Clean horizontal summary footer */}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-neutral-100 pt-4 text-sm tabular-nums">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-red-500" />
          <span className="font-bold text-neutral-900">
            {result.counts.blocked}
          </span>
          <span className="text-xs text-neutral-500">bị chặn</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-amber-500" />
          <span className="font-bold text-neutral-900">
            {result.counts.caution}
          </span>
          <span className="text-xs text-neutral-500">cần hạn chế</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span className="font-bold text-neutral-900">
            {result.counts.safe}
          </span>
          <span className="text-xs text-neutral-500">an toàn</span>
        </div>

        <Link
          href="/medical-sources"
          className="ml-auto text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
        >
          {result.citationsUsed.length} nguồn y khoa →
        </Link>
      </div>
    </div>
  );
}
