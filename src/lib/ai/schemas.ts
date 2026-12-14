import { z } from "zod";

export const CONDITION_IDS = [
  "diabetes",
  "hypertension",
  "ckd",
  "gout",
  "dyslipidemia",
  "gastritis",
  "fatty_liver",
] as const;

export const MEDICATION_IDS = [
  "statin",
  "ccb",
  "metformin",
  "warfarin",
  "acei_arb",
  "allopurinol",
] as const;

export const RISK_TAGS = [
  "high_sugar",
  "high_gi_carb",
  "high_sodium",
  "fermented_salty",
  "processed_meat",
  "high_potassium",
  "high_phosphorus",
  "starfruit_toxin",
  "high_purine",
  "organ_meat",
  "shellfish_seafood",
  "red_meat",
  "bone_broth",
  "high_saturated_fat",
  "high_cholesterol",
  "deep_fried",
  "spicy_irritant",
  "acidic_irritant",
  "alcohol",
  "caffeine",
  "full_fat_dairy",
  "coconut_cream",
  "grapefruit_cyp3a4",
  "high_vitamin_k",
] as const;

export const INGREDIENT_CATEGORIES = [
  "protein",
  "vegetable",
  "starch",
  "seasoning",
  "oil_fat",
  "dairy",
  "fruit",
  "other",
] as const;

export const ITEM_TYPES = [
  "cooked_dish",
  "beverage_packaged",
  "drink_prepared",
  "raw_food",
  "non_food",
] as const;

export const AnalyzeDishRequestSchema = z.object({
  dishName: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên món ăn (tối thiểu 2 ký tự).")
    .max(120, "Tên món ăn quá dài (tối đa 120 ký tự)."),
  servings: z.coerce.number().int().min(1).max(12).default(2),
  conditions: z.array(z.enum(CONDITION_IDS)).default([]),
  medications: z.array(z.enum(MEDICATION_IDS)).default([]),
  allergies: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  extraNotes: z.string().trim().max(300).optional(),
  forceDemo: z.boolean().optional(),
});

export type AnalyzeDishRequest = z.infer<typeof AnalyzeDishRequestSchema>;

const SafeSubstituteSchema = z.object({
  name: z.string().min(1),
  purchaseQuery: z.string().min(1),
  ratioHint: z.string().default("Thay thế theo khẩu vị"),
  cookingTip: z.string().default("Điều chỉnh nhẹ thời gian nấu cho phù hợp."),
});

export const RawIngredientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  amount: z.number().nullable().default(null),
  unit: z.string().default(""),
  displayQuantity: z.string().min(1),
  category: z.enum(INGREDIENT_CATEGORIES).catch("other"),
  role: z.string().default("Thành phần chính"),
  purchaseQuery: z.string().min(1),
  riskTags: z
    .array(z.string())
    .default([])
    .transform((tags) =>
      tags.filter((t): t is (typeof RISK_TAGS)[number] =>
        (RISK_TAGS as readonly string[]).includes(t)
      )
    ),
  isOptional: z.boolean().optional(),
  aiSuggestedSubstitute: SafeSubstituteSchema.optional(),
});

export const RawRecipeStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  relatedIngredientIds: z.array(z.string()).default([]),
});

export const RawDishDecompositionSchema = z
  .object({
    dishName: z.string().min(1),
    itemType: z.enum(ITEM_TYPES).catch("cooked_dish").default("cooked_dish"),
    rejectionReason: z.string().optional(),
    servings: z.number().int().min(1).max(12).default(2),
    prepTimeMinutes: z.number().int().min(0).max(300).default(15),
    cookTimeMinutes: z.number().int().min(0).max(480).default(30),
    summary: z.string().min(1),
    ingredients: z.array(RawIngredientSchema).default([]),
    steps: z.array(RawRecipeStepSchema).default([]),
  })
  .superRefine((val, ctx) => {
    if (val.itemType !== "non_food" && val.ingredients.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cần ít nhất 1 thành phần/nguyên liệu cho món ăn hoặc đồ uống.",
        path: ["ingredients"],
      });
    }
  });
