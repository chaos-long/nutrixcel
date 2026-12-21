import { getBilingualText, translateDomainText, type Locale } from "./text";

interface UnitTranslation {
  singular: string;
  plural: string;
}

const UNIT_MAP: Record<string, UnitTranslation> = {
  "g": { singular: "g", plural: "g" },
  "gr": { singular: "g", plural: "g" },
  "gram": { singular: "g", plural: "g" },
  "kg": { singular: "kg", plural: "kg" },
  "mg": { singular: "mg", plural: "mg" },
  "ml": { singular: "ml", plural: "ml" },
  "l": { singular: "L", plural: "L" },
  "lít": { singular: "L", plural: "L" },
  "lit": { singular: "L", plural: "L" },
  "thìa canh": { singular: "tbsp", plural: "tbsp" },
  "muỗng canh": { singular: "tbsp", plural: "tbsp" },
  "thìa cà phê": { singular: "tsp", plural: "tsp" },
  "muỗng cà phê": { singular: "tsp", plural: "tsp" },
  "quả": { singular: "pc", plural: "pcs" },
  "trái": { singular: "pc", plural: "pcs" },
  "củ": { singular: "bulb", plural: "bulbs" },
  "tép": { singular: "clove", plural: "cloves" },
  "cây": { singular: "stalk", plural: "stalks" },
  "bó": { singular: "bunch", plural: "bunches" },
  "miếng": { singular: "piece", plural: "pieces" },
  "bìa": { singular: "block", plural: "blocks" },
  "ổ": { singular: "loaf", plural: "loaves" },
  "vắt": { singular: "nest", plural: "nests" },
  "gói": { singular: "pack", plural: "packs" },
  "nhánh": { singular: "sprig", plural: "sprigs" },
  "lá": { singular: "leaf", plural: "leaves" },
  "lát": { singular: "slice", plural: "slices" },
  "khúc": { singular: "chunk", plural: "chunks" },
  "lon": { singular: "can", plural: "cans" },
  "ly": { singular: "cup", plural: "cups" },
  "chén": { singular: "small bowl", plural: "small bowls" },
  "bát": { singular: "bowl", plural: "bowls" },
  "tô": { singular: "large bowl", plural: "large bowls" },
  "đĩa": { singular: "plate", plural: "plates" },
  "phần": { singular: "serving", plural: "servings" },
  "suất": { singular: "serving", plural: "servings" },
  "cốc": { singular: "glass", plural: "glasses" },
  "viên": { singular: "piece", plural: "pieces" },
  "hộp": { singular: "box", plural: "boxes" },
  "túi": { singular: "bag", plural: "bags" },
};

/**
 * Translates a Vietnamese measurement unit while preserving numeric semantics.
 */
export function formatLocalizedUnit(
  unit: string,
  amount: number | null | undefined,
  locale: Locale
): string {
  const clean = unit.trim();
  if (locale === "vi" || !clean) return clean;
  const key = clean.toLowerCase();
  const entry = UNIT_MAP[key];
  if (entry) {
    return amount !== null && amount !== undefined && amount !== 1
      ? entry.plural
      : entry.singular;
  }
  return translateDomainText(clean, locale);
}

const PLAIN_NUMERIC_UNIT_RE = /^(\d+(?:\.\d+)?)\s+(.+)$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesExactNumber(text: string, amount: number): boolean {
  const num = String(amount);
  return new RegExp(`(?<![\\d.])${escapeRegExp(num)}(?![\\d.])`).test(text);
}

function formatPlainNumericUnit(text: string): string | null {
  const match = text.match(PLAIN_NUMERIC_UNIT_RE);
  if (!match) return null;
  const rawNum = match[1];
  const rawUnit = match[2].trim();
  if (!UNIT_MAP[rawUnit.toLowerCase()]) return null;
  const num = Number(rawNum);
  const unit = formatLocalizedUnit(rawUnit, Number.isFinite(num) ? num : null, "en");
  return unit ? `${rawNum} ${unit}` : rawNum;
}

/**
 * Formats an ingredient's display quantity for the active locale without
 * mutating canonical numbers or trusting stale EN strings after scaling.
 */
export function formatIngredientQuantity(
  item: {
    amount: number | null;
    unit: string;
    displayQuantity: string;
    displayQuantityEn?: string;
  },
  locale: Locale
): string {
  if (locale === "vi") return item.displayQuantity;
  if (item.displayQuantityEn && item.displayQuantityEn.trim()) {
    const trimmedEn = item.displayQuantityEn.trim();
    if (
      item.amount === null ||
      matchesExactNumber(trimmedEn, item.amount)
    ) {
      return trimmedEn;
    }
  }
  const plainFromDisplay = formatPlainNumericUnit(item.displayQuantity.trim());
  if (item.amount !== null && Number.isFinite(item.amount)) {
    if (plainFromDisplay) {
      const unit = formatLocalizedUnit(item.unit, item.amount, "en");
      return unit ? `${item.amount} ${unit}` : String(item.amount);
    }
  } else if (plainFromDisplay) {
    return plainFromDisplay;
  }
  const translated = translateDomainText(item.displayQuantity, "en");
  if (translated !== item.displayQuantity) {
    return translated;
  }
  if (item.amount !== null && Number.isFinite(item.amount)) {
    const unit = formatLocalizedUnit(item.unit, item.amount, "en");
    return unit ? `${item.amount} ${unit}` : String(item.amount);
  }
  return translated;
}

/**
 * Returns the localized display name for a recipe/dish without altering canonical dishName.
 */
export function getDishDisplayName(
  dish: { dishName: string; dishNameEn?: string },
  locale: Locale
): string {
  return getBilingualText(dish.dishName, dish.dishNameEn, locale);
}

/**
 * Returns the localized display name for an ingredient without altering canonical name.
 */
export function getIngredientDisplayName(
  item: { name: string; nameEn?: string },
  locale: Locale
): string {
  return getBilingualText(item.name, item.nameEn, locale);
}

/**
 * Returns the localized role label for an ingredient.
 */
export function getIngredientRole(
  item: { role: string; roleEn?: string },
  locale: Locale
): string {
  return getBilingualText(item.role, item.roleEn, locale);
}

/**
 * Returns the localized display name for a safe substitute.
 */
export function getSubstituteDisplayName(
  sub: { name: string; nameEn?: string },
  locale: Locale
): string {
  return getBilingualText(sub.name, sub.nameEn, locale);
}

/**
 * Formats a rule flag context line (condition name + user-entered member names unchanged).
 */
export function formatFlagContext(
  conditionName: string,
  affectedMembers: string[] | undefined,
  locale: Locale
): string {
  const label = translateDomainText(conditionName, locale);
  if (affectedMembers?.length) {
    return `${label} · ${affectedMembers.join(" & ")}`;
  }
  return label;
}

/**
 * Formats a dynamic quantity string in a shopping item row (handles merged "a + b").
 */
export function formatShoppingQuantity(
  quantityText: string,
  locale: Locale
): string {
  if (locale === "vi" || !quantityText) return quantityText;
  return quantityText
    .split(" + ")
    .map((part) => {
      const trimmed = part.trim();
      const plain = formatPlainNumericUnit(trimmed);
      if (plain) return plain;
      const translated = translateDomainText(trimmed, "en");
      if (translated !== trimmed) return translated;
      const m = trimmed.match(PLAIN_NUMERIC_UNIT_RE);
      if (m) {
        const num = Number(m[1]);
        const unit = formatLocalizedUnit(m[2], Number.isFinite(num) ? num : null, "en");
        return `${m[1]} ${unit}`;
      }
      return translated;
    })
    .join(" + ");
}

const DEFAULT_MEMBER_NAMES_EN: Record<string, string> = {
  "Bản thân": "Self",
  "Hồ sơ mẫu": "Sample profile",
};

/**
 * Localizes only the built-in default member labels ("Bản thân", "Hồ sơ mẫu")
 * while preserving user-entered member names unchanged.
 */
export function formatMemberDisplayName(
  member: { id: string; name: string },
  locale: Locale
): string {
  if (locale === "vi" || member.id !== "self") return member.name;
  return DEFAULT_MEMBER_NAMES_EN[member.name] ?? member.name;
}

/**
 * Translates Vietnamese access-date prefixes in citation year strings
 * (e.g. "truy cập 20/12/2026" -> "accessed 20/12/2026") while leaving years intact.
 */
export function formatCitationYear(year: string, locale: Locale): string {
  if (locale === "vi" || !year) return year;
  return year.replace(/^truy cập\s+/i, "accessed ");
}
