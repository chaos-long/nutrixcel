import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { evaluateMealTray } from "@/lib/medical/meal-tray";

describe("Multi-Dish Meal Tray Evaluation", () => {
  it("flags cumulative sodium risk across two salty dishes and deduplicates safe items", () => {
    const dish1 = runMedicalGuardrail({
      decomposition: findDemoDishDecomposition("Cá kho tộ", 2)!.decomposition,
      activeConditions: ["hypertension"],
      activeMedications: [],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });
    const dish2 = runMedicalGuardrail({
      decomposition: findDemoDishDecomposition("Canh chua cá lóc", 2)!
        .decomposition,
      activeConditions: ["hypertension"],
      activeMedications: [],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const tray = evaluateMealTray({
      entries: [
        { trayItemId: "d1", result: dish1, acceptedSubstituteIds: [] },
        { trayItemId: "d2", result: dish2, acceptedSubstituteIds: [] },
      ],
      activeConditions: ["hypertension"],
      activeMedications: [],
    });

    expect(
      tray.cumulativeWarnings.some((w) => w.id === "cumulative-sodium")
    ).toBe(true);

    // Fish sauce appears in both dishes -> should be deduplicated into 1 merged shopping entry
    const fishSauceItems = tray.mergedShoppingItems.filter((i) =>
      i.purchaseQuery.toLowerCase().includes("nước mắm")
    );
    expect(fishSauceItems.length).toBe(1);
    expect(fishSauceItems[0]?.fromDishes?.length).toBe(2);
  });

  it("flags cumulative potassium risk for CKD / ACEi-ARB when combining coconut water + tomato dishes", () => {
    const dish1 = runMedicalGuardrail({
      decomposition: findDemoDishDecomposition("Thịt kho tàu", 2)!.decomposition,
      activeConditions: ["ckd"],
      activeMedications: ["acei_arb"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });
    const dish2 = runMedicalGuardrail({
      decomposition: findDemoDishDecomposition("Canh chua cá lóc", 2)!
        .decomposition,
      activeConditions: ["ckd"],
      activeMedications: ["acei_arb"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const tray = evaluateMealTray({
      entries: [
        { trayItemId: "d1", result: dish1, acceptedSubstituteIds: [] },
        { trayItemId: "d2", result: dish2, acceptedSubstituteIds: [] },
      ],
      activeConditions: ["ckd"],
      activeMedications: ["acei_arb"],
    });

    expect(
      tray.cumulativeWarnings.some((w) => w.id === "cumulative-potassium")
    ).toBe(true);
    // Blocked starfruit must never leak into merged shopping items
    expect(
      tray.mergedShoppingItems.some((i) => i.name.includes("Khế"))
    ).toBe(false);
  });
});
