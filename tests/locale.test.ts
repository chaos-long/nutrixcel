import { describe, expect, it } from "vitest";
import { getBilingualText, MEDICAL_TEXT, RECIPE_TEXT, SCANNER_TEXT, translateDomainText } from "../src/lib/i18n/text";
import {
  formatCitationYear,
  formatFlagContext,
  formatIngredientQuantity,
  formatLocalizedUnit,
  formatMemberDisplayName,
  formatShoppingQuantity,
} from "../src/lib/i18n/presentation";
import { getMealSlotLabel } from "../src/lib/nutrition/diary-storage";

describe("i18n domain maps and presentation helpers", () => {
  it("exports non-empty domain maps", () => {
    expect(Object.keys(MEDICAL_TEXT).length).toBeGreaterThan(100);
    expect(Object.keys(RECIPE_TEXT).length).toBeGreaterThan(100);
    expect(Object.keys(SCANNER_TEXT).length).toBeGreaterThan(20);
  });

  it("translates canonical strings from medical, recipe, and scanner maps", () => {
    expect(translateDomainText("Bệnh Gout", "en")).toBe("Gout");
    expect(translateDomainText("Bệnh Gout", "vi")).toBe("Bệnh Gout");
    expect(translateDomainText("Thịt kho tàu", "en")).toBe(RECIPE_TEXT["Thịt kho tàu"]);
    expect(translateDomainText("Chất điều vị gốc Purin (Kích phát cơn Gout cấp)", "en")).toBe(
      SCANNER_TEXT["Chất điều vị gốc Purin (Kích phát cơn Gout cấp)"]
    );
  });

  it("prefers AI *En fields in English and keeps canonical VI in Vietnamese", () => {
    expect(getBilingualText("Món ăn", "Custom English dish", "en")).toBe("Custom English dish");
    expect(getBilingualText("Món ăn", "Custom English dish", "vi")).toBe("Món ăn");
    expect(getBilingualText("Thịt kho tàu", "   ", "en")).toBe(RECIPE_TEXT["Thịt kho tàu"]);
  });

  it("formats units with preserved numbers and avoids stale displayQuantityEn after scaling", () => {
    expect(formatLocalizedUnit("quả", 1, "en")).toBe("pc");
    expect(formatLocalizedUnit("quả", 4, "en")).toBe("pcs");
    expect(formatLocalizedUnit("thìa canh", 2, "en")).toBe("tbsp");

    expect(
      formatIngredientQuantity(
        {
          amount: 4,
          unit: "quả",
          displayQuantity: "4 quả",
          displayQuantityEn: "2 pcs",
        },
        "en"
      )
    ).toBe("4 pcs");

    expect(
      formatIngredientQuantity(
        {
          amount: 2,
          unit: "quả",
          displayQuantity: "2 quả",
          displayQuantityEn: "2 eggs",
        },
        "en"
      )
    ).toBe("2 eggs");
  });

  it("formats merged shopping quantities without changing numbers", () => {
    expect(formatShoppingQuantity("2 quả + 1 quả", "en")).toBe("2 pcs + 1 pc");
    expect(formatShoppingQuantity("300 g + 150 g", "vi")).toBe("300 g + 150 g");
  });

  it("translates condition labels while keeping user-entered member names unchanged", () => {
    expect(formatFlagContext("Tăng huyết áp", ["Nguyễn Văn A", "Bà Ngoại"], "en")).toBe(
      "Hypertension · Nguyễn Văn A & Bà Ngoại"
    );
  });

  it("returns localized meal slot labels", () => {
    expect(getMealSlotLabel("breakfast", "vi")).toBe("Bữa sáng");
    expect(getMealSlotLabel("breakfast", "en")).toBe("Breakfast");
  });

  it("localizes only built-in default member labels while preserving user names", () => {
    expect(formatMemberDisplayName({ id: "self", name: "Bản thân" }, "en")).toBe("Self");
    expect(formatMemberDisplayName({ id: "self", name: "Bản thân" }, "vi")).toBe("Bản thân");
    expect(formatMemberDisplayName({ id: "self", name: "Hồ sơ mẫu" }, "en")).toBe("Sample profile");
    expect(formatMemberDisplayName({ id: "self", name: "Hồ sơ mẫu" }, "vi")).toBe("Hồ sơ mẫu");
    expect(formatMemberDisplayName({ id: "self", name: "Nguyễn Văn A" }, "en")).toBe("Nguyễn Văn A");
    expect(formatMemberDisplayName({ id: "custom-1", name: "Bản thân" }, "en")).toBe("Bản thân");
  });

  it("translates Vietnamese access-date prefixes in citation years", () => {
    expect(formatCitationYear("truy cập 20/12/2026", "en")).toBe("accessed 20/12/2026");
    expect(formatCitationYear("truy cập 20/12/2026", "vi")).toBe("truy cập 20/12/2026");
    expect(formatCitationYear("2025", "en")).toBe("2025");
  });

  it("translates shopping purchaseQuery values in EN", () => {
    expect(translateDomainText("thịt ba chỉ heo tươi", "en")).toBe("fresh pork belly");
    expect(translateDomainText("trứng vịt tươi", "en")).toBe("fresh duck eggs");
    expect(translateDomainText("dừa tươi xiêm", "en")).toBe("fresh young coconut");
    expect(translateDomainText("nước mắm", "en")).toBe("fish sauce");
  });
});
