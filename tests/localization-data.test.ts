import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { MEDICAL_TEXT } from "@/lib/i18n/medical-text";
import { RECIPE_TEXT } from "@/lib/i18n/recipe-text";
import { SCANNER_TEXT } from "@/lib/i18n/scanner-text";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";

function readInventory(filename: string): string[] {
  const fullPath = path.join(process.cwd(), "docs", "plans", filename);
  return JSON.parse(readFileSync(fullPath, "utf8")) as string[];
}

describe("Fixed-domain localization catalog coverage", () => {
  it("maps every literal string in locale-medical.json in MEDICAL_TEXT", () => {
    const keys = readInventory("locale-medical.json");
    const missing = keys.filter(
      (k) => typeof MEDICAL_TEXT[k] !== "string" || !MEDICAL_TEXT[k].trim()
    );
    expect(missing).toEqual([]);
  });

  it("maps every literal string in locale-recipe.json in RECIPE_TEXT", () => {
    const keys = readInventory("locale-recipe.json");
    const missing = keys.filter(
      (k) => typeof RECIPE_TEXT[k] !== "string" || !RECIPE_TEXT[k].trim()
    );
    expect(missing).toEqual([]);
  });

  it("maps every literal string in locale-scanner.json in SCANNER_TEXT", () => {
    const keys = readInventory("locale-scanner.json");
    const missing = keys.filter(
      (k) => typeof SCANNER_TEXT[k] !== "string" || !SCANNER_TEXT[k].trim()
    );
    expect(missing).toEqual([]);
  });
});

describe("English recipe search parity with Vietnamese canonical rules", () => {
  it("finds known English dish names and yields the exact same medical verdict as Vietnamese", () => {
    const pairs: Array<{ vi: string; en: string }> = [
      { vi: "Thịt kho tàu", en: RECIPE_TEXT["Thịt kho tàu"] },
      { vi: "Canh chua cá lóc", en: RECIPE_TEXT["Canh chua cá lóc"] },
      { vi: "Gỏi bưởi tôm thịt", en: RECIPE_TEXT["Gỏi bưởi tôm thịt"] },
      { vi: "Phở bò tái nạm", en: RECIPE_TEXT["Phở bò tái nạm"] },
      {
        vi: "Ức gà áp chảo bông cải xanh",
        en: RECIPE_TEXT["Ức gà áp chảo bông cải xanh"],
      },
    ];

    for (const { vi, en } of pairs) {
      const viMatch = findDemoDishDecomposition(vi, 2);
      const enMatch = findDemoDishDecomposition(en, 2);
      expect(viMatch).not.toBeNull();
      expect(enMatch).not.toBeNull();
      expect(enMatch!.exactMatch).toBe(true);
      expect(enMatch!.decomposition.dishName).toBe(viMatch!.decomposition.dishName);

      const viAudit = runMedicalGuardrail({
        decomposition: viMatch!.decomposition,
        activeConditions: ["diabetes", "hypertension", "ckd"],
        activeMedications: ["statin"],
        activeAllergies: [],
        sourceMode: "demo_offline",
        providerLabel: "Test",
      });
      const enAudit = runMedicalGuardrail({
        decomposition: enMatch!.decomposition,
        activeConditions: ["diabetes", "hypertension", "ckd"],
        activeMedications: ["statin"],
        activeAllergies: [],
        sourceMode: "demo_offline",
        providerLabel: "Test",
      });

      expect(enAudit.verdict).toBe(viAudit.verdict);
      expect(enAudit.counts).toEqual(viAudit.counts);
      expect(
        enAudit.ingredients.filter((i) => i.severity === "blocked").map((i) => i.id)
      ).toEqual(
        viAudit.ingredients.filter((i) => i.severity === "blocked").map((i) => i.id)
      );
    }
  });

  it("does not return approximate unrelated matches for unknown English dishes", () => {
    expect(findDemoDishDecomposition("Grilled salmon with asparagus", 2)).toBeNull();
    expect(findDemoDishDecomposition("Chicken noodle soup", 2)).toBeNull();
    expect(findDemoDishDecomposition("Beef stew", 2)).toBeNull();
    expect(findDemoDishDecomposition("Caesar salad", 2)).toBeNull();
  });
});
