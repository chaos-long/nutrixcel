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
  skipCache: z.boolean().optional(),
});

export type AnalyzeDishRequest = z.infer<typeof AnalyzeDishRequestSchema>;

const SafeSubstituteSchema = z.object({
  name: z.string().min(1),
  purchaseQuery: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || ""),
  ratioHint: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || "Thay thế theo khẩu vị"),
  cookingTip: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || "Điều chỉnh nhẹ thời gian nấu cho phù hợp."),
}).transform((sub) => ({
  ...sub,
  purchaseQuery: sub.purchaseQuery || sub.name,
}));

export const RawIngredientSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    amount: z
      .union([z.number(), z.string()])
      .nullish()
      .transform((v) => {
        if (v === null || v === undefined || v === "") return null;
        const n = typeof v === "number" ? v : Number(v);
        return Number.isFinite(n) ? n : null;
      }),
    unit: z
      .string()
      .nullish()
      .transform((v) => v ?? ""),
    displayQuantity: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || "vừa đủ"),
    category: z.enum(INGREDIENT_CATEGORIES).catch("other"),
    role: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || "Thành phần chính"),
    purchaseQuery: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || ""),
    riskTags: z
      .array(z.string())
      .nullish()
      .transform((tags) =>
        (tags ?? []).filter((t): t is (typeof RISK_TAGS)[number] =>
          (RISK_TAGS as readonly string[]).includes(t)
        )
      ),
    isOptional: z
      .boolean()
      .nullish()
      .transform((v) => v ?? undefined),
    aiSuggestedSubstitute: SafeSubstituteSchema.nullish().transform(
      (v) => v ?? undefined
    ),
  })
  .transform((ing) => ({
    ...ing,
    purchaseQuery: ing.purchaseQuery || ing.name,
  }));

export const RawRecipeStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  relatedIngredientIds: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
});

export const RawDishDecompositionSchema = z
  .object({
    dishName: z.string().min(1),
    itemType: z.enum(ITEM_TYPES).catch("cooked_dish").default("cooked_dish"),
    rejectionReason: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || undefined),
    servings: z.coerce.number().int().min(1).max(12).catch(2).default(2),
    prepTimeMinutes: z.coerce
      .number()
      .int()
      .min(0)
      .max(300)
      .catch(0)
      .default(0),
    cookTimeMinutes: z.coerce
      .number()
      .int()
      .min(0)
      .max(480)
      .catch(0)
      .default(0),
    summary: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || "Phân tích thành phần dinh dưỡng."),
    ingredients: z
      .array(RawIngredientSchema)
      .nullish()
      .transform((v) => v ?? []),
    steps: z
      .array(RawRecipeStepSchema)
      .nullish()
      .transform((v) => v ?? []),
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
