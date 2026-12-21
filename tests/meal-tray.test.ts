import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { buildSafeShoppingList } from "@/lib/shopping/shopping-builder";
import { buildShareableShoppingList } from "@/lib/shopping/supermarket-links";
import { ingredientsFromDishName } from "@/lib/ai/dish-name-ingredients";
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

it("keeps both quantities when two recipes require identical amounts", () => {
  const original = findDemoDishDecomposition("Thịt kho tàu", 2)!.decomposition;
  const dish = runMedicalGuardrail({
    decomposition: original, activeConditions: [], activeMedications: [], activeAllergies: [],
    sourceMode: "demo_offline", providerLabel: "Test",
  });
  const tray = evaluateMealTray({
    entries: ["A", "B"].map(id => ({
      trayItemId: id, result: { ...dish, dishName: id }, acceptedSubstituteIds: [],
    })),
    activeConditions: [], activeMedications: [],
  });
  expect(tray.mergedShoppingItems.find(i => i.name === "Thịt ba chỉ heo")?.quantityText).toBe("400g + 400g");
});

it("preserves accents and every quantity within a dish and across dishes", () => {
  const [beef, butter] = ingredientsFromDishName("Bò xào bơ");
  const base = findDemoDishDecomposition("Thịt kho tàu", 2)!.decomposition;
  const audit = (dishName: string, ingredients: typeof base.ingredients) => runMedicalGuardrail({
    decomposition: { ...base, dishName, ingredients, steps: [] },
    activeConditions: [], activeMedications: [], activeAllergies: [],
    sourceMode: "demo_offline", providerLabel: "Test",
  });
  const first = audit("Bò xào bơ", [
    { ...beef, amount: 200, displayQuantity: "200 g" },
    { ...butter, amount: 10, displayQuantity: "10 g" },
    { ...butter, id: "extra", purchaseQuery: "BƠ".normalize("NFD"), amount: 5, displayQuantity: "5 g" },
  ]);
  const summary = buildSafeShoppingList(first.ingredients, new Set());
  expect(buildShareableShoppingList(summary.items)).toEqual([
    { name: "Bò", quantity: "200 g" }, { name: "Bơ", quantity: "10 g + 5 g" },
  ]);
  const second = audit("Bơ", [{ ...butter, amount: 20, displayQuantity: "20 g" }]);
  const tray = evaluateMealTray({
    entries: [first, second].map(result => ({ trayItemId: result.dishName, result, acceptedSubstituteIds: [] })),
    activeConditions: [], activeMedications: [],
  });
  expect(buildShareableShoppingList(tray.mergedShoppingItems)).toEqual([
    { name: "Bò", quantity: "200 g" }, { name: "Bơ", quantity: "10 g + 5 g + 20 g" },
  ]);
});
