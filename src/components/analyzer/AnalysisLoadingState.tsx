"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale";

export function AnalysisLoadingState({ dishName, onCancel }: { dishName: string; onCancel: () => void }) {
  const { t } = useLocale();
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl border bg-white p-4 text-sm">
      <Loader2 className="size-5 shrink-0 animate-spin text-emerald-800" />
      <span className="flex-1">
        {t(
          `Đang chờ AI tách nguyên liệu của “${dishName}”`,
          `Waiting for AI to extract ingredients for “${dishName}”`
        )}
      </span>
      <Button variant="outline" size="sm" onClick={onCancel}>{t("Hủy", "Cancel")}</Button>
    </div>
  );
}
