import { describe, expect, it } from "vitest";
import { ingredientsFromDishName } from "@/lib/ai/dish-name-ingredients";

function names(dishName: string): string[] {
  return ingredientsFromDishName(dishName).map((ingredient) => ingredient.name);
}

describe("ingredientsFromDishName", () => {
  it.each([
    ["Gà xào sả ớt", ["Gà", "Sả", "Ớt"]],
    ["ga xao sa ot", ["Gà", "Sả", "Ớt"]],
    ["Cá hồi áp chảo sốt chanh", ["Cá hồi", "Chanh"]],
    ["Cơm rang tôm trứng", ["Cơm", "Tôm", "Trứng"]],
    ["Mì Ý sốt bò bằm", ["Mì Ý", "Bò bằm"]],
    ["mi y sot bo bam", ["Mì Ý", "Bò bằm"]],
    ["Salad ức gà bơ", ["Ức gà", "Bơ"]],
    ["Đậu hũ sốt cà chua", ["Đậu hũ", "Cà chua"]],
    ["canh bí đỏ nấu tôm", ["Bí đỏ", "Tôm"]],
    ["rau muống xào tỏi", ["Rau muống", "Tỏi"]],
    ["bò xào bông cải xanh", ["Bò", "Bông cải xanh"]],
  ])("recognizes %s without adding hidden ingredients", (dish, expected) => {
    expect(names(dish)).toEqual(expected);
  });

  it.each([
    ["Cơm rang tôm không trứng", ["Cơm", "Tôm"]],
    ["Gà xào bỏ tôm", ["Gà"]],
    ["Cà phê không thêm đường", ["Cà phê"]],
    ["ga xao khong co trung", ["Gà"]],
    ["Gà xào không trứng, tôm và đường", ["Gà"]],
  ])("skips excluded ingredients in %s", (dish, expected) => {
    expect(names(dish)).toEqual(expected);
  });

  it.each([
    ["Mắm tôm", ["Mắm tôm"]],
    ["Sữa dừa", ["Sữa dừa"]],
    ["Sữa đậu nành", ["Sữa đậu nành"]],
    ["Bơ đậu phộng", ["Bơ đậu phộng"]],
    ["bo dau phong", ["Bơ đậu phộng"]],
    ["Cà phê sữa", ["Cà phê", "Sữa"]],
    ["Cà tím xào bò", ["Cà tím", "Bò"]],
    ["Nấm đùi gà xào tỏi", ["Nấm đùi gà", "Tỏi"]],
    ["Bánh bò", ["Bánh bò"]],
    ["Gạo rang", ["Gạo"]],
    ["Sữa gạo", ["Sữa gạo"]],
    ["Cá hấp bơ", ["Cá", "Bơ"]],
    ["Gà với gạo lứt", ["Gà", "Gạo lứt"]],
  ])("keeps compound foods and diacritics in %s", (dish, expected) => {
    expect(names(dish)).toEqual(expected);
  });

  it.each(["", "Xe máy", "Món thử nghiệm cá nhân", "Bánh xèo miền Tây", "Cáo", "Gáy", "Xả", "Nước có ga", "Cà ri", "Monster Energy", "Sting dâu", "Mì gói tôm", "Coca-Cola đường"])(
    "does not infer ingredients for %s",
    (dish) => expect(names(dish)).toEqual([]),
  );

  it("keeps diacritic-distinct ingredients in the same dish", () => {
    const ingredients = ingredientsFromDishName("Bò xào bơ");
    expect(ingredients.map(({ name }) => name)).toEqual(["Bò", "Bơ"]);
    expect(ingredients[0].id).not.toEqual(ingredients[1].id);
  });

  it("produces unique stable IDs and editable unquantified ingredients", () => {
    const ingredients = ingredientsFromDishName("Đậu hũ, đậu phụ, rau muống, tỏi, tỏi");
    expect(ingredients.map(({ name }) => name)).toEqual(["Đậu hũ", "Rau muống", "Tỏi"]);
    expect(new Set(ingredients.map(({ id }) => id)).size).toBe(ingredients.length);
    expect(ingredientsFromDishName("dau hu rau muong toi")).toEqual(ingredients);
    expect(ingredients.map(({ category }) => category)).toEqual(["protein", "vegetable", "seasoning"]);
    for (const ingredient of ingredients) {
      expect(ingredient).toMatchObject({
        amount: null,
        unit: "g",
        displayQuantity: "Chưa định lượng",
        purchaseQuery: ingredient.name,
        riskTags: [],
      });
    }
  });
});
