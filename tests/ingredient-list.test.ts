import { describe, expect, it } from "vitest";
import { parseIngredientList } from "@/lib/ai/ingredient-list";

describe("editable ingredient lists for unlisted recipes", () => {
  it("keeps measures at either end, fractions, bullets and Vietnamese decimal commas", () => {
    expect(parseIngredientList("• 150g Cá hồi\n- 1/2 quả chanh, nước mắm: 1,5 muỗng canh; Ớt 2g")).toEqual({
      rows: [
        { name: "Cá hồi", amount: 150, unit: "g" },
        { name: "chanh", amount: 0.5, unit: "quả" },
        { name: "nước mắm", amount: 1.5, unit: "muỗng canh" },
        { name: "Ớt", amount: 2, unit: "g" },
      ],
    });
  });

  it("keeps unfamiliar names, bracketed details and unmeasured rows intact for review", () => {
    expect(parseIngredientList("Hạt thử (xanh, đỏ), Lá lốt, Gạo 7 màu, 2 gam Muối")).toEqual({
      rows: [
        { name: "Hạt thử (xanh, đỏ)", amount: null, unit: "g" },
        { name: "Lá lốt", amount: null, unit: "g" },
        { name: "Gạo 7 màu", amount: null, unit: "g" },
        { name: "Muối", amount: 2, unit: "g" },
      ],
    });
  });

  it.each(["", " , ; \n", "1000000 kg gạo", "0g dầu", "1/0 quả chanh", "Cá, 15", "a".repeat(121), "y".repeat(16001)])(
    "rejects the whole invalid paste at index %# without discarding any rows",
    input => expect(parseIngredientList(input)).toHaveProperty("error"),
  );

  it("counts existing rows toward the editor limit", () => {
    expect(parseIngredientList("Gà, sả, ớt", 2)).toHaveProperty("error");
  });
});
