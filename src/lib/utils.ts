import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalizes Vietnamese text for reliable accent-insensitive matching:
 * strips diacritics, converts đ/Đ -> d, lowercases, and collapses whitespace.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Scales a numeric or fractional quantity nicely for display.
 */
export function formatScaledQuantity(
  baseAmount: number | null,
  scaleFactor: number
): string {
  if (baseAmount === null || Number.isNaN(baseAmount) || baseAmount <= 0) {
    return "";
  }
  const scaled = baseAmount * scaleFactor;
  if (scaled >= 100) {
    return String(Math.round(scaled / 5) * 5);
  }
  if (scaled >= 10) {
    return String(Math.round(scaled));
  }
  const rounded = Math.round(scaled * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
