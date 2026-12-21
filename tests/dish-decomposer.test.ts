import { describe, expect, it, vi } from "vitest";
import {
  detectLikelyPackagedProduct,
  findDemoDishDecomposition,
} from "@/lib/ai/demo-recipes";
import {
  decomposeDish,
  DEFAULT_GEMINI_MODEL,
  OfflineDemoUnmatchedError,
} from "@/lib/ai/providers";
import { RawDishDecompositionSchema } from "@/lib/ai/schemas";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { estimateDishNutrition } from "@/lib/nutrition/estimator";

describe("Dish & Beverage Decomposer Accuracy (Anti-Hallucination)", () => {
  it("rejects duplicate ingredient IDs before editing or accepting swaps", () => {
    const recipe = findDemoDishDecomposition("Thịt kho tàu", 2)!.decomposition;
    const ingredients = [recipe.ingredients[0], { ...recipe.ingredients[1], id: recipe.ingredients[0].id }];
    expect(RawDishDecompositionSchema.safeParse({ ...recipe, ingredients }).success).toBe(false);
  });

  it("decomposes Bún đậu mắm tôm authentically without fabricating fresh shrimp/seafood", () => {
    const matched = findDemoDishDecomposition("bún đậu mắm tôm", 2);
    expect(matched).not.toBeNull();
    const { decomposition } = matched!;

    const names = decomposition.ingredients.map((i) => i.name.toLowerCase());
    expect(names.some((n) => n.includes("mắm tôm"))).toBe(true);
    expect(names.some((n) => n.includes("đậu phụ"))).toBe(true);
    expect(names.some((n) => n.includes("bún lá"))).toBe(true);
    // Must NEVER fabricate fresh prawns / mixed seafood
    expect(names.some((n) => n.includes("tôm tươi") || n.includes("hải sản"))).toBe(
      false
    );

    // Mắm tôm MUST still be blocked for Hypertension, CKD, and Gout
    const auditHyp = runMedicalGuardrail({
      decomposition,
      activeConditions: ["hypertension", "gout", "ckd"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });
    const mamTom = auditHyp.ingredients.find((i) =>
      i.name.toLowerCase().includes("mắm tôm")
    );
    expect(mamTom?.severity).toBe("blocked");

    // Mắm tôm must NOT false-trigger shellfish cholesterol caution under Dyslipidemia alone
    const auditDys = runMedicalGuardrail({
      decomposition,
      activeConditions: ["dyslipidemia"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });
    const mamTomDys = auditDys.ingredients.find((i) =>
      i.name.toLowerCase().includes("mắm tôm")
    );
    expect(mamTomDys?.severity).toBe("safe");
  });

  it("decomposes Red Bull as a packaged energy drink with zero meat and proper sugar/caffeine flags", () => {
    const matched = findDemoDishDecomposition("redbull", 1);
    expect(matched).not.toBeNull();
    const { decomposition } = matched!;

    expect(decomposition.itemType).toBe("beverage_packaged");
    expect(decomposition.steps).toEqual([]);
    expect(decomposition.prepTimeMinutes).toBe(0);
    expect(decomposition.cookTimeMinutes).toBe(0);

    // Must NEVER contain meat, beef, pork, red_meat tag, or fish sauce
    for (const ing of decomposition.ingredients) {
      expect(ing.riskTags).not.toContain("red_meat");
      expect(ing.name.toLowerCase()).not.toContain("thịt");
      expect(ing.name.toLowerCase()).not.toContain("nước mắm");
    }

    const audited = runMedicalGuardrail({
      decomposition,
      activeConditions: ["diabetes", "hypertension", "gastritis"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const sugar = audited.ingredients.find((i) => i.riskTags.includes("high_sugar"));
    const caffeine = audited.ingredients.find((i) => i.riskTags.includes("caffeine"));
    expect(sugar?.severity).toBe("blocked");
    expect(caffeine?.severity).toBe("caution");
    expect(caffeine?.flags.some((f) => f.conditionId === "hypertension")).toBe(true);
    expect(caffeine?.flags.some((f) => f.conditionId === "gastritis")).toBe(true);
    // Packaged beverage must NOT generate a nonsensical cooking split-pot guide
    expect(audited.familySplitGuide).toBeNull();

    // Nutrition estimator must treat mg units properly (80mg caffeine != 80g!)
    const sim = estimateDishNutrition({
      ingredients: audited.ingredients,
      servings: 1,
      acceptedSubstitutes: new Set(),
      activeConditions: ["diabetes", "hypertension"],
    });
    expect(sim.perServingOriginal.caloriesKcal).toBeGreaterThan(80);
    expect(sim.perServingOriginal.caloriesKcal).toBeLessThan(200);
    expect(sim.perServingOriginal.addedSugarG).toBeGreaterThanOrEqual(25);
  });

  it("never fabricates fake recipes for unmatched dishes or false-matches single tokens in offline mode", async () => {
    // Single generic tokens must NOT match unrelated dishes
    expect(findDemoDishDecomposition("tôm", 2)).toBeNull();
    expect(findDemoDishDecomposition("bún", 2)).toBeNull();
    expect(findDemoDishDecomposition("Bánh xèo miền Tây", 2)).toBeNull();
    expect(findDemoDishDecomposition("Monster Energy", 1)).toBeNull();
    expect(findDemoDishDecomposition("xe máy", 1)).toBeNull();

    expect(detectLikelyPackagedProduct("Monster Energy")).toBe(true);
    expect(detectLikelyPackagedProduct("Sting dâu")).toBe(true);
    expect(detectLikelyPackagedProduct("Bánh xèo miền Tây")).toBe(false);

    await expect(
      decomposeDish({
        dishName: "Bánh xèo miền Tây",
        servings: 2,
        forceDemo: true,
      })
    ).rejects.toThrow(OfflineDemoUnmatchedError);
  });

  it("matches international / Singapore dishes (Hainanese Chicken Rice, Laksa) in curated catalog", () => {
    expect(findDemoDishDecomposition("Hainanese Chicken Rice", 2)).not.toBeNull();
    expect(findDemoDishDecomposition("Laksa", 2)).not.toBeNull();
  });

  it("validates packaged beverage (0 steps) and non_food (0 ingredients) in RawDishDecompositionSchema", () => {
    const packagedOk = RawDishDecompositionSchema.safeParse({
      dishName: "Coca-Cola Original (lon 330ml)",
      itemType: "beverage_packaged",
      servings: 1,
      prepTimeMinutes: 0,
      cookTimeMinutes: 0,
      summary: "Nước ngọt có ga đóng lon chứa đường và axit phosphoric.",
      ingredients: [
        {
          id: "coke-1",
          name: "Đường tinh luyện / HFCS",
          amount: 35,
          unit: "g",
          displayQuantity: "35g",
          category: "seasoning",
          role: "Tạo ngọt",
          purchaseQuery: "nước lọc",
          riskTags: ["high_sugar"],
        },
      ],
      steps: [],
    });
    expect(packagedOk.success).toBe(true);

    const nonFoodOk = RawDishDecompositionSchema.safeParse({
      dishName: "Xe máy",
      itemType: "non_food",
      rejectionReason: "Xe máy không phải món ăn hay đồ uống.",
      servings: 1,
      prepTimeMinutes: 0,
      cookTimeMinutes: 0,
      summary: "Không phải thực phẩm.",
      ingredients: [],
      steps: [],
    });
    expect(nonFoodOk.success).toBe(true);

    const emptyCookedDish = RawDishDecompositionSchema.safeParse({
      dishName: "Phở bò",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 30,
      summary: "Phở bò",
      ingredients: [],
      steps: [],
    });
    expect(emptyCookedDish.success).toBe(false);

    // Gemini 3.5 JSON mode often emits explicit null for optional fields
    const geminiNullFields = RawDishDecompositionSchema.safeParse({
      dishName: "Red Bull (lon 250ml)",
      itemType: "beverage_packaged",
      rejectionReason: null,
      servings: 1,
      prepTimeMinutes: 0,
      cookTimeMinutes: 0,
      summary: "Nước tăng lực đóng lon.",
      ingredients: [
        {
          id: "rb-1",
          name: "Caffeine",
          amount: "80",
          unit: "mg",
          displayQuantity: "80mg",
          category: "other",
          role: null,
          purchaseQuery: null,
          riskTags: ["caffeine"],
          isOptional: null,
          aiSuggestedSubstitute: null,
        },
      ],
      steps: [],
    });
    expect(geminiNullFields.success).toBe(true);
    if (geminiNullFields.success) {
      expect(geminiNullFields.data.rejectionReason).toBeUndefined();
      expect(geminiNullFields.data.ingredients[0]?.aiSuggestedSubstitute).toBeUndefined();
      expect(geminiNullFields.data.ingredients[0]?.amount).toBe(80);
      expect(geminiNullFields.data.ingredients[0]?.purchaseQuery).toBe("Caffeine");
    }
  });

  it("uses the configured Gemini provider and does not share live requests between users", async () => {
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "test-key");

    const mockPayload = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  dishName: "Bánh xèo miền Tây",
                  itemType: "cooked_dish",
                  servings: 2,
                  prepTimeMinutes: 15,
                  cookTimeMinutes: 20,
                  summary: "Bánh xèo giòn rụm với nước cốt dừa.",
                  ingredients: [
                    {
                      id: "bx-1",
                      name: "Nước cốt dừa",
                      amount: 100,
                      unit: "ml",
                      displayQuantity: "100ml",
                      category: "oil_fat",
                      role: "Pha bột",
                      purchaseQuery: "nước cốt dừa",
                      riskTags: ["coconut_cream", "high_saturated_fat"],
                    },
                  ],
                  steps: [
                    {
                      stepNumber: 1,
                      title: "Pha bột và tráng bánh",
                      instruction: "Khuấy đều bột với nước cốt dừa và đổ bánh mỏng.",
                      relatedIngredientIds: ["bx-1"],
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(
        async () =>
          new Response(JSON.stringify(mockPayload), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
      );

    try {
      const first = await decomposeDish({
        dishName: "Bánh xèo miền Tây",
        servings: 2,
        consent: true,
      });
      expect(first.sourceMode).toBe("live_ai");
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      // Identical live requests must not reuse another user’s results.
      const second = await decomposeDish({
        dishName: "bánh xèo miền tây",
        servings: 2,
        consent: true,
      });
      expect(second.decomposition.dishName).toBe("Bánh xèo miền Tây");
      expect(fetchSpy).toHaveBeenCalledTimes(2);

      // skipCache: true must force a fresh LLM call
      await decomposeDish({
        dishName: "Bánh xèo miền Tây",
        servings: 2,
        skipCache: true,
        consent: true,
      });
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    } finally {
      fetchSpy.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
