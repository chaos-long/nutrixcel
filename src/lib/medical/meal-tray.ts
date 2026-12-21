import {
  buildSafeShoppingList,
  mergeGroceries,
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

  const shoppingItems: SafeShoppingItem[] = [];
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

    shoppingItems.push(...summary.items);
  }

  // These are co-occurring tags, not measured exposure or clinical thresholds.
  if (
    entries.length >= 2 &&
    sodiumDishes.size >= 2 &&
    (activeConditions.includes("hypertension") ||
      activeConditions.includes("ckd"))
  ) {
    cumulativeWarnings.push({
      id: "cumulative-sodium",
      severity: "caution",
      title: `${sodiumDishes.size} món có nguyên liệu được đánh dấu nhiều natri`,
      detail:
        "Kiểm tra lượng gia vị và khẩu phần ở từng món. Số món không cho biết tổng lượng natri đã dùng.",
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
      title: `${carbDishes.size} món có nguyên liệu được đánh dấu nhiều đường hoặc tinh bột`,
      detail:
        "Đối chiếu lượng đường và tinh bột trong từng phần ăn. Ứng dụng không dự đoán đường huyết sau ăn.",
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
      severity: "caution",
      title: `${potassiumDishes.size} món có nguyên liệu được đánh dấu nhiều kali`,
      detail:
        "Đối chiếu từng khẩu phần với hướng dẫn cá nhân của bác sĩ. Đếm nguyên liệu không xác định được nồng độ kali trong máu.",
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
      title: `${purineDishes.size} món có nguyên liệu cần xem lại về purin`,
      detail:
        "Kiểm tra lượng thịt đỏ hoặc hải sản trong các món này. Số món không cho biết tổng lượng purin trong khẩu phần.",
      involvedDishes: Array.from(purineDishes),
    });
  }

  return {
    dishCount: entries.length,
    cumulativeWarnings,
    mergedShoppingItems: mergeGroceries(shoppingItems, true),
    mergedExcludedBlocked,
  };
}
