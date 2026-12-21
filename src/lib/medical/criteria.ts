import { normalizeVietnamese } from "@/lib/utils";

/**
 * Checks whether an allergy entry contains at least one meaningful fragment
 * (at least two normalized Latin letters after splitting on `/`, `,`, `(`, `)`).
 * Shared across allergy input validation, legacy/saved records, scanner state,
 * and guardrail evaluation so UI and engines never contradict each other.
 */
export function isMeaningfulAllergy(allergy: string): boolean {
  return allergy
    .split(/[/,()]+/)
    .some((part) => /[a-z]{2}/.test(normalizeVietnamese(part)));
}

/**
 * Returns true when at least one active condition, medication, or meaningful
 * allergy criterion is present.
 */
export function hasActiveHealthCriteria(criteria: {
  conditions: readonly string[];
  medications: readonly string[];
  allergies: readonly string[];
}): boolean {
  return (
    criteria.conditions.length > 0 ||
    criteria.medications.length > 0 ||
    criteria.allergies.some(isMeaningfulAllergy)
  );
}
