export type Gender = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "heavy";

export interface BiometricsInput {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: Gender;
  activityLevel: ActivityLevel;
}

export interface BmiTdeeResult {
  bmi: number;
  asianCategory: {
    label: string;
    tone: "caution" | "safe" | "blocked";
    rangeText: string;
    advice: string;
  };
  bmr: number;
  tdee: number;
  suggestedDailyCalories: number;
  idealWeightRangeKg: { min: number; max: number };
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  heavy: 1.725,
};

export const ACTIVITY_LABELS: Record<
  ActivityLevel,
  { label: string; description: string }
> = {
  sedentary: {
    label: "Ít vận động",
    description: "Ngồi văn phòng, ít đi lại hoặc đang nghỉ dưỡng",
  },
  light: {
    label: "Lao động nhẹ",
    description: "Đi bộ nhẹ nhàng, tập thể dục 1–3 buổi/tuần",
  },
  moderate: {
    label: "Lao động vừa",
    description: "Di chuyển nhiều, tập thể thao 3–5 buổi/tuần",
  },
  heavy: {
    label: "Lao động nặng",
    description: "Công việc thể lực cao hoặc tập cường độ nặng",
  },
};

/**
 * Calculates Asian-standard BMI (IDI & WPRO / Bộ Y tế VN),
 * Mifflin-St Jeor BMR, and TDEE.
 */
export function calculateBmiAndTdee(input: BiometricsInput): BmiTdeeResult {
  const { age, weightKg, heightCm, gender, activityLevel } = input;
  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  // Mifflin-St Jeor equation (clinical standard)
  const rawBmr =
    gender === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  const bmr = Math.max(800, Math.round(rawBmr));
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);

  let asianCategory: BmiTdeeResult["asianCategory"];
  let calorieDelta = 0;

  if (bmi < 18.5) {
    asianCategory = {
      label: "Thiếu cân",
      tone: "caution",
      rangeText: "< 18.5",
      advice:
        "Cần bổ sung năng lượng lành mạnh từ đạm nạc và tinh bột tốt, tránh tăng cân bằng đường/mỡ bão hòa.",
    };
    calorieDelta = 250;
  } else if (bmi < 23.0) {
    asianCategory = {
      label: "Bình thường (Chuẩn châu Á)",
      tone: "safe",
      rangeText: "18.5 – 22.9",
      advice:
        "Cân nặng ở ngưỡng lý tưởng theo chuẩn châu Á (IDI & WPRO). Duy trì mức năng lượng ổn định và tránh các nguyên liệu kiêng kỵ theo bệnh nền.",
    };
    calorieDelta = 0;
  } else if (bmi < 25.0) {
    asianCategory = {
      label: "Tiền béo phì / Thừa cân",
      tone: "caution",
      rangeText: "23.0 – 24.9",
      advice:
        "Nên giảm nhẹ năng lượng (~250 kcal/ngày), ưu tiên hấp/luộc/áp chảo ít dầu và tăng rau xanh.",
    };
    calorieDelta = -250;
  } else if (bmi < 30.0) {
    asianCategory = {
      label: "Béo phì độ I",
      tone: "blocked",
      rangeText: "25.0 – 29.9",
      advice:
        "Nguy cơ tim mạch & chuyển hóa tăng cao. Nên giảm 300–400 kcal/ngày dưới sự theo dõi của bác sĩ/chuyên gia dinh dưỡng.",
    };
    calorieDelta = -350;
  } else {
    asianCategory = {
      label: "Béo phì độ II",
      tone: "blocked",
      rangeText: "≥ 30.0",
      advice:
        "Cần kiểm soát cân nặng chặt chẽ cùng bác sĩ điều trị; hạn chế tối đa đường tinh luyện, tinh bột trắng và chất béo bão hòa.",
    };
    calorieDelta = -450;
  }

  const minSafeCalories = gender === "male" ? 1500 : 1200;
  const suggestedDailyCalories = Math.max(
    minSafeCalories,
    Math.round((tdee + calorieDelta) / 10) * 10
  );

  const idealWeightRangeKg = {
    min: Math.round(18.5 * heightM * heightM * 10) / 10,
    max: Math.round(22.9 * heightM * heightM * 10) / 10,
  };

  return {
    bmi,
    asianCategory,
    bmr,
    tdee,
    suggestedDailyCalories,
    idealWeightRangeKg,
  };
}


export function hasAdultMeasurements({ age, weightKg, heightCm }: BiometricsInput): boolean {
  return Number.isInteger(age) && age >= 20 && age <= 110 &&
    weightKg >= 20 && weightKg <= 250 && heightCm >= 100 && heightCm <= 230;
}
