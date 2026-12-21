import { describe, expect, it } from "vitest";
import { calculateBmiAndTdee, hasAdultMeasurements } from "@/lib/health/bmi-tdee";

describe("BMI & TDEE Calculator (Asian IDI & WPRO standard)", () => {
  it("computes male normal Asian BMI correctly (fixing v1 gender bug)", () => {
    const male = calculateBmiAndTdee({
      age: 30,
      weightKg: 62,
      heightCm: 170,
      gender: "male",
      activityLevel: "light",
    });

    expect(male.bmi).toBe(21.5);
    expect(male.asianCategory.tone).toBe("safe");
    // Mifflin-St Jeor male: 10*62 + 6.25*170 - 5*30 + 5 = 1537.5 -> 1538
    expect(male.bmr).toBe(1538);
    expect(male.tdee).toBe(Math.round(1538 * 1.375));
  });

  it("differentiates female BMR from male BMR accurately", () => {
    const female = calculateBmiAndTdee({
      age: 30,
      weightKg: 62,
      heightCm: 170,
      gender: "female",
      activityLevel: "light",
    });
    const male = calculateBmiAndTdee({
      age: 30,
      weightKg: 62,
      heightCm: 170,
      gender: "male",
      activityLevel: "light",
    });

    expect(male.bmr - female.bmr).toBe(166);
  });

  it("classifies Asian overweight (>= 23) and obese (>= 25) thresholds properly", () => {
    const overweight = calculateBmiAndTdee({
      age: 45,
      weightKg: 68,
      heightCm: 168,
      gender: "male",
      activityLevel: "sedentary",
    });
    expect(overweight.bmi).toBe(24.1);
    expect(overweight.asianCategory.tone).toBe("caution");

    const obese = calculateBmiAndTdee({
      age: 45,
      weightKg: 80,
      heightCm: 168,
      gender: "male",
      activityLevel: "sedentary",
    });
    expect(obese.bmi).toBe(28.3);
    expect(obese.asianCategory.tone).toBe("blocked");
  });
});

it("does not apply adult measurements to missing, underage, fractional-age or invalid inputs", () => {
  const base = { age: 30, heightCm: 160, weightKg: 60, gender: "female", activityLevel: "light" } as const;
  expect(hasAdultMeasurements(base)).toBe(true);
  for (const change of [{ age: 0 }, { age: 19 }, { age: 30.5 }, { weightKg: 0 }, { heightCm: 600 }]) {
    expect(hasAdultMeasurements({ ...base, ...change })).toBe(false);
  }
});
