"use client";

import * as React from "react";
import { ArrowUpRight, Check, Download, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CONDITIONS_MAP } from "@/lib/medical/conditions";
import { MEDICATIONS_MAP } from "@/lib/medical/medications";
import {
  evaluateMealTray,
  type MealTrayDishEntry,
} from "@/lib/medical/meal-tray";
import type {
  AuditedIngredient,
  ConditionId,
  MedicationId,
} from "@/lib/medical/types";
import { downloadShoppingCardPng } from "@/lib/shopping/export-card-png";
import {
  buildSafeShoppingList,
  MARKET_AISLE_LABELS,
  MARKET_AISLE_ORDER,
} from "@/lib/shopping/shopping-builder";
import {
  formatZaloMarketChecklist,
  getDirectBuyUrl,
  STORE_PROVIDERS,
  type StoreProviderId,
} from "@/lib/shopping/supermarket-links";
import { cn } from "@/lib/utils";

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
  servings,
  activeConditions,
  activeMedications,
  ingredients,
  acceptedSubstitutes,
  onToggleSubstitute,
  mealTray,
  onRemoveFromTray,
}: ShoppingListPanelProps) {
  const [selectedStore, setSelectedStore] =
    React.useState<StoreProviderId>("google_shopping");
  const [scope, setScope] = React.useState<"single" | "tray">("single");
  const [ownedItemIds, setOwnedItemIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [sharedJustNow, setSharedJustNow] = React.useState(false);

  React.useEffect(() => {
    if (mealTray.length === 0 && scope === "tray") {
      setScope("single");
    }
  }, [mealTray.length, scope]);

  React.useEffect(() => {
    setOwnedItemIds(new Set());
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

  const toBuyCount = activeItems.filter((i) => !ownedItemIds.has(i.id)).length;

  const protectionLabels = React.useMemo(() => {
    const conds = activeConditions.map((c) => CONDITIONS_MAP[c].shortName);
    const meds = activeMedications.map((m) => MEDICATIONS_MAP[m].shortName);
    return [...conds, ...meds];
  }, [activeConditions, activeMedications]);

  const sheetTitle =
    scope === "tray" && mealTray.length > 0
      ? `Mâm cơm (${mealTray.length} món)`
      : dishName;

  const activeStoreMeta =
    STORE_PROVIDERS.find((s) => s.id === selectedStore) ?? STORE_PROVIDERS[0];

  const toggleOwned = (id: string) => {
    setOwnedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleShareZalo = async () => {
    const text = formatZaloMarketChecklist({
      title: sheetTitle,
      items: activeItems,
      ownedItemIds,
      excludedBlocked: activeExcluded,
      protectionSummary: protectionLabels.join(" · "),
    });
    if (!text) {
      toast.info("Không còn nguyên liệu nào cần mua.");
      return;
    }

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Đi chợ an toàn — ${sheetTitle}`,
          text,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setSharedJustNow(true);
      toast.success("Đã sao chép danh sách chia theo quầy chợ — dán thẳng vào Zalo!");
      setTimeout(() => setSharedJustNow(false), 2500);
    } catch {
      toast.error("Không thể truy cập clipboard.");
    }
  };

  const handleDownloadPng = () => {
    const ok = downloadShoppingCardPng({
      dishName: sheetTitle,
      subtitle:
        scope === "tray"
          ? mealTray.map((m) => m.result.dishName).join(" + ")
          : `Khẩu phần ${servings} người · ${toBuyCount} nguyên liệu cần mua`,
      protectionLabels,
      items: activeItems,
      ownedItemIds,
      blockedCount: activeExcluded.length,
    });
    if (ok) {
      toast.success("Đã lưu thẻ ảnh danh sách đi chợ (PNG).");
    }
  };

  const renderItemRow = (item: (typeof activeItems)[number]) => {
    const isOwned = ownedItemIds.has(item.id);
    const isOnline = selectedStore !== "market";
    const buyHref = isOnline
      ? getDirectBuyUrl(selectedStore, item.purchaseQuery)
      : undefined;

    return (
      <li
        key={item.id}
        className={cn(
          "flex items-start gap-3 py-3 transition-opacity",
          isOwned && "opacity-45"
        )}
      >
        <Checkbox
          checked={isOwned}
          onCheckedChange={() => toggleOwned(item.id)}
          className="mt-0.5"
          aria-label={`Đã có sẵn ${item.purchaseQuery}`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "text-sm font-medium leading-snug",
                isOwned ? "line-through text-neutral-400" : "text-neutral-900"
              )}
            >
              {item.purchaseQuery}
            </span>
            {isOnline && !isOwned && buyHref && (
              <a
                href={buyHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-900 hover:text-white transition-colors"
              >
                Tìm mua
                <ArrowUpRight className="size-3" />
              </a>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500 tabular-nums">
            <span>{item.quantityText}</span>
            {item.status === "substitute" && item.replacedOriginalName && (
              <span className="text-emerald-700 font-medium">
                · thay {item.replacedOriginalName}
              </span>
            )}
            {item.status === "caution" && (
              <span className="text-amber-700 font-medium">
                · chọn loại ít mặn / giảm lượng
              </span>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <aside className="rounded-2xl border border-neutral-200/80 bg-white shadow-[0_2px_16px_rgba(0,0,0,0.04)] sticky top-20">
      <div className="border-b border-neutral-100 p-5 space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base font-bold text-neutral-900">
            Danh sách đi chợ sạch
          </h3>
          <span className="text-xs font-semibold tabular-nums text-neutral-500">
            {toBuyCount} món
          </span>
        </div>

        {/* Multi-dish Meal Tray switcher */}
        {mealTray.length > 0 && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setScope("single")}
                className={cn(
                  "rounded-lg py-1.5 font-medium transition-all cursor-pointer",
                  scope === "single"
                    ? "bg-white text-neutral-900 shadow-2xs"
                    : "text-neutral-500 hover:text-neutral-900"
                )}
              >
                Món đang xem
              </button>
              <button
                type="button"
                onClick={() => setScope("tray")}
                className={cn(
                  "rounded-lg py-1.5 font-medium transition-all cursor-pointer",
                  scope === "tray"
                    ? "bg-white text-neutral-900 font-semibold shadow-2xs"
                    : "text-neutral-500 hover:text-neutral-900"
                )}
              >
                Cả mâm cơm ({mealTray.length})
              </button>
            </div>

            {scope === "tray" && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {mealTray.map((entry) => (
                    <span
                      key={entry.trayItemId}
                      className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700"
                    >
                      {entry.result.dishName}
                      <button
                        type="button"
                        onClick={() => onRemoveFromTray(entry.trayItemId)}
                        className="text-neutral-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Bỏ ${entry.result.dishName}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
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
                    <p className="font-semibold">{warn.title}</p>
                    <p className="opacity-85 leading-relaxed">{warn.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 100% live-verified channels */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            {STORE_PROVIDERS.map((store) => (
              <button
                key={store.id}
                type="button"
                onClick={() => setSelectedStore(store.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  selectedStore === store.id
                    ? "bg-neutral-900 text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70"
                )}
              >
                {store.shortLabel}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-neutral-400">
            {activeStoreMeta.label} — {activeStoreMeta.description}
          </p>
        </div>
      </div>

      {/* Grocery items */}
      <div className="p-5 space-y-4">
        {activeItems.length === 0 ? (
          <p className="py-6 text-center text-xs text-neutral-400">
            Chưa có nguyên liệu an toàn. Hãy bật gợi ý thay thế ở cột bên trái.
          </p>
        ) : selectedStore === "market" ? (
          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
            {MARKET_AISLE_ORDER.map((aisle) => {
              const aisleItems = activeItems.filter((i) => i.aisle === aisle);
              if (aisleItems.length === 0) return null;
              return (
                <div key={aisle}>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 pb-1">
                    {MARKET_AISLE_LABELS[aisle]}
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

        {/* Zalo Share & PNG actions */}
        <div className="flex gap-2 border-t border-neutral-100 pt-4">
          <Button
            type="button"
            variant="default"
            size="sm"
            className="flex-1 rounded-xl"
            disabled={toBuyCount === 0}
            onClick={handleShareZalo}
          >
            {sharedJustNow ? (
              <>
                <Check className="size-3.5" />
                Đã copy cho Zalo
              </>
            ) : (
              <>
                <Share2 className="size-3.5" />
                Gửi Zalo / Chia sẻ
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={toBuyCount === 0}
            onClick={handleDownloadPng}
            title="Lưu thẻ ảnh danh sách đi chợ (PNG)"
          >
            <Download className="size-3.5" />
            PNG
          </Button>
        </div>

        {/* Auto-excluded blocked ingredients */}
        {activeExcluded.length > 0 && (
          <div className="rounded-xl bg-red-50/60 p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
              Đã tự động loại bỏ ({activeExcluded.length})
            </p>
            <ul className="space-y-1.5">
              {activeExcluded.map((b, idx) => {
                const subActive =
                  scope === "single" && acceptedSubstitutes.has(b.ingredientId);
                return (
                  <li
                    key={`${b.ingredientId}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs text-red-900"
                  >
                    <span className="line-through truncate">{b.name}</span>
                    {scope === "single" && b.hasSubstituteOption && (
                      <button
                        type="button"
                        onClick={() => onToggleSubstitute(b.ingredientId)}
                        className="shrink-0 font-semibold text-neutral-900 hover:underline cursor-pointer"
                      >
                        {subActive ? "Đã thay" : "+ Thay thế"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
