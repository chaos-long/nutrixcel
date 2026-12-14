"use client";

import * as React from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AnalysisLoadingStateProps {
  dishName: string;
  onCancel: () => void;
}

const PROGRESS_STEPS = [
  {
    label: "Tách nguyên liệu & phân loại món bằng AI",
    thresholdMs: 0,
  },
  {
    label: "Đối chiếu bệnh nền, tương tác thuốc & dị ứng",
    thresholdMs: 750,
  },
  {
    label: "Tính định lượng dinh dưỡng & giỏ đi chợ sạch",
    thresholdMs: 1800,
  },
];

export function AnalysisLoadingState({
  dishName,
  onCancel,
}: AnalysisLoadingStateProps) {
  const [elapsedMs, setElapsedMs] = React.useState(0);

  React.useEffect(() => {
    const start = performance.now();
    setElapsedMs(0);
    const id = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);
    return () => window.clearInterval(id);
  }, [dishName]);

  const activeStepIndex =
    elapsedMs >= PROGRESS_STEPS[2].thresholdMs
      ? 2
      : elapsedMs >= PROGRESS_STEPS[1].thresholdMs
        ? 1
        : 0;

  // Smooth asymptotic progress bar (reaches ~92% smoothly, never looks stuck)
  const progressPct = Math.min(92, Math.round((1 - Math.exp(-elapsedMs / 2400)) * 95));
  const secondsLabel = (elapsedMs / 1000).toFixed(1);

  return (
    <div
      className="space-y-6 pt-2"
      role="status"
      aria-live="polite"
      aria-label={`Đang phân tích ${dishName}`}
    >
      {/* Active progress status header */}
      <div className="rounded-2xl border border-neutral-200/90 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-neutral-900 text-white">
              <Loader2 className="size-4.5 animate-spin" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-neutral-900 truncate">
                Đang kiểm duyệt &ldquo;{dishName}&rdquo;
              </p>
              <p className="text-xs text-neutral-500 tabular-nums">
                Đang xử lý với AI &amp; Bộ luật Y khoa · {secondsLabel}s
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="rounded-full text-xs"
          >
            <X className="size-3.5" />
            Hủy
          </Button>
        </div>

        {/* Clean thin progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className="h-full rounded-full bg-neutral-900 transition-all duration-200 ease-out"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        {/* 3 staged clinical progress indicators */}
        <div className="grid gap-2 sm:grid-cols-3">
          {PROGRESS_STEPS.map((step, idx) => {
            const isDone = idx < activeStepIndex;
            const isActive = idx === activeStepIndex;
            return (
              <div
                key={step.label}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors",
                  isDone
                    ? "border-emerald-200/80 bg-emerald-50/50 text-emerald-800"
                    : isActive
                      ? "border-neutral-300 bg-neutral-50 text-neutral-900 font-medium"
                      : "border-neutral-100 bg-white text-neutral-400"
                )}
              >
                {isDone ? (
                  <Check className="size-3.5 shrink-0 text-emerald-600" />
                ) : isActive ? (
                  <Loader2 className="size-3.5 shrink-0 animate-spin text-neutral-700" />
                ) : (
                  <span className="size-1.5 shrink-0 rounded-full bg-neutral-300 mx-1" />
                )}
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Layout-matched 2-column skeleton preview */}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
        <div className="space-y-6">
          {/* Nutrition 4-card skeleton */}
          <div className="rounded-2xl border border-neutral-200/70 bg-white p-5 space-y-4">
            <div className="h-4 w-56 rounded-md bg-neutral-100 animate-pulse" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((k) => (
                <div
                  key={k}
                  className="rounded-xl border border-neutral-100 p-3.5 space-y-2.5"
                >
                  <div className="h-3 w-16 rounded bg-neutral-100 animate-pulse" />
                  <div className="h-6 w-20 rounded bg-neutral-200/80 animate-pulse" />
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 animate-pulse" />
                </div>
              ))}
            </div>
          </div>

          {/* Ingredient rows skeleton */}
          <div className="space-y-3">
            <div className="h-4 w-44 rounded-md bg-neutral-100 animate-pulse" />
            {[0, 1, 2, 3, 4].map((k) => (
              <div
                key={k}
                className="rounded-2xl border border-neutral-200/70 bg-white p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded bg-neutral-200/70 animate-pulse" />
                  <div className="h-3 w-72 max-w-full rounded bg-neutral-100 animate-pulse" />
                </div>
                <div className="h-6 w-16 rounded-full bg-neutral-100 animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Right sidebar shopping skeleton */}
        <div className="rounded-2xl border border-neutral-200/70 bg-white p-5 space-y-4">
          <div className="h-4 w-36 rounded bg-neutral-200/70 animate-pulse" />
          <div className="space-y-2.5">
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-10 w-full rounded-xl bg-neutral-100 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
