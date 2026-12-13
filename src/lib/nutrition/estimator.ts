import { estimateWeightGrams, lookupFoodNutrients } from "./vn-food-db";
import type {
  AuditedIngredient,
  ConditionId,
  MedicationId,
} from "@/lib/medical/types";

export interface NutrientTotals {
  caloriesKcal: number;
  sodiumMg: number;
  addedSugarG: number;
  potassiumMg: number;
  purineMg: number;
  saturatedFatG: number;
}

export type ClinicalMetricKey =
  | "sodiumMg"
  | "addedSugarG"
  | "potassiumMg"
  | "purineMg"
  | "saturatedFatG"
  | "caloriesKcal";

export interface DailyClinicalLimits extends NutrientTotals {
  priorityMetrics: ClinicalMetricKey[];
  reasons: Partial<Record<ClinicalMetricKey, string>>;
}

export interface DishNutritionSimulation {
  perServingOriginal: NutrientTotals;
  perServingAdapted: NutrientTotals;
  deltaPercent: Record<ClinicalMetricKey, number>;
  hasReduction: boolean;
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
}): DishNutritionSimulation {
  const { ingredients, servings, acceptedSubstitutes, activeConditions } =
    params;
  const divisor = Math.max(1, servings);

  const origTotal = emptyNutrients();
  const adaptedTotal = emptyNutrients();

  for (const ing of ingredients) {
    const grams = estimateWeightGrams({
      amount: ing.amount,
      unit: ing.unit,
      name: ing.name,
      category: ing.category,
    });
    const density = lookupFoodNutrients(
      `${ing.name} ${ing.purchaseQuery}`,
      ing.category
    );
    const ratio = grams / 100;

    // 1. Original dish contribution
    origTotal.caloriesKcal += density.caloriesKcal * ratio;
    origTotal.sodiumMg += density.sodiumMg * ratio;
    origTotal.addedSugarG += density.addedSugarG * ratio;
    origTotal.potassiumMg += density.potassiumMg * ratio;
    origTotal.purineMg += density.purineMg * ratio;
    origTotal.saturatedFatG += density.saturatedFatG * ratio;

    // 2. Adapted dish contribution
    const useSubstitute =
      acceptedSubstitutes.has(ing.id) && ing.recommendedSubstitute !== null;

    if (ing.severity === "blocked") {
      if (useSubstitute && ing.recommendedSubstitute) {
        const subDensity = lookupFoodNutrients(
          `${ing.recommendedSubstitute.name} ${ing.recommendedSubstitute.purchaseQuery}`,
          ing.category
        );
        // Oil substitute uses minimal spray/teaspoon (~10g)
        const subGrams =
          ing.category === "oil_fat" ? Math.min(grams, 10) : grams;
        const subRatio = subGrams / 100;
        adaptedTotal.caloriesKcal += subDensity.caloriesKcal * subRatio;
        adaptedTotal.sodiumMg += subDensity.sodiumMg * subRatio;
        adaptedTotal.addedSugarG += subDensity.addedSugarG * subRatio;
        adaptedTotal.potassiumMg += subDensity.potassiumMg * subRatio;
        adaptedTotal.purineMg += subDensity.purineMg * subRatio;
        adaptedTotal.saturatedFatG += subDensity.saturatedFatG * subRatio;
      }
      // If blocked and NOT substituted -> excluded completely (0 contribution!)
      continue;
    }

    if (ing.severity === "caution") {
      if (useSubstitute && ing.recommendedSubstitute) {
        const subDensity = lookupFoodNutrients(
          `${ing.recommendedSubstitute.name} ${ing.recommendedSubstitute.purchaseQuery}`,
          ing.category
        );
        const subFactor = ing.category === "seasoning" ? 0.5 : 1.0;
        const subRatio = (grams * subFactor) / 100;
        adaptedTotal.caloriesKcal += subDensity.caloriesKcal * subRatio;
        adaptedTotal.sodiumMg += subDensity.sodiumMg * subRatio;
        adaptedTotal.addedSugarG += subDensity.addedSugarG * subRatio;
        adaptedTotal.potassiumMg += subDensity.potassiumMg * subRatio;
        adaptedTotal.purineMg += subDensity.purineMg * subRatio;
        adaptedTotal.saturatedFatG += subDensity.saturatedFatG * subRatio;
      } else {
        // Apply clinical guidance adjustments:
        // - High sodium seasoning reduced by 50%
        // - High potassium veg leached in CKD reduced by 35%
        // - High GI carb reduced by 30% in diabetes
        const sodiumScale = ing.riskTags.includes("high_sodium") ? 0.5 : 1;
        const potassiumScale =
          ing.riskTags.includes("high_potassium") &&
          activeConditions.includes("ckd")
            ? 0.65
            : 1;
        const carbScale =
          ing.riskTags.includes("high_gi_carb") &&
          (activeConditions.includes("diabetes") ||
            activeConditions.includes("fatty_liver"))
            ? 0.7
            : 1;

        adaptedTotal.caloriesKcal += density.caloriesKcal * ratio * carbScale;
        adaptedTotal.sodiumMg += density.sodiumMg * ratio * sodiumScale;
        adaptedTotal.addedSugarG += density.addedSugarG * ratio * sodiumScale;
        adaptedTotal.potassiumMg += density.potassiumMg * ratio * potassiumScale;
        adaptedTotal.purineMg += density.purineMg * ratio;
        adaptedTotal.saturatedFatG += density.saturatedFatG * ratio;
      }
      continue;
    }

    // Safe ingredient unchanged
    adaptedTotal.caloriesKcal += density.caloriesKcal * ratio;
    adaptedTotal.sodiumMg += density.sodiumMg * ratio;
    adaptedTotal.addedSugarG += density.addedSugarG * ratio;
    adaptedTotal.potassiumMg += density.potassiumMg * ratio;
    adaptedTotal.purineMg += density.purineMg * ratio;
    adaptedTotal.saturatedFatG += density.saturatedFatG * ratio;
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
  };
}

/**
 * Returns personalized daily clinical nutrition ceilings based on active diseases & medications.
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
    reasons: {
      sodiumMg: tightSodium
        ? "AHA DASH / KDIGO: ≤ 1.500 mg/ngày cho tăng huyết áp & suy thận"
        : "WHO: < 2.000 mg/ngày (< 5g muối)",
      addedSugarG: tightSugar
        ? "ADA / EASL: Cắt tối đa đường tự do (≤ 10 g/ngày)"
        : "WHO: ≤ 25 g đường tự do/ngày",
      potassiumMg: tightPotassium
        ? "KDIGO / ACEi-ARB: Kiểm soát ≤ 2.000 mg Kali/ngày"
        : "Nhu cầu chuẩn người trưởng thành",
      purineMg: tightPurine
        ? "ACR Gout: Giới hạn ≤ 400 mg Purin/ngày"
        : "Mức tiêu chuẩn thông thường",
      saturatedFatG: tightSatFat
        ? "AHA: < 6% tổng năng lượng (~13 g/ngày)"
        : "WHO: < 10% tổng năng lượng (~20 g/ngày)",
      caloriesKcal: "Nhu cầu năng lượng tham khảo theo chỉ số BMI/TDEE",
    },
  };
}

export const METRIC_META: Record<
  ClinicalMetricKey,
  { label: string; shortLabel: string; unit: string }
> = {
  sodiumMg: { label: "Natri (Muối)", shortLabel: "Natri", unit: "mg" },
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
