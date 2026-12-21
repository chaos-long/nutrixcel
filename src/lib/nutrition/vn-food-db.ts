import { normalizeVietnamese } from "@/lib/utils";
import type { IngredientCategory } from "@/lib/medical/types";

export interface FoodDensity {
  caloriesKcal: number;
  sodiumMg: number;
  addedSugarG: number;
  potassiumMg: number;
  purineMg: number;
  saturatedFatG: number;
}

export interface FoodNutrientPer100g extends FoodDensity {
  id: string;
  aliases: string[];
}

// Legacy per-100g estimates. A local catalog ID alone does not verify a source.
export const VN_FOOD_DB: FoodNutrientPer100g[] = [
  // ---- Proteins ----
  {
    id: "thit-ba-chi",
    aliases: ["thit ba chi", "ba roi", "chan gio", "gio heo"],
    caloriesKcal: 395,
    sodiumMg: 55,
    addedSugarG: 0,
    potassiumMg: 210,
    purineMg: 125,
    saturatedFatG: 14.5,
  },
  {
    id: "thit-nac-than",
    aliases: ["thit nac than", "nac than", "thit heo nac", "thit nac vai"],
    caloriesKcal: 143,
    sodiumMg: 52,
    addedSugarG: 0,
    potassiumMg: 360,
    purineMg: 135,
    saturatedFatG: 1.4,
  },
  {
    id: "uc-ga-khong-da",
    aliases: ["uc ga", "uc ga phi le", "uc ga khong da", "ma dui ga loc da"],
    caloriesKcal: 120,
    sodiumMg: 45,
    addedSugarG: 0,
    potassiumMg: 255,
    purineMg: 110,
    saturatedFatG: 0.6,
  },
  {
    id: "canh-ga-co-da",
    aliases: ["canh ga", "dui ga", "ga co da", "da ga", "da vit"],
    caloriesKcal: 235,
    sodiumMg: 72,
    addedSugarG: 0,
    potassiumMg: 190,
    purineMg: 140,
    saturatedFatG: 5.8,
  },
  {
    id: "thit-bo",
    aliases: ["thit bo", "than bo", "bap bo", "nam bo", "gau bo"],
    caloriesKcal: 185,
    sodiumMg: 58,
    addedSugarG: 0,
    potassiumMg: 315,
    purineMg: 155,
    saturatedFatG: 4.5,
  },
  {
    id: "xuong-ong",
    aliases: ["xuong ong", "xuong bo", "xuong heo", "nuoc ham xuong"],
    caloriesKcal: 120,
    sodiumMg: 80,
    addedSugarG: 0,
    potassiumMg: 180,
    purineMg: 240,
    saturatedFatG: 4.0,
  },
  {
    id: "noi-tang",
    aliases: ["gan heo", "gan ga", "long heo", "tim heo", "cat heo", "noi tang", "pate"],
    caloriesKcal: 165,
    sodiumMg: 110,
    addedSugarG: 0,
    potassiumMg: 260,
    purineMg: 420,
    saturatedFatG: 3.8,
  },
  {
    id: "cha-lua-processed",
    aliases: ["cha lua", "gio lua", "xuc xich", "lap xuong", "thit nguoi"],
    caloriesKcal: 250,
    sodiumMg: 980,
    addedSugarG: 2,
    potassiumMg: 220,
    purineMg: 130,
    saturatedFatG: 6.5,
  },
  {
    id: "ca-loc",
    aliases: ["ca loc", "ca dieu hong", "ca ro phi", "ca nac"],
    caloriesKcal: 97,
    sodiumMg: 50,
    addedSugarG: 0,
    potassiumMg: 295,
    purineMg: 110,
    saturatedFatG: 0.5,
  },
  {
    id: "ca-basa",
    aliases: ["ca basa", "ca tra", "ca hoi"],
    caloriesKcal: 158,
    sodiumMg: 60,
    addedSugarG: 0,
    potassiumMg: 310,
    purineMg: 125,
    saturatedFatG: 3.2,
  },
  {
    id: "tom",
    aliases: ["tom su", "tom the", "tom tuoi", "tom"],
    caloriesKcal: 99,
    sodiumMg: 148,
    addedSugarG: 0,
    potassiumMg: 220,
    purineMg: 230,
    saturatedFatG: 0.3,
  },
  {
    id: "muc",
    aliases: ["muc ong", "muc tuoi", "muc", "bach tuoc"],
    caloriesKcal: 92,
    sodiumMg: 88,
    addedSugarG: 0,
    potassiumMg: 246,
    purineMg: 215,
    saturatedFatG: 0.4,
  },
  {
    id: "trung",
    aliases: ["trung vit", "trung ga", "trung cut"],
    caloriesKcal: 165,
    sodiumMg: 140,
    addedSugarG: 0,
    potassiumMg: 185,
    purineMg: 15,
    saturatedFatG: 3.6,
  },
  {
    id: "dau-phu",
    aliases: ["dau phu", "dau hu", "dau hu non"],
    caloriesKcal: 76,
    sodiumMg: 7,
    addedSugarG: 0,
    potassiumMg: 120,
    purineMg: 55,
    saturatedFatG: 0.7,
  },

  // ---- Seasonings & Sugars ----
  // The amount denotes the sugars themselves, not the weight of a syrup.
  {
    id: "duong-don",
    aliases: ["duong sucrose", "duong glucose", "duong tinh luyen", "sucrose glucose"],
    caloriesKcal: 400,
    sodiumMg: 0,
    addedSugarG: 100,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 0,
  },
  {
    id: "duong-cat",
    aliases: [
      "duong cat",
      "duong trang",
      "duong nau",
      "duong phen",
      "sucrose",
      "glucose",
      "siro duong",
      "siro duong den",
      "hfcs",
      "nuoc mau duong",
      "mat ong",
      "sua dac",
    ],
    caloriesKcal: 387,
    sodiumMg: 2,
    addedSugarG: 98,
    potassiumMg: 2,
    purineMg: 0,
    saturatedFatG: 0,
  },
  {
    id: "duong-an-kieng",
    aliases: ["duong an kieng", "stevia", "la han qua", "erythritol"],
    caloriesKcal: 0,
    sodiumMg: 0,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 0,
  },
  {
    id: "nuoc-mam",
    aliases: ["nuoc mam", "nuoc mam nguyen chat"],
    caloriesKcal: 35,
    sodiumMg: 7850,
    addedSugarG: 0,
    potassiumMg: 280,
    purineMg: 90,
    saturatedFatG: 0,
  },
  {
    id: "nuoc-tuong-it-muoi",
    aliases: ["nuoc tuong it muoi", "nuoc mam it natri", "giam muoi"],
    caloriesKcal: 45,
    sodiumMg: 3200,
    addedSugarG: 0,
    potassiumMg: 180,
    purineMg: 30,
    saturatedFatG: 0,
  },
  {
    id: "dau-hao-nuoc-tuong",
    aliases: ["dau hao", "nuoc tuong", "xi dau"],
    caloriesKcal: 55,
    sodiumMg: 5200,
    addedSugarG: 8,
    potassiumMg: 210,
    purineMg: 40,
    saturatedFatG: 0,
  },
  {
    id: "mam-ruoc-mam-tom",
    aliases: ["mam ruoc", "mam tom", "mam nem"],
    caloriesKcal: 85,
    sodiumMg: 8900,
    addedSugarG: 0,
    potassiumMg: 310,
    purineMg: 290,
    saturatedFatG: 0.4,
  },
  {
    id: "muoi-hat-nem",
    aliases: ["muoi", "hat nem", "bot canh", "bot ngot"],
    caloriesKcal: 60,
    sodiumMg: 18500,
    addedSugarG: 3,
    potassiumMg: 40,
    purineMg: 30,
    saturatedFatG: 0,
  },
  {
    id: "sa-te",
    aliases: ["sa te", "tuong ot"],
    caloriesKcal: 260,
    sodiumMg: 2400,
    addedSugarG: 12,
    potassiumMg: 160,
    purineMg: 20,
    saturatedFatG: 4.5,
  },

  // ---- Oils & Fats ----
  {
    id: "top-mo-mo-heo",
    aliases: ["top mo", "mo heo", "mo lon"],
    caloriesKcal: 860,
    sodiumMg: 10,
    addedSugarG: 0,
    potassiumMg: 5,
    purineMg: 15,
    saturatedFatG: 39,
  },
  {
    id: "bo-lat",
    aliases: ["bo lat", "bo dong vat"],
    caloriesKcal: 717,
    sodiumMg: 11,
    addedSugarG: 0,
    potassiumMg: 24,
    purineMg: 0,
    saturatedFatG: 51,
  },
  {
    id: "dau-an-chien",
    aliases: ["dau an", "dau thuc vat"],
    caloriesKcal: 884,
    sodiumMg: 0,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 16,
  },
  {
    id: "dau-oliu",
    aliases: ["dau oliu", "dau o liu"],
    caloriesKcal: 884,
    sodiumMg: 0,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 13.8,
  },

  // ---- Starches ----
  {
    id: "bun-banh-pho",
    aliases: ["bun tuoi", "banh pho", "pho tuoi", "bun"],
    caloriesKcal: 115,
    sodiumMg: 18,
    addedSugarG: 0,
    potassiumMg: 35,
    purineMg: 15,
    saturatedFatG: 0.1,
  },
  {
    id: "mi-trung-mi-goi",
    aliases: ["mi trung", "mi goi", "mi tom"],
    caloriesKcal: 360,
    sodiumMg: 650,
    addedSugarG: 2,
    potassiumMg: 140,
    purineMg: 25,
    saturatedFatG: 7.5,
  },
  {
    id: "gao-lut",
    aliases: ["gao lut", "bun gao lut"],
    caloriesKcal: 350,
    sodiumMg: 5,
    addedSugarG: 0,
    potassiumMg: 223,
    purineMg: 30,
    saturatedFatG: 0.6,
  },
  {
    id: "khoai-tay",
    aliases: ["khoai tay", "khoai lang"],
    caloriesKcal: 86,
    sodiumMg: 6,
    addedSugarG: 0,
    potassiumMg: 425,
    purineMg: 16,
    saturatedFatG: 0.1,
  },

  // ---- Vegetables & Fruits ----
  {
    id: "nuoc-dua",
    aliases: ["nuoc dua", "dua tuoi"],
    caloriesKcal: 21,
    sodiumMg: 105,
    addedSugarG: 2.6,
    potassiumMg: 250,
    purineMg: 0,
    saturatedFatG: 0.2,
  },
  {
    id: "ca-chua",
    aliases: ["ca chua"],
    caloriesKcal: 18,
    sodiumMg: 5,
    addedSugarG: 0,
    potassiumMg: 237,
    purineMg: 11,
    saturatedFatG: 0,
  },
  {
    id: "khe",
    aliases: ["khe chua", "khe"],
    caloriesKcal: 31,
    sodiumMg: 2,
    addedSugarG: 0,
    potassiumMg: 133,
    purineMg: 8,
    saturatedFatG: 0,
  },
  {
    id: "buoi",
    aliases: ["buoi da xanh", "buoi nam roi", "buoi"],
    caloriesKcal: 38,
    sodiumMg: 1,
    addedSugarG: 0,
    potassiumMg: 216,
    purineMg: 10,
    saturatedFatG: 0,
  },
  {
    id: "bong-cai-xanh",
    aliases: ["bong cai xanh", "sup lo xanh", "cai thia", "rau muong", "kho qua"],
    caloriesKcal: 30,
    sodiumMg: 28,
    addedSugarG: 0,
    potassiumMg: 280,
    purineMg: 45,
    saturatedFatG: 0.1,
  },
  {
    id: "rau-it-kali",
    aliases: ["bi xanh", "bau", "dua leo", "xa lach", "dau bap", "gia do", "ot chuong", "ca rot", "cu cai trang"],
    caloriesKcal: 22,
    sodiumMg: 12,
    addedSugarG: 0,
    potassiumMg: 155,
    purineMg: 18,
    saturatedFatG: 0,
  },
  {
    id: "gia-vi-tuoi",
    aliases: ["hanh tim", "toi", "gung", "sa cay", "hanh la", "ngo ri", "ngo gai", "rau ram", "rau song", "hanh tay", "ot tuoi", "chanh", "me chua"],
    caloriesKcal: 42,
    sodiumMg: 10,
    addedSugarG: 0,
    potassiumMg: 180,
    purineMg: 12,
    saturatedFatG: 0.1,
  },
  {
    id: "dau-phong",
    aliases: ["dau phong", "lac rang"],
    caloriesKcal: 567,
    sodiumMg: 18,
    addedSugarG: 0,
    potassiumMg: 705,
    purineMg: 79,
    saturatedFatG: 6.8,
  },
  {
    id: "dau-hu-chien",
    aliases: ["dau hu chien", "dau phu chien"],
    caloriesKcal: 245,
    sodiumMg: 15,
    addedSugarG: 0,
    potassiumMg: 145,
    purineMg: 68,
    saturatedFatG: 3.4,
  },
  {
    id: "cha-com",
    aliases: ["cha com", "nem chua ran", "doi sun"],
    caloriesKcal: 270,
    sodiumMg: 840,
    addedSugarG: 3,
    potassiumMg: 210,
    purineMg: 120,
    saturatedFatG: 7.5,
  },
  {
    id: "banh-mi-trang",
    aliases: ["banh mi trang", "o banh mi", "banh mi"],
    caloriesKcal: 265,
    sodiumMg: 490,
    addedSugarG: 4,
    potassiumMg: 115,
    purineMg: 20,
    saturatedFatG: 0.7,
  },
  {
    id: "suon-cot-let",
    aliases: ["suon cot let", "suon heo nuong", "thit nuong"],
    caloriesKcal: 242,
    sodiumMg: 65,
    addedSugarG: 0,
    potassiumMg: 340,
    purineMg: 145,
    saturatedFatG: 5.2,
  },
  {
    id: "tran-chau",
    aliases: ["tran chau", "tran chau duong den"],
    caloriesKcal: 250,
    sodiumMg: 25,
    addedSugarG: 22,
    potassiumMg: 20,
    purineMg: 5,
    saturatedFatG: 0.1,
  },
  {
    id: "nuoc-tinh-khiet",
    aliases: [
      "nuoc tinh khiet",
      "nuoc loc",
      "nuoc co ga",
      "da vien",
      "vitamin nhom b",
      "taurine",
      "caffeine",
      "tra den",
      "tra o long",
      "ca phe phin",
      "ca phe den",
    ],
    caloriesKcal: 2,
    sodiumMg: 5,
    addedSugarG: 0,
    potassiumMg: 25,
    purineMg: 0,
    saturatedFatG: 0,
  },
  {
    id: "natri-muoi-dieu-vi-do-uong",
    aliases: ["natri citrat", "axit citric", "chat dieu chinh do axit"],
    caloriesKcal: 0,
    sodiumMg: 24000,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 0,
  },
];

const CATEGORY_FALLBACK: Record<IngredientCategory, FoodDensity> = {
  protein: { caloriesKcal: 150, sodiumMg: 70, addedSugarG: 0, potassiumMg: 260, purineMg: 120, saturatedFatG: 2.5 },
  vegetable: { caloriesKcal: 28, sodiumMg: 15, addedSugarG: 0, potassiumMg: 210, purineMg: 20, saturatedFatG: 0.1 },
  starch: { caloriesKcal: 140, sodiumMg: 20, addedSugarG: 0, potassiumMg: 80, purineMg: 18, saturatedFatG: 0.3 },
  seasoning: { caloriesKcal: 50, sodiumMg: 3500, addedSugarG: 5, potassiumMg: 80, purineMg: 15, saturatedFatG: 0 },
  oil_fat: { caloriesKcal: 850, sodiumMg: 5, addedSugarG: 0, potassiumMg: 5, purineMg: 0, saturatedFatG: 18 },
  dairy: { caloriesKcal: 160, sodiumMg: 80, addedSugarG: 4, potassiumMg: 150, purineMg: 5, saturatedFatG: 6 },
  fruit: { caloriesKcal: 45, sodiumMg: 2, addedSugarG: 0, potassiumMg: 200, purineMg: 10, saturatedFatG: 0 },
  other: { caloriesKcal: 60, sodiumMg: 30, addedSugarG: 1, potassiumMg: 120, purineMg: 10, saturatedFatG: 0.5 },
};

// USDA FoodData Central SR Legacy reports total sugars but neither added
// sugars nor purines for these foods. The lookup discloses both estimates.
const FOOD_RECORDS = [
  ...VN_FOOD_DB,
  {
    fdcId: "170172", aliases: ["nuoc cot dua", "sua dua", "coconut milk"],
    caloriesKcal: 230, sodiumMg: 15, potassiumMg: 263, saturatedFatG: 21.1,
  },
  {
    fdcId: "169756", aliases: ["gao trang", "gao te trang"],
    caloriesKcal: 365, sodiumMg: 5, potassiumMg: 115, saturatedFatG: 0.18,
  },
  {
    fdcId: "169757", aliases: ["com trang", "com te trang"],
    caloriesKcal: 130, sodiumMg: 1, potassiumMg: 35, saturatedFatG: 0.077,
  },
];

export function lookupFoodNutrients(
  name: string,
  category: IngredientCategory
): FoodDensity & { id?: string; sourceUrl?: string; fallbackMetrics?: (keyof FoodDensity)[] } {
  const norm = ` ${normalizeVietnamese(name)
    .replace(/[/-]+/g, " ")
    .replace(/\bnam dui ga\b/g, "nam")
    .replace(/\s+/g, " ")} `;
  let best: (typeof FOOD_RECORDS)[number] | undefined;
  let bestLen = 0;

  for (const entry of FOOD_RECORDS) {
    for (const alias of entry.aliases) {
      if (alias.length > bestLen && norm.includes(` ${alias} `)) {
        best = entry;
        bestLen = alias.length;
      }
    }
  }

  const fallback = CATEGORY_FALLBACK[category] ?? CATEGORY_FALLBACK.other;
  if (!best) return fallback;
  if (!("fdcId" in best)) return best;
  return {
    ...fallback, ...best,
    id: `fdc-${best.fdcId}`,
    sourceUrl: `https://fdc.nal.usda.gov/food-details/${best.fdcId}/nutrients`,
    fallbackMetrics: ["addedSugarG", "purineMg"],
  };
}

/**
 * Estimates usable weight in grams for a raw ingredient based on amount + Vietnamese unit.
 */
export function estimateWeightGrams(params: {
  amount: number | null;
  unit: string;
  name: string;
  category: IngredientCategory;
}): number {
  const { amount, unit, name, category } = params;
  const normUnit = normalizeVietnamese(unit);
  const normName = normalizeVietnamese(name);

  if (amount === null || !Number.isFinite(amount) || amount <= 0) {
    return category === "seasoning" ? 15 : 100;
  }

  if (normUnit === "mg") return amount / 1000;
  if (normUnit === "g" || normUnit === "gr" || normUnit === "gram") return amount;
  if (normUnit === "kg") return amount * 1000;
  if (normUnit === "ml") {
    // Approximate retained oil for larger frying quantities.
    if (normName.includes("dau an") && amount >= 100) return amount * 0.2;
    return amount;
  }
  if (normUnit === "l" || normUnit === "lit") return amount * 1000;
  if (normUnit.includes("thia canh") || normUnit.includes("muong canh")) return amount * 15;
  if (normUnit.includes("thia ca phe") || normUnit.includes("muong ca phe")) return amount * 5;
  if (normUnit.includes("qua") || normUnit.includes("trai")) {
    if (normName.includes("trung")) return amount * 60;
    if (normName.includes("ot")) return amount * 8;
    if (normName.includes("ca chua")) return amount * 75;
    if (normName.includes("khe")) return amount * 50;
    if (normName.includes("kho qua")) return amount * 150;
    return amount * 80;
  }
  if (normUnit.includes("cu")) return amount * 50;
  if (normUnit.includes("tep")) return amount * 5;
  if (normUnit.includes("cay")) return amount * 15;
  if (normUnit.includes("bo")) return amount * 40;
  if (normUnit.includes("vat") || normUnit.includes("goi")) return amount * 80;

  return amount;
}
