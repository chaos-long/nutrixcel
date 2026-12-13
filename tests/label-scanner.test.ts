import { describe, expect, it } from "vitest";
import { SAMPLE_VN_LABELS } from "@/lib/medical/additives";
import { auditPackagedLabel } from "@/lib/medical/label-scanner";

describe("Supermarket Food Label & E-Number Additive Scanner", () => {
  it("catches inorganic phosphates (INS 451i/452i) for CKD and purine enhancers (E627/E631) for Gout in instant noodles", () => {
    const noodle = SAMPLE_VN_LABELS.find((s) => s.id === "sample-noodle")!;
    const result = auditPackagedLabel({
      productName: noodle.productName,
      ingredientsText: noodle.ingredientsText,
      nutritionPer100g: noodle.nutritionPer100g,
      activeConditions: ["ckd", "gout"],
      activeMedications: [],
      activeAllergies: [],
    });

    expect(result.verdict).toBe("avoid");
    expect(
      result.findings.some(
        (f) => f.codeLabel.includes("E338") && f.severity === "blocked"
      )
    ).toBe(true);
    expect(
      result.findings.some(
        (f) => f.codeLabel.includes("E627") && f.severity === "blocked"
      )
    ).toBe(true);
  });

  it("catches hidden sugars (HFCS & maltodextrin) for Diabetes on sweetened yogurt drink", () => {
    const yogurt = SAMPLE_VN_LABELS.find(
      (s) => s.id === "sample-yogurt-drink"
    )!;
    const result = auditPackagedLabel({
      productName: yogurt.productName,
      ingredientsText: yogurt.ingredientsText,
      nutritionPer100g: yogurt.nutritionPer100g,
      activeConditions: ["diabetes"],
      activeMedications: [],
      activeAllergies: [],
    });

    expect(result.verdict).toBe("avoid");
    expect(
      result.findings.some(
        (f) =>
          f.token.toLowerCase().includes("hfcs") ||
          f.token.toLowerCase().includes("maltodextrin")
      )
    ).toBe(true);
  });

  it("catches grapefruit-statin drug interaction on bottled grapefruit juice", () => {
    const juice = SAMPLE_VN_LABELS.find(
      (s) => s.id === "sample-grapefruit-juice"
    )!;
    const result = auditPackagedLabel({
      productName: juice.productName,
      ingredientsText: juice.ingredientsText,
      nutritionPer100g: juice.nutritionPer100g,
      activeConditions: [],
      activeMedications: ["statin"],
      activeAllergies: [],
    });

    expect(result.verdict).toBe("avoid");
    expect(result.findings.some((f) => f.sourceType === "medication")).toBe(
      true
    );
  });

  it("marks 100% whole grain rolled oats as safe across chronic conditions", () => {
    const oats = SAMPLE_VN_LABELS.find((s) => s.id === "sample-oats")!;
    const result = auditPackagedLabel({
      productName: oats.productName,
      ingredientsText: oats.ingredientsText,
      nutritionPer100g: oats.nutritionPer100g,
      activeConditions: ["diabetes", "hypertension", "gout", "dyslipidemia"],
      activeMedications: ["statin"],
      activeAllergies: [],
    });

    expect(result.verdict).toBe("safe");
    expect(result.findings.length).toBe(0);
  });
});
