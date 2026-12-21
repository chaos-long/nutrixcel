import type {
  AuditedIngredient,
  IngredientCategory,
} from "@/lib/medical/types";

export type MarketAisleId = "protein_fresh" | "produce" | "pantry_seasoning";

export const MARKET_AISLE_LABELS: Record<MarketAisleId, string> = {
  protein_fresh: "Quầy thịt, cá & trứng",
  produce: "Quầy rau củ & trái cây",
  pantry_seasoning: "Quầy gia vị & đồ khô",
};

export const MARKET_AISLE_ORDER: MarketAisleId[] = [
  "protein_fresh",
  "produce",
  "pantry_seasoning",
];

export function getMarketAisle(category: IngredientCategory): MarketAisleId {
  if (category === "protein") return "protein_fresh";
  if (category === "vegetable" || category === "fruit") return "produce";
  return "pantry_seasoning";
}

export interface SafeShoppingItem {
  id: string;
  sourceIngredientId: string;
  name: string;
  purchaseQuery: string;
  quantityText: string;
  status: "safe" | "caution" | "substitute";
  category: IngredientCategory;
  aisle: MarketAisleId;
  cautionNote?: string;
  replacedOriginalName?: string;
  fromDishes?: string[];
}

export interface ExcludedBlockedItem {
  ingredientId: string;
  name: string;
  reason: string;
  hasSubstituteOption: boolean;
  dishName?: string;
}

export interface SafeShoppingSummary {
  items: SafeShoppingItem[];
  excludedBlocked: ExcludedBlockedItem[];
}

// Search can ignore accents. Grocery identity cannot conflate bò and bơ.
export function mergeGroceries(items: readonly SafeShoppingItem[], tray = false): SafeShoppingItem[] {
  const byProduct = new Map<string, SafeShoppingItem>();
  for (const item of items) {
    const key = item.purchaseQuery.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
    const previous = byProduct.get(key);
    if (!previous) {
      byProduct.set(key, tray ? { ...item, id: `tray-${key}` } : item);
      continue;
    }
    const dishes = new Set([...(previous.fromDishes ?? []), ...(item.fromDishes ?? [])]);
    byProduct.set(key, {
      ...previous,
      fromDishes: dishes.size ? [...dishes] : undefined,
      quantityText: [previous.quantityText, item.quantityText].filter(Boolean).join(" + "),
      cautionNote: previous.cautionNote ?? item.cautionNote,
      replacedOriginalName: previous.replacedOriginalName ?? item.replacedOriginalName,
      status: previous.status === "caution" || item.status === "caution" ? "caution"
        : previous.status === "substitute" || item.status === "substitute" ? "substitute" : "safe",
    });
  }
  return [...byProduct.values()];
}

export function buildSafeShoppingList(
  ingredients: AuditedIngredient[],
  acceptedSubstituteIds: ReadonlySet<string>,
  dishName?: string
): SafeShoppingSummary {
  const items: SafeShoppingItem[] = [];
  const excludedBlocked: ExcludedBlockedItem[] = [];

  for (const ing of ingredients) {
    const substitute = ing.severity !== "safe" && acceptedSubstituteIds.has(ing.id)
      ? ing.recommendedSubstitute : null;
    if (ing.severity === "blocked") {
      excludedBlocked.push({
        ingredientId: ing.id,
        name: ing.name,
        reason: ing.flags[0]?.title ?? "Không phù hợp với hồ sơ sức khỏe",
        hasSubstituteOption: ing.recommendedSubstitute !== null,
        dishName,
      });
      if (!substitute) continue;
    }

    const product = substitute ?? ing;
    items.push({
      id: `${substitute ? "sub" : "buy"}-${ing.id}`,
      sourceIngredientId: ing.id,
      name: product.name,
      purchaseQuery: product.purchaseQuery || product.name,
      quantityText: substitute?.ratioHint ?? ing.displayQuantity,
      status: substitute ? "substitute" : ing.severity === "caution" ? "caution" : "safe",
      category: ing.category,
      aisle: getMarketAisle(ing.category),
      cautionNote: !substitute && ing.severity === "caution" ? ing.flags[0]?.actionableAdvice : undefined,
      replacedOriginalName: substitute ? ing.name : undefined,
      fromDishes: dishName ? [dishName] : undefined,
    });
  }
  return { items: mergeGroceries(items), excludedBlocked };
}

// Keep the old entry point on the same allowlist as the visible preview.
export { formatGroceryChecklist as formatGrabShoppingAgentText } from "./supermarket-links";
