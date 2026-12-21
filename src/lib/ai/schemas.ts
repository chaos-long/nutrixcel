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
  servings: z.number().int().min(1).max(12),
  extraNotes: z.string().trim().max(300).optional(),
  forceDemo: z.boolean().optional(),
  skipCache: z.boolean().optional(),
  consent: z.boolean().optional(),
}).strict();

export type AnalyzeDishRequest = z.infer<typeof AnalyzeDishRequestSchema>;

const optionalEn = z
  .string()
  .trim()
  .max(1000)
  .nullish()
  .transform((v) => (v ? v : undefined));

const SafeSubstituteSchema = z.object({
  name: z.string().trim().min(1).max(1000),
  nameEn: optionalEn,
  purchaseQuery: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || ""),
  ratioHint: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || "Thay thế theo khẩu vị"),
  ratioHintEn: optionalEn,
  cookingTip: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || "Điều chỉnh nhẹ thời gian nấu cho phù hợp."),
  cookingTipEn: optionalEn,
}).transform((sub) => ({
  ...sub,
  purchaseQuery: sub.purchaseQuery || sub.name,
}));

export const RawIngredientSchema = z
  .object({
    id: z.string().trim().min(1).max(1000),
    name: z.string().trim().min(1).max(1000),
    nameEn: optionalEn,
    amount: z
      .union([z.number(), z.string()])
      .nullish()
      .transform((v) => {
        if (v === null || v === undefined || v === "") return null;
        const n = typeof v === "number" ? v : Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 100000 ? n : null;
      }),
    unit: z
      .string()
      .nullish()
      .transform((v) => v ?? ""),
    displayQuantity: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || "vừa đủ"),
    displayQuantityEn: optionalEn,
    category: z.enum(INGREDIENT_CATEGORIES),
    role: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || "Thành phần chính"),
    roleEn: optionalEn,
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
  title: z.string().trim().min(1).max(1000),
  titleEn: optionalEn,
  instruction: z.string().trim().min(1).max(1000),
  instructionEn: optionalEn,
  relatedIngredientIds: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
});

export const RawDishDecompositionSchema = z
  .object({
    dishName: z.string().trim().min(1).max(1000),
    dishNameEn: optionalEn,
    itemType: z.enum(ITEM_TYPES),
    rejectionReason: z
      .string()
      .nullish()
      .transform((v) => v?.trim() || undefined),
    rejectionReasonEn: optionalEn,
    servings: z.coerce.number().int().min(1).max(12),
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
    summaryEn: optionalEn,
    ingredients: z
      .array(RawIngredientSchema).max(100)
      .nullish()
      .transform((v) => v ?? []),
    steps: z
      .array(RawRecipeStepSchema).max(50)
      .nullish()
      .transform((v) => v ?? []),
  })
  .superRefine((val, ctx) => {
    if (new Set(val.ingredients.map((i) => i.id)).size !== val.ingredients.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Mã nguyên liệu phải khác nhau.", path: ["ingredients"] });
    }
    if (val.itemType !== "non_food" && val.ingredients.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cần ít nhất 1 thành phần/nguyên liệu cho món ăn hoặc đồ uống.",
        path: ["ingredients"],
      });
    }
  });
