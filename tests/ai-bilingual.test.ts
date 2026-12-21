import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { NextRequest } from "next/server";
import { POST as analyzeRoute } from "@/app/api/analyze-dish/route";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { buildDecomposerSystemPrompt, buildDecomposerUserPrompt } from "@/lib/ai/prompts";
import {
  AI_MAX_OUTPUT_TOKENS,
  decomposeDish,
  DEFAULT_GEMINI_MODEL,
  getServerAiStatus,
  NonFoodInputError,
} from "@/lib/ai/providers";
import { RawDishDecompositionSchema } from "@/lib/ai/schemas";
import { analyzeDishClient } from "@/lib/client-api";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import type { RawDishDecomposition } from "@/lib/medical/types";

interface UnlistedFixture {
  query: string;
  origin: "vietnamese" | "international";
  payload: RawDishDecomposition;
}

const UNLISTED_BILINGUAL_FIXTURES: UnlistedFixture[] = [
  {
    query: "Bánh xèo miền Tây",
    origin: "vietnamese",
    payload: {
      dishName: "Bánh xèo miền Tây",
      dishNameEn: "Mekong Crispy Savory Pancake",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      summary: "Bánh tráng giòn từ bột gạo, nước cốt dừa, tôm thịt và giá đỗ.",
      summaryEn: "Crispy rice-flour crepe with coconut milk, shrimp, pork, and bean sprouts.",
      ingredients: [
        {
          id: "ing-1",
          name: "Nước cốt dừa",
          nameEn: "Coconut milk",
          amount: 100,
          unit: "ml",
          displayQuantity: "100ml",
          displayQuantityEn: "100 ml",
          category: "oil_fat",
          role: "Pha bột",
          roleEn: "Batter base",
          purchaseQuery: "nước cốt dừa",
          riskTags: ["coconut_cream", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Sữa đậu nành không đường",
            nameEn: "Unsweetened soy milk",
            purchaseQuery: "sữa đậu nành không đường",
            ratioHint: "Thay 1:1 (100ml)",
            ratioHintEn: "Replace 1:1 (100 ml)",
            cookingTip: "Pha cùng ít bột nghệ để giữ màu vàng đẹp.",
            cookingTipEn: "Mix with a pinch of turmeric for golden color.",
          },
        },
        {
          id: "ing-2",
          name: "Nước mắm pha",
          nameEn: "Prepared fish sauce dip",
          amount: null,
          unit: "",
          displayQuantity: "vừa đủ",
          displayQuantityEn: "to taste",
          category: "seasoning",
          role: "Nước chấm",
          roleEn: "Dipping sauce",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Pha bột và tráng bánh",
          titleEn: "Mix batter and crisp the crepe",
          instruction: "Khuấy đều bột gạo với nước cốt dừa rồi tráng mỏng trên chảo nóng.",
          instructionEn: "Whisk rice flour with coconut milk and pan-fry thin crepes.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Cao lầu Hội An",
    origin: "vietnamese",
    payload: {
      dishName: "Cao lầu Hội An",
      dishNameEn: "Hoi An Cao Lau Noodles",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 35,
      summary: "Mì sợi dày đặc sản Hội An ăn cùng thịt xá xíu, rau sống và nước xốt đậm.",
      summaryEn: "Thick Hoi An noodles served with char siu pork, fresh herbs, and savory jus.",
      ingredients: [
        {
          id: "ing-1",
          name: "Sợi cao lầu",
          nameEn: "Cao Lau rice noodles",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          displayQuantityEn: "300 g",
          category: "starch",
          role: "Nguyên liệu chính",
          roleEn: "Main starch",
          purchaseQuery: "mì cao lầu",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "ing-2",
          name: "Nước tương đậm",
          nameEn: "Dark soy sauce",
          amount: 20,
          unit: "ml",
          displayQuantity: "20ml",
          displayQuantityEn: "20 ml",
          category: "seasoning",
          role: "Gia vị nêm",
          roleEn: "Seasoning",
          purchaseQuery: "nước tương",
          riskTags: ["high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Trụng sợi mì và trộn nước xốt",
          titleEn: "Blanch noodles and toss with jus",
          instruction: "Trụng nóng sợi cao lầu, xếp thịt xá xíu và chan nước xốt.",
          instructionEn: "Blanch the noodles, top with pork, and spoon savory sauce over.",
          relatedIngredientIds: ["ing-1", "ing-2"],
        },
      ],
    },
  },
  {
    query: "Bún riêu cua đồng",
    origin: "vietnamese",
    payload: {
      dishName: "Bún riêu cua đồng",
      dishNameEn: "Vietnamese Freshwater Crab Noodle Soup",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 30,
      summary: "Bún nước thanh chua từ cà chua, riêu cua đồng và đậu phụ.",
      summaryEn: "Tangy tomato broth noodle soup with freshwater crab paste and tofu.",
      ingredients: [
        {
          id: "ing-1",
          name: "Cua đồng xay",
          nameEn: "Ground freshwater crab",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          displayQuantityEn: "200 g",
          category: "protein",
          role: "Nguyên liệu chính",
          roleEn: "Main protein",
          purchaseQuery: "cua đồng xay",
          riskTags: ["shellfish_seafood", "high_purine"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Lọc cua và nấu nước dùng",
          titleEn: "Strain crab and simmer broth",
          instruction: "Lọc lấy nước cua đồng, đun lửa vừa cho đóng riêu cùng cà chua.",
          instructionEn: "Strain crab liquid and simmer gently with tomatoes until curds form.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Bánh cuốn chả lụa",
    origin: "vietnamese",
    payload: {
      dishName: "Bánh cuốn chả lụa",
      dishNameEn: "Steamed Rice Rolls with Vietnamese Pork Roll",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 15,
      summary: "Bánh bột gạo tráng mỏng cuốn nhân thịt băm mộc nhĩ, ăn kèm chả lụa.",
      summaryEn: "Delicate steamed rice sheets filled with minced pork and wood-ear mushrooms.",
      ingredients: [
        {
          id: "ing-1",
          name: "Chả lụa",
          nameEn: "Vietnamese pork sausage",
          amount: 120,
          unit: "g",
          displayQuantity: "120g",
          displayQuantityEn: "120 g",
          category: "protein",
          role: "Ăn kèm",
          roleEn: "Side protein",
          purchaseQuery: "chả lụa",
          riskTags: ["processed_meat", "high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Tráng bánh và xếp chả",
          titleEn: "Steam sheets and plate with pork roll",
          instruction: "Tráng bánh mỏng, cuốn nhân và bày cùng chả lụa thái lát.",
          instructionEn: "Steam thin rice sheets, roll filling, and serve with sliced pork roll.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Mì Quảng gà",
    origin: "vietnamese",
    payload: {
      dishName: "Mì Quảng gà",
      dishNameEn: "Quang-Style Turmeric Chicken Noodles",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 30,
      summary: "Mì gạo bản to chan ít nước nhưn gà nghệ đậm đà, ăn kèm rau sống.",
      summaryEn: "Flat rice noodles with concentrated turmeric chicken broth and herbs.",
      ingredients: [
        {
          id: "ing-1",
          name: "Thịt gà ta",
          nameEn: "Free-range chicken",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          displayQuantityEn: "300 g",
          category: "protein",
          role: "Nguyên liệu chính",
          roleEn: "Main protein",
          purchaseQuery: "thịt gà ta",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Kho nhưn gà nghệ",
          titleEn: "Braise turmeric chicken",
          instruction: "Ướp gà với nghệ và gia vị, rim săn rồi thêm ít nước sôi.",
          instructionEn: "Marinate chicken with turmeric, sear, and simmer in a little water.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Bánh bột lọc nhân tôm thịt",
    origin: "vietnamese",
    payload: {
      dishName: "Bánh bột lọc nhân tôm thịt",
      dishNameEn: "Translucent Tapioca Dumplings with Shrimp & Pork",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 25,
      cookTimeMinutes: 20,
      summary: "Bánh bột năng dai trong nhân tôm rim và thịt ba chỉ.",
      summaryEn: "Chewy translucent tapioca dumplings filled with caramelized shrimp and pork.",
      ingredients: [
        {
          id: "ing-1",
          name: "Tôm tươi",
          nameEn: "Fresh shrimp",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          displayQuantityEn: "150 g",
          category: "protein",
          role: "Nhân bánh",
          roleEn: "Filling",
          purchaseQuery: "tôm tươi",
          riskTags: ["shellfish_seafood"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Gói và hấp bánh",
          titleEn: "Wrap and steam dumplings",
          instruction: "Bọc nhân tôm thịt trong bột năng và hấp chín trong suốt.",
          instructionEn: "Wrap shrimp and pork in tapioca dough and steam until translucent.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Pad Thai",
    origin: "international",
    payload: {
      dishName: "Hủ tiếu xào Pad Thai",
      dishNameEn: "Pad Thai Stir-Fried Rice Noodles",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 15,
      summary: "Hủ tiếu xào kiểu Thái với xốt me, đường thốt nốt, nước mắm và đậu phộng.",
      summaryEn: "Thai stir-fried rice noodles with tamarind sauce, palm sugar, fish sauce, and peanuts.",
      ingredients: [
        {
          id: "ing-1",
          name: "Đường thốt nốt",
          nameEn: "Palm sugar",
          amount: 25,
          unit: "g",
          displayQuantity: "25g",
          displayQuantityEn: "25 g",
          category: "seasoning",
          role: "Tạo ngọt xốt",
          roleEn: "Sauce sweetener",
          purchaseQuery: "đường thốt nốt",
          riskTags: ["high_sugar"],
        },
        {
          id: "ing-2",
          name: "Đậu phộng rang",
          nameEn: "Roasted peanuts",
          amount: null,
          unit: "",
          displayQuantity: "rắc mặt vừa đủ",
          displayQuantityEn: "to garnish",
          category: "other",
          role: "Topping",
          roleEn: "Garnish",
          purchaseQuery: "đậu phộng rang",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Xào hủ tiếu với xốt me",
          titleEn: "Stir-fry noodles with tamarind sauce",
          instruction: "Xào nhanh bánh phở với xốt me, đường thốt nốt và nước mắm.",
          instructionEn: "Toss soaked rice noodles quickly with tamarind, palm sugar, and fish sauce.",
          relatedIngredientIds: ["ing-1", "ing-2"],
        },
      ],
    },
  },
  {
    query: "Bibimbap",
    origin: "international",
    payload: {
      dishName: "Cơm trộn Hàn Quốc (Bibimbap)",
      dishNameEn: "Korean Mixed Rice Bowl (Bibimbap)",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 15,
      summary: "Cơm nóng trộn rau củ xào, trứng ốp la và tương ớt Gochujang.",
      summaryEn: "Warm rice bowl topped with sautéed vegetables, fried egg, and gochujang.",
      ingredients: [
        {
          id: "ing-1",
          name: "Tương ớt Gochujang",
          nameEn: "Gochujang chili paste",
          amount: 30,
          unit: "g",
          displayQuantity: "30g",
          displayQuantityEn: "30 g",
          category: "seasoning",
          role: "Xốt trộn",
          roleEn: "Mixing sauce",
          purchaseQuery: "tương ớt hàn quốc gochujang",
          riskTags: ["high_sodium", "spicy_irritant", "high_sugar"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Xếp rau củ và trộn tương ớt",
          titleEn: "Arrange toppings and mix",
          instruction: "Xếp rau củ xào lên cơm nóng, thêm tương ớt Gochujang rồi trộn đều.",
          instructionEn: "Arrange vegetables over warm rice, add gochujang, and mix thoroughly.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Chicken Tikka Masala",
    origin: "international",
    payload: {
      dishName: "Gà nấu cà ri kem cà chua (Chicken Tikka Masala)",
      dishNameEn: "Chicken Tikka Masala",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 30,
      summary: "Thịt gà nướng gia vị Ấn Độ nấu trong xốt cà chua và kem tươi.",
      summaryEn: "Spiced roasted chicken simmered in a creamy tomato masala sauce.",
      ingredients: [
        {
          id: "ing-1",
          name: "Kem tươi béo",
          nameEn: "Heavy cream",
          amount: 80,
          unit: "ml",
          displayQuantity: "80ml",
          displayQuantityEn: "80 ml",
          category: "dairy",
          role: "Tạo béo xốt",
          roleEn: "Sauce richness",
          purchaseQuery: "kem tươi whipping cream",
          riskTags: ["full_fat_dairy", "high_saturated_fat"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nấu xốt cà chua kem",
          titleEn: "Simmer tomato cream sauce",
          instruction: "Đun xốt cà chua gia vị rồi thêm gà nướng và kem tươi.",
          instructionEn: "Simmer spiced tomato sauce, then fold in roasted chicken and cream.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Margherita Pizza",
    origin: "international",
    payload: {
      dishName: "Pizza Margherita",
      dishNameEn: "Margherita Pizza",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 15,
      summary: "Đế bánh bột mì nướng phủ xốt cà chua, phô mai mozzarella và lá húng quế.",
      summaryEn: "Baked wheat crust topped with tomato sauce, mozzarella cheese, and basil.",
      ingredients: [
        {
          id: "ing-1",
          name: "Phô mai Mozzarella",
          nameEn: "Mozzarella cheese",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          displayQuantityEn: "150 g",
          category: "dairy",
          role: "Phủ mặt",
          roleEn: "Topping",
          purchaseQuery: "phô mai mozzarella",
          riskTags: ["full_fat_dairy", "high_saturated_fat", "high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Phủ xốt và nướng bánh",
          titleEn: "Top and bake",
          instruction: "Phết xốt cà chua lên đế bánh, rải phô mai và nướng nhiệt cao.",
          instructionEn: "Spread tomato sauce on dough, scatter mozzarella, and bake hot.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Ratatouille",
    origin: "international",
    payload: {
      dishName: "Rau củ hầm kiểu Pháp (Ratatouille)",
      dishNameEn: "French Vegetable Ratatouille",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 35,
      summary: "Bí ngòi, cà tím, ớt chuông và cà chua hầm dầu ô-liu với thảo mộc.",
      summaryEn: "Zucchini, eggplant, bell pepper, and tomato stewed in olive oil with herbs.",
      ingredients: [
        {
          id: "ing-1",
          name: "Cà chua chín",
          nameEn: "Ripe tomatoes",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          displayQuantityEn: "250 g",
          category: "vegetable",
          role: "Nguyên liệu chính",
          roleEn: "Main vegetable",
          purchaseQuery: "cà chua chín",
          riskTags: ["high_potassium", "acidic_irritant"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Hầm rau củ lửa nhỏ",
          titleEn: "Simmer vegetables gently",
          instruction: "Xào thơm cà chua rồi hầm nhỏ lửa cùng bí ngòi và cà tím.",
          instructionEn: "Sauté tomatoes, then gently braise with zucchini and eggplant.",
          relatedIngredientIds: ["ing-1"],
        },
      ],
    },
  },
  {
    query: "Tom Yum Goong",
    origin: "international",
    payload: {
      dishName: "Canh chua cay tôm Thái (Tom Yum Goong)",
      dishNameEn: "Thai Hot & Sour Shrimp Soup (Tom Yum Goong)",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      summary: "Canh tôm chua cay nấu sả, riềng, lá chanh và nước mắm.",
      summaryEn: "Fragrant hot-and-sour shrimp soup with lemongrass, galangal, and fish sauce.",
      ingredients: [
        {
          id: "ing-1",
          name: "Tôm sú",
          nameEn: "Tiger prawns",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          displayQuantityEn: "200 g",
          category: "protein",
          role: "Nguyên liệu chính",
          roleEn: "Main protein",
          purchaseQuery: "tôm sú tươi",
          riskTags: ["shellfish_seafood", "high_purine"],
        },
        {
          id: "ing-2",
          name: "Ớt tươi",
          nameEn: "Fresh bird's eye chili",
          amount: null,
          unit: "",
          displayQuantity: "vừa đủ",
          displayQuantityEn: "to taste",
          category: "seasoning",
          role: "Tạo cay",
          roleEn: "Spice",
          purchaseQuery: "ớt hiểm tươi",
          riskTags: ["spicy_irritant"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nấu nước dùng thảo mộc",
          titleEn: "Simmer aromatic broth",
          instruction: "Đun sôi sả riềng, thả tôm vào nấu chín rồi nêm chanh và ớt.",
          instructionEn: "Simmer lemongrass and galangal, poach prawns, and finish with lime and chili.",
          relatedIngredientIds: ["ing-1", "ing-2"],
        },
      ],
    },
  },
];

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_API_KEY", "FAKE_TEST_KEY");
  fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    throw new Error("unexpected real network call");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Bilingual AI schema, prompts, and real-provider contracts", () => {
  it("prompts for canonical Vietnamese, optional English display metadata, unknown null amounts, and scanner fallback for packaged brands", () => {
    const sys = buildDecomposerSystemPrompt();
    const user = buildDecomposerUserPrompt({ dishName: "Pad Thai", servings: 2 });

    expect(sys).toContain("dishNameEn");
    expect(sys).toContain("summaryEn");
    expect(sys).toContain("rejectionReasonEn");
    expect(sys).toContain("nameEn");
    expect(sys).toContain("roleEn");
    expect(sys).toContain("displayQuantityEn");
    expect(sys).toContain("titleEn");
    expect(sys).toContain("instructionEn");
    expect(sys).toContain("ratioHintEn");
    expect(sys).toContain("cookingTipEn");
    expect(sys).toContain('"amount": null');
    expect(sys).toContain("Soi nhãn");
    expect(user).toContain('"servings": 2');
  });

  it("preserves optional bilingual fields, normalizes explicit nulls, and keeps legacy Vietnamese-only payloads valid", () => {
    const fixture = UNLISTED_BILINGUAL_FIXTURES[0].payload;
    const parsed = RawDishDecompositionSchema.parse(fixture);
    expect(parsed.dishNameEn).toBe("Mekong Crispy Savory Pancake");
    expect(parsed.summaryEn).toContain("Crispy rice-flour crepe");
    expect(parsed.ingredients[0].nameEn).toBe("Coconut milk");
    expect(parsed.ingredients[0].roleEn).toBe("Batter base");
    expect(parsed.ingredients[0].displayQuantityEn).toBe("100 ml");
    expect(parsed.ingredients[0].aiSuggestedSubstitute?.nameEn).toBe("Unsweetened soy milk");
    expect(parsed.ingredients[0].aiSuggestedSubstitute?.ratioHintEn).toBe("Replace 1:1 (100 ml)");
    expect(parsed.ingredients[0].aiSuggestedSubstitute?.cookingTipEn).toContain("turmeric");
    expect(parsed.ingredients[1].amount).toBeNull();
    expect(parsed.ingredients[1].displayQuantityEn).toBe("to taste");
    expect(parsed.steps[0].titleEn).toBe("Mix batter and crisp the crepe");
    expect(parsed.steps[0].instructionEn).toContain("rice flour");

    const legacyAndNulls = RawDishDecompositionSchema.parse({
      dishName: "Cháo trắng",
      dishNameEn: null,
      summary: "Cháo gạo tẻ nấu nhừ.",
      summaryEn: "   ",
      itemType: "cooked_dish",
      servings: 1,
      ingredients: [
        {
          id: "c-1",
          name: "Gạo tẻ",
          nameEn: null,
          amount: null,
          category: "starch",
        },
      ],
      steps: [],
    });
    expect(legacyAndNulls.dishNameEn).toBeUndefined();
    expect(legacyAndNulls.summaryEn).toBeUndefined();
    expect(legacyAndNulls.ingredients[0].nameEn).toBeUndefined();
    expect(legacyAndNulls.ingredients[0].amount).toBeNull();
  });

  it("confirms all 12 Vietnamese and international fixtures are outside the offline catalog and extracts them via mocked Gemini with >=4096 maxOutputTokens", async () => {
    expect(UNLISTED_BILINGUAL_FIXTURES.length).toBeGreaterThanOrEqual(10);
    expect(AI_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(4096);
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");

    for (const fixture of UNLISTED_BILINGUAL_FIXTURES) {
      expect(findDemoDishDecomposition(fixture.query, 2)?.exactMatch ?? false).toBe(false);

      fetchMock.mockResolvedValueOnce(
        Response.json({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(fixture.payload) }],
              },
            },
          ],
        })
      );

      const res = await decomposeDish({
        dishName: fixture.query,
        servings: 2,
        consent: true,
      });

      expect(res.sourceMode).toBe("live_ai");
      expect(res.providerLabel).toBe(`Google Gemini (${DEFAULT_GEMINI_MODEL})`);
      expect(res.decomposition.dishName).toBe(fixture.payload.dishName);
      expect(res.decomposition.dishNameEn).toBe(fixture.payload.dishNameEn);
      expect(res.decomposition.summaryEn).toBe(fixture.payload.summaryEn);
      expect(res.decomposition.ingredients[0].nameEn).toBe(
        fixture.payload.ingredients[0].nameEn
      );

      const audited = runMedicalGuardrail({
        decomposition: res.decomposition,
        activeConditions: ["diabetes", "hypertension", "gout", "dyslipidemia"],
        activeAllergies: [],
        sourceMode: res.sourceMode,
        providerLabel: res.providerLabel,
      });
      expect(audited.dishNameEn).toBe(fixture.payload.dishNameEn);
      expect(audited.summaryEn).toBe(fixture.payload.summaryEn);
    }

    expect(fetchMock).toHaveBeenCalledTimes(UNLISTED_BILINGUAL_FIXTURES.length);
    const [, firstInit] = fetchMock.mock.calls[0];
    const reqBody = JSON.parse(String(firstInit?.body));
    expect(reqBody.generationConfig.maxOutputTokens).toBeGreaterThanOrEqual(4096);
  });

  it("honors GEMINI_MODEL override without fabricating model names", async () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-flash");
    expect(getServerAiStatus()).toEqual({
      configuredProvider: "gemini",
      hasServerKey: true,
      defaultModel: "gemini-2.5-flash",
    });

    const fixture = UNLISTED_BILINGUAL_FIXTURES[6];
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify(fixture.payload) }] } }],
      })
    );

    const res = await decomposeDish({
      dishName: fixture.query,
      servings: 2,
      consent: true,
    });
    expect(res.providerLabel).toBe("Google Gemini (gemini-2.5-flash)");
    expect(String(fetchMock.mock.calls[0][0])).toContain("models/gemini-2.5-flash:generateContent");
  });

  it("returns English display fields through both /api/analyze-dish and analyzeDishClient", async () => {
    const fixture = UNLISTED_BILINGUAL_FIXTURES[0];
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify(fixture.payload) }] } }],
      })
    );

    const routeRes = await analyzeRoute(
      new NextRequest("http://localhost/api/analyze-dish", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-NutriXcel-Provider": "gemini",
        },
        body: JSON.stringify({
          dishName: fixture.query,
          servings: 2,
          consent: true,
        }),
      })
    );
    expect(routeRes.status).toBe(200);
    const serverPayload = await routeRes.json();
    expect(serverPayload.decomposition.dishNameEn).toBe("Mekong Crispy Savory Pancake");
    expect(serverPayload.decomposition.ingredients[0].nameEn).toBe("Coconut milk");
    expect(serverPayload.decomposition.ingredients[1].amount).toBeNull();

    fetchMock.mockResolvedValueOnce(Response.json(serverPayload));
    const clientResult = await analyzeDishClient({
      dishName: fixture.query,
      servings: 2,
      consent: true,
      provider: "gemini",
    });
    expect(clientResult.decomposition.dishNameEn).toBe("Mekong Crispy Savory Pancake");
    expect(clientResult.decomposition.ingredients[0].aiSuggestedSubstitute?.nameEn).toBe(
      "Unsweetened soy milk"
    );
    expect(clientResult.decomposition.steps[0].titleEn).toBe("Mix batter and crisp the crepe");
  });

  it("propagates bilingual rejectionReasonEn for non_food inputs", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    dishName: "Xe máy",
                    dishNameEn: "Motorbike",
                    itemType: "non_food",
                    rejectionReason: "Xe máy không phải món ăn hay đồ uống.",
                    rejectionReasonEn: "A motorbike is not a food or beverage.",
                    servings: 1,
                    summary: "Không phải thực phẩm.",
                    summaryEn: "Not a food item.",
                    ingredients: [],
                    steps: [],
                  }),
                },
              ],
            },
          },
        ],
      })
    );

    await expect(
      decomposeDish({ dishName: "Xe máy", servings: 1, consent: true })
    ).rejects.toMatchObject({
      name: "NonFoodInputError",
      code: "NON_FOOD_INPUT",
      rejectionReasonEn: "A motorbike is not a food or beverage.",
    } satisfies Partial<NonFoodInputError>);
  });

  it("returns honest errors on malformed/truncated JSON or servings mismatch without leaking keys", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"dishName": "Pad Thai", "ingredients": [' }] } }],
      })
    );
    const malformed = await analyzeRoute(
      new NextRequest("http://localhost/api/analyze-dish", {
        method: "POST",
        headers: { "content-type": "application/json", "X-NutriXcel-Provider": "gemini" },
        body: JSON.stringify({ dishName: "Pad Thai", servings: 2, consent: true }),
      })
    );
    expect(malformed.status).toBe(502);
    expect(await malformed.text()).not.toContain("FAKE_TEST_KEY");

    const wrongServingsPayload = { ...UNLISTED_BILINGUAL_FIXTURES[6].payload, servings: 4 };
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify(wrongServingsPayload) }] } }],
      })
    );
    const mismatch = await analyzeRoute(
      new NextRequest("http://localhost/api/analyze-dish", {
        method: "POST",
        headers: { "content-type": "application/json", "X-NutriXcel-Provider": "gemini" },
        body: JSON.stringify({ dishName: "Pad Thai", servings: 2, consent: true }),
      })
    );
    expect(mismatch.status).toBe(502);
  });

  it("propagates cancellation via AbortController in both decomposeDish and analyzeDishClient", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementationOnce(async (_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
        controller.abort();
      });
    });

    await expect(
      decomposeDish({
        dishName: "Thịt kho tàu",
        servings: 2,
        consent: true,
        signal: controller.signal,
      })
    ).rejects.toMatchObject({ name: "AbortError" });

    const clientController = new AbortController();
    fetchMock.mockImplementationOnce(async (_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
        clientController.abort();
      });
    });

    await expect(
      analyzeDishClient(
        { dishName: "Pad Thai", servings: 2, consent: true, provider: "gemini" },
        clientController.signal
      )
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
