import { estimateWeightGrams, lookupFoodNutrients, type FoodDensity } from "./vn-food-db";
import { normalizeVietnamese } from "@/lib/utils";
import type {
  AuditedIngredient,
  ConditionId,
  DishAnalysisResult,
  MedicationId,
} from "@/lib/medical/types";

export type NutrientTotals = FoodDensity;
export type ClinicalMetricKey = keyof FoodDensity;

export interface DailyClinicalLimits extends NutrientTotals {
  priorityMetrics: ClinicalMetricKey[];
}

export interface DishNutritionSimulation {
  perServingOriginal: NutrientTotals;
  perServingAdapted: NutrientTotals;
  deltaPercent: Record<ClinicalMetricKey, number>;
  hasReduction: boolean;
  fallbackIngredients: string[];
  estimatedQuantities: string[];
  nutrientSources: {
    name: string;
    source: "catalog" | "category";
    recordId: string | null;
    sourceUrl?: string;
    fallbackMetrics?: ClinicalMetricKey[];
  }[];
}

function emptyNutrients(): NutrientTotals {
  return {
    caloriesKcal: 0,
    sodiumMg: 0,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 0,
  };
}

function roundNutrients(n: NutrientTotals): NutrientTotals {
  return {
    caloriesKcal: Math.round(n.caloriesKcal),
    sodiumMg: Math.round(n.sodiumMg),
    addedSugarG: Math.round(n.addedSugarG * 10) / 10,
    potassiumMg: Math.round(n.potassiumMg),
    purineMg: Math.round(n.purineMg),
    saturatedFatG: Math.round(n.saturatedFatG * 10) / 10,
  };
}

function calcDeltaPct(orig: number, adapted: number): number {
  if (orig <= 0) return 0;
  return Math.round(((adapted - orig) / orig) * 100);
}

/**
 * Estimates per-serving nutrients for BOTH the original recipe and the
 * clinical-guardrail adapted recipe (blocked items dropped, accepted substitutes
 * swapped in, and caution dosage reductions applied).
 */
export function estimateDishNutrition(params: {
  ingredients: AuditedIngredient[];
  servings: number;
  acceptedSubstitutes: ReadonlySet<string>;
  activeConditions: ConditionId[];
  itemType?: DishAnalysisResult["itemType"];
}): DishNutritionSimulation {
  const { ingredients, servings, acceptedSubstitutes, activeConditions, itemType } = params;
  const divisor = Math.max(1, servings);
  const origTotal = emptyNutrients();
  const adaptedTotal = emptyNutrients();
  const fallbackIngredients = new Set<string>();
  const estimatedQuantities = new Set<string>();
  const nutrientSources: DishNutritionSimulation["nutrientSources"] = [];

  function recordDensity(
    { name, purchaseQuery }: Pick<AuditedIngredient, "name" | "purchaseQuery">,
    category: AuditedIngredient["category"]
  ) {
    let density = lookupFoodNutrients(name, category);
    if (!density.id && purchaseQuery !== name) {
      density = lookupFoodNutrients(purchaseQuery, category);
    }
    if (!density.id) fallbackIngredients.add(name);
    nutrientSources.push({
      name,
      source: density.id ? "catalog" : "category",
      recordId: density.id ?? null,
      sourceUrl: density.sourceUrl,
      fallbackMetrics: density.fallbackMetrics,
    });
    return density;
  }

  function add(total: NutrientTotals, density: FoodDensity, grams: number) {
    for (const key of Object.keys(total) as ClinicalMetricKey[]) {
      total[key] += density[key] * (grams / 100);
    }
  }

  for (const ing of ingredients) {
    const grams = estimateWeightGrams(ing);
    if (!ing.amount || !Number.isFinite(ing.amount) || ing.amount < 0 ||
        !["mg", "g", "gr", "gram", "kg"].includes(normalizeVietnamese(ing.unit))) {
      estimatedQuantities.add(ing.name);
    }
    const density = recordDensity(ing, ing.category);
    add(origTotal, density, grams);

    if (itemType === "beverage_packaged" || ing.severity === "safe") {
      add(adaptedTotal, density, grams);
    } else if (acceptedSubstitutes.has(ing.id) && ing.recommendedSubstitute) {
      const sub = ing.recommendedSubstitute;
      const subGrams = ing.severity === "blocked" && ing.category === "oil_fat"
        ? Math.min(grams, 10)
        : ing.severity === "caution" && ing.category === "seasoning" ? grams * 0.5 : grams;
      estimatedQuantities.add(sub.name);
      add(adaptedTotal, recordDensity(sub, ing.category), subGrams);
    } else if (ing.severity === "caution") {
      const sodiumScale = ing.riskTags.includes("high_sodium") ? 0.5 : 1;
      const potassiumScale = ing.riskTags.includes("high_potassium") &&
        activeConditions.includes("ckd") ? 0.65 : 1;
      const carbScale = ing.riskTags.includes("high_gi_carb") &&
        (activeConditions.includes("diabetes") || activeConditions.includes("fatty_liver")) ? 0.7 : 1;
      add(adaptedTotal, {
        ...density,
        caloriesKcal: density.caloriesKcal * carbScale,
        sodiumMg: density.sodiumMg * sodiumScale,
        addedSugarG: density.addedSugarG * sodiumScale,
        potassiumMg: density.potassiumMg * potassiumScale,
      }, grams);
    }
  }

  const perServingOriginal = roundNutrients({
    caloriesKcal: origTotal.caloriesKcal / divisor,
    sodiumMg: origTotal.sodiumMg / divisor,
    addedSugarG: origTotal.addedSugarG / divisor,
    potassiumMg: origTotal.potassiumMg / divisor,
    purineMg: origTotal.purineMg / divisor,
    saturatedFatG: origTotal.saturatedFatG / divisor,
  });

  const perServingAdapted = roundNutrients({
    caloriesKcal: adaptedTotal.caloriesKcal / divisor,
    sodiumMg: adaptedTotal.sodiumMg / divisor,
    addedSugarG: adaptedTotal.addedSugarG / divisor,
    potassiumMg: adaptedTotal.potassiumMg / divisor,
    purineMg: adaptedTotal.purineMg / divisor,
    saturatedFatG: adaptedTotal.saturatedFatG / divisor,
  });

  const deltaPercent: Record<ClinicalMetricKey, number> = {
    caloriesKcal: calcDeltaPct(
      perServingOriginal.caloriesKcal,
      perServingAdapted.caloriesKcal
    ),
    sodiumMg: calcDeltaPct(
      perServingOriginal.sodiumMg,
      perServingAdapted.sodiumMg
    ),
    addedSugarG: calcDeltaPct(
      perServingOriginal.addedSugarG,
      perServingAdapted.addedSugarG
    ),
    potassiumMg: calcDeltaPct(
      perServingOriginal.potassiumMg,
      perServingAdapted.potassiumMg
    ),
    purineMg: calcDeltaPct(
      perServingOriginal.purineMg,
      perServingAdapted.purineMg
    ),
    saturatedFatG: calcDeltaPct(
      perServingOriginal.saturatedFatG,
      perServingAdapted.saturatedFatG
    ),
  };

  const hasReduction = Object.values(deltaPercent).some((v) => v <= -5);

  return {
    perServingOriginal,
    perServingAdapted,
    deltaPercent,
    hasReduction,
    fallbackIngredients: [...fallbackIngredients],
    estimatedQuantities: [...estimatedQuantities],
    nutrientSources,
  };
}

/**
 * Illustrative comparison points used by the prototype, never clinical targets.
 */
export function getDailyClinicalLimits(params: {
  conditions: ConditionId[];
  medications: MedicationId[];
  suggestedCalories?: number;
}): DailyClinicalLimits {
  const { conditions, medications, suggestedCalories = 1800 } = params;

  const tightSodium =
    conditions.includes("hypertension") || conditions.includes("ckd");
  const tightSugar =
    conditions.includes("diabetes") || conditions.includes("fatty_liver");
  const tightPotassium =
    conditions.includes("ckd") || medications.includes("acei_arb");
  const tightPurine =
    conditions.includes("gout") || medications.includes("allopurinol");
  const tightSatFat =
    conditions.includes("dyslipidemia") || conditions.includes("fatty_liver");

  const priority: ClinicalMetricKey[] = [];
  if (tightSodium) priority.push("sodiumMg");
  if (tightSugar) priority.push("addedSugarG");
  if (tightPotassium) priority.push("potassiumMg");
  if (tightPurine) priority.push("purineMg");
  if (tightSatFat) priority.push("saturatedFatG");

  for (const fallback of [
    "sodiumMg",
    "addedSugarG",
    "saturatedFatG",
    "caloriesKcal",
    "potassiumMg",
    "purineMg",
  ] as ClinicalMetricKey[]) {
    if (!priority.includes(fallback)) priority.push(fallback);
  }

  return {
    caloriesKcal: suggestedCalories,
    sodiumMg: tightSodium ? 1500 : 2000,
    addedSugarG: tightSugar ? 10 : 25,
    potassiumMg: tightPotassium ? 2000 : 3500,
    purineMg: tightPurine ? 400 : 800,
    saturatedFatG: tightSatFat ? 13 : 20,
    priorityMetrics: priority,
  };
}

export const METRIC_META: Record<
  ClinicalMetricKey,
  { label: string; shortLabel: string; unit: string }
> = {
  sodiumMg: { label: "Natri", shortLabel: "Natri", unit: "mg" },
  addedSugarG: { label: "Đường tự do", shortLabel: "Đường", unit: "g" },
  potassiumMg: { label: "Kali", shortLabel: "Kali", unit: "mg" },
  purineMg: { label: "Purin", shortLabel: "Purin", unit: "mg" },
  saturatedFatG: {
    label: "Mỡ bão hòa",
    shortLabel: "Mỡ bão hòa",
    unit: "g",
  },
  caloriesKcal: { label: "Năng lượng", shortLabel: "Calo", unit: "kcal" },
};
