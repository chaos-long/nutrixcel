import { RawDishDecompositionSchema } from "@/lib/ai/schemas";
import { auditSingleIngredient } from "@/lib/medical/guardrail-engine";
import { auditPackagedLabel } from "@/lib/medical/label-scanner";
import type { ConditionId, MedicationId, RawIngredient } from "@/lib/medical/types";
import { challengeLabels, challengeRules, labelCases, mockCases, ruleCases } from "./cases";

function profile(criterion: (typeof labelCases)[number][1]) {
  return {
    activeConditions: criterion && !criterion.includes(":") ? [criterion as ConditionId] : [],
    activeMedications: criterion?.startsWith("med:") ? [criterion.slice(4) as MedicationId] : [],
    activeAllergies: criterion?.startsWith("allergy:") ? [criterion.slice(8)] : [],
  };
}

function ingredient(name: string): RawIngredient {
  return {
    id: name, name, amount: null, unit: "", displayQuantity: "", category: "other",
    role: "", purchaseQuery: name, riskTags: [],
  };
}

function score() {
  let tp = 0, fp = 0, fn = 0, abstentions = 0, exact = 0;
  const errors: string[] = [];
  return {
    add(id: string, expected: string[], actual: string[], abstained: boolean, correct: boolean) {
      const remaining = [...expected];
      for (const value of actual) {
        const i = remaining.indexOf(value);
        if (i < 0) fp++;
        else {
          tp++;
          remaining.splice(i, 1);
        }
      }
      fn += remaining.length;
      if (abstained) abstentions++;
      if (correct) exact++;
      else errors.push(id);
    },
    result() {
      const ratio = (n: number, d: number) => d ? +(n / d).toFixed(4) : null;
      return {
        cases: exact + errors.length, tp, fp, fn, precision: ratio(tp, tp + fp),
        recall: ratio(tp, tp + fn), f1: ratio(2 * tp, 2 * tp + fp + fn),
        missRate: ratio(fn, tp + fn), abstentions, exact, errors,
      };
    },
  };
}

function sameSpans(expected: string[], actual: string[]) {
  return JSON.stringify([...expected].sort()) === JSON.stringify([...actual].sort());
}

function screen(ingredients: typeof ruleCases, texts: typeof labelCases) {
  const rules = score(), parsing = score(), labels = score();
  const expectedAbstentions = { required: 0, correct: 0, unexpected: 0 };
  for (const [name, criterion, expected] of ingredients) {
    const p = profile(criterion);
    const result = auditSingleIngredient(ingredient(name), p.activeConditions, p.activeAllergies, p.activeMedications);
    const alert = (severity: string) => severity === "safe" ? [] : ["alert"];
    rules.add(name, alert(expected), alert(result.severity), false, result.severity === expected);
  }

  for (const [text, criterion, expected, mentions] of texts) {
    const { parsedTokens, verdict } = auditPackagedLabel({
      productName: "", ingredientsText: text, ...profile(criterion),
    });
    parsing.add(text, mentions, parsedTokens, !parsedTokens.length, sameSpans(mentions, parsedTokens));
    const abstained = verdict === "insufficient_data";
    if (expected === "insufficient_data") {
      expectedAbstentions.required++;
      if (abstained) expectedAbstentions.correct++;
    } else if (abstained) {
      expectedAbstentions.unexpected++;
    }
    const alert = (v: string) => v === "avoid" || v === "caution" ? ["alert"] : [];
    labels.add(text, alert(expected), alert(verdict), abstained, verdict === expected);
  }

  return { rules: rules.result(), parsing: parsing.result(), labels: labels.result(), expectedAbstentions };
}

export function measure() {
  const mock = score();
  for (const [dishName, expected, returned] of mockCases) {
    const response = RawDishDecompositionSchema.safeParse({
      dishName, itemType: "cooked_dish", servings: 2, ingredients: returned.map(ingredient), steps: [],
    });
    const parsed = response.success ? response.data.ingredients.map(i => i.name) : [];
    mock.add(dishName, expected, parsed, !response.success, sameSpans(expected, parsed));
  }
  return {
    all: screen([...ruleCases, ...challengeRules], [...labelCases, ...challengeLabels]),
    initial: screen(ruleCases, labelCases),
    followUp: screen(challengeRules, challengeLabels),
    scriptedResponses: mock.result(),
  };
}

export function measureAllergyLabels(inputs: { text: string; allergy: string; expected: string }[]) {
  const metrics = score();
  let correctAbstentions = 0;
  const seen = new Set<string>();
  const known = new Set([...labelCases, ...challengeLabels].map(([text]) => text.trim().toLowerCase()));
  const overlaps: number[] = [];
  for (const [index, { text, allergy, expected }] of inputs.entries()) {
    if (!["alert", "clear", "insufficient_data"].includes(expected) || !allergy.trim()) throw new Error("Invalid target");
    const id = JSON.stringify([text, allergy]);
    if (seen.has(id)) throw new Error("Duplicate allergy label");
    seen.add(id);
    if (known.has(text.trim().toLowerCase())) overlaps.push(index + 1);
    const result = auditPackagedLabel({
      productName: "", ingredientsText: text, activeAllergies: [allergy],
      activeMedications: [], activeConditions: [],
    });
    const actual = result.verdict === "insufficient_data" ? "insufficient_data"
      : result.findings.some(f => f.sourceType === "allergy") ? "alert" : "clear";
    if (actual === expected && actual === "insufficient_data") correctAbstentions++;
    metrics.add(String(index + 1), expected === "alert" ? ["alert"] : [],
      actual === "alert" ? ["alert"] : [], actual === "insufficient_data", actual === expected);
  }
  return { ...metrics.result(), correctAbstentions, overlaps };
}
