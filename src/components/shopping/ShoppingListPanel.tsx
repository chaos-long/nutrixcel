"use client";

import * as React from "react";
import { ArrowUpRight, ChevronDown, Copy, Download, Eye, LockKeyhole, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  evaluateMealTray,
  type MealTrayDishEntry,
} from "@/lib/medical/meal-tray";
import { useLocale } from "@/lib/i18n/locale";
import { formatShoppingQuantity, getDishDisplayName } from "@/lib/i18n/presentation";
import { translateDomainText } from "@/lib/i18n/text";
import type {
  AuditedIngredient,
  ConditionId,
  MedicationId,
} from "@/lib/medical/types";
import { downloadShoppingCardPng } from "@/lib/shopping/export-card-png";
import {
  buildSafeShoppingList,
  type SafeShoppingItem,
  MARKET_AISLE_LABELS,
  MARKET_AISLE_ORDER,
} from "@/lib/shopping/shopping-builder";
import {
  buildShareableShoppingList,
  formatShoppingListText,
  getDirectBuyUrl,
  STORE_PROVIDERS,
  type StoreProviderId,
} from "@/lib/shopping/supermarket-links";
import { cn } from "@/lib/utils";

function productKey(item: SafeShoppingItem) {
  return JSON.stringify([item.purchaseQuery, item.quantityText]);
}

interface ShoppingListPanelProps {
  dishName: string;
  servings: number;
  activeConditions: ConditionId[];
  activeMedications: MedicationId[];
  ingredients: AuditedIngredient[];
  acceptedSubstitutes: ReadonlySet<string>;
  onToggleSubstitute: (ingredientId: string) => void;
  mealTray: MealTrayDishEntry[];
  onRemoveFromTray: (trayItemId: string) => void;
}

export function ShoppingListPanel({
  dishName,
  activeConditions,
  activeMedications,
  ingredients,
  acceptedSubstitutes,
  onToggleSubstitute,
  mealTray,
  onRemoveFromTray,
}: ShoppingListPanelProps) {
  const { locale, t } = useLocale();
  const checkboxId = React.useId();
  const [selectedStore, setSelectedStore] =
    React.useState<StoreProviderId>("google_shopping");
  const [scope, setScope] = React.useState<"single" | "tray">("single");
  // A row ID survives ingredient edits. Ownership applies only to the product
  // and quantity the shopper actually checked, including merged tray rows.
  const [owned, setOwned] = React.useState<Map<string, string>>(() => new Map());

  React.useEffect(() => {
    if (mealTray.length === 0 && scope === "tray") {
      setScope("single");
    }
  }, [mealTray.length, scope]);

  React.useEffect(() => {
    setOwned(new Map());
  }, [dishName, scope]);

  const singleShopping = React.useMemo(
    () => buildSafeShoppingList(ingredients, acceptedSubstitutes, dishName),
    [ingredients, acceptedSubstitutes, dishName]
  );

  const trayEval = React.useMemo(
    () =>
      evaluateMealTray({
        entries: mealTray,
        activeConditions,
        activeMedications,
      }),
    [mealTray, activeConditions, activeMedications]
  );

  const activeItems =
    scope === "tray" && mealTray.length > 0
      ? trayEval.mergedShoppingItems
      : singleShopping.items;

  const activeExcluded =
    scope === "tray" && mealTray.length > 0
      ? trayEval.mergedExcludedBlocked
      : singleShopping.excludedBlocked;

  const ownedItemIds = React.useMemo(() => new Set(
    activeItems.filter(item => owned.get(item.id) === productKey(item)).map(item => item.id)
  ), [activeItems, owned]);

  const shareItems = React.useMemo(
    () => buildShareableShoppingList(activeItems, ownedItemIds),
    [activeItems, ownedItemIds]
  );
  const toBuyCount = shareItems.length;
  const shareText = formatShoppingListText(shareItems);

  const activeStoreMeta =
    STORE_PROVIDERS.find((s) => s.id === selectedStore) ?? STORE_PROVIDERS[0];

  const toggleOwned = (item: SafeShoppingItem) => {
    setOwned(prev => {
      const next = new Map(prev);
      if (next.get(item.id) === productKey(item)) next.delete(item.id);
      else next.set(item.id, productKey(item));
      return next;
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      toast.success(t("Đã sao chép danh sách đi chợ.", "Shopping list copied."));
    } catch {
      toast.error(
        t(
          "Không thể sao chép. Bạn có thể chọn văn bản trong bản xem trước.",
          "Could not copy. You can select the text in the preview."
        )
      );
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ text: shareText });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error(
        t(
          "Không thể chia sẻ danh sách. Bạn có thể thử sao chép.",
          "Could not share the list. Try copying it instead."
        )
      );
    }
  };

  const handleDownloadPng = () => {
    try {
      if (downloadShoppingCardPng(shareItems)) {
        toast.success(t("Đã tạo ảnh danh sách đi chợ.", "Shopping list image created."));
        return;
      }
    } catch {
      // Canvas export may be disabled in private browsing.
    }
    toast.error(
      t(
        "Không thể tạo ảnh. Bạn có thể thử sao chép danh sách.",
        "Could not create image. Try copying the list instead."
      )
    );
  };

  const renderItemRow = (item: (typeof activeItems)[number]) => {
    const itemCheckboxId = `${checkboxId}-${encodeURIComponent(item.id)}`;
    const isOwned = ownedItemIds.has(item.id);
    const isOnline = selectedStore !== "market";
    const buyHref = isOnline
      ? getDirectBuyUrl(selectedStore, item.purchaseQuery)
      : undefined;
    const displayQuery = translateDomainText(item.purchaseQuery, locale);

    return (
      <li
        key={item.id}
        className={cn(
          "flex items-start gap-3 py-3",
          isOwned && "bg-muted/60"
        )}
      >
        <Checkbox
          id={itemCheckboxId}
          checked={isOwned}
          onCheckedChange={() => toggleOwned(item)}
          className="mt-0.5 size-5"
          aria-label={t(`Đã có sẵn ${item.purchaseQuery}`, `Already have ${displayQuery}`)}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={itemCheckboxId}
              className={cn(
                "min-w-0 cursor-pointer text-sm font-medium leading-snug",
                isOwned ? "line-through text-muted-foreground" : "text-foreground"
              )}
            >
              {displayQuery}
            </label>
            {isOnline && !isOwned && buyHref && (
              <a
                href={buyHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-primary hover:bg-accent"
              >
                {t("Tìm mua", "Shop")}
                <ArrowUpRight className="size-3" />
              </a>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tabular-nums">
            <span>{formatShoppingQuantity(item.quantityText, locale)}</span>
            {item.status === "substitute" && item.replacedOriginalName && (
              <span className="text-primary font-medium">
                · {t("thay", "replaces")} {translateDomainText(item.replacedOriginalName, locale)}
              </span>
            )}
            {item.status === "caution" && (
              <span className="text-caution font-medium">
                · {t("xem lưu ý trong kết quả", "see note in results")}
              </span>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <aside id="shopping-result" tabIndex={-1} aria-label={t("Danh sách đi chợ", "Shopping list")} className="min-w-0 rounded-lg border border-border border-t-2 border-t-foreground bg-surface [overflow-wrap:anywhere] lg:sticky lg:top-20">
      <div className="space-y-4 border-b border-border p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-medium text-foreground">
              {t("Danh sách đi chợ", "Shopping list")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {t("Đánh dấu nguyên liệu đã có sẵn.", "Check off items you already have.")}
            </p>
          </div>
          <div className="shrink-0 text-right" aria-live="polite">
            <span className="block text-2xl font-semibold leading-none tabular-nums text-primary">{toBuyCount}</span>
            <span className="text-[11px] font-medium text-muted-foreground">{t("cần mua", "to buy")}</span>
          </div>
        </div>
        {activeItems.length > 0 && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {t(
              `Đã có sẵn ${ownedItemIds.size}/${activeItems.length} nguyên liệu`,
              `Already have ${ownedItemIds.size}/${activeItems.length} items`
            )}
          </p>
        )}

        {/* Multi-dish Meal Tray switcher */}
        {mealTray.length > 0 && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-background p-1 text-xs">
              <button
                type="button"
                aria-pressed={scope === "single"}
                onClick={() => setScope("single")}
                className={cn(
                  "min-h-9 rounded-sm px-1.5 py-1.5 font-medium cursor-pointer",
                  scope === "single"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t("Món đang xem", "Current dish")}
              </button>
              <button
                type="button"
                aria-pressed={scope === "tray"}
                onClick={() => setScope("tray")}
                className={cn(
                  "min-h-9 rounded-sm px-1.5 py-1.5 font-medium cursor-pointer",
                  scope === "tray"
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(`Cả mâm cơm (${mealTray.length})`, `Full tray (${mealTray.length})`)}
              </button>
            </div>

            {scope === "tray" && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {mealTray.map((entry) => {
                    const trayDishLabel = getDishDisplayName(entry.result, locale);
                    return (
                      <span
                        key={entry.trayItemId}
                        className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700"
                      >
                        {trayDishLabel}
                        <button
                          type="button"
                          onClick={() => onRemoveFromTray(entry.trayItemId)}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer"
                          aria-label={t(`Bỏ ${entry.result.dishName}`, `Remove ${trayDishLabel}`)}
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>

                {trayEval.cumulativeWarnings.map((warn) => (
                  <div
                    key={warn.id}
                    className={cn(
                      "rounded-xl p-3 text-xs space-y-0.5",
                      warn.severity === "blocked"
                        ? "bg-red-50 text-red-950"
                        : "bg-amber-50 text-amber-950"
                    )}
                  >
                    <p className="font-semibold">{translateDomainText(warn.title, locale)}</p>
                    <p className="opacity-85 leading-relaxed">{translateDomainText(warn.detail, locale)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button
                type="button"
                className="h-11 w-full"
                disabled={toBuyCount === 0}
              >
                <Eye aria-hidden />
                {t("Xem trước danh sách", "Preview list")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg motion-reduce:animate-none">
              <DialogHeader>
                <DialogTitle>{t("Danh sách sẽ chia sẻ", "List to share")}</DialogTitle>
                <DialogDescription className="leading-relaxed">
                  {t(
                    "Chỉ gồm tên và số lượng nguyên liệu cần mua. Hãy kiểm tra trước khi gửi.",
                    "Includes only product names and quantities to buy. Review before sharing."
                  )}
                </DialogDescription>
              </DialogHeader>
              <div
                className="max-h-[45vh] overflow-y-auto rounded-md border border-border bg-background p-4 text-sm leading-7 whitespace-pre-wrap text-foreground select-text [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-primary"
                tabIndex={0}
              >
                {shareText || t("Không còn nguyên liệu nào cần mua.", "No items left to buy.")}
              </div>
              <DialogFooter className="grid grid-cols-2 sm:flex sm:flex-wrap">
                <DialogClose asChild>
                  <Button type="button" variant="ghost" className="h-11">{t("Hủy", "Cancel")}</Button>
                </DialogClose>
                <Button type="button" variant="outline" className="h-11" onClick={handleDownloadPng} disabled={!shareText}>
                  <Download aria-hidden />
                  {t("Tải PNG", "Download PNG")}
                </Button>
                <Button type="button" className="h-11" onClick={handleCopy} disabled={!shareText}>
                  <Copy aria-hidden />
                  {t("Sao chép", "Copy")}
                </Button>
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <Button type="button" variant="outline" className="h-11" onClick={handleShare} disabled={!shareText}>
                    <Share2 aria-hidden />
                    {t("Chia sẻ", "Share")}
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {activeItems.length > 0 && toBuyCount === 0 && (
            <p role="status" className="pt-2 text-center text-xs text-neutral-600">
              {t("Không còn nguyên liệu nào cần mua.", "No items left to buy.")}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <details className="group rounded-md border border-border bg-background p-3">
            <summary className="flex list-none items-center justify-between gap-2 text-xs font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span>{t("Nơi mua", "Store")} · {translateDomainText(activeStoreMeta.shortLabel, locale)}</span>
              <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {STORE_PROVIDERS.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  aria-pressed={store.id === selectedStore}
                  onClick={() => setSelectedStore(store.id)}
                  className={cn(
                    "min-h-8 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    selectedStore === store.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  {translateDomainText(store.shortLabel, locale)}
                </button>
              ))}
            </div>
          </details>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{activeStoreMeta.isOnline
              ? t(
                  `Khi chọn “Tìm mua”, bạn sẽ mở ${activeStoreMeta.label} và gửi tên nguyên liệu để tìm kiếm.`,
                  `Selecting “Shop” opens ${activeStoreMeta.label} and sends only the ingredient name as the search query.`
                )
              : translateDomainText(activeStoreMeta.description, locale)}</span>
          </p>
        </div>
      </div>

      {/* Grocery items */}
      <div className="space-y-4 p-4 sm:p-5">
        {activeItems.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#52655b]">
            {t(
              "Chưa có nguyên liệu cần mua. Bạn có thể xem các gợi ý thay thế.",
              "No items to buy yet. Check the substitution suggestions."
            )}
          </p>
        ) : selectedStore === "market" ? (
          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
            {MARKET_AISLE_ORDER.map((aisle) => {
              const aisleItems = activeItems.filter((i) => i.aisle === aisle);
              if (aisleItems.length === 0) return null;
              return (
                <div key={aisle}>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#52655b] pb-1">
                    {translateDomainText(MARKET_AISLE_LABELS[aisle], locale)}
                  </h4>
                  <ul className="divide-y divide-neutral-100">
                    {aisleItems.map(renderItemRow)}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 max-h-[380px] overflow-y-auto pr-1">
            {activeItems.map(renderItemRow)}
          </ul>
        )}

        {/* Auto-excluded blocked ingredients */}
        {activeExcluded.length > 0 && (
          <details className="group rounded-md border border-blocked/25 bg-blocked-bg p-3">
            <summary className="flex list-none items-center justify-between gap-2 text-xs font-semibold text-blocked [&::-webkit-details-marker]:hidden">
              {t(`Đã tự động loại bỏ (${activeExcluded.length})`, `Automatically removed (${activeExcluded.length})`)}
              <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className="mt-3 space-y-2">
              {activeExcluded.map((b, idx) => {
                const subActive =
                  scope === "single" && acceptedSubstitutes.has(b.ingredientId);
                return (
                  <li
                    key={`${b.ingredientId}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs text-foreground"
                  >
                    <span className="min-w-0 line-through">{translateDomainText(b.name, locale)}</span>
                    {scope === "single" && b.hasSubstituteOption && (
                      <button
                        type="button"
                        onClick={() => onToggleSubstitute(b.ingredientId)}
                        className="min-h-8 shrink-0 font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {subActive ? t("Đã thay", "Swapped") : t("+ Thay thế", "+ Substitute")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </div>
    </aside>
  );
}
