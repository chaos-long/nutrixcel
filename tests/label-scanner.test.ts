import { describe, expect, it } from "vitest";
import { SAMPLE_VN_LABELS } from "@/lib/medical/additives";
import { hasActiveHealthCriteria } from "@/lib/medical/criteria";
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

describe("Incomplete labels and scoped claims", () => {
  function scan(text: string, allergies = ["sữa"]) {
    return auditPackagedLabel({
      productName: "Thử nhãn",
      ingredientsText: text,
      activeConditions: [],
      activeMedications: [],
      activeAllergies: allergies,
      nutritionPer100g: { sodiumMg: 670 },
    });
  }

  it.each(["", "...", "250 g", "Thành phần:", "Không chứa sữa", "Không đường, không muối", "N/A"])(
    "abstains on %j, while retaining the independent nutrition display",
    (text) => {
      const result = scan(text);
      expect(result.verdict).toBe("insufficient_data");
      expect(result.findings).toEqual([]);
      expect(result.parsedTokens).toEqual([]);
      expect(result.trafficLights[0].level).toBe("high");
    }
  );

  it.each(["Chưa cập nhật", "Chưa xác định", "Thông tin thành phần đang bổ sung"])(
    "abstains when label text is a placeholder %j", text => {
      expect(scan(text).verdict).toBe("insufficient_data");
    }
  );

  it("stops negation at sentence boundaries before parsing sub-ingredients", () => {
    expect(scan("Không chứa mè. Sốt (sữa bò, bột ngô).").verdict).toBe("avoid");
    expect(scan("Không chứa sữa (kể cả sữa bột). Bột ngô.").findings).toEqual([]);
  });

  it("uses food context for ambiguous aliases, including accentless labels", () => {
    expect(scan("Bot mi nguyen cam", ["lúa mì"]).verdict).toBe("avoid");
    expect(scan("Tinh bột khoai mì", ["lúa mì"]).findings).toEqual([]);
    expect(scan("Bột mì chính, muối", ["lúa mì"]).findings).toEqual([]);
    expect(scan("Dau me den", ["mè"]).verdict).toBe("avoid");
    expect(scan("Nước me chín", ["mè"]).findings).toEqual([]);
    expect(scan("Nuoc mam ca com", ["cá"]).verdict).toBe("avoid");
    expect(scan("ca chua xay", ["cá"]).findings).toEqual([]);
    expect(scan("lá lạc tiên sấy", ["lạc"]).findings).toEqual([]);
    expect(scan("lạc tiên trộn lạc rang", ["lạc"]).verdict).toBe("avoid");
    expect(scan("Tôm chay làm từ nấm", ["tôm"]).findings).toEqual([]);
    expect(scan("Tôm chay từ nấm, bột tôm", ["tôm"]).verdict).toBe("avoid");
  });

  it("requires a usable criterion even with available ingredients", () => {
    for (const criteria of [[], ["  ", " / "]]) {
      expect(scan("Sữa, yến mạch", criteria).verdict).toBe("insufficient_data");
    }
  });

  it("retains the ingredient while excluding its negated qualifier", () => {
    const positive = scan("Sữa không đường", ["sữa", "đường"]);
    expect(positive.verdict).toBe("avoid");
    expect(positive.parsedTokens).toEqual(["Sữa không đường"]);
    expect(positive.findings.map(f => f.affectedLabel)).toEqual(["Dị ứng: sữa"]);
    expect(scan("Bột ngô, không chứa sữa").findings).toEqual([]);
    expect(scan("Không chứa lạc nhưng có thể chứa sữa").verdict).toBe("avoid");
    expect(scan("Không loại trừ khả năng chứa sữa").verdict).toBe("avoid");
    expect(scan("Không thêm đường và có bột sữa").verdict).toBe("avoid");
    expect(scan("Không chứa sữa (milk)", ["sữa", "milk"]).verdict).toBe("insufficient_data");
    expect(scan("Không chứa hạt (có thể chứa sữa)").verdict).toBe("avoid");
    expect(scan("Bột không đường (sữa)").verdict).toBe("avoid");
    expect(scan("Nguyên liệu: không chứa phụ gia (E621, INS 508)").verdict).toBe("insufficient_data");
  });

  it("splits affirmative ingredients joined by a conjunction or spaced slash", () => {
    const result = scan("Nguyên liệu: bột ngô và dầu dừa / hạt điều, sữa", ["hạt điều", "sữa"]);
    expect(result.parsedTokens).toEqual(["bột ngô", "dầu dừa", "hạt điều", "sữa"]);
    expect(result.findings.map(f => f.token)).toEqual(["hạt điều", "sữa"]);
    expect(result.verdict).toBe("avoid");
  });

  it("preserves the scope of coordinated absence and possible presence claims", () => {
    expect(scan("Không chứa lạc và sữa", ["lạc", "sữa"]).verdict).toBe("insufficient_data");
    expect(scan("Không chứa lạc / sữa", ["lạc", "sữa"]).findings).toEqual([]);
    const possible = scan("Có thể chứa lạc và sữa", ["lạc", "sữa"]);
    expect(possible.parsedTokens).toEqual(["Có thể chứa lạc và sữa"]);
    expect(possible.verdict).toBe("avoid");
    expect(scan("Bột ngô không đường và không sữa").findings).toEqual([]);
  });

  it("keeps unspaced abbreviations, additive suffixes and incomplete conjunctions intact", () => {
    expect(scan("N/A").parsedTokens).toEqual([]);
    expect(scan("Vitamin A và D, E452(i), dầu thực vật").parsedTokens).toEqual([
      "Vitamin A và D", "E452(i)", "dầu thực vật",
    ]);
  });

  it("does not hide allergy matches behind an additive of the same severity", () => {
    const result = auditPackagedLabel({
      productName: "", ingredientsText: "Sữa có maltodextrin",
      activeConditions: ["diabetes"], activeMedications: [], activeAllergies: ["sữa"],
    });
    expect(result.findings.map(f => f.sourceType)).toEqual(expect.arrayContaining(["allergy", "additive"]));
  });

  it.each(["E 508", "INS508", "E-508", "INS 508"])("recognizes %s but not unrelated longer codes", code => {
    const result = auditPackagedLabel({
      productName: "", ingredientsText: `${code}, E5089`,
      activeConditions: [], activeMedications: ["acei_arb"], activeAllergies: [],
    });
    expect(result.findings.map(f => f.token)).toEqual([code]);
  });

  it("keeps scanner criteria consistent when invalid stored allergies are alone or mixed with a valid allergy", () => {
    const onlyInvalid = { conditions: [] as const, medications: [] as const, allergies: ["/", "..."] };
    expect(hasActiveHealthCriteria(onlyInvalid)).toBe(false);
    const invalidResult = scan("Sữa, yến mạch", [...onlyInvalid.allergies]);
    expect(invalidResult.verdict).toBe("insufficient_data");
    expect(invalidResult.findings).toEqual([]);

    const mixed = { conditions: [] as const, medications: [] as const, allergies: ["/", "sữa"] };
    expect(hasActiveHealthCriteria(mixed)).toBe(true);
    const mixedResult = scan("Sữa, yến mạch", [...mixed.allergies]);
    expect(mixedResult.verdict).toBe("avoid");
    expect(mixedResult.findings.map((f) => f.affectedLabel)).toEqual(["Dị ứng: sữa"]);
  });

  it("recognizes English milk, sugar, and salt labels against canonical profile rules while respecting exclusions", () => {
    const englishMilkSugar = auditPackagedLabel({
      productName: "Sweetened Milk Snack",
      ingredientsText: "Whole milk, cane sugar, sea salt",
      activeConditions: ["diabetes", "hypertension"],
      activeMedications: [],
      activeAllergies: ["sữa"],
    });
    expect(englishMilkSugar.verdict).toBe("avoid");
    expect(englishMilkSugar.findings.some((f) => f.sourceType === "allergy")).toBe(true);
    expect(
      englishMilkSugar.findings.some(
        (f) => f.sourceType === "condition" && f.affectedLabel === "Đái tháo đường"
      )
    ).toBe(true);
    expect(
      englishMilkSugar.findings.some(
        (f) => f.sourceType === "condition" && f.affectedLabel === "Cao huyết áp"
      )
    ).toBe(true);

    const sugarFree = auditPackagedLabel({
      productName: "Unsweetened Oats",
      ingredientsText: "Rolled oats, water, no added sugar, sugar-free",
      activeConditions: ["diabetes"],
      activeMedications: [],
      activeAllergies: [],
    });
    expect(sugarFree.verdict).toBe("safe");
    expect(sugarFree.findings).toEqual([]);
  });
});
