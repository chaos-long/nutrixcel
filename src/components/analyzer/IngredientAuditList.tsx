"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/lib/i18n/locale";
import {
  formatFlagContext,
  formatIngredientQuantity,
  getIngredientDisplayName,
  getIngredientRole,
  getSubstituteDisplayName,
} from "@/lib/i18n/presentation";
import { getBilingualText, translateDomainText } from "@/lib/i18n/text";
import type { AuditedIngredient, IngredientFlag } from "@/lib/medical/types";
import styles from "./IngredientAuditList.module.css";

interface IngredientAuditListProps {
  packaged?: boolean;
  navigation?: ReactNode;
  ingredients: AuditedIngredient[];
  acceptedSubstitutes: ReadonlySet<string>;
  onToggleSubstitute: (ingredientId: string) => void;
}

function CitationPopover({ flag }: { flag: IngredientFlag }) {
  const { locale, t } = useLocale();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={styles.link}>
          {translateDomainText(flag.citation.shortLabel, locale)}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] space-y-2 rounded-none bg-background text-foreground text-sm shadow-none [overflow-wrap:anywhere] motion-reduce:animate-none">
        <p className="font-semibold">
          {translateDomainText(flag.citation.organization, locale)} ({flag.citation.year})
        </p>
        <p>{translateDomainText(flag.citation.title, locale)}</p>
        <p>{translateDomainText(flag.citation.keyThreshold, locale)}</p>
        <a href={flag.citation.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
          {t("Mở tài liệu gốc", "Open original source")}
        </a>
      </PopoverContent>
    </Popover>
  );
}

function isUrgent(flag: IngredientFlag) {
  return flag.flagType === "allergy" || flag.flagType === "medication";
}

function FlaggedRow({
  ingredient,
  packaged,
  substituteEnabled,
  onToggleSubstitute,
}: {
  ingredient: AuditedIngredient;
  packaged?: boolean;
  substituteEnabled: boolean;
  onToggleSubstitute: () => void;
}) {
  const { locale, t } = useLocale();
  const isBlocked = ingredient.severity === "blocked";
  const severityLabel = isBlocked ? t("Bị chặn", "Blocked") : t("Cần hạn chế", "Caution");
  const substitute = packaged ? null : ingredient.recommendedSubstitute;
  const replaced = substituteEnabled && substitute !== null;
  const shoppingNote = packaged
    ? t("Cần kiểm tra nhãn thực tế", "Check physical product label")
    : replaced
      ? t("Dùng nguyên liệu thay thế trong danh sách đi chợ", "Substitute added to shopping list")
      : isBlocked
        ? t("Tự động loại khỏi danh sách đi chợ", "Automatically removed from shopping list")
        : t("Có trong danh sách đi chợ", "Included in shopping list");
  const urgentFlags = ingredient.flags.filter(isUrgent);
  const severityClass = isBlocked ? styles.blocked : styles.caution;
  const displayName = getIngredientDisplayName(ingredient, locale);
  const displayQty = formatIngredientQuantity(ingredient, locale);
  const substituteDisplayName = substitute ? getSubstituteDisplayName(substitute, locale) : "";
  const substituteShortName = substituteDisplayName.split(" (")[0];

  return (
    <article id={`audit-row-${ingredient.id}`} className={styles.auditRow}>
      <p className={`${styles.status} ${severityClass}`}>{severityLabel}</p>
      <h4 className={styles.name}>{displayName}</h4>
      <p className={styles.quantity}>{displayQty}</p>
      <div className={styles.rowBody}>
        <p className={styles.context}>
          {ingredient.flags.map((flag, idx) => (
            <React.Fragment key={flag.ruleId}>
              {idx > 0 && "; "}
              <span id={`flag-ctx-${ingredient.id}-${flag.ruleId}`}>
                {flagContextLabel(flag, locale)}
              </span>
            </React.Fragment>
          ))}
          {ingredient.flags.length ? " · " : ""}
          {shoppingNote}
        </p>
        {urgentFlags.map((flag) => (
          <div
            key={flag.ruleId}
            className={styles.urgentAdvice}
            aria-describedby={`flag-ctx-${ingredient.id}-${flag.ruleId}`}
          >
            <p className={flag.severity === "blocked" ? styles.blocked : styles.caution}>
              <strong>{translateFlagTitle(flag, locale)}</strong>
            </p>
            <p>{translateFlagAdvice(flag, locale)}</p>
          </div>
        ))}
        <div className={styles.controls}>
          {ingredient.flags.length > 0 && (
            <details className={styles.explanation}>
              <summary className={styles.link}>
                {t("Giải thích và nguồn tham khảo", "Explanation & sources")}
              </summary>
              <div className={styles.expanded}>
                {ingredient.flags.map((flag) => (
                  <div
                    key={flag.ruleId}
                    className={styles.flagDetail}
                    aria-describedby={`flag-ctx-${ingredient.id}-${flag.ruleId}`}
                  >
                    <p><strong>{translateFlagTitle(flag, locale)}</strong></p>
                    <p>{translateDomainText(flag.mechanism, locale)}</p>
                    <CitationPopover flag={flag} />
                  </div>
                ))}
              </div>
            </details>
          )}
          {substitute && (
            <div className={styles.substitute}>
              <details className={styles.substituteDetail}>
                <summary className={styles.link}>
                  {t("Gợi ý thay thế", "Substitution suggestion")}
                </summary>
                <p className={styles.expanded}><strong>{substituteDisplayName}</strong></p>
                <p>
                  {getBilingualText(substitute.ratioHint, substitute.ratioHintEn, locale)}.{" "}
                  {getBilingualText(substitute.cookingTip, substitute.cookingTipEn, locale)}
                </p>
              </details>
              <label className={styles.switchLabel}>
                <Switch
                  checked={substituteEnabled}
                  onCheckedChange={onToggleSubstitute}
                  aria-label={t(`Thay thế ${ingredient.name}`, `Substitute ${displayName}`)}
                  className="motion-reduce:transition-none [&>span]:motion-reduce:transition-none"
                />
                <span>
                  {substituteEnabled
                    ? t("Đang thay thế", "Substituting")
                    : t(`Thay bằng ${substituteShortName}`, `Use ${substituteShortName}`)}
                </span>
              </label>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function flagContextLabel(flag: IngredientFlag, locale: "vi" | "en"): string {
  if (locale === "vi") {
    return formatFlagContext(flag.conditionName, flag.affectedMembers, "vi");
  }
  if (flag.flagType === "allergy") {
    const match = flag.conditionName.match(/^Dị ứng thực phẩm:\s*(.+)$/);
    if (match) {
      const allergen = match[1];
      const base = `Food allergy: ${allergen}`;
      return flag.affectedMembers?.length ? `${base} · ${flag.affectedMembers.join(" & ")}` : base;
    }
  }
  return formatFlagContext(flag.conditionName, flag.affectedMembers, "en");
}

function translateFlagTitle(flag: IngredientFlag, locale: "vi" | "en"): string {
  if (locale === "vi") return flag.title;
  const direct = translateDomainText(flag.title, "en");
  if (direct !== flag.title) return direct;
  const allergyMatch = flag.title.match(/^Phát hiện dị nguyên:\s*(.+)$/);
  if (allergyMatch) return `Allergen detected: ${allergyMatch[1]}`;
  return flag.title;
}

function translateFlagAdvice(flag: IngredientFlag, locale: "vi" | "en"): string {
  if (locale === "vi") return flag.actionableAdvice;
  const direct = translateDomainText(flag.actionableAdvice, "en");
  if (direct !== flag.actionableAdvice) return direct;
  const allergyMatch = flag.actionableAdvice.match(/^Loại bỏ hoàn toàn (.+) và kiểm tra nguy cơ nhiễm chéo trên nhãn gia vị\.$/);
  if (allergyMatch) {
    return `Remove ${allergyMatch[1]} completely and check seasoning labels for cross-contact risks.`;
  }
  return flag.actionableAdvice;
}

export function IngredientAuditList({
  packaged,
  navigation,
  ingredients,
  acceptedSubstitutes,
  onToggleSubstitute,
}: IngredientAuditListProps) {
  const { locale, t } = useLocale();
  const blocked = ingredients.filter((i) => i.severity === "blocked");
  const caution = ingredients.filter((i) => i.severity === "caution");
  const safe = ingredients.filter((i) => i.severity === "safe");
  const flagged = [...blocked, ...caution];
  const hasFlags = flagged.length > 0;
  const [safeOpen, setSafeOpen] = React.useState(!hasFlags);
  React.useEffect(() => {
    setSafeOpen(!hasFlags);
  }, [hasFlags]);
  const ingredientsWithAdvice = flagged.filter((ingredient) => ingredient.flags.some((flag) => !isUrgent(flag)));

  return (
    <div className={styles.auditList}>
      {ingredients.length === 0 && (
        <p className={styles.context}>
          {t("Chưa có nguyên liệu để đối chiếu.", "No ingredients to evaluate yet.")}
        </p>
      )}
      {(flagged.length > 0 || navigation) && (
        <section>
          <div className={styles.sectionHeading}>
            <h2 className={styles.heading}>
              {t(
                `${flagged.length} nguyên liệu cần xem`,
                `${flagged.length} ${flagged.length === 1 ? "ingredient" : "ingredients"} to review`
              )}
            </h2>
            {navigation}
          </div>
          {[
            {
              ingredients: blocked,
              groupLabel: t(
                `Nguyên liệu bị chặn (${blocked.length})`,
                `Blocked ingredients (${blocked.length})`
              ),
              severity: "blocked" as const,
            },
            {
              ingredients: caution,
              groupLabel: t(
                `Cần hạn chế hoặc sơ chế đặc biệt (${caution.length})`,
                `Caution or special prep (${caution.length})`
              ),
              severity: "caution" as const,
            },
          ].map((group) => (
            group.ingredients.length > 0 && (
              <section key={group.severity} aria-label={group.groupLabel} className={styles.groupSection}>
                <h3 className={`${styles.groupHeading} ${group.severity === "blocked" ? styles.blocked : styles.caution}`}>
                  {group.groupLabel}
                </h3>
                {group.ingredients.map((ingredient) => (
                  <FlaggedRow
                    key={ingredient.id}
                    ingredient={ingredient}
                    packaged={packaged}
                    substituteEnabled={acceptedSubstitutes.has(ingredient.id)}
                    onToggleSubstitute={() => onToggleSubstitute(ingredient.id)}
                  />
                ))}
              </section>
            )
          ))}
        </section>
      )}
      {ingredientsWithAdvice.length > 0 && (
        <section className={styles.advice}>
          <h3 className={styles.heading}>{t("Hướng xử lý", "How to adjust")}</h3>
          <dl className={styles.adviceList}>
            {ingredientsWithAdvice.map((ingredient) => (
              <div key={ingredient.id} className={styles.adviceItem}>
                <dt className={styles.adviceTerm}>
                  <a href={`#audit-row-${ingredient.id}`} className={styles.adviceLink}>
                    <strong>{getIngredientDisplayName(ingredient, locale)}</strong>
                  </a>
                </dt>
                {ingredient.flags.filter((flag) => !isUrgent(flag)).map((flag) => (
                  <dd
                    key={flag.ruleId}
                    className={styles.adviceDetail}
                    aria-describedby={`flag-ctx-${ingredient.id}-${flag.ruleId}`}
                  >
                    <strong>{translateFlagTitle(flag, locale)}.</strong> {translateFlagAdvice(flag, locale)}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </section>
      )}
      {safe.length > 0 && (
        <details
          open={safeOpen}
          onToggle={(e) => setSafeOpen(e.currentTarget.open)}
          className={styles.safeDetails}
        >
          <summary className={styles.safeSummary}>
            {t(`Chưa có cảnh báo (${safe.length})`, `No warning (${safe.length})`)}{" "}
            <span className={styles.link}>{safeOpen ? t("Ẩn", "Hide") : t("Xem", "Show")}</span>
          </summary>
          {safe.map((ingredient) => (
            <article key={ingredient.id} className={styles.safeRow}>
              <div>
                <h4 className={styles.name}>{getIngredientDisplayName(ingredient, locale)}</h4>
                <p className={styles.context}>{getIngredientRole(ingredient, locale)}</p>
              </div>
              <p className={styles.quantity}>{formatIngredientQuantity(ingredient, locale)}</p>
            </article>
          ))}
        </details>
      )}
    </div>
  );
}
