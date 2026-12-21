import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import {
  auditSingleIngredient,
  matchesBoundaryKeyword,
  runMedicalGuardrail,
} from "@/lib/medical/guardrail-engine";
import type { RawDishDecomposition, RawIngredient } from "@/lib/medical/types";

describe("Medical Guardrail Engine", () => {
  it("blocks starfruit (khế) as critical neurotoxin and cautions tomato for CKD on Canh chua cá lóc", () => {
    const { decomposition } = findDemoDishDecomposition("Canh chua cá lóc", 2)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: ["ckd"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const starfruit = result.ingredients.find((i) => i.name.includes("Khế"));
    const tomato = result.ingredients.find((i) => i.name.includes("Cà chua"));
    const fish = result.ingredients.find((i) => i.name.includes("Cá lóc"));

    expect(starfruit?.severity).toBe("blocked");
    expect(starfruit?.flags.some((f) => f.citation.id === "nkf_starfruit")).toBe(true);
    expect(tomato?.severity).toBe("caution");
    expect(tomato?.flags.some((f) => f.citation.id === "kdigo_2024")).toBe(true);
    expect(fish?.severity).toBe("safe");
    expect(result.verdict).not.toBe("safe");
  });

  it("handles comorbid conditions (diabetes + hypertension + dyslipidemia) on Thịt kho tàu", () => {
    const { decomposition } = findDemoDishDecomposition("Thịt kho tàu", 4)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: ["diabetes", "hypertension", "dyslipidemia"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const porkBelly = result.ingredients.find((i) =>
      i.name.includes("Thịt ba chỉ")
    );
    const sugar = result.ingredients.find((i) => i.name.includes("Đường cát"));
    const fishSauce = result.ingredients.find((i) =>
      i.name.includes("Nước mắm")
    );

    expect(porkBelly?.severity).toBe("blocked");
    expect(sugar?.severity).toBe("blocked");
    expect(fishSauce?.severity).toBe("caution");
    expect(result.counts.blocked).toBeGreaterThanOrEqual(2);
    expect(result.verdict).toBe("high_risk");

    const citationIds = result.citationsUsed.map((c) => c.id);
    expect(citationIds).toContain("ada_2025");
    expect(citationIds).toContain("aha_dash");
  });

  it("blocks shellfish, shrimp paste, and bone broth for Gout", () => {
    const { decomposition } = findDemoDishDecomposition("Bún bò Huế", 2)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: ["gout"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const boneBroth = result.ingredients.find((i) =>
      i.name.includes("Xương ống")
    );
    const shrimpPaste = result.ingredients.find((i) =>
      i.name.includes("Mắm ruốc")
    );
    const beef = result.ingredients.find((i) => i.name.includes("Thịt bắp bò"));

    expect(boneBroth?.severity).toBe("blocked");
    expect(shrimpPaste?.severity).toBe("blocked");
    expect(beef?.severity).toBe("caution");
  });

  it("strictly blocks custom personal allergies even when no chronic condition is selected", () => {
    const peanutSauce: RawIngredient = {
      id: "ing-peanut",
      name: "Đậu phộng rang giã nhỏ",
      amount: 30,
      unit: "g",
      displayQuantity: "30g",
      category: "other",
      role: "Rắc mặt",
      purchaseQuery: "đậu phộng rang",
      riskTags: [],
    };

    const audited = auditSingleIngredient(peanutSauce, [], ["Đậu phộng (lạc)"]);
    expect(audited.severity).toBe("blocked");
    expect(audited.flags[0]?.conditionId).toBe("allergy");
  });

  it("avoids false positives on safe swaps and boundary keywords", () => {
    expect(matchesBoundaryKeyword("bong cai xanh tuoi", "bo")).toBe(false);
    expect(matchesBoundaryKeyword("duong an kieng stevia", "duong an kieng")).toBe(true);

    const stevia: RawIngredient = {
      id: "ing-stevia",
      name: "Đường ăn kiêng Stevia",
      amount: 5,
      unit: "g",
      displayQuantity: "1 gói",
      category: "seasoning",
      role: "Tạo ngọt",
      purchaseQuery: "đường ăn kiêng stevia",
      riskTags: [],
    };
    const auditedStevia = auditSingleIngredient(stevia, ["diabetes"], []);
    expect(auditedStevia.severity).toBe("safe");

    const { decomposition } = findDemoDishDecomposition(
      "Ức gà áp chảo bông cải xanh",
      2
    )!;
    const healthyResult = runMedicalGuardrail({
      decomposition,
      activeConditions: [
        "diabetes",
        "hypertension",
        "dyslipidemia",
        "gastritis",
        "fatty_liver",
      ],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });
    expect(healthyResult.counts.blocked).toBe(0);
    expect(healthyResult.verdict).toBe("safe");
  });

  it("annotates recipe steps that reference blocked or caution ingredients", () => {
    const { decomposition } = findDemoDishDecomposition("Canh chua cá lóc", 2)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: ["ckd"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const stepWithStarfruit = result.steps.find((s) =>
      s.adaptations.some((a) => a.ingredientName.includes("Khế"))
    );
    expect(stepWithStarfruit).toBeDefined();
    expect(stepWithStarfruit?.adaptations[0]?.severity).toBe("blocked");
  });

  it("distinguishes Vietnamese diacritic homographs accurately (cát/cật, tím/tim, thăn/thận, dưa/dứa, chảo/chao)", () => {
    const makeIng = (name: string): RawIngredient => ({
      id: `ing-${name}`,
      name,
      amount: 100,
      unit: "g",
      displayQuantity: "100g",
      category: "other",
      role: "Test",
      purchaseQuery: name,
      riskTags: [],
    });

    // "Đường cát trắng" must NOT match "cật" (organ meat) for CKD when diabetes is OFF
    expect(
      auditSingleIngredient(makeIng("Đường cát trắng"), ["ckd"], []).severity
    ).toBe("safe");

    // "Hành tím" must NOT match "tim" (organ meat) for CKD/Gout
    expect(
      auditSingleIngredient(makeIng("Hành tím tươi"), ["ckd", "gout"], [])
        .severity
    ).toBe("safe");

    // "Thịt nạc thăn heo" must NOT match "thận" (kidney) as blocked for CKD
    expect(
      auditSingleIngredient(makeIng("Thịt nạc thăn heo"), ["ckd"], []).severity
    ).not.toBe("blocked");

    // "Dưa leo" must NOT match "dứa" (pineapple) for Gastritis
    expect(
      auditSingleIngredient(makeIng("Dưa leo tươi"), ["gastritis"], []).severity
    ).toBe("safe");

    // "Đậu phụ áp chảo" must NOT match "chao" (fermented tofu) for Hypertension
    expect(
      auditSingleIngredient(makeIng("Đậu phụ áp chảo"), ["hypertension"], [])
        .severity
    ).toBe("safe");

    // "Hạt óc chó" must NOT match "ốc" (snails) or "óc heo" for Gout
    expect(
      auditSingleIngredient(makeIng("Hạt óc chó"), ["gout"], []).severity
    ).toBe("safe");

    // True "Cật heo" and "Quả dứa" MUST still be caught accurately
    expect(
      auditSingleIngredient(makeIng("Cật heo tươi"), ["ckd", "gout"], [])
        .severity
    ).toBe("blocked");
    expect(
      auditSingleIngredient(makeIng("Dứa tươi"), ["gastritis"], []).severity
    ).toBe("caution");
  });

  it("blocks grapefruit for Statin/CCB and alcohol for Metformin, and cautions Vitamin K for Warfarin", () => {
    const { decomposition } = findDemoDishDecomposition("Gỏi bưởi tôm thịt", 2)!;
    const statinResult = runMedicalGuardrail({
      decomposition,
      activeConditions: [],
      activeMedications: ["statin"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const grapefruit = statinResult.ingredients.find((i) =>
      i.name.includes("Bưởi")
    );
    expect(grapefruit?.severity).toBe("blocked");
    expect(grapefruit?.flags[0]?.flagType).toBe("medication");
    expect(grapefruit?.flags[0]?.citation.id).toBe("fda_grapefruit");

    const wine: RawIngredient = {
      id: "ing-wine",
      name: "Rượu trắng khử mùi",
      amount: 15,
      unit: "ml",
      displayQuantity: "1 thìa canh",
      category: "seasoning",
      role: "Khử mùi",
      purchaseQuery: "rượu trắng",
      riskTags: ["alcohol"],
    };
    const metAudit = auditSingleIngredient(wine, [], [], ["metformin"]);
    expect(metAudit.severity).toBe("blocked");
    expect(metAudit.flags[0]?.citation.id).toBe("fda_metformin");

    const broccoli: RawIngredient = {
      id: "ing-broc",
      name: "Bông cải xanh",
      amount: 200,
      unit: "g",
      displayQuantity: "200g",
      category: "vegetable",
      role: "Rau xanh",
      purchaseQuery: "bông cải xanh",
      riskTags: ["high_vitamin_k"],
    };
    const warfAudit = auditSingleIngredient(broccoli, [], [], ["warfarin"]);
    expect(warfAudit.severity).toBe("caution");
    expect(warfAudit.flags[0]?.citation.id).toBe("aha_warfarin");
  });

  it("generates a Family Split-Cooking guide when dish has hold-back seasonings", () => {
    const { decomposition } = findDemoDishDecomposition("Canh chua cá lóc", 2)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: ["hypertension", "diabetes"],
      activeMedications: [],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    expect(result.familySplitGuide).not.toBeNull();
    expect(result.familySplitGuide?.canSplit).toBe(true);
    expect(result.familySplitGuide?.holdBackIngredients.length).toBeGreaterThan(0);
  });

  it("attributes multi-person allergies accurately without false matches for '/', punctuation, substrings, or diacritics", () => {
    const dish: RawDishDecomposition = {
      dishName: "Món thử dị ứng gia đình",
      servings: 2,
      prepTimeMinutes: 10,
      cookTimeMinutes: 15,
      summary: "Món minh họa kiểm tra phân bổ dị ứng.",
      ingredients: [
        {
          id: "ing-milk",
          name: "Sữa tươi",
          amount: 100,
          unit: "ml",
          displayQuantity: "100 ml",
          category: "dairy",
          role: "Thành phần thử",
          purchaseQuery: "sữa tươi",
          riskTags: [],
        },
        {
          id: "ing-peanut",
          name: "Đậu phộng rang",
          amount: 20,
          unit: "g",
          displayQuantity: "20 g",
          category: "other",
          role: "Thành phần thử",
          purchaseQuery: "đậu phộng rang",
          riskTags: [],
        },
        {
          id: "ing-fish",
          name: "Cá lóc",
          amount: 150,
          unit: "g",
          displayQuantity: "150 g",
          category: "protein",
          role: "Thành phần thử",
          purchaseQuery: "cá lóc",
          riskTags: [],
        },
      ],
      steps: [],
    };

    const result = runMedicalGuardrail({
      decomposition: dish,
      activeConditions: [],
      activeMedications: [],
      activeAllergies: [],
      activeMembers: [
        {
          id: "m1",
          name: "Thành viên A",
          conditions: [],
          medications: [],
          allergies: ["sữa/bơ", "đậu phộng", "cá"],
        },
        {
          id: "m2",
          name: "Thành viên B",
          conditions: [],
          medications: [],
          allergies: ["/", "...", "đậu", "di", "cà"],
        },
      ],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const milkFlags = result.ingredients.find((i) => i.id === "ing-milk")?.flags ?? [];
    expect(milkFlags).toHaveLength(1);
    expect(milkFlags[0].conditionName).toBe("Dị ứng: sữa/bơ");
    expect(milkFlags[0].affectedMembers).toEqual(["Thành viên A"]);

    const peanutFlag = result.ingredients
      .find((i) => i.id === "ing-peanut")
      ?.flags.find((f) => f.conditionName === "Dị ứng: đậu phộng");
    expect(peanutFlag?.affectedMembers).toEqual(["Thành viên A"]);

    const fishFlag = result.ingredients
      .find((i) => i.id === "ing-fish")
      ?.flags.find((f) => f.conditionName === "Dị ứng: cá");
    expect(fishFlag?.affectedMembers).toEqual(["Thành viên A"]);
  });

  it("reports missing criteria when only '/' or punctuation is present in allergies", () => {
    const { decomposition } = findDemoDishDecomposition("Canh chua cá lóc", 2)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: [],
      activeMedications: [],
      activeAllergies: ["/", "..."],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    expect(result.verdict).toBe("safe");
    expect(result.verdictHeadline).toBe("Chưa chọn tiêu chí đối chiếu");
  });
});
