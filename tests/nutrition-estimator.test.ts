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
