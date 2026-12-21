import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import {
  estimateDishNutrition,
  getDailyClinicalLimits,
} from "@/lib/nutrition/estimator";

describe("Vietnamese Nutrition Estimator & Before/After Simulation", () => {
  it("quantifies dramatic sugar, saturated fat, and sodium reductions when filtering Thịt kho tàu", () => {
    const { decomposition } = findDemoDishDecomposition("Thịt kho tàu", 2)!;
    const audited = runMedicalGuardrail({
      decomposition,
      activeConditions: ["diabetes", "hypertension", "dyslipidemia"],
      activeMedications: [],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const porkBelly = audited.ingredients.find((i) =>
      i.name.includes("Thịt ba chỉ")
    );
    const fishSauce = audited.ingredients.find((i) =>
      i.name.includes("Nước mắm")
    );
    const accepted = new Set<string>(
      [porkBelly?.id, fishSauce?.id].filter((x): x is string => Boolean(x))
    );

    const sim = estimateDishNutrition({
      ingredients: audited.ingredients,
      servings: audited.servings,
      acceptedSubstitutes: accepted,
      activeConditions: ["diabetes", "hypertension", "dyslipidemia"],
    });

    // Original dish has real sugar, sat fat, and sodium
    expect(sim.perServingOriginal.addedSugarG).toBeGreaterThan(10);
    expect(sim.perServingOriginal.saturatedFatG).toBeGreaterThan(20);
    expect(sim.perServingOriginal.sodiumMg).toBeGreaterThan(1000);

    // Adapted dish cuts added sugar significantly, cuts saturated fat >70%, and cuts sodium >50%
    expect(sim.perServingAdapted.addedSugarG).toBeLessThan(
      sim.perServingOriginal.addedSugarG
    );
    expect(sim.deltaPercent.saturatedFatG).toBeLessThanOrEqual(-70);
    expect(sim.deltaPercent.sodiumMg).toBeLessThanOrEqual(-50);
    expect(sim.hasReduction).toBe(true);
  });

  it("tightens clinical daily ceilings automatically based on active diseases and medications", () => {
    const healthy = getDailyClinicalLimits({
      conditions: [],
      medications: [],
      suggestedCalories: 2000,
    });
    expect(healthy.sodiumMg).toBe(2000);
    expect(healthy.addedSugarG).toBe(25);
    expect(healthy.potassiumMg).toBe(3500);

    const ckdDiabetes = getDailyClinicalLimits({
      conditions: ["ckd", "diabetes", "gout"],
      medications: ["acei_arb"],
      suggestedCalories: 1700,
    });
    expect(ckdDiabetes.sodiumMg).toBe(1500);
    expect(ckdDiabetes.addedSugarG).toBe(10);
    expect(ckdDiabetes.potassiumMg).toBe(2000);
    expect(ckdDiabetes.purineMg).toBe(400);
  });
});

describe("Nutrition provenance", () => {
  function simulate(name: string, amount: number | null, unit: string) {
    const ingredient = {
      id: "1", name, purchaseQuery: name, amount, unit, displayQuantity: "", role: "",
      category: "other" as const, severity: "safe" as const, flags: [], riskTags: [],
      recommendedSubstitute: null,
    };
    return estimateDishNutrition({
      ingredients: [ingredient], servings: 1, acceptedSubstitutes: new Set(), activeConditions: [],
    });
  }

  it("separates category defaults from uncertain amounts and avoids substring aliases", () => {
    const unknown = simulate("Bột nghệ huyền", 100, "g");
    expect(unknown.nutrientSources).toEqual([{ name: "Bột nghệ huyền", source: "category", recordId: null }]);
    expect(unknown.fallbackIngredients).toEqual(["Bột nghệ huyền"]);
    expect(unknown.estimatedQuantities).toEqual([]);
    expect(simulate("Ớt chuông", null, "g").estimatedQuantities).toEqual(["Ớt chuông"]);
    expect(simulate("Tỏi", 2, "tép").estimatedQuantities).toEqual(["Tỏi"]);
    expect(simulate("Bầu", 1, "túm").estimatedQuantities).toEqual(["Bầu"]);
    expect(simulate("Nước mắm", 8, "ml").estimatedQuantities).toEqual(["Nước mắm"]);
    expect(simulate("Nước tương ít muối", 10, "g").nutrientSources[0].recordId).toBe("nuoc-tuong-it-muoi");
    expect(simulate("Khoai tây nghiền", 500, "mg").estimatedQuantities).toEqual([]);
    expect(simulate("Nấm đùi gà", 100, "g").fallbackIngredients).toEqual(["Nấm đùi gà"]);
    expect(simulate("Đậu tương", 10, "g").fallbackIngredients).toEqual(["Đậu tương"]);
  });

  it.each([
    ["Nước cốt dừa tươi", "170172", 230, 15, 263, 21.1],
    ["Gạo trắng", "169756", 365, 5, 115, 0.2],
    ["Cơm trắng", "169757", 130, 1, 35, 0.1],
  ] as const)("uses a per-100g USDA reference and discloses missing metrics for %s", (name, id, caloriesKcal, sodiumMg, potassiumMg, saturatedFatG) => {
    const result = simulate(name, 100, "g");
    expect(result.perServingOriginal).toMatchObject({ caloriesKcal, sodiumMg, potassiumMg, saturatedFatG });
    expect(result.fallbackIngredients).toEqual([]);
    expect(result.nutrientSources).toEqual([{
      name, recordId: `fdc-${id}`, source: "catalog",
      sourceUrl: `https://fdc.nal.usda.gov/food-details/${id}/nutrients`,
      fallbackMetrics: ["addedSugarG", "purineMg"],
    }]);
  });

  it("preserves the mass of explicitly quantified sugars", () => {
    expect(simulate("Đường glucose", 12, "g").perServingOriginal.addedSugarG).toBe(12);
    expect(simulate("Đường sucrose", 4500, "mg").perServingOriginal.addedSugarG).toBe(4.5);
  });

  it("keeps the original composition of a sealed drink even when all swaps are requested", () => {
    const { decomposition } = findDemoDishDecomposition("Red Bull", 1)!;
    const dish = runMedicalGuardrail({
      decomposition, activeConditions: ["diabetes", "hypertension"], activeAllergies: [],
      sourceMode: "demo_offline", providerLabel: "Test",
    });
    const result = estimateDishNutrition({
      ingredients: dish.ingredients, activeConditions: dish.activeConditions,
      servings: 1, itemType: dish.itemType, acceptedSubstitutes: new Set(dish.ingredients.map(i => i.id)),
    });
    expect(result.perServingOriginal.addedSugarG).toBe(27);
    expect(result.perServingAdapted).toEqual(result.perServingOriginal);
    expect(Object.values(result.deltaPercent).every(n => n === 0)).toBe(true);
    expect(result.hasReduction).toBe(false);
    expect(result.nutrientSources.map(s => s.name)).toEqual(dish.ingredients.map(i => i.name));
  });
});
