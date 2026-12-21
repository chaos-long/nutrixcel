import { describe, expect, it } from "vitest";
import { hasActiveHealthCriteria, isMeaningfulAllergy } from "@/lib/medical/criteria";

describe("Health criteria and allergy fragment validation", () => {
  it.each(["", "   ", "/", " / ", "///", "...", "---", ",()", "a", "123"])(
    "rejects non-meaningful allergy input %j",
    (input) => {
      expect(isMeaningfulAllergy(input)).toBe(false);
    }
  );

  it.each(["sữa", "cá", "mè", "Đậu phộng (lạc)", "sữa/bơ", "tôm, cua", " / sữa "])(
    "accepts meaningful allergy input %j",
    (input) => {
      expect(isMeaningfulAllergy(input)).toBe(true);
    }
  );

  it("treats punctuation-only allergies as no active criteria unless paired with valid criteria", () => {
    expect(
      hasActiveHealthCriteria({ conditions: [], medications: [], allergies: ["/", "..."] })
    ).toBe(false);
    expect(
      hasActiveHealthCriteria({ conditions: [], medications: [], allergies: ["/", "sữa"] })
    ).toBe(true);
    expect(
      hasActiveHealthCriteria({ conditions: ["diabetes"], medications: [], allergies: ["/"] })
    ).toBe(true);
    expect(
      hasActiveHealthCriteria({ conditions: [], medications: ["statin"], allergies: ["/"] })
    ).toBe(true);
  });
});
