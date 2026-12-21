import { describe, expect, it } from "vitest";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import {
  buildSafeShoppingList,
  formatGrabShoppingAgentText,
} from "@/lib/shopping/shopping-builder";
import {
  buildShareableShoppingList,
  buildSupermarketLinks,
  formatZaloMarketChecklist,
  getDirectBuyUrl,
} from "@/lib/shopping/supermarket-links";

describe("Grocery projection and store URLs", () => {
  it("never includes blocked ingredients in the shopping list or Zalo/text export", () => {
    const { decomposition } = findDemoDishDecomposition("Thịt kho tàu", 2)!;
    const audited = runMedicalGuardrail({
      decomposition,
      activeConditions: ["diabetes", "dyslipidemia"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const summary = buildSafeShoppingList(audited.ingredients, new Set());
    const grabText = formatGrabShoppingAgentText({
      items: summary.items,
      ownedItemIds: new Set(),
    });
    const zaloText = formatZaloMarketChecklist({
      items: summary.items,
      ownedItemIds: new Set(),
    });

    expect(summary.excludedBlocked.length).toBeGreaterThanOrEqual(2);
    expect(summary.items.some((i) => i.name.includes("Thịt ba chỉ"))).toBe(
      false
    );
    expect(summary.items.some((i) => i.name.includes("Đường cát"))).toBe(false);
    expect(grabText.toLowerCase()).not.toContain("ba chỉ");
    expect(zaloText).not.toBe("");
    expect(zaloText).not.toContain(audited.dishName);
    expect(zaloText).not.toMatch(/KHÔNG MUA|Quầy|ba chỉ|đường cát|tiểu đường|mỡ máu|bệnh nền|thuốc/i);
    for (const item of summary.excludedBlocked) {
      expect(zaloText).not.toContain(item.name);
      expect(zaloText).not.toContain(item.reason);
    }
  });

  it("swaps in the safe substitute when accepted and filters owned items out", () => {
    const { decomposition } = findDemoDishDecomposition("Thịt kho tàu", 2)!;
    const audited = runMedicalGuardrail({
      decomposition,
      activeConditions: ["dyslipidemia"],
      activeAllergies: [],
      sourceMode: "demo_offline",
      providerLabel: "Test",
    });

    const porkBelly = audited.ingredients.find((i) =>
      i.name.includes("Thịt ba chỉ")
    );
    expect(porkBelly?.severity).toBe("blocked");

    const accepted = new Set<string>(porkBelly ? [porkBelly.id] : []);
    const summary = buildSafeShoppingList(audited.ingredients, accepted);

    const subItem = summary.items.find((i) => i.status === "substitute");
    expect(subItem).toBeDefined();
    expect(subItem?.purchaseQuery.toLowerCase()).toContain("nạc thăn");

    const textWithOwned = formatGrabShoppingAgentText({
      items: summary.items,
      ownedItemIds: new Set(subItem ? [subItem.id] : []),
    });
    expect(textWithOwned.toLowerCase()).not.toContain("nạc thăn");
    const shared = buildShareableShoppingList(summary.items);
    expect(shared.some((item) => item.name.toLowerCase().includes("nạc thăn"))).toBe(true);
    expect(JSON.stringify(shared)).not.toMatch(/ba chỉ|thay thế|thay cho|hồ sơ/i);
    expect(formatZaloMarketChecklist({
      items: summary.items,
      ownedItemIds: new Set([subItem!.id]),
    })).not.toContain("nạc thăn");
  });

  it("constructs product search URLs for Google Shopping VN, Farmers Market, Organica, and Tiki", () => {
    const links = buildSupermarketLinks("ức gà phi lê tươi");
    expect(links.googleShopping).toBe(
      "https://www.google.com/search?hl=vi&gl=vn&q=%E1%BB%A9c+g%C3%A0+phi+l%C3%AA+t%C6%B0%C6%A1i&udm=28"
    );
    expect(links.farmersMarket).toBe(
      "https://farmersmarket.vn/search?type=product&q=%E1%BB%A9c%20g%C3%A0%20phi%20l%C3%AA%20t%C6%B0%C6%A1i"
    );
    expect(links.organica).toBe(
      "https://organica.vn/search?type=product&q=%E1%BB%A9c%20g%C3%A0%20phi%20l%C3%AA%20t%C6%B0%C6%A1i"
    );
    expect(links.tiki).toBe(
      "https://tiki.vn/search?q=%E1%BB%A9c%20g%C3%A0%20phi%20l%C3%AA%20t%C6%B0%C6%A1i"
    );
    expect(getDirectBuyUrl("google_shopping", "cá lóc")).toContain("udm=28");
  });
});
