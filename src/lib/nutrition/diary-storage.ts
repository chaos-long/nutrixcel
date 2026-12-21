import type { Locale } from "@/lib/i18n/text";
import type { NutrientTotals } from "./estimator";

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Bữa sáng",
  lunch: "Bữa trưa",
  dinner: "Bữa tối",
  snack: "Bữa phụ",
};

const MEAL_SLOT_LABELS_EN: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export function getMealSlotLabel(slot: MealSlot, locale: Locale): string {
  return locale === "en" ? MEAL_SLOT_LABELS_EN[slot] : MEAL_SLOT_LABELS[slot];
}

export interface MealLogEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD in local time
  mealSlot: MealSlot;
  memberId: string;
  dishName: string;
  servings: number;
  nutrients: NutrientTotals;
  avoidedBlockedNames: string[];
  createdAt: string;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLastNDates(count: number, now: Date = new Date()): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const dt = new Date(now);
    dt.setDate(now.getDate() - i);
    dates.push(getTodayDateKey(dt));
  }
  return dates;
}

export function sumMealNutrients(entries: MealLogEntry[]): NutrientTotals {
  const sum: NutrientTotals = {
    caloriesKcal: 0,
    sodiumMg: 0,
    addedSugarG: 0,
    potassiumMg: 0,
    purineMg: 0,
    saturatedFatG: 0,
  };

  for (const e of entries) {
    sum.caloriesKcal += e.nutrients.caloriesKcal;
    sum.sodiumMg += e.nutrients.sodiumMg;
    sum.addedSugarG += e.nutrients.addedSugarG;
    sum.potassiumMg += e.nutrients.potassiumMg;
    sum.purineMg += e.nutrients.purineMg;
    sum.saturatedFatG += e.nutrients.saturatedFatG;
  }

  return {
    caloriesKcal: Math.round(sum.caloriesKcal),
    sodiumMg: Math.round(sum.sodiumMg),
    addedSugarG: Math.round(sum.addedSugarG * 10) / 10,
    potassiumMg: Math.round(sum.potassiumMg),
    purineMg: Math.round(sum.purineMg),
    saturatedFatG: Math.round(sum.saturatedFatG * 10) / 10,
  };
}

export interface DaySummary {
  dateKey: string;
  shortLabel: string;
  meals: MealLogEntry[];
  totals: NutrientTotals;
  avoidedCount: number;
}

export function summarizeLast7Days(
  allEntries: MealLogEntry[],
  memberId: string,
  now: Date = new Date()
): {
  days: DaySummary[];
  activeDayCount: number;
  averages: NutrientTotals;
  totalAvoidedIngredients: number;
} {
  const dateKeys = getLastNDates(7, now);
  const memberEntries = allEntries.filter((e) => e.memberId === memberId);

  const days: DaySummary[] = dateKeys.map((dk) => {
    const meals = memberEntries.filter((e) => e.dateKey === dk);
    const [, mm, dd] = dk.split("-");
    return {
      dateKey: dk,
      shortLabel: `${dd}/${mm}`,
      meals,
      totals: sumMealNutrients(meals),
      avoidedCount: meals.reduce((acc, m) => acc + m.avoidedBlockedNames.length, 0),
    };
  });

  const activeDays = days.filter((d) => d.meals.length > 0);
  const div = Math.max(1, activeDays.length);
  const totalAll = sumMealNutrients(activeDays.flatMap((d) => d.meals));

  return {
    days,
    activeDayCount: activeDays.length,
    averages: {
      caloriesKcal: Math.round(totalAll.caloriesKcal / div),
      sodiumMg: Math.round(totalAll.sodiumMg / div),
      addedSugarG: Math.round((totalAll.addedSugarG / div) * 10) / 10,
      potassiumMg: Math.round(totalAll.potassiumMg / div),
      purineMg: Math.round(totalAll.purineMg / div),
      saturatedFatG: Math.round((totalAll.saturatedFatG / div) * 10) / 10,
    },
    totalAvoidedIngredients: days.reduce((acc, d) => acc + d.avoidedCount, 0),
  };
}
