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
import {
  ACTIVITY_LABELS,
  calculateBmiAndTdee,
  type ActivityLevel,
  type Gender,
} from "@/lib/health/bmi-tdee";
import { cn } from "@/lib/utils";

export function BmiTdeeCard() {
  const { profile, updateBiometrics, setFullName } = useHealthProfile();
  const { biometrics } = profile;

  const valid =
    biometrics.age >= 5 &&
    biometrics.age <= 110 &&
    biometrics.weightKg >= 20 &&
    biometrics.weightKg <= 250 &&
    biometrics.heightCm >= 100 &&
    biometrics.heightCm <= 230;

  const metrics = React.useMemo(
    () => (valid ? calculateBmiAndTdee(biometrics) : null),
    [biometrics, valid]
  );

  const bmiProgress = metrics
    ? Math.min(100, Math.max(5, ((metrics.bmi - 14) / (34 - 14)) * 100))
    : 50;

  return (
    <Card className="h-fit sticky top-20">
      <CardHeader>
        <CardTitle className="text-lg font-bold">
          Chỉ số BMI &amp; Năng lượng
        </CardTitle>
        <CardDescription>
          Mifflin-St Jeor và phân loại BMI châu Á (IDI &amp; WPRO).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-neutral-700">
            Họ tên (tùy chọn)
          </label>
          <Input
            value={profile.fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập tên..."
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-neutral-700">
            Giới tính
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "male", label: "Nam" },
                { id: "female", label: "Nữ" },
              ] as Array<{ id: Gender; label: string }>
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => updateBiometrics({ gender: g.id })}
                className={cn(
                  "rounded-xl border py-2 text-sm font-medium transition-colors cursor-pointer",
                  biometrics.gender === g.id
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">Tuổi</label>
            <Input
              type="number"
              min={5}
              max={110}
              value={biometrics.age}
              onChange={(e) =>
                updateBiometrics({ age: Number(e.target.value) || 0 })
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">
              Cân (kg)
            </label>
            <Input
              type="number"
              min={20}
              max={250}
              value={biometrics.weightKg}
              onChange={(e) =>
                updateBiometrics({ weightKg: Number(e.target.value) || 0 })
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">
              Cao (cm)
            </label>
            <Input
              type="number"
              min={100}
              max={230}
              value={biometrics.heightCm}
              onChange={(e) =>
                updateBiometrics({ heightCm: Number(e.target.value) || 0 })
              }
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-neutral-700">
            Mức độ vận động
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => updateBiometrics({ activityLevel: level })}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                  biometrics.activityLevel === level
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                )}
              >
                <div className="text-xs font-semibold">
                  {ACTIVITY_LABELS[level].label}
                </div>
                <div
                  className={cn(
                    "text-[10px] line-clamp-1",
                    biometrics.activityLevel === level
                      ? "text-neutral-300"
                      : "text-neutral-500"
                  )}
                >
                  {ACTIVITY_LABELS[level].description}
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
                <p className="text-xs text-neutral-500">BMI hiện tại</p>
                <p className="text-3xl font-bold text-neutral-900">
                  {metrics.bmi.toFixed(1)}
                </p>
              </div>
              <Badge variant={metrics.asianCategory.tone}>
                {metrics.asianCategory.label}
              </Badge>
            </div>

            <div className="space-y-1">
              <Progress value={bmiProgress} />
              <div className="flex justify-between text-[10px] text-neutral-400">
                <span>&lt;18.5</span>
                <span>18.5–22.9</span>
                <span>23–24.9</span>
                <span>≥25</span>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="rounded-xl bg-neutral-50 p-3">
                <dt className="text-neutral-500">Năng lượng tham khảo</dt>
                <dd className="mt-0.5 text-base font-bold text-neutral-900">
                  {metrics.suggestedDailyCalories} kcal
                </dd>
                <dd className="text-[10px] text-neutral-400">
                  BMR {metrics.bmr} · TDEE {metrics.tdee}
                </dd>
              </div>

              <div className="rounded-xl bg-emerald-50/70 p-3">
                <dt className="text-emerald-700">Cân nặng chuẩn</dt>
                <dd className="mt-0.5 text-base font-bold text-emerald-800">
                  {metrics.idealWeightRangeKg.min}–{metrics.idealWeightRangeKg.max} kg
                </dd>
                <dd className="text-[10px] text-emerald-700/80">
                  Chuẩn châu Á
                </dd>
              </div>
            </dl>

            <p className="text-xs text-neutral-600 leading-relaxed">
              {metrics.asianCategory.advice}
            </p>
          </div>
        ) : (
          <p className="text-xs text-amber-700">
            Nhập tuổi (5–110), cân nặng (20–250 kg) và chiều cao (100–230 cm) hợp lệ.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
