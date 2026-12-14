import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import type { FamilyMemberProfile } from "@/lib/medical/types";

describe("Multi-Member Family Household Guardrail", () => {
  it("attributes each blocked ingredient to the exact affected family member (Bố vs Mẹ)", () => {
    const bo: FamilyMemberProfile = {
      id: "bo",
      name: "Bố",
      conditions: ["diabetes"],
      medications: ["statin"],
      allergies: [],
    };
    const me: FamilyMemberProfile = {
      id: "me",
      name: "Mẹ",
      conditions: ["gout"],
      medications: [],
      allergies: [],
    };

    const { decomposition } = findDemoDishDecomposition("Gỏi bưởi tôm thịt", 4)!;
    const result = runMedicalGuardrail({
      decomposition,
      activeConditions: [],
      activeMedications: [],
      activeAllergies: [],
      activeMembers: [bo, me],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const grapefruit = result.ingredients.find((i) => i.name.includes("Bưởi"));
    const shrimp = result.ingredients.find((i) => i.name.includes("Tôm"));
    const sugar = result.ingredients.find((i) => i.name.includes("Đường"));

    expect(grapefruit?.severity).toBe("blocked");
    expect(grapefruit?.flags[0]?.affectedMembers).toEqual(["Bố"]);

    expect(shrimp?.severity).toBe("blocked");
    expect(shrimp?.flags[0]?.affectedMembers).toEqual(["Mẹ"]);

    expect(sugar?.severity).toBe("blocked");
    expect(sugar?.flags[0]?.affectedMembers).toEqual(["Bố"]);

    // Split cooking guide should name BOTH Bố & Mẹ
    expect(result.familySplitGuide?.instructions).toContain("Bố & Mẹ");
  });
});
