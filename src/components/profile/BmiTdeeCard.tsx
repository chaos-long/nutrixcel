"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { useLocale } from "@/lib/i18n/locale";
import { MEDICAL_TEXT } from "@/lib/i18n/medical-text";
import { translateDomainText } from "@/lib/i18n/text";
import {
  ACTIVITY_LABELS,
  calculateBmiAndTdee,
  hasAdultMeasurements,
  type ActivityLevel,
  type Gender,
} from "@/lib/health/bmi-tdee";
import { cn } from "@/lib/utils";

export function BmiTdeeCard() {
  const { locale, t } = useLocale();
  const { profile, updateBiometrics, setFullName } = useHealthProfile();
  const { biometrics } = profile;
  const td = (text: string) =>
    locale === "en" ? (MEDICAL_TEXT[text] ?? translateDomainText(text, locale)) : text;

  const valid = hasAdultMeasurements(biometrics);

  const metrics = React.useMemo(
    () => (valid ? calculateBmiAndTdee(biometrics) : null),
    [biometrics, valid]
  );

  const bmiProgress = metrics
    ? Math.min(100, Math.max(5, ((metrics.bmi - 14) / (34 - 14)) * 100))
    : 50;

  return (
    <Card className="h-fit rounded-lg border-[var(--border)] bg-[var(--surface)] shadow-none lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-[var(--foreground)]">
          {t("BMI và năng lượng của bạn", "Your BMI & daily energy")}
        </CardTitle>
        <CardDescription className="text-[var(--muted-foreground)]">
          {t(
            "Ước tính dành cho người từ 20 tuổi. Các số đo này chỉ áp dụng cho bản thân.",
            "Estimates for adults aged 20+. These measurements apply to your personal profile only."
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="text-xs font-medium text-[var(--foreground)]">
            {t("Họ tên (tùy chọn)", "Full name (optional)")}
          </label>
          <Input
            id="fullName" maxLength={120} autoComplete="off"
            value={profile.fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t("Nhập tên...", "Enter name...")}
            className="rounded-md"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--foreground)]">
            {t("Giới tính", "Sex")}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "male", label: t("Nam", "Male") },
                { id: "female", label: t("Nữ", "Female") },
              ] as Array<{ id: Gender; label: string }>
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={biometrics.gender === g.id}
                onClick={() => updateBiometrics({ gender: g.id })}
                className={cn(
                  "rounded-md border py-2 text-sm font-medium transition-colors cursor-pointer",
                  biometrics.gender === g.id
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <label htmlFor="age" className="text-xs font-medium text-[var(--foreground)]">{t("Tuổi", "Age")}</label>
            <Input
              type="number"
              min={20}
              max={110}
              id="age" value={biometrics.age || ""}
              onChange={(e) =>
                updateBiometrics({ age: Number(e.target.value) || 0 })
              }
              className="rounded-md"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="weightKg" className="text-xs font-medium text-[var(--foreground)]">
              {t("Cân (kg)", "Weight (kg)")}
            </label>
            <Input
              type="number"
              min={20}
              max={250}
              id="weightKg" step="0.1" value={biometrics.weightKg || ""}
              onChange={(e) =>
                updateBiometrics({ weightKg: Number(e.target.value) || 0 })
              }
              className="rounded-md"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="heightCm" className="text-xs font-medium text-[var(--foreground)]">
              {t("Cao (cm)", "Height (cm)")}
            </label>
            <Input
              type="number"
              min={100}
              max={230}
              id="heightCm" step="0.1" value={biometrics.heightCm || ""}
              onChange={(e) =>
                updateBiometrics({ heightCm: Number(e.target.value) || 0 })
              }
              className="rounded-md"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--foreground)]">
            {t("Mức độ vận động", "Activity level")}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={biometrics.activityLevel === level}
                onClick={() => updateBiometrics({ activityLevel: level })}
                className={cn(
                  "rounded-md border p-2.5 text-left transition-colors cursor-pointer",
                  biometrics.activityLevel === level
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                )}
              >
                <div className="text-xs font-semibold">
                  {td(ACTIVITY_LABELS[level].label)}
                </div>
                <div
                  className={cn(
                    "mt-1 text-xs leading-relaxed",
                    biometrics.activityLevel === level
                      ? "text-[var(--surface)]/80"
                      : "text-[var(--muted-foreground)]"
                  )}
                >
                  {td(ACTIVITY_LABELS[level].description)}
                </div>
              </button>
            ))}
          </div>
        </div>

        <Separator />

        {metrics ? (
          <div className="space-y-3 tabular-nums">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs text-[var(--muted-foreground)]">{t("BMI hiện tại", "Current BMI")}</p>
                <p className="text-3xl font-bold text-[var(--foreground)]">
                  {metrics.bmi.toFixed(1)}
                </p>
              </div>
              <Badge variant={metrics.asianCategory.tone}>
                {td(metrics.asianCategory.label)}
              </Badge>
            </div>

            <div className="space-y-1">
              <Progress value={bmiProgress} />
              <div className="flex justify-between text-[11px] text-[var(--muted-foreground)]">
                <span>&lt;18.5</span>
                <span>18.5–22.9</span>
                <span>23–24.9</span>
                <span>≥25</span>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="rounded-md border border-[var(--border)] bg-[var(--muted)] p-3">
                <dt className="text-[var(--muted-foreground)]">{t("TDEE ước tính", "Estimated TDEE")}</dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--foreground)]">
                  {metrics.tdee} kcal
                </dd>
                <dd className="text-[11px] text-[var(--muted-foreground)]">
                  BMR {metrics.bmr} kcal
                </dd>
              </div>

              <div className="rounded-md border border-[var(--border)] bg-[var(--accent)] p-3">
                <dt className="text-[var(--primary)]">{t("Khoảng tham khảo", "Reference range")}</dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--foreground)]">
                  {metrics.idealWeightRangeKg.min}–{metrics.idealWeightRangeKg.max} kg
                </dd>
                <dd className="text-[11px] text-[var(--muted-foreground)]">
                  {t("Theo BMI 18,5–22,9", "For BMI 18.5–22.9")}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              {t(
                "BMI chỉ là một chỉ số sàng lọc. Năng lượng ước tính theo công thức Mifflin–St Jeor và mức vận động. Hãy trao đổi với chuyên gia trước khi điều chỉnh khẩu phần.",
                "BMI is only a screening measure. Energy is estimated via the Mifflin–St Jeor equation and activity level. Consult a professional before changing your diet."
              )}
            </p>
          </div>
        ) : (
          <p className="text-xs text-[var(--caution)]">
            {t(
              "Nhập tuổi (20–110), cân nặng (20–250 kg) và chiều cao (100–230 cm) hợp lệ.",
              "Enter valid age (20–110), weight (20–250 kg), and height (100–230 cm)."
            )}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
