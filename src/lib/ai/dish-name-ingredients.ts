import { detectLikelyPackagedProduct } from "@/lib/ai/demo-recipes";
import type { IngredientCategory, RawIngredient } from "@/lib/medical/types";
import { normalizeVietnamese } from "@/lib/utils";

// Canonical names and explicit aliases only. Compound foods are kept whole.
const INGREDIENTS: readonly [string, IngredientCategory, ...string[]][] = [
  ["Ức gà", "protein"],
  ["Đùi gà", "protein"],
  ["Gà", "protein", "thịt gà"],
  ["Bò bằm", "protein", "bò băm", "thịt bò bằm", "thịt bò băm"],
  ["Bò", "protein", "thịt bò"],
  ["Thịt heo", "protein", "thịt lợn", "heo", "lợn"],
  ["Thịt ba chỉ", "protein", "ba chỉ"],
  ["Thịt vịt", "protein", "vịt"],
  ["Cá hồi", "protein"],
  ["Cá lóc", "protein", "cá quả"],
  ["Cá thu", "protein"],
  ["Cá ngừ", "protein"],
  ["Cá chép", "protein"],
  ["Cá basa", "protein"],
  ["Cá", "protein"],
  ["Tôm", "protein"],
  ["Mực", "protein"],
  ["Cua", "protein"],
  ["Trứng gà", "protein"],
  ["Trứng vịt", "protein", "hột vịt"],
  ["Trứng", "protein"],
  ["Đậu hũ", "protein", "đậu phụ"],
  ["Đậu nành", "protein"],
  ["Đậu xanh", "protein"],
  ["Đậu đỏ", "protein"],
  ["Đậu phộng", "protein", "lạc"],
  ["Bông cải xanh", "vegetable", "súp lơ xanh"],
  ["Bông cải trắng", "vegetable", "súp lơ trắng"],
  ["Rau muống", "vegetable"],
  ["Rau cải", "vegetable"],
  ["Cải bó xôi", "vegetable", "rau bina", "rau chân vịt"],
  ["Cải thảo", "vegetable"],
  ["Cà chua", "vegetable"],
  ["Cà tím", "vegetable"],
  ["Cà pháo", "vegetable"],
  ["Cà rốt", "vegetable"],
  ["Bí đỏ", "vegetable", "bí ngô"],
  ["Bí đao", "vegetable"],
  ["Dưa leo", "vegetable", "dưa chuột"],
  ["Bắp cải", "vegetable"],
  ["Nấm đùi gà", "vegetable"],
  ["Nấm hương", "vegetable", "nấm đông cô"],
  ["Nấm rơm", "vegetable"],
  ["Nấm kim châm", "vegetable"],
  ["Nấm bào ngư", "vegetable"],
  ["Nấm", "vegetable"],
  ["Giá đỗ", "vegetable"],
  ["Cơm", "starch"],
  ["Gạo lứt", "starch"],
  ["Gạo", "starch"],
  ["Mì Ý", "starch", "spaghetti"],
  ["Mì", "starch"],
  ["Bún", "starch"],
  ["Miến", "starch"],
  ["Bánh mì", "starch"],
  ["Bánh bò", "starch"],
  ["Bánh gạo", "starch"],
  ["Khoai lang", "starch"],
  ["Khoai tây", "starch"],
  ["Bắp", "starch", "ngô"],
  ["Chanh", "fruit"],
  ["Xoài", "fruit"],
  ["Dứa", "fruit", "khóm"],
  ["Chuối", "fruit"],
  ["Bưởi", "fruit"],
  ["Dừa", "fruit"],
  ["Sả", "seasoning"],
  ["Ớt", "seasoning"],
  ["Tỏi", "seasoning"],
  ["Gừng", "seasoning"],
  ["Nghệ", "seasoning"],
  ["Hành tây", "seasoning"],
  ["Hành lá", "seasoning"],
  ["Hành tím", "seasoning"],
  ["Nước mắm", "seasoning"],
  ["Mắm tôm", "seasoning"],
  ["Mắm ruốc", "seasoning"],
  ["Nước tương", "seasoning", "xì dầu"],
  ["Muối", "seasoning"],
  ["Đường", "seasoning"],
  ["Tiêu", "seasoning"],
  ["Mật ong", "seasoning"],
  ["Dầu ô liu", "oil_fat"],
  ["Bơ đậu phộng", "oil_fat", "bơ lạc"],
  ["Bơ lạt", "oil_fat"],
  ["Quả bơ", "fruit", "trái bơ"],
  ["Bơ", "other"],
  ["Sữa dừa", "other", "nước cốt dừa"],
  ["Sữa đậu nành", "other"],
  ["Sữa hạt", "other"],
  ["Sữa hạnh nhân", "other"],
  ["Sữa yến mạch", "other"],
  ["Sữa gạo", "other"],
  ["Nước dừa", "other"],
  ["Sữa bò", "dairy"],
  ["Sữa", "dairy"],
  ["Sữa chua", "dairy"],
  ["Phô mai", "dairy"],
  ["Cà phê", "other"],
];

// These expressions contain words that can describe unrelated ingredients.
const NON_INGREDIENT_PHRASES = ["cá nhân", "cà ri", "có ga", "nước có ga", "ga tàu", "cua xe"];
const NEGATIONS = ["không", "bỏ", "trừ", "thiếu"].map(words);
const AMBIGUOUS_ASCII = new Set(["ca", "bo", "cua"]);

function words(phrase: string): string[] {
  return phrase.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

const PHRASES = [
  ...INGREDIENTS.flatMap(([name, category, ...aliases]) =>
    [name, ...aliases].map((phrase) => ({ tokens: words(phrase), ingredient: { name, category } })),
  ),
  ...NON_INGREDIENT_PHRASES.map((phrase) => ({ tokens: words(phrase), ingredient: null })),
].sort((a, b) => b.tokens.length - a.tokens.length);

function matchesPhrase(input: string[], start: number, phrase: string[]): boolean {
  return phrase.every((word, offset) => {
    const token = input[start + offset];
    return token === word || (token !== undefined && token === normalizeVietnamese(word));
  });
}

/** Draft ingredients explicitly named in a dish, for user review before analysis. */
export function ingredientsFromDishName(dishName: string): RawIngredient[] {
  if (detectLikelyPackagedProduct(dishName.replace(/[-/]/g, " "))) return [];

  const tokens = words(dishName);
  const ingredients = new Map<string, RawIngredient>();

  for (let index = 0; index < tokens.length;) {
    const match = PHRASES.find(({ tokens: phrase }) =>
      !(phrase.length === 1 && AMBIGUOUS_ASCII.has(tokens[index])) &&
      matchesPhrase(tokens, index, phrase),
    );
    // Keep an explicit multiword food such as "bo bam" ahead of ambiguous "bo".
    // Without sentence-level parsing, treat the rest of an exclusion as uncertain.
    if (NEGATIONS.some((phrase) => matchesPhrase(tokens, index, phrase)) &&
        !(tokens[index] === "bo" && match && match.tokens.length > 1)) break;
    if (!match) {
      index++;
      continue;
    }
    index += match.tokens.length;
    if (!match.ingredient) continue;

    const { name, category } = match.ingredient;
    const id = `dish-name-${name.toLowerCase().replace(/\s+/g, "-")}`;
    ingredients.set(id, {
      id,
      name,
      amount: null,
      unit: "g",
      displayQuantity: "Chưa định lượng",
      category,
      role: "Nêu trong tên món",
      purchaseQuery: name,
      riskTags: [],
    });
  }
  return [...ingredients.values()];
}
