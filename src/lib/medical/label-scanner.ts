import { normalizeVietnamese } from "@/lib/utils";
import { ADDITIVE_RULES } from "./additives";
import { CITATIONS, CONDITIONS_MAP, MEDICAL_DISCLAIMER } from "./conditions";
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
  verdict: "avoid" | "caution" | "safe";
  verdictHeadline: string;
  verdictSummary: string;
  findings: LabelFinding[];
  trafficLights: TrafficLightMetric[];
  disclaimer: string;
}

function splitLabelTokens(rawText: string): string[] {
  // Preserve tokens inside parentheses too (e.g. "(INS 451i, E627)" -> "INS 451i", "E627")
  const cleaned = rawText
    .replace(/[()[\]]/g, ",")
    .replace(/[;\n•·]/g, ",");
  return cleaned
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

function isNegatedClaimToken(normToken: string): boolean {
  return (
    /^(khong|khong them|khong chua|khong dung|khong co|no added|no |without |free of )\b/.test(
      normToken
    ) || /\b(sugar free|salt free|fat free|khong duong|khong muoi)\b/.test(normToken)
  );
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

  const parsedTokens = splitLabelTokens(ingredientsText);
  const findings: LabelFinding[] = [];
  const seenFindingKeys = new Set<string>();

  for (const token of parsedTokens) {
    const normToken = normalizeVietnamese(token);
    if (isNegatedClaimToken(normToken)) continue;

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
      name: token,
      amount: null,
      unit: "",
      displayQuantity: "",
      category: "other",
      role: "Thành phần bao bì",
      purchaseQuery: token,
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
      // Skip duplicating sugar/sodium if an additive rule already flagged this exact token for same condition
      const alreadyAddressed = findings.some(
        (f) =>
          f.token === token &&
          f.severity === flag.severity &&
          f.sourceType === "additive"
      );
      if (alreadyAddressed || seenFindingKeys.has(dedupKey)) continue;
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
            ? "Rất mặn (>600mg/100g) — cần tránh với tăng huyết áp & suy thận"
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
            ? "Nhiều đường (>15g/100g) — dễ tăng đường huyết nhanh"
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
            ? "Cao chất béo bão hòa (>5g/100g)"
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

  let verdict: LabelAuditResult["verdict"] = "safe";
  let verdictHeadline = "Không phát hiện phụ gia hay thành phần kỵ bệnh/thuốc";
  let verdictSummary =
    activeConditions.length === 0 &&
    activeMedications.length === 0 &&
    activeAllergies.length === 0
      ? "Chưa bật bệnh nền hoặc thuốc kê đơn. Hãy chọn hồ sơ sức khỏe để quét phụ gia chính xác."
      : "Bảng thành phần sạch với hồ sơ hiện tại. Bạn có thể cân nhắc sử dụng với khẩu phần hợp lý.";

  if (blockedCount > 0) {
    verdict = "avoid";
    verdictHeadline = `Khuyên KHÔNG MUA — Phát hiện ${blockedCount} thành phần / phụ gia bị chặn`;
    verdictSummary = `Bao bì chứa ${blockedCount} thành phần hoặc mã phụ gia (E-number / đường ẩn / kỵ thuốc) chống chỉ định với hồ sơ đang bật.`;
  } else if (cautionCount > 0 || highNutritionFlags > 0) {
    verdict = "caution";
    verdictHeadline = `Cân nhắc kỹ — Có ${cautionCount + highNutritionFlags} điểm cần lưu ý`;
    verdictSummary =
      "Không có thành phần chặn tuyệt đối nhưng chứa phụ gia natri hoặc chỉ số trên 100g ở mức cao.";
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
