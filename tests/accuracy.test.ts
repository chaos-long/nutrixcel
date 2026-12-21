import { describe, expect, it } from "vitest";
import { challengeLabels, challengeRules, labelCases, ruleCases } from "../evaluation/cases";
import blindInputs from "../evaluation/blind.json";
import { measure, measureAllergyLabels } from "../evaluation/measure";
import { FEATURED_DEMO_DISHES, findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { auditSingleIngredient } from "@/lib/medical/guardrail-engine";

describe("Offline recipe confidence", () => {
  it("marks only normalized aliases and canonical names as exact", () => {
    for (const { name } of FEATURED_DEMO_DISHES) {
      const result = findDemoDishDecomposition(name, 3);
      expect(result?.exactMatch).toBe(true);
      expect(findDemoDishDecomposition(result!.decomposition.dishName, 3)?.exactMatch).toBe(true);
    }
    expect(findDemoDishDecomposition("  BUN  BO HUE ", 2)?.exactMatch).toBe(true);
    expect(findDemoDishDecomposition("Bún bò Huế chay", 2)?.exactMatch).toBe(false);
    expect(findDemoDishDecomposition("Gà hấp Hải Nam", 2)?.exactMatch).toBe(false);
    expect(findDemoDishDecomposition("Ổi xí muội", 2)).toBeNull();
  });
});

describe("Vietnamese rule regression corpus", () => {
  it("keeps distinct synthetic examples and counts missing and extra words separately", () => {
    const inputs = [...ruleCases, ...labelCases, ...challengeRules, ...challengeLabels].map(([text]) => text.trim().toLowerCase());
    expect(new Set(inputs).size).toBe(inputs.length);
    expect(inputs.length).toBeGreaterThanOrEqual(100);
    const report = measure();
    expect(report.initial.expectedAbstentions).toEqual({ required: 13, correct: 13, unexpected: 0 });
    expect(report.initial.rules.errors).toEqual([]);
    expect(report.initial.parsing.errors).toEqual([]);
    expect(report.initial.labels.errors).toEqual([]);
    expect(report.followUp.rules.errors).toEqual([]);
    expect(report.followUp.parsing.errors).toEqual([]);
    expect(report.followUp.labels.errors).toEqual([]);
    expect(report.followUp.expectedAbstentions).toEqual({ required: 4, correct: 4, unexpected: 0 });
    expect(report.scriptedResponses).toMatchObject({ tp: 10, fp: 2, fn: 4, abstentions: 1 });
  });

  it("detects regressions on the independently authored, now reviewed allergy labels", () => {
    expect(measureAllergyLabels(blindInputs)).toMatchObject({
      cases: 105, errors: [], tp: 50, fp: 0, fn: 0, correctAbstentions: 10,
    });
  });

  it("distinguishes a mushroom name from chicken mentioned elsewhere", () => {
    const check = (name: string) => auditSingleIngredient({
      name, purchaseQuery: name, category: "other", amount: 50, unit: "g",
      displayQuantity: "", role: "", riskTags: [], id: "g",
    }, [], ["gà"]).severity;
    expect(check("Nấm đùi gà hấp")).toBe("safe");
    expect(check("Nấm đùi gà xào thịt gà")).toBe("blocked");
    expect(check("Nước có ga")).toBe("safe");
  });

  it("uses the same allergy checks to screen proposed substitutes", () => {
    const audited = auditSingleIngredient({
      name: "Lạc", purchaseQuery: "lạc", category: "other", amount: 10, unit: "g",
      displayQuantity: "10g", role: "", riskTags: [], id: "a",
      aiSuggestedSubstitute: { name: "SUA", purchaseQuery: "sua", ratioHint: "", cookingTip: "" },
    }, [], ["lạc", "sữa"]);
    expect(audited.severity).toBe("blocked");
    expect(audited.recommendedSubstitute).toBeNull();
  });
});
