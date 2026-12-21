"use client";

import * as React from "react";
import { Check, Plus, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  FAMILY_MEMBER_PRESETS,
  useHealthProfile,
} from "@/hooks/use-health-profile";
import { useLocale } from "@/lib/i18n/locale";
import { MEDICAL_TEXT } from "@/lib/i18n/medical-text";
import { translateDomainText } from "@/lib/i18n/text";
import { COMMON_ALLERGIES, CONDITIONS_LIST } from "@/lib/medical/conditions";
import { isMeaningfulAllergy } from "@/lib/medical/criteria";
import { MEDICATIONS_LIST } from "@/lib/medical/medications";
import { cn } from "@/lib/utils";

const DEFAULT_SELF_MEMBER_EN: Record<string, string> = {
  "Bản thân": "Self",
  "Hồ sơ mẫu": "Sample profile",
};

const PRESET_MEMBER_EN: Record<string, string> = {
  "Bố": "Dad",
  "Mẹ": "Mom",
  "Ông / Bà (Thận)": "Grandparent (CKD)",
};

export function ConditionSelector() {
  const { locale, t } = useLocale();
  const {
    profile,
    editingMember,
    isSample,
    rememberOnDevice,
    toggleCondition,
    toggleMedication,
    addAllergy,
    removeAllergy,
    toggleActiveMember,
    setEditingMemberId,
    addFamilyMember,
    removeFamilyMember,
  } = useHealthProfile();
  const [customAllergy, setCustomAllergy] = React.useState("");
  const [allergyError, setAllergyError] = React.useState("");
  const [newMemberName, setNewMemberName] = React.useState("");

  const td = React.useCallback(
    (text: string) =>
      locale === "en" ? (MEDICAL_TEXT[text] ?? translateDomainText(text, locale)) : text,
    [locale]
  );

  const displayMemberName = React.useCallback(
    (member: { id: string; name: string }) => {
      if (locale !== "en") return member.name;
      if (member.id === "self" && member.name in DEFAULT_SELF_MEMBER_EN) {
        return DEFAULT_SELF_MEMBER_EN[member.name];
      }
      return PRESET_MEMBER_EN[member.name] ?? member.name;
    },
    [locale]
  );

  const displayPresetName = React.useCallback(
    (name: string) => (locale === "en" ? (PRESET_MEMBER_EN[name] ?? name) : name),
    [locale]
  );

  const displayAllergy = React.useCallback(
    (item: string) => (locale === "en" ? (MEDICAL_TEXT[item] ?? item) : item),
    [locale]
  );

  const handleAddCustomAllergy = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customAllergy.trim();
    if (!clean) return;
    if (!isMeaningfulAllergy(clean)) {
      setAllergyError("invalid");
      return;
    }
    setAllergyError("");
    addAllergy(clean);
    toast.success(t(`Đã thêm dị ứng "${clean}".`, `Added allergy "${clean}".`));
    setCustomAllergy("");
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMemberName.trim();
    if (!clean) return;
    addFamilyMember({
      name: clean,
      conditions: [],
      medications: [],
      allergies: [],
    });
    setNewMemberName("");
    toast.success(t(`Đã thêm thành viên "${clean}".`, `Added member "${clean}".`));
  };

  const editingName = displayMemberName(editingMember);
  const localizedAllergyError = allergyError
    ? t(
        "Nhập tên dị nguyên có ít nhất 2 chữ cái (VD: sữa, đậu phộng, tôm).",
        "Enter an allergen name with at least 2 letters (e.g., milk, peanut, shrimp)."
      )
    : "";

  return (
    <div className="space-y-6">
      <p
        role="status"
        className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--foreground)]"
      >
        <span className="font-semibold">
          {isSample
            ? t("Hồ sơ mẫu", "Sample profile")
            : rememberOnDevice
              ? t("Hồ sơ đã lưu", "Saved profile")
              : t("Hồ sơ tạm thời", "Temporary profile")}
        </span>
        {" · "}
        <span className="text-[var(--muted-foreground)]">
          {isSample
            ? t(
                "Đang dùng dữ liệu minh họa, không thay đổi hồ sơ cá nhân.",
                "Using fictional sample data; your personal profile is unchanged."
              )
            : rememberOnDevice
              ? t("Thay đổi được lưu trên thiết bị này.", "Changes are saved on this device.")
              : t(
                  "Chỉ giữ trong thẻ này cho đến khi bạn bật lưu ở Quyền riêng tư.",
                  "Kept in this tab only until you enable saving in Privacy."
                )}
        </span>
      </p>

      {/* 0. Family Household Switcher */}
      <Card className="rounded-lg border-[var(--border)] bg-[var(--surface)] shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
            <Users className="size-5 text-[var(--muted-foreground)]" aria-hidden="true" />
            {t(`Thành viên gia đình (${profile.members.length})`, `Family members (${profile.members.length})`)}
          </CardTitle>
          <CardDescription className="text-[var(--muted-foreground)]">
            {t(
              "Chọn người cùng ăn để đối chiếu nguyên liệu. Bấm vào tên để sửa tiêu chí của từng người.",
              "Select who is eating to screen ingredients together. Click a name to edit that member's criteria."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {profile.members.map((member) => {
              const isActive = profile.activeMemberIds.includes(member.id);
              const isEditing = editingMember.id === member.id;
              const shownName = displayMemberName(member);
              return (
                <div
                  key={member.id}
                  className={cn(
                    "inline-flex items-center rounded-md border text-xs transition-colors",
                    isEditing
                      ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--surface)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    aria-label={t(`Cùng ăn với ${member.name}`, `Include ${shownName} in meal check`)}
                    onClick={() => toggleActiveMember(member.id)}
                    className="pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                    title={t("Bật/tắt lọc chung bữa cho thành viên này", "Toggle shared-meal screening for this member")}
                  >
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded-sm border",
                        isActive
                          ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--surface)]"
                          : "border-[var(--input)]"
                      )}
                    >
                      {isActive && <Check className="size-2.5 stroke-[3]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={isEditing}
                    onClick={() => { setEditingMemberId(member.id); setCustomAllergy(""); setAllergyError(""); }}
                    className="pr-3 py-1.5 font-semibold cursor-pointer"
                  >
                    {shownName}
                  </button>

                  {profile.members.length > 1 && member.id !== "self" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t(
                          `Xóa ${member.name} và mọi bữa ăn đã ghi của người này?`,
                          `Remove ${shownName} and all meal logs recorded for them?`
                        ))) removeFamilyMember(member.id);
                      }}
                      className="pr-2.5 opacity-70 hover:opacity-100 cursor-pointer"
                      aria-label={t(`Xóa ${member.name}`, `Remove ${shownName}`)}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {FAMILY_MEMBER_PRESETS.map((preset) => {
              const exists = profile.members.some(
                (m) => m.name.toLowerCase() === preset.name.toLowerCase()
              );
              if (exists) return null;
              const shownPreset = displayPresetName(preset.name);
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    addFamilyMember(preset);
                    toast.success(t(`Đã thêm "${preset.name}".`, `Added "${shownPreset}".`));
                  }}
                  className="rounded-md border border-[var(--border)] bg-[var(--muted)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer"
                >
                  + {shownPreset}
                </button>
              );
            })}

            <form
              onSubmit={handleCreateMember}
              className="flex items-center gap-2 ml-auto"
            >
              <Input
                aria-label={t("Tên thành viên", "Member name")} maxLength={60}
                  value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder={t("Thêm thành viên...", "Add member...")}
                className="h-8 w-40 rounded-md text-xs"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={!newMemberName.trim()}
                className="h-8 rounded-md text-xs"
              >
                <Plus className="size-3.5" />
                {t("Thêm", "Add")}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {/* 1. Chronic Conditions */}
      <Card className="rounded-lg border-[var(--border)] bg-[var(--surface)] shadow-none">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[var(--foreground)]">
            {t(`Bệnh nền của ${editingMember.name}`, `Conditions for ${editingName}`)}
          </CardTitle>
          <CardDescription className="text-[var(--muted-foreground)]">
            {t(
              "Chọn nhiều bệnh đồng thời — hệ thống tự tổng hợp mức chặn nghiêm ngặt nhất cho từng nguyên liệu.",
              "Select multiple conditions — the strictest safety rule is automatically applied to each ingredient."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {CONDITIONS_LIST.map((cond) => {
              const selected = editingMember.conditions.includes(cond.id);
              return (
                <button
                  key={cond.id}
                  type="button"
                  aria-pressed={selected}
                    onClick={() => toggleCondition(cond.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-md border p-4 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--surface)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm">{locale === "en" ? cond.englishName : cond.name}</h3>
                      {locale !== "en" && (
                        <p className={cn("text-xs", selected ? "text-[var(--surface)]/75" : "text-[var(--muted-foreground)]")}>
                          {cond.englishName}
                        </p>
                      )}
                    </div>
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded-sm border",
                        selected
                          ? "border-[var(--surface)] bg-[var(--surface)] text-[var(--foreground)]"
                          : "border-[var(--input)] bg-[var(--surface)]"
                      )}
                    >
                      {selected && <Check className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <p
                    className={cn(
                      "text-xs leading-relaxed",
                      selected ? "text-[var(--surface)]/85" : "text-[var(--muted-foreground)]"
                    )}
                  >
                    {td(cond.summary)}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Prescription Medications */}
      <Card className="rounded-lg border-[var(--border)] bg-[var(--surface)] shadow-none">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[var(--foreground)]">
            {t(`Thuốc kê đơn của ${editingMember.name}`, `Prescription medications for ${editingName}`)}
          </CardTitle>
          <CardDescription className="text-[var(--muted-foreground)]">
            {t(
              "Phát hiện các thực phẩm kỵ thuốc đang điều trị hằng ngày (trích dẫn FDA, AHA, KDIGO).",
              "Flags food–drug interactions for daily medications (citing FDA, AHA, KDIGO)."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {MEDICATIONS_LIST.map((med) => {
              const selected = editingMember.medications.includes(med.id);
              return (
                <button
                  key={med.id}
                  type="button"
                  aria-pressed={selected}
                    onClick={() => toggleMedication(med.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-md border p-4 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--foreground)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm">{td(med.name)}</h3>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {med.examples}
                      </p>
                    </div>
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded-sm border",
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--surface)]"
                          : "border-[var(--input)] bg-[var(--surface)]"
                      )}
                    >
                      {selected && <Check className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {td(med.summary)}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 3. Custom Allergies */}
      <Card className="rounded-lg border-[var(--border)] bg-[var(--surface)] shadow-none">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[var(--foreground)]">
            {t(`Dị ứng thực phẩm của ${editingMember.name}`, `Food allergies for ${editingName}`)}
          </CardTitle>
          <CardDescription className="text-[var(--muted-foreground)]">
            {t(
              "Ứng dụng so khớp tên nguyên liệu và có thể bỏ sót dị nguyên. Luôn kiểm tra nhãn gốc và nguy cơ nhiễm chéo.",
              "The app matches ingredient names and can miss allergens. Always check the original label and cross-contact warnings."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <form onSubmit={handleAddCustomAllergy} className="flex gap-2">
              <Input
                aria-label={t("Dị ứng thực phẩm", "Food allergy")}
                aria-invalid={Boolean(localizedAllergyError)}
                aria-describedby={localizedAllergyError ? "custom-allergy-error" : undefined}
                maxLength={120}
                value={customAllergy}
                onChange={(e) => {
                  setCustomAllergy(e.target.value);
                  if (allergyError) setAllergyError("");
                }}
                placeholder={t(
                  "Nhập tên dị nguyên (VD: đậu phộng, tôm, sữa bò, mè...)",
                  "Enter an allergen (e.g., peanuts, shrimp, milk, sesame...)"
                )}
                className="rounded-md"
              />
              <Button
                type="submit"
                disabled={!customAllergy.trim()}
                className="rounded-md bg-[var(--primary)] text-[var(--surface)] hover:bg-[var(--primary-hover)]"
              >
                <Plus className="size-4" />
                {t("Thêm", "Add")}
              </Button>
            </form>
            {localizedAllergyError && (
              <p
                id="custom-allergy-error"
                role="alert"
                className="text-xs font-medium text-[var(--blocked)]"
              >
                {localizedAllergyError}
              </p>
            )}
          </div>

          {editingMember.allergies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {editingMember.allergies.map((allergy) => {
                const shownAllergy = displayAllergy(allergy);
                return (
                  <span
                    key={allergy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--blocked)]/30 bg-[var(--blocked-bg)] px-3 py-1 text-xs font-medium text-[var(--blocked)]"
                  >
                    {shownAllergy}
                    <button
                      type="button"
                      onClick={() => removeAllergy(allergy)}
                      className="hover:opacity-75 cursor-pointer"
                      aria-label={t(`Xóa dị ứng ${allergy}`, `Remove allergy ${shownAllergy}`)}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--muted-foreground)]">{t("Thêm nhanh:", "Quick add:")}</span>
            {COMMON_ALLERGIES.map((item) => {
              const added = editingMember.allergies.some(
                (a) => a.toLowerCase() === item.toLowerCase()
              );
              return (
                <button
                  key={item}
                  type="button"
                  disabled={added}
                  onClick={() => {
                    setAllergyError("");
                    addAllergy(item);
                  }}
                  className={cn(
                    "rounded-md border px-3 py-1 text-xs transition-colors cursor-pointer",
                    added
                      ? "border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)] opacity-60 cursor-default"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                  )}
                >
                  + {displayAllergy(item)}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
