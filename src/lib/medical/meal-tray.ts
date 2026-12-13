import { normalizeVietnamese } from "@/lib/utils";
import {
  buildSafeShoppingList,
  type ExcludedBlockedItem,
  type SafeShoppingItem,
} from "@/lib/shopping/shopping-builder";
import type {
  ConditionId,
  DishAnalysisResult,
  MedicationId,
} from "./types";

export interface MealTrayDishEntry {
  trayItemId: string;
  result: DishAnalysisResult;
  acceptedSubstituteIds: string[];
}

export interface CumulativeMealWarning {
  id: string;
  severity: "blocked" | "caution";
  title: string;
  detail: string;
  involvedDishes: string[];
}

export interface MealTrayEvaluation {
  dishCount: number;
  cumulativeWarnings: CumulativeMealWarning[];
  mergedShoppingItems: SafeShoppingItem[];
  mergedExcludedBlocked: ExcludedBlockedItem[];
}

/**
 * Evaluates a multi-dish Vietnamese family meal ("Mâm cơm 1–4 món"):
 * 1. Detects cumulative meal-level risks (Sodium, Glycemic Load, Potassium, Purine)
 *    even when individual dishes only show "caution".
 * 2. Merges and deduplicates safe ingredients across all dishes into one clean shopping list.
 */
export function evaluateMealTray(params: {
  entries: MealTrayDishEntry[];
  activeConditions: ConditionId[];
  activeMedications: MedicationId[];
}): MealTrayEvaluation {
  const { entries, activeConditions, activeMedications } = params;
  const cumulativeWarnings: CumulativeMealWarning[] = [];

  const sodiumDishes = new Set<string>();
  const carbDishes = new Set<string>();
  const potassiumDishes = new Set<string>();
  const purineDishes = new Set<string>();

  const mergedByNormQuery = new Map<string, SafeShoppingItem>();
  const mergedExcludedBlocked: ExcludedBlockedItem[] = [];

  for (const entry of entries) {
    const acceptedSet = new Set(entry.acceptedSubstituteIds);
    const dishName = entry.result.dishName;

    // 1. Track active cumulative dietary loads (ignoring blocked items or items swapped away)
    for (const ing of entry.result.ingredients) {
      if (ing.severity === "blocked") continue;
      const swapped =
        acceptedSet.has(ing.id) && ing.recommendedSubstitute !== null;
      if (swapped) continue;

      if (
        ing.riskTags.includes("high_sodium") ||
        ing.riskTags.includes("fermented_salty")
      ) {
        sodiumDishes.add(dishName);
      }
      if (
        ing.riskTags.includes("high_gi_carb") ||
        ing.riskTags.includes("high_sugar")
      ) {
        carbDishes.add(dishName);
      }
      if (ing.riskTags.includes("high_potassium")) {
        potassiumDishes.add(dishName);
      }
      if (
        ing.riskTags.includes("red_meat") ||
        ing.riskTags.includes("high_purine") ||
        ing.riskTags.includes("shellfish_seafood")
      ) {
        purineDishes.add(dishName);
      }
    }

    // 2. Build safe shopping items for this dish & merge duplicates
    const summary = buildSafeShoppingList(
      entry.result.ingredients,
      acceptedSet,
      dishName
    );
    mergedExcludedBlocked.push(...summary.excludedBlocked);

    for (const item of summary.items) {
      const key = normalizeVietnamese(item.purchaseQuery);
      const existing = mergedByNormQuery.get(key);
      if (!existing) {
        mergedByNormQuery.set(key, {
          ...item,
          id: `tray-${key}`,
          fromDishes: [dishName],
        });
      } else {
        const dishes = Array.from(
          new Set([...(existing.fromDishes ?? []), dishName])
        );
        const qtyParts = new Set(
          [existing.quantityText, item.quantityText].filter(Boolean)
        );
        mergedByNormQuery.set(key, {
          ...existing,
          fromDishes: dishes,
          quantityText: Array.from(qtyParts).join(" + "),
          status:
            existing.status === "substitute" || item.status === "substitute"
              ? "substitute"
              : existing.status === "caution" || item.status === "caution"
                ? "caution"
                : "safe",
        });
      }
    }
  }

  // Evaluate multi-dish cumulative thresholds
  if (
    entries.length >= 2 &&
    sodiumDishes.size >= 2 &&
    (activeConditions.includes("hypertension") ||
      activeConditions.includes("ckd"))
  ) {
    cumulativeWarnings.push({
      id: "cumulative-sodium",
      severity: "blocked",
      title: `Cảnh báo cộng dồn Natri (${sodiumDishes.size} món mặn trong cùng bữa)`,
      detail:
        "Từng món riêng lẻ chỉ cần giảm mặn, nhưng ăn cùng lúc nhiều món có nước mắm/hạt nêm/dầu hào sẽ dễ vượt trần 2.000 mg natri/ngày (WHO). Nên giữ tối đa 1 món kho/mặn nhẹ, món còn lại nấu hoàn toàn không muối.",
      involvedDishes: Array.from(sodiumDishes),
    });
  }

  if (
    entries.length >= 2 &&
    carbDishes.size >= 2 &&
    (activeConditions.includes("diabetes") ||
      activeConditions.includes("fatty_liver"))
  ) {
    cumulativeWarnings.push({
      id: "cumulative-glycemic-load",
      severity: "caution",
      title: `Cảnh báo cộng dồn tinh bột GI cao (${carbDishes.size} món)`,
      detail:
        "Bữa ăn có nhiều nguồn tinh bột hấp thu nhanh cùng lúc dễ đẩy đường huyết sau ăn tăng vọt. Nên chỉ chọn 1 nguồn tinh bột chính và ăn kèm rau xanh trước.",
      involvedDishes: Array.from(carbDishes),
    });
  }

  if (
    entries.length >= 2 &&
    potassiumDishes.size >= 2 &&
    (activeConditions.includes("ckd") ||
      activeMedications.includes("acei_arb"))
  ) {
    cumulativeWarnings.push({
      id: "cumulative-potassium",
      severity: "blocked",
      title: `Cảnh báo cộng dồn Kali (${potassiumDishes.size} món giàu Kali)`,
      detail:
        "Kết hợp nhiều món chứa cà chua, khoai tây, rau muống hoặc nước dừa trong một bữa làm tăng nguy cơ tăng Kali máu ở người suy thận hoặc đang dùng thuốc ACEi/ARB.",
      involvedDishes: Array.from(potassiumDishes),
    });
  }

  if (
    entries.length >= 2 &&
    purineDishes.size >= 2 &&
    (activeConditions.includes("gout") ||
      activeMedications.includes("allopurinol"))
  ) {
    cumulativeWarnings.push({
      id: "cumulative-purine",
      severity: "caution",
      title: `Cảnh báo cộng dồn Purin (${purineDishes.size} món chứa thịt đỏ)`,
      detail:
        "Giữ tổng lượng thịt đỏ của cả mâm cơm không quá 80–100g/người để hạn chế tăng axit uric sau bữa ăn.",
      involvedDishes: Array.from(purineDishes),
    });
  }

  return {
    dishCount: entries.length,
    cumulativeWarnings,
    mergedShoppingItems: Array.from(mergedByNormQuery.values()),
    mergedExcludedBlocked,
  };
}
