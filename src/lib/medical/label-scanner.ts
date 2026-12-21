import { normalizeVietnamese } from "@/lib/utils";
import { ADDITIVE_RULES } from "./additives";
import { CITATIONS, CONDITIONS_MAP, MEDICAL_DISCLAIMER } from "./conditions";
import { hasActiveHealthCriteria } from "./criteria";
import { auditSingleIngredient, matchesBoundaryKeyword } from "./guardrail-engine";
import { MEDICATIONS_MAP } from "./medications";
import type {
  ConditionId,
  MedicalCitation,
  MedicationId,
  RawIngredient,
} from "./types";

export interface LabelNutritionPer100g {
  caloriesKcal?: number;
  sodiumMg?: number;
  sugarG?: number;
  saturatedFatG?: number;
}

export interface LabelFinding {
  id: string;
  token: string;
  codeLabel: string;
  severity: "blocked" | "caution";
  sourceType: "additive" | "condition" | "medication" | "allergy";
  affectedLabel: string;
  title: string;
  mechanism: string;
  advice: string;
  citation: MedicalCitation;
}

export interface TrafficLightMetric {
  label: string;
  valueText: string;
  level: "high" | "medium" | "low";
  note: string;
}

export interface LabelAuditResult {
  productName: string;
  parsedTokens: string[];
  verdict: "avoid" | "caution" | "safe" | "insufficient_data";
  verdictHeadline: string;
  verdictSummary: string;
  findings: LabelFinding[];
  trafficLights: TrafficLightMetric[];
  disclaimer: string;
}

// Retain the printed wording for display and screen only the affirmative
// portion of an ingredient ("sữa không đường" -> "sữa").
function splitLabelTokens(rawText: string) {
  const mentions: { token: string; ingredient: string }[] = [];
  const fragments = rawText.normalize("NFC")
    .replace(/[.!?]\s+/gu, ",")
    .replace(/\s+(?:nhưng|nhung|tuy nhiên|tuy nhien|but)(?:\s+(?:có|co)(?!\s+(?:thể|the)))?\s+/giu, ",")
    .replace(/\s+(?:và|va)\s+(?=(?:có|co|chứa|chua)\s)/giu, ",")
    // An absence claim can name several additives inside parentheses.
    .replace(/(?:^|[:,;\n•·|+])\s*(?:không|khong|without|no)\s+[^,;\n()[\]]*[(\[][^)\]]*[)\]]/giu, claim => {
      const [prefix, detail] = claim.split(/[(\[]/);
      if (/\b(?:chua|contains?|thanh phan)\b/.test(normalizeVietnamese(detail))) return claim;
      if (/\bkhong (?:loai tru|dam bao|chac|chi)\b/.test(normalizeVietnamese(prefix))) return claim;
      return prefix;
    })
    // Keep the parenthesised suffix of codes such as INS 451(i).
    .split(/[,;\n•·|+\[\]]|\.\s+|\((?![ivx]{1,5}\))|(?<!\([ivx]{1,5})\)/iu);

  // Split affirmative lists at written conjunctions or spaced slashes. Keep
  // qualifiers with their whole clause so an excluded or possible ingredient
  // cannot become an unqualified, independent mention.
  const lists = fragments.flatMap(fragment => {
    const norm = normalizeVietnamese(fragment);
    if (/\b(?:khong|without|no|free|co the chua|may contain)\b/.test(norm)) return [fragment];
    const parts = fragment.split(/\s+(?:và|va|\/)\s+/iu);
    // Keep abbreviations, quantities and incomplete phrases together.
    return parts.every(part => /[a-z]{2}/.test(normalizeVietnamese(part)))
      ? parts
      : [fragment];
  });

  for (const fragment of lists) {
    const token = fragment.trim()
      .replace(/^(?:thành phần(?: chính)?|thanh phan(?: chinh)?|nguyên liệu|nguyen lieu|ingredients?)\s*[:\-]?\s*/iu, "")
      .replace(/^(?:và|va)\s+/iu, "")
      .replace(/[.!?:]+$/u, "").trim();
    const norm = normalizeVietnamese(token);
    if (/^(?:(?:thong tin )?(?:nguyen lieu|thanh phan) )?(?:chua (?:xac dinh|cap nhat)|dang (?:bo sung|cap nhat))(?: (?:thanh phan|nguyen lieu))?$/.test(norm)) continue;
    if (!norm || /^(?:n\/a|unknown|khong ro|chua co (?:thong tin|du lieu)|khong co thong tin|co the chua|may contain)$/.test(norm)) continue;
    if (/^\d[\d ]*(?:g|kg|mg|ml|l|kcal)?$/.test(norm) && !/^(627|631|635)$/.test(token)) continue;

    const words = token.replace(/\b(?:sugar|salt|fat|milk|dairy|nut|gluten)[ -]free\b/giu, "").trim().split(/\s+/);
    const negation = words.findIndex(word => /^(khong|without|no)$/.test(normalizeVietnamese(word)));
    const ambiguous = /\bkhong (?:loai tru|dam bao|chac|chi)\b/.test(norm);
    const ingredient = negation >= 0 && !ambiguous
      ? words.slice(0, negation).join(" ")
      : words.join(" ");
    if (/^free (?:of|from)\b/.test(norm) || ingredient.length < 2) continue;
    if (!/[a-z]{2}/.test(normalizeVietnamese(ingredient)) &&
        !/^(?:e[ -]?)?\d{3,}[ivx]*\b/i.test(ingredient)) continue;
    mentions.push({ token, ingredient });
  }
  return mentions;
}

/**
 * Deterministically audits a packaged food ingredient label against:
 * 1. Hidden-ingredient & E-number / INS additive ruleset
 * 2. All active chronic conditions, prescription drug interactions, and allergies
 * 3. Per-100g nutrition traffic-light thresholds (UK FSA / WHO)
 */
export function auditPackagedLabel(params: {
  productName: string;
  ingredientsText: string;
  nutritionPer100g?: LabelNutritionPer100g;
  activeConditions: ConditionId[];
  activeMedications: MedicationId[];
  activeAllergies: string[];
}): LabelAuditResult {
  const {
    productName,
    ingredientsText,
    nutritionPer100g,
    activeConditions,
    activeMedications,
    activeAllergies,
  } = params;

  const mentions = splitLabelTokens(ingredientsText);
  const parsedTokens = mentions.map(({ token }) => token);
  const findings: LabelFinding[] = [];
  const seenFindingKeys = new Set<string>();

  for (const { token, ingredient } of mentions) {
    const normToken = normalizeVietnamese(ingredient)
      .replace(/\b(?:e|ins)[ -]*(\d{3})i{0,3}\b/g, "e$1");

    // 1. Check E-number / INS / hidden-sugar / phosphate / purine additive rules
    for (const rule of ADDITIVE_RULES) {
      const relevantConds = rule.targetConditions.filter((c) =>
        activeConditions.includes(c)
      );
      const relevantMeds = (rule.targetMedications ?? []).filter((m) =>
        activeMedications.includes(m)
      );

      if (relevantConds.length === 0 && relevantMeds.length === 0) continue;

      const matched = rule.patterns.some((pat) =>
        matchesBoundaryKeyword(normToken, pat)
      );
      if (!matched) continue;

      const dedupKey = `${rule.id}-${normToken}`;
      if (seenFindingKeys.has(dedupKey)) continue;
      seenFindingKeys.add(dedupKey);

      const affectedParts = [
        ...relevantConds.map((c) => CONDITIONS_MAP[c].shortName),
        ...relevantMeds.map((m) => `Thuốc ${MEDICATIONS_MAP[m].shortName}`),
      ];

      findings.push({
        id: dedupKey,
        token,
        codeLabel: rule.codeLabel,
        severity: rule.severity,
        sourceType: "additive",
        affectedLabel: affectedParts.join(" · "),
        title: rule.title,
        mechanism: rule.mechanism,
        advice: rule.advice,
        citation: CITATIONS[rule.citationId] ?? CITATIONS.nin_vn,
      });
    }

    // 2. Also run through main deterministic condition + medication + allergy engine
    const pseudoIng: RawIngredient = {
      id: `lbl-${normToken}`,
      name: ingredient,
      amount: null,
      unit: "",
      displayQuantity: "",
      category: "other",
      role: "Thành phần bao bì",
      purchaseQuery: ingredient,
      riskTags: [],
    };
    const audited = auditSingleIngredient(
      pseudoIng,
      activeConditions,
      activeAllergies,
      activeMedications
    );

    for (const flag of audited.flags) {
      const dedupKey = `${flag.ruleId}-${normToken}`;
      if (seenFindingKeys.has(dedupKey)) continue;
      seenFindingKeys.add(dedupKey);

      findings.push({
        id: dedupKey,
        token,
        codeLabel: flag.conditionName,
        severity: flag.severity,
        sourceType: flag.flagType,
        affectedLabel: flag.conditionName,
        title: flag.title,
        mechanism: flag.mechanism,
        advice: flag.actionableAdvice,
        citation: flag.citation,
      });
    }
  }

  // Sort: blocked first, then medication/additive priority
  findings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "blocked" ? -1 : 1;
    if (a.sourceType === "medication" && b.sourceType !== "medication") return -1;
    if (a.sourceType === "additive" && b.sourceType === "condition") return -1;
    return 0;
  });

  // 3. Per-100g Nutrition Traffic Lights (WHO / UK FSA standard thresholds)
  const trafficLights: TrafficLightMetric[] = [];
  if (nutritionPer100g) {
    if (typeof nutritionPer100g.sodiumMg === "number") {
      const na = nutritionPer100g.sodiumMg;
      trafficLights.push({
        label: "Natri / 100g",
        valueText: `${Math.round(na)} mg`,
        level: na >= 600 ? "high" : na >= 120 ? "medium" : "low",
        note:
          na >= 600
            ? "Natri ở mức cao theo ngưỡng tham khảo (≥ 600 mg/100 g)"
            : na >= 120
              ? "Mức trung bình"
              : "Ít natri",
      });
    }
    if (typeof nutritionPer100g.sugarG === "number") {
      const sug = nutritionPer100g.sugarG;
      trafficLights.push({
        label: "Đường / 100g",
        valueText: `${sug} g`,
        level: sug >= 15 ? "high" : sug >= 5 ? "medium" : "low",
        note:
          sug >= 15
            ? "Đường ở mức cao theo ngưỡng tham khảo (≥ 15 g/100 g)"
            : sug >= 5
              ? "Mức trung bình"
              : "Ít đường",
      });
    }
    if (typeof nutritionPer100g.saturatedFatG === "number") {
      const sf = nutritionPer100g.saturatedFatG;
      trafficLights.push({
        label: "Mỡ bão hòa / 100g",
        valueText: `${sf} g`,
        level: sf >= 5 ? "high" : sf >= 1.5 ? "medium" : "low",
        note:
          sf >= 5
            ? "Chất béo bão hòa ở mức cao theo ngưỡng tham khảo (≥ 5 g/100 g)"
            : sf >= 1.5
              ? "Mức trung bình"
              : "Ít mỡ bão hòa",
      });
    }
  }

  const blockedCount = findings.filter((f) => f.severity === "blocked").length;
  const cautionCount = findings.filter((f) => f.severity === "caution").length;
  const highNutritionFlags = trafficLights.filter(
    (t) => t.level === "high"
  ).length;

  const hasCriteria = hasActiveHealthCriteria({
    conditions: activeConditions,
    medications: activeMedications,
    allergies: activeAllergies,
  });
  let verdict: LabelAuditResult["verdict"] = "safe";
  let verdictHeadline = "Chưa tìm thấy cảnh báo trong phần nhãn đã đọc";
  let verdictSummary =
    "Kết quả chỉ dựa trên thành phần đã nhập và hồ sơ đang chọn. Hãy đối chiếu nhãn gốc, kể cả cảnh báo về dị ứng.";

  if (!hasCriteria || !parsedTokens.length) {
    verdict = "insufficient_data";
    verdictHeadline = "Chưa đủ dữ liệu để đối chiếu";
    verdictSummary = !parsedTokens.length
      ? "Cần danh sách thành phần trên bao bì. Thông tin về các chất không có trong sản phẩm chưa đủ để kiểm tra."
      : "Hãy chọn ít nhất một bệnh nền, thuốc hoặc dị ứng cần kiểm tra.";
  } else if (blockedCount > 0) {
    verdict = "avoid";
    verdictHeadline = `Có ${blockedCount} cảnh báo cần tránh theo hồ sơ đã chọn`;
    verdictSummary = "Kiểm tra các thành phần được đánh dấu trên nhãn gốc. Nếu chưa rõ, hãy trao đổi với chuyên gia y tế trước khi dùng.";
  } else if (cautionCount > 0 || highNutritionFlags > 0) {
    verdict = "caution";
    verdictHeadline = `Có ${cautionCount + highNutritionFlags} điểm cần lưu ý`;
    verdictSummary = "Xem lại thành phần được đánh dấu và các chỉ số dinh dưỡng trên 100 g.";
  }

  return {
    productName: productName.trim() || "Sản phẩm đóng gói",
    parsedTokens,
    verdict,
    verdictHeadline,
    verdictSummary,
    findings,
    trafficLights,
    disclaimer: MEDICAL_DISCLAIMER,
  };
}
