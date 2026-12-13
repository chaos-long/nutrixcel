import { normalizeVietnamese } from "@/lib/utils";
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

/**
 * Builds the safe grocery list strictly enforcing the medical guardrail:
 * - BLOCKED ingredients are NEVER placed into `items`.
 * - If a blocked ingredient has an accepted safe substitute, ONLY the substitute enters `items`.
 * - CAUTION ingredients enter with a clear cooking/buying hint (or their accepted substitute).
 */
export function buildSafeShoppingList(
  ingredients: AuditedIngredient[],
  acceptedSubstituteIds: ReadonlySet<string>,
  dishName?: string
): SafeShoppingSummary {
  const items: SafeShoppingItem[] = [];
  const excludedBlocked: ExcludedBlockedItem[] = [];
  const seenQueries = new Set<string>();

  for (const ing of ingredients) {
    const useSubstitute =
      acceptedSubstituteIds.has(ing.id) && ing.recommendedSubstitute !== null;

    if (ing.severity === "blocked") {
      excludedBlocked.push({
        ingredientId: ing.id,
        name: ing.name,
        reason: ing.flags[0]?.title ?? "Không phù hợp với hồ sơ sức khỏe",
        hasSubstituteOption: ing.recommendedSubstitute !== null,
        dishName,
      });

      if (useSubstitute && ing.recommendedSubstitute) {
        const sub = ing.recommendedSubstitute;
        const normKey = normalizeVietnamese(sub.purchaseQuery);
        if (!seenQueries.has(normKey)) {
          seenQueries.add(normKey);
          items.push({
            id: `sub-${ing.id}`,
            sourceIngredientId: ing.id,
            name: sub.name,
            purchaseQuery: sub.purchaseQuery,
            quantityText: sub.ratioHint,
            status: "substitute",
            category: ing.category,
            aisle: getMarketAisle(ing.category),
            replacedOriginalName: ing.name,
            fromDishes: dishName ? [dishName] : undefined,
          });
        }
      }
      continue;
    }

    if (
      ing.severity === "caution" &&
      useSubstitute &&
      ing.recommendedSubstitute
    ) {
      const sub = ing.recommendedSubstitute;
      const normKey = normalizeVietnamese(sub.purchaseQuery);
      if (!seenQueries.has(normKey)) {
        seenQueries.add(normKey);
        items.push({
          id: `sub-${ing.id}`,
          sourceIngredientId: ing.id,
          name: sub.name,
          purchaseQuery: sub.purchaseQuery,
          quantityText: sub.ratioHint,
          status: "substitute",
          category: ing.category,
          aisle: getMarketAisle(ing.category),
          replacedOriginalName: ing.name,
          fromDishes: dishName ? [dishName] : undefined,
        });
      }
      continue;
    }

    const normKey = normalizeVietnamese(ing.purchaseQuery || ing.name);
    if (!seenQueries.has(normKey)) {
      seenQueries.add(normKey);
      items.push({
        id: `buy-${ing.id}`,
        sourceIngredientId: ing.id,
        name: ing.name,
        purchaseQuery: ing.purchaseQuery || ing.name,
        quantityText: ing.displayQuantity,
        status: ing.severity === "caution" ? "caution" : "safe",
        category: ing.category,
        aisle: getMarketAisle(ing.category),
        cautionNote:
          ing.severity === "caution"
            ? ing.flags[0]?.actionableAdvice
            : undefined,
        fromDishes: dishName ? [dishName] : undefined,
      });
    }
  }

  return { items, excludedBlocked };
}

/**
 * Formats a clean plain-text grocery list (optional quick copy).
 */
export function formatGrabShoppingAgentText(params: {
  items: SafeShoppingItem[];
  ownedItemIds: ReadonlySet<string>;
}): string {
  const toBuy = params.items.filter((item) => !params.ownedItemIds.has(item.id));
  if (toBuy.length === 0) return "";

  return toBuy
    .map((item) => {
      const cleanName = item.purchaseQuery.trim();
      const shortQty =
        item.quantityText && item.quantityText.length <= 28
          ? ` - ${item.quantityText}`
          : "";
      return `${cleanName}${shortQty}`;
    })
    .join("\n");
}
