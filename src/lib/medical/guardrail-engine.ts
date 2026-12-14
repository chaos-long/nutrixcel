import { normalizeVietnamese } from "@/lib/utils";
import { CITATIONS, CONDITIONS_MAP, MEDICAL_DISCLAIMER } from "./conditions";
import {
  MEDICATION_INTERACTION_RULES,
  MEDICATIONS_MAP,
} from "./medications";
import { CONTRAINDICATION_RULES } from "./rules";
import type {
  AdaptedRecipeStep,
  AuditedIngredient,
  ConditionId,
  ContraindicationRule,
  DishAnalysisResult,
  DishVerdict,
  FamilyMemberProfile,
  FamilySplitGuide,
  IngredientFlag,
  MedicalCitation,
  MedicationId,
  MedicationInteractionRule,
  RawDishDecomposition,
  RawIngredient,
  SafeSubstitute,
  Severity,
  StepAdaptation,
} from "./types";

/**
 * Checks whether a normalized phrase contains a normalized keyword on token boundaries
 * (preventing false positives like "bo" matching "bot" or "bong cai").
 */
export function matchesBoundaryKeyword(
  normalizedText: string,
  keyword: string
): boolean {
  const normKey = normalizeVietnamese(keyword);
  if (!normKey) return false;
  const escaped = normKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(?:^|\\s|\\/|-)${escaped}(?:$|\\s|\\/|-)`,"i");
  return regex.test(normalizedText);
}

/**
 * Lowercase Vietnamese diacritic-preserving boundary match to distinguish homographs
 * such as "cát" vs "cật", "tím" vs "tim", "thăn" vs "thận", "dưa" vs "dứa", "chảo" vs "chao".
 */
export function matchesExactDiacriticKeyword(
  rawText: string,
  keyword: string
): boolean {
  const cleanText = rawText
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s/-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const cleanKey = keyword
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  if (!cleanKey) return false;
  const escaped = cleanKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(?:^|\\s|\\/|-)${escaped}(?:$|\\s|\\/|-)`,"u");
  return regex.test(cleanText);
}

function isExcludedByPhrase(
  normalizedText: string,
  excludeKeywords?: string[]
): boolean {
  if (!excludeKeywords || excludeKeywords.length === 0) return false;
  return excludeKeywords.some((ex) => matchesBoundaryKeyword(normalizedText, ex));
}

function evaluateRuleMatch(
  rule: Pick<
    ContraindicationRule | MedicationInteractionRule,
    "keywords" | "exactDiacriticKeywords" | "excludeKeywords" | "riskTags"
  >,
  ingredient: RawIngredient,
  normalizedName: string,
  rawCombinedName: string
): "lexicon" | "risk_tag" | "both" | null {
  const normalizedIngredientNameOnly = normalizeVietnamese(ingredient.name);
  if (isExcludedByPhrase(normalizedIngredientNameOnly, rule.excludeKeywords)) {
    return null;
  }

  const keywordMatched =
    rule.keywords.some((kw) => matchesBoundaryKeyword(normalizedName, kw)) ||
    (rule.exactDiacriticKeywords?.some((kw) =>
      matchesExactDiacriticKeyword(rawCombinedName, kw)
    ) ??
      false);
  const tagMatched = rule.riskTags.some((tag) =>
    ingredient.riskTags.includes(tag)
  );

  if (keywordMatched && tagMatched) return "both";
  if (keywordMatched) return "lexicon";
  if (tagMatched) return "risk_tag";
  return null;
}

/**
 * Checks if a proposed substitute itself violates any BLOCKED rule
 * for the user's active conditions, medications, or allergies.
 */
function isSubstituteSafeForProfile(
  substitute: SafeSubstitute,
  activeConditions: ConditionId[],
  activeMedications: MedicationId[],
  activeAllergies: string[]
): boolean {
  const rawSub = `${substitute.name} ${substitute.purchaseQuery}`;
  const normSub = normalizeVietnamese(rawSub);

  for (const allergy of activeAllergies) {
    const tokens = allergy
      .split(/[/,()]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);
    if (
      tokens.some(
        (tok) =>
          matchesExactDiacriticKeyword(rawSub, tok) ||
          (tok.includes(" ") && matchesBoundaryKeyword(normSub, tok))
      )
    ) {
      return false;
    }
  }

  const blockedConditionRules = CONTRAINDICATION_RULES.filter(
    (r) =>
      r.severity === "blocked" && activeConditions.includes(r.conditionId)
  );
  const blockedMedicationRules = MEDICATION_INTERACTION_RULES.filter(
    (r) =>
      r.severity === "blocked" && activeMedications.includes(r.medicationId)
  );

  for (const rule of [...blockedConditionRules, ...blockedMedicationRules]) {
    if (isExcludedByPhrase(normSub, rule.excludeKeywords)) continue;
    const hitNorm = rule.keywords.some((kw) =>
      matchesBoundaryKeyword(normSub, kw)
    );
    const hitExact =
      rule.exactDiacriticKeywords?.some((kw) =>
        matchesExactDiacriticKeyword(rawSub, kw)
      ) ?? false;
    if (hitNorm || hitExact) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates a single ingredient deterministically against all active conditions,
 * prescription medications, and personal allergies.
 */
export function auditSingleIngredient(
  ingredient: RawIngredient,
  activeConditions: ConditionId[],
  activeAllergies: string[],
  activeMedications: MedicationId[] = []
): AuditedIngredient {
  const rawCombinedName = `${ingredient.name} ${ingredient.purchaseQuery}`;
  const normalizedName = normalizeVietnamese(rawCombinedName);
  const flags: IngredientFlag[] = [];
  const candidateSubstitutes: SafeSubstitute[] = [];

  // 1. Custom personal allergies (always BLOCKED)
  for (const rawAllergy of activeAllergies) {
    const trimmed = rawAllergy.trim();
    if (!trimmed) continue;
    const allergyVariants = trimmed
      .split(/[/,()]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const matchedAllergy = allergyVariants.some(
      (variant) =>
        matchesExactDiacriticKeyword(rawCombinedName, variant) ||
        (variant.includes(" ") && matchesBoundaryKeyword(normalizedName, variant))
    );

    if (matchedAllergy) {
      flags.push({
        ruleId: `allergy-${normalizeVietnamese(trimmed)}`,
        flagType: "allergy",
        conditionId: "allergy",
        conditionName: `Dị ứng: ${trimmed}`,
        severity: "blocked",
        title: `Chứa dị nguyên đã khai báo (${trimmed})`,
        mechanism:
          "Nguyên liệu trùng khớp với thành phần dị ứng trong hồ sơ cá nhân của bạn, tiềm ẩn nguy cơ phản ứng quá mẫn hoặc sốc phản vệ.",
        actionableAdvice:
          "Loại bỏ tuyệt đối nguyên liệu này khỏi món ăn và kiểm tra kỹ nhãn gia vị.",
        matchedBy: "allergy",
        citation: CITATIONS.allergy_standard,
      });
    }
  }

  // 2. Prescription drug-food interaction rules
  for (const medId of activeMedications) {
    const rulesForMed = MEDICATION_INTERACTION_RULES.filter(
      (r) => r.medicationId === medId
    );
    const medDef = MEDICATIONS_MAP[medId];

    for (const rule of rulesForMed) {
      const matchType = evaluateRuleMatch(
        rule,
        ingredient,
        normalizedName,
        rawCombinedName
      );
      if (!matchType) continue;

      const citation = CITATIONS[rule.citationId] ?? CITATIONS.fda_grapefruit;
      flags.push({
        ruleId: rule.id,
        flagType: "medication",
        conditionId: medId,
        conditionName: `Thuốc: ${medDef.shortName}`,
        severity: rule.severity,
        title: rule.title,
        mechanism: rule.mechanism,
        actionableAdvice: rule.actionableAdvice,
        matchedBy: matchType,
        citation,
      });

      if (rule.substitute) {
        candidateSubstitutes.push(rule.substitute);
      }
    }
  }

  // 3. Deterministic chronic condition contraindication ruleset
  for (const conditionId of activeConditions) {
    const rulesForCondition = CONTRAINDICATION_RULES.filter(
      (r) => r.conditionId === conditionId
    );
    const conditionDef = CONDITIONS_MAP[conditionId];

    for (const rule of rulesForCondition) {
      const matchType = evaluateRuleMatch(
        rule,
        ingredient,
        normalizedName,
        rawCombinedName
      );
      if (!matchType) continue;

      const citation = CITATIONS[rule.citationId] ?? CITATIONS.nin_vn;
      flags.push({
        ruleId: rule.id,
        flagType: "condition",
        conditionId,
        conditionName: conditionDef.name,
        severity: rule.severity,
        title: rule.title,
        mechanism: rule.mechanism,
        actionableAdvice: rule.actionableAdvice,
        matchedBy: matchType,
        citation,
      });

      if (rule.substitute) {
        candidateSubstitutes.push(rule.substitute);
      }
    }
  }

  if (ingredient.aiSuggestedSubstitute) {
    candidateSubstitutes.unshift(ingredient.aiSuggestedSubstitute);
  }

  let severity: Severity = "safe";
  if (flags.some((f) => f.severity === "blocked")) {
    severity = "blocked";
  } else if (flags.some((f) => f.severity === "caution")) {
    severity = "caution";
  }

  flags.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "blocked" ? -1 : 1;
    // Surface medication & allergy flags right at top
    if (a.flagType !== b.flagType) {
      return a.flagType === "medication" || a.flagType === "allergy" ? -1 : 1;
    }
    return 0;
  });

  let recommendedSubstitute: SafeSubstitute | null = null;
  if (severity !== "safe") {
    recommendedSubstitute =
      candidateSubstitutes.find((sub) =>
        isSubstituteSafeForProfile(
          sub,
          activeConditions,
          activeMedications,
          activeAllergies
        )
      ) ?? null;
  }

  return {
    ...ingredient,
    severity,
    flags,
    recommendedSubstitute,
  };
}

/**
 * Annotates every recipe step with safety adaptations for blocked/caution ingredients.
 */
function buildAdaptedSteps(
  decomposition: RawDishDecomposition,
  auditedIngredients: AuditedIngredient[]
): AdaptedRecipeStep[] {
  const byId = new Map(auditedIngredients.map((ing) => [ing.id, ing]));

  return decomposition.steps.map((step) => {
    const normInstruction = normalizeVietnamese(
      `${step.title} ${step.instruction}`
    );
    const matchedIds = new Set<string>(step.relatedIngredientIds);

    for (const ing of auditedIngredients) {
      if (ing.severity === "safe") continue;
      if (matchesBoundaryKeyword(normInstruction, ing.name)) {
        matchedIds.add(ing.id);
      }
    }

    const adaptations: StepAdaptation[] = [];
    for (const id of matchedIds) {
      const ing = byId.get(id);
      if (!ing || ing.severity === "safe") continue;

      const primaryFlag = ing.flags[0];
      const sub = ing.recommendedSubstitute;
      const note =
        ing.severity === "blocked"
          ? sub
            ? `Bỏ "${ing.name}" (${primaryFlag.conditionName}) — thay bằng "${sub.name}". ${sub.cookingTip}`
            : `Bỏ "${ing.name}" (${primaryFlag.conditionName}) ở bước này. ${primaryFlag.actionableAdvice}`
          : `Lưu ý "${ing.name}" (${primaryFlag.conditionName}): ${primaryFlag.actionableAdvice}`;

      adaptations.push({
        ingredientId: ing.id,
        ingredientName: ing.name,
        severity: ing.severity,
        note,
        substituteName: sub?.name,
      });
    }

    adaptations.sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === "blocked" ? -1 : 1
    );

    return {
      ...step,
      relatedIngredientIds: Array.from(matchedIds),
      adaptations,
    };
  });
}

/**
 * Generates a practical Vietnamese "Family Split-Cooking" guide ("Điểm tách nồi"):
 * tells caregivers how to cook ONE base pot for the whole family, scoop out a safe
 * portion for the patient before adding restricted seasonings/toppings, and season
 * the remaining pot normally for everyone else.
 */
function buildFamilySplitGuide(
  steps: AdaptedRecipeStep[],
  auditedIngredients: AuditedIngredient[],
  memberNames: string[] = []
): FamilySplitGuide | null {
  const flagged = auditedIngredients.filter((i) => i.severity !== "safe");
  if (flagged.length === 0) return null;

  const targetPersonLabel =
    memberNames.length > 0 ? memberNames.join(" & ") : "người bệnh";

  const holdBackCategories = new Set(["seasoning", "oil_fat", "fruit", "other"]);
  const holdBackItems = flagged.filter(
    (i) => holdBackCategories.has(i.category) || i.isOptional
  );
  const coreBlockedItems = flagged.filter(
    (i) => i.severity === "blocked" && !holdBackCategories.has(i.category) && !i.isOptional
  );

  // Find the earliest step where a seasoning/topping/late-stage flagged item enters
  let earliestSeasoningStep: number | null = null;
  const holdBackIds = new Set(holdBackItems.map((i) => i.id));

  for (const step of steps) {
    if (step.adaptations.some((a) => holdBackIds.has(a.ingredientId))) {
      earliestSeasoningStep = step.stepNumber;
      break;
    }
  }

  const holdBackNames = holdBackItems.map((i) => i.name);
  const coreNames = coreBlockedItems.map((i) => i.name);

  if (coreBlockedItems.length === 0 && holdBackItems.length > 0) {
    const splitStep =
      earliestSeasoningStep && earliestSeasoningStep > 1
        ? earliestSeasoningStep
        : Math.min(2, steps.length);

    return {
      canSplit: true,
      splitBeforeStepNumber: splitStep,
      headline: `Nấu chung cả nhà — Tách nồi trước Bước ${splitStep}`,
      instructions: `Chế biến chung phần nguyên liệu chính cho cả gia đình ở trạng thái nhạt. Trước Bước ${splitStep}, múc riêng 1 phần ra tô/nồi nhỏ cho ${targetPersonLabel}, sau đó mới nêm ${holdBackNames.join(", ")} vào nồi lớn cho phần còn lại.`,
      holdBackIngredients: holdBackNames,
      replaceForWholePot: [],
    };
  }

  if (coreBlockedItems.length > 0 && holdBackItems.length > 0) {
    return {
      canSplit: true,
      splitBeforeStepNumber: earliestSeasoningStep,
      headline: "Đổi nguyên liệu nền cho cả nồi, rồi tách riêng trước khi nêm đậm",
      instructions: `Để không phải nấu 2 món riêng: thay ${coreNames.join(", ")} bằng lựa chọn an toàn cho cả nhà cùng ăn lành mạnh hơn, sau đó múc riêng phần cho ${targetPersonLabel} trước khi thêm ${holdBackNames.join(", ")}.`,
      holdBackIngredients: holdBackNames,
      replaceForWholePot: coreNames,
    };
  }

  return {
    canSplit: false,
    splitBeforeStepNumber: 1,
    headline: "Nên thay nguyên liệu chính ngay từ bước sơ chế",
    instructions: `Nguyên liệu chính (${coreNames.join(", ")}) không phù hợp cho ${targetPersonLabel}. Nên bật nguyên liệu thay thế ở bảng trên để cả nhà dùng chung an toàn ngay từ Bước 1.`,
    holdBackIngredients: [],
    replaceForWholePot: coreNames,
  };
}

/**
 * Main entrypoint: Runs deterministic clinical + medication guardrail evaluation on a decomposed dish.
 * Supports single user OR multi-member family household profiles (attributing each flag to WHO it protects).
 */
export function runMedicalGuardrail(params: {
  decomposition: RawDishDecomposition;
  activeConditions: ConditionId[];
  activeMedications?: MedicationId[];
  activeAllergies: string[];
  activeMembers?: FamilyMemberProfile[];
  sourceMode: "live_ai" | "demo_offline";
  providerLabel: string;
}): DishAnalysisResult {
  const {
    decomposition,
    activeMembers,
    sourceMode,
    providerLabel,
  } = params;

  const activeConditions =
    activeMembers && activeMembers.length > 0
      ? Array.from(new Set(activeMembers.flatMap((m) => m.conditions)))
      : params.activeConditions;

  const activeMedications =
    activeMembers && activeMembers.length > 0
      ? Array.from(new Set(activeMembers.flatMap((m) => m.medications)))
      : (params.activeMedications ?? []);

  const activeAllergies =
    activeMembers && activeMembers.length > 0
      ? Array.from(new Set(activeMembers.flatMap((m) => m.allergies)))
      : params.activeAllergies;

  const audited = decomposition.ingredients.map((ing) => {
    const result = auditSingleIngredient(
      ing,
      activeConditions,
      activeAllergies,
      activeMedications
    );

    if (activeMembers && activeMembers.length > 1) {
      result.flags = result.flags.map((flag) => {
        const who = activeMembers
          .filter((member) => {
            if (flag.flagType === "condition") {
              return member.conditions.includes(flag.conditionId as ConditionId);
            }
            if (flag.flagType === "medication") {
              return member.medications.includes(
                flag.conditionId as MedicationId
              );
            }
            // Allergy match
            const normFlagAllergy = normalizeVietnamese(flag.conditionName);
            return member.allergies.some((al) =>
              normFlagAllergy.includes(normalizeVietnamese(al))
            );
          })
          .map((m) => m.name);

        return who.length > 0 ? { ...flag, affectedMembers: who } : flag;
      });
    }

    return result;
  });

  const severityRank: Record<Severity, number> = {
    blocked: 0,
    caution: 1,
    safe: 2,
  };
  audited.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  const blocked = audited.filter((i) => i.severity === "blocked").length;
  const caution = audited.filter((i) => i.severity === "caution").length;
  const safe = audited.filter((i) => i.severity === "safe").length;
  const hasMedInteraction = audited.some((i) =>
    i.flags.some((f) => f.flagType === "medication")
  );

  const hasAnyProtection =
    activeConditions.length > 0 ||
    activeMedications.length > 0 ||
    activeAllergies.length > 0;

  const itemType = decomposition.itemType ?? "cooked_dish";
  const isBeverageOrPackaged =
    itemType === "beverage_packaged" || itemType === "drink_prepared";
  const actionVerb = isBeverageOrPackaged ? "sử dụng" : "nấu";
  const itemNoun =
    itemType === "beverage_packaged"
      ? "sản phẩm đóng gói này"
      : itemType === "drink_prepared"
        ? "đồ uống này"
        : "món này";

  let verdict: DishVerdict = "safe";
  let verdictHeadline = `Phù hợp để ${actionVerb} theo hồ sơ hiện tại`;
  let verdictSummary = !hasAnyProtection
    ? "Chưa chọn bệnh nền, thuốc kê đơn hoặc dị ứng. Bật các mục ở thanh trên để áp dụng bộ lọc."
    : "Không phát hiện thành phần chống chỉ định hay tương tác thuốc với hồ sơ đã chọn.";

  if (blocked >= 2 || (blocked >= 1 && (caution >= 2 || hasMedInteraction))) {
    verdict = "high_risk";
    verdictHeadline = hasMedInteraction
      ? `Phát hiện tương tác thuốc / chống chỉ định — Đã chặn ${blocked} thành phần`
      : `Rủi ro cao — Đã chặn ${blocked} thành phần`;
    verdictSummary =
      itemType === "beverage_packaged"
        ? `Thành phần chứa ${blocked} mục chống chỉ định và ${caution} mục cần lưu ý với hồ sơ của bạn. Không nên sử dụng trực tiếp sản phẩm đóng gói này.`
        : `Công thức gốc chứa ${blocked} nguyên liệu cần bỏ và ${caution} nguyên liệu cần giảm lượng. Toàn bộ mục chặn đã bị loại khỏi danh sách đi chợ.`;
  } else if (blocked >= 1) {
    verdict = "needs_modification";
    verdictHeadline =
      itemType === "beverage_packaged"
        ? `Không khuyến khích dùng — Chứa ${blocked} thành phần bị chặn`
        : `Cần bỏ hoặc thay thế ${blocked} nguyên liệu`;
    verdictSummary =
      itemType === "beverage_packaged"
        ? `Sản phẩm đóng gói chứa ${blocked} thành phần không phù hợp với bệnh nền hiện tại; hãy chọn phiên bản không đường/ít natri hoặc đồ uống thay thế an toàn hơn.`
        : `Bạn vẫn có thể ${actionVerb} ${itemNoun} bằng cách loại bỏ hoặc bật nguyên liệu thay thế cho ${blocked} mục bị chặn bên dưới.`;
  } else if (caution >= 1) {
    verdict = "needs_modification";
    verdictHeadline = `Có thể ${actionVerb} — Lưu ý giảm lượng ${caution} thành phần`;
    verdictSummary = `Không có thành phần chống chỉ định tuyệt đối; cần kiểm soát khẩu phần ở ${caution} mục đánh dấu vàng.`;
  }

  const adaptedSteps = buildAdaptedSteps(decomposition, audited);
  const memberNames =
    activeMembers && activeMembers.length > 1
      ? activeMembers.map((m) => m.name)
      : [];
  const familySplitGuide =
    itemType === "beverage_packaged" || adaptedSteps.length === 0
      ? null
      : buildFamilySplitGuide(adaptedSteps, audited, memberNames);

  const citationMap = new Map<string, MedicalCitation>();
  for (const ing of audited) {
    for (const flag of ing.flags) {
      citationMap.set(flag.citation.id, flag.citation);
    }
  }
  for (const condId of activeConditions) {
    for (const cid of CONDITIONS_MAP[condId].citationIds) {
      if (CITATIONS[cid]) citationMap.set(cid, CITATIONS[cid]);
    }
  }
  for (const medId of activeMedications) {
    for (const cid of MEDICATIONS_MAP[medId].citationIds) {
      if (CITATIONS[cid]) citationMap.set(cid, CITATIONS[cid]);
    }
  }

  return {
    dishName: decomposition.dishName,
    itemType,
    servings: decomposition.servings,
    prepTimeMinutes: decomposition.prepTimeMinutes,
    cookTimeMinutes: decomposition.cookTimeMinutes,
    summary: decomposition.summary,
    sourceMode,
    providerLabel,
    activeConditions,
    activeMedications,
    activeAllergies,
    verdict,
    verdictHeadline,
    verdictSummary,
    counts: {
      blocked,
      caution,
      safe,
      total: audited.length,
    },
    ingredients: audited,
    steps: adaptedSteps,
    familySplitGuide,
    citationsUsed: Array.from(citationMap.values()),
    disclaimer: MEDICAL_DISCLAIMER,
  };
}
