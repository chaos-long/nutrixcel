export type ConditionId =
  | "diabetes"
  | "hypertension"
  | "ckd"
  | "gout"
  | "dyslipidemia"
  | "gastritis"
  | "fatty_liver";

export type MedicationId =
  | "statin"
  | "ccb"
  | "metformin"
  | "warfarin"
  | "acei_arb"
  | "allopurinol";

export type RiskTag =
  | "high_sugar"
  | "high_gi_carb"
  | "high_sodium"
  | "fermented_salty"
  | "processed_meat"
  | "high_potassium"
  | "high_phosphorus"
  | "starfruit_toxin"
  | "high_purine"
  | "organ_meat"
  | "shellfish_seafood"
  | "red_meat"
  | "bone_broth"
  | "high_saturated_fat"
  | "high_cholesterol"
  | "deep_fried"
  | "spicy_irritant"
  | "acidic_irritant"
  | "alcohol"
  | "caffeine"
  | "full_fat_dairy"
  | "coconut_cream"
  | "grapefruit_cyp3a4"
  | "high_vitamin_k";

export type Severity = "blocked" | "caution" | "safe";

export type IngredientCategory =
  | "protein"
  | "vegetable"
  | "starch"
  | "seasoning"
  | "oil_fat"
  | "dairy"
  | "fruit"
  | "other";

export type ItemType =
  | "cooked_dish"
  | "beverage_packaged"
  | "drink_prepared"
  | "raw_food"
  | "non_food";

export interface MedicalCitation {
  id: string;
  organization: string;
  shortLabel: string;
  title: string;
  year: string;
  url: string;
  keyThreshold: string;
}

export interface ConditionDefinition {
  id: ConditionId;
  name: string;
  shortName: string;
  englishName: string;
  summary: string;
  keyLimits: string[];
  citationIds: string[];
}

export interface MedicationDefinition {
  id: MedicationId;
  name: string;
  shortName: string;
  examples: string;
  usedFor: string;
  summary: string;
  citationIds: string[];
}

export interface SafeSubstitute {
  name: string;
  nameEn?: string;
  purchaseQuery: string;
  ratioHint: string;
  ratioHintEn?: string;
  cookingTip: string;
  cookingTipEn?: string;
}

export interface ContraindicationRule {
  id: string;
  conditionId: ConditionId;
  severity: "blocked" | "caution";
  title: string;
  keywords: string[];
  exactDiacriticKeywords?: string[];
  excludeKeywords?: string[];
  riskTags: RiskTag[];
  mechanism: string;
  actionableAdvice: string;
  substitute?: SafeSubstitute;
  citationId: string;
}

export interface MedicationInteractionRule {
  id: string;
  medicationId: MedicationId;
  severity: "blocked" | "caution";
  title: string;
  keywords: string[];
  exactDiacriticKeywords?: string[];
  excludeKeywords?: string[];
  riskTags: RiskTag[];
  mechanism: string;
  actionableAdvice: string;
  substitute?: SafeSubstitute;
  citationId: string;
}

export interface RawIngredient {
  id: string;
  name: string;
  nameEn?: string;
  amount: number | null;
  unit: string;
  displayQuantity: string;
  displayQuantityEn?: string;
  category: IngredientCategory;
  role: string;
  roleEn?: string;
  purchaseQuery: string;
  riskTags: RiskTag[];
  isOptional?: boolean;
  aiSuggestedSubstitute?: SafeSubstitute;
}

export interface RawRecipeStep {
  stepNumber: number;
  title: string;
  titleEn?: string;
  instruction: string;
  instructionEn?: string;
  relatedIngredientIds: string[];
}

export interface RawDishDecomposition {
  dishName: string;
  dishNameEn?: string;
  itemType?: ItemType;
  rejectionReason?: string;
  rejectionReasonEn?: string;
  servings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  summary: string;
  summaryEn?: string;
  ingredients: RawIngredient[];
  steps: RawRecipeStep[];
}

export interface FamilyMemberProfile {
  id: string;
  name: string;
  conditions: ConditionId[];
  medications: MedicationId[];
  allergies: string[];
}

export interface IngredientFlag {
  ruleId: string;
  flagType: "condition" | "medication" | "allergy";
  conditionId: ConditionId | MedicationId | "allergy";
  conditionName: string;
  severity: "blocked" | "caution";
  title: string;
  mechanism: string;
  actionableAdvice: string;
  matchedBy: "lexicon" | "risk_tag" | "both" | "allergy";
  citation: MedicalCitation;
  affectedMembers?: string[];
}

export interface AuditedIngredient extends RawIngredient {
  severity: Severity;
  flags: IngredientFlag[];
  recommendedSubstitute: SafeSubstitute | null;
}

export interface StepAdaptation {
  ingredientId: string;
  ingredientName: string;
  severity: "blocked" | "caution";
  note: string;
  substituteName?: string;
}

export interface AdaptedRecipeStep extends RawRecipeStep {
  adaptations: StepAdaptation[];
}

export interface FamilySplitGuide {
  canSplit: boolean;
  splitBeforeStepNumber: number | null;
  headline: string;
  instructions: string;
  holdBackIngredients: string[];
  replaceForWholePot: string[];
}

export type DishVerdict = "safe" | "needs_modification" | "high_risk";

export interface DishAnalysisResult {
  dishName: string;
  dishNameEn?: string;
  itemType: ItemType;
  servings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  summary: string;
  summaryEn?: string;
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
  activeConditions: ConditionId[];
  activeMedications: MedicationId[];
  activeAllergies: string[];
  verdict: DishVerdict;
  verdictHeadline: string;
  verdictSummary: string;
  counts: {
    blocked: number;
    caution: number;
    safe: number;
    total: number;
  };
  ingredients: AuditedIngredient[];
  steps: AdaptedRecipeStep[];
  familySplitGuide: FamilySplitGuide | null;
  citationsUsed: MedicalCitation[];
  disclaimer: string;
}
