"use client";

import Link from "next/link";
import { Check, PencilLine, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale";
import { getBilingualText, translateDomainText } from "@/lib/i18n/text";
import type { DishAnalysisResult } from "@/lib/medical/types";

export function VerdictBanner({ result, inMealTray, onAddToMealTray, onEdit, hasProfile }: {
  result: DishAnalysisResult;
  inMealTray: boolean;
  onAddToMealTray: () => void;
  onEdit: () => void;
  hasProfile: boolean;
}) {
  const { locale, t } = useLocale();
  const flagged = result.counts.blocked + result.counts.caution;
  const displayDishName = getBilingualText(result.dishName, result.dishNameEn, locale);
  const displayProvider = translateDomainText(result.providerLabel, locale);
  return (
    <section className="space-y-2 border-t-2 border-foreground pt-2.5 sm:pt-3">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
        <span>{displayProvider}</span>
        <span aria-hidden="true">·</span>
        <span>{result.servings} {t("phần", result.servings === 1 ? "serving" : "servings")}</span>
        <span aria-hidden="true">·</span>
        <span>{result.counts.total} {t("thành phần", "ingredients")}</span>
        {result.citationsUsed.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <Link href="/medical-sources" className="text-primary underline underline-offset-4 hover:text-primary-hover">
              {result.citationsUsed.length} {t("nguồn tham khảo", "sources")}
            </Link>
          </>
        )}
      </div>

      <h1
        tabIndex={-1}
        id="dish-result"
        className="font-display text-[1.9rem] font-medium leading-[1.08] tracking-[-0.025em] text-foreground [overflow-wrap:anywhere] sm:text-[2.5rem]"
      >
        {displayDishName}
      </h1>

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm tabular-nums">
        <span className={result.counts.blocked ? "font-semibold text-blocked" : "text-muted-foreground"}>
          {result.counts.blocked} {t("bị chặn", "blocked")}
        </span>
        <span className={result.counts.caution ? "font-semibold text-caution" : "text-muted-foreground"}>
          {result.counts.caution} {t("cần hạn chế", "caution")}
        </span>
        <span className="text-neutral">
          {result.counts.safe} {t("chưa cảnh báo", "no warning")}
        </span>
      </div>

      <p role="status" className="text-xs leading-5 text-muted-foreground">
        {!hasProfile
          ? t("Chọn hồ sơ để kiểm tra bệnh nền, thuốc hoặc dị ứng.", "Select a profile to check conditions, medications, or allergies.")
          : flagged
            ? t("Đối chiếu các cảnh báo bên dưới.", "Review the warnings below.")
            : t("Chưa phát hiện cảnh báo theo hồ sơ và quy tắc hiện có. Hãy kiểm tra thành phần thực tế.", "No warnings found for the current profile and rules. Check actual ingredients.")}
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button type="button" onClick={onEdit} variant="outline" size="sm">
          <PencilLine aria-hidden="true" />{t("Sửa nguyên liệu", "Edit ingredients")}
        </Button>
        {result.itemType !== "beverage_packaged" && (
          <Button type="button" onClick={onAddToMealTray} variant="outline" size="sm" aria-pressed={inMealTray}>
            {inMealTray
              ? <><Check aria-hidden="true" />{t("Bỏ khỏi mâm cơm", "Remove from tray")}</>
              : <><Plus aria-hidden="true" />{t("Gộp mâm cơm", "Add to tray")}</>}
          </Button>
        )}
      </div>
    </section>
  );
}
