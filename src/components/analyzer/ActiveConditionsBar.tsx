"use client";

import * as React from "react";
import {
  Check,
  Pill,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FAMILY_MEMBER_PRESETS,
  useHealthProfile,
} from "@/hooks/use-health-profile";
import { useLocale } from "@/lib/i18n/locale";
import { translateDomainText } from "@/lib/i18n/text";
import {
  COMMON_ALLERGIES,
  CONDITIONS_LIST,
  CONDITIONS_MAP,
} from "@/lib/medical/conditions";
import {
  MEDICATIONS_LIST,
  MEDICATIONS_MAP,
} from "@/lib/medical/medications";
import { cn } from "@/lib/utils";

/**
 * Compact 1-line floating health & household bar.
 * Supports single-user OR multi-member family cooking (e.g., Bố + Mẹ simultaneously)
 * while keeping the homepage ultra-clean via progressive disclosure.
 */
export function ActiveConditionsBar() {
  const { locale, t } = useLocale();
  const {
    profile,
    activeMembers,
    editingMember,
    toggleCondition,
    toggleMedication,
    addAllergy,
    removeAllergy,
    toggleActiveMember,
    setEditingMemberId,
    addFamilyMember,
    removeFamilyMember,
  } = useHealthProfile();

  const [open, setOpen] = React.useState(false);
  const [allergyInput, setAllergyInput] = React.useState("");
  const [newMemberName, setNewMemberName] = React.useState("");

  const handleAddAllergy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allergyInput.trim()) return;
    addAllergy(allergyInput.trim());
    setAllergyInput("");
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
    toast.success(
      t(`Đã thêm thành viên "${clean}".`, `Added member "${clean}".`)
    );
  };

  const hasAny =
    profile.conditions.length > 0 ||
    profile.medications.length > 0 ||
    profile.allergies.length > 0;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {profile.members.length > 1 && (
        <span className="inline-flex max-w-full items-center gap-1 text-xs font-medium text-foreground [overflow-wrap:anywhere]">
          <Users className="size-3.5 shrink-0 text-muted-foreground" />
          {activeMembers.map((m) => m.name).join(" + ")}
        </span>
      )}

      {hasAny && (
        <>
          {profile.conditions.map((cid) => (
            <span
              key={cid}
              className="inline-flex items-center gap-0.5 rounded-sm border border-foreground/20 bg-foreground px-2 py-0.5 text-xs font-medium text-surface"
            >
              {translateDomainText(CONDITIONS_MAP[cid].shortName, locale)}
              {activeMembers.length === 1 && activeMembers[0].id === editingMember.id && (
                <button
                  type="button"
                  onClick={() => toggleCondition(cid)}
                  className="-mr-1 grid size-7 shrink-0 place-items-center rounded-sm text-surface/80 hover:text-surface cursor-pointer"
                  aria-label={t(
                    `Tắt ${CONDITIONS_MAP[cid].name}`,
                    `Remove ${translateDomainText(CONDITIONS_MAP[cid].name, "en")}`
                  )}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

          {profile.medications.map((mid) => (
            <span
              key={mid}
              className="inline-flex items-center gap-0.5 rounded-sm border border-primary/25 bg-accent px-2 py-0.5 text-xs font-medium text-primary-hover"
            >
              <Pill className="size-3" />
              {translateDomainText(MEDICATIONS_MAP[mid].shortName, locale)}
              {activeMembers.length === 1 && activeMembers[0].id === editingMember.id && (
                <button
                  type="button"
                  onClick={() => toggleMedication(mid)}
                  className="-mr-1 grid size-7 shrink-0 place-items-center rounded-sm text-primary-hover hover:text-foreground cursor-pointer"
                  aria-label={t(
                    `Tắt thuốc ${MEDICATIONS_MAP[mid].name}`,
                    `Remove medication ${translateDomainText(MEDICATIONS_MAP[mid].name, "en")}`
                  )}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

          {profile.allergies.map((allergy) => (
            <span
              key={allergy}
              className="inline-flex items-center gap-0.5 rounded-sm border border-blocked/25 bg-blocked-bg px-2 py-0.5 text-xs font-medium text-blocked max-w-full [overflow-wrap:anywhere]"
            >
              {t("Dị ứng", "Allergy")}: {allergy}
              {activeMembers.length === 1 && activeMembers[0].id === editingMember.id && (
                <button
                  type="button"
                  onClick={() => removeAllergy(allergy)}
                  className="-mr-1 grid size-7 shrink-0 place-items-center rounded-sm text-blocked hover:text-foreground cursor-pointer"
                  aria-label={t(`Xóa dị ứng ${allergy}`, `Remove allergy ${allergy}`)}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-input bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="size-3" />
            {hasAny ? t("Chỉnh hồ sơ", "Edit profile") : t("Chọn hồ sơ", "Select profile")}
          </button>
        </DialogTrigger>

        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-neutral-900">
              {t("Hồ sơ gia đình", "Household profile")}
            </DialogTitle>
            <DialogDescription>
              {t(
                "Chọn người cùng ăn để đối chiếu nguyên liệu. Bấm vào tên để sửa tiêu chí của từng người.",
                "Select diners sharing this meal to check ingredients. Click a name to edit their profile criteria."
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Multi-Member Household Bar */}
          <div className="rounded-xl bg-neutral-50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">
                {t("Người cùng ăn", "Diners")}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {profile.members.map((member) => {
                const isActive = profile.activeMemberIds.includes(member.id);
                const isEditing = editingMember.id === member.id;
                return (
                  <div
                    key={member.id}
                    className={cn(
                      "inline-flex items-center rounded-full border text-xs transition-all",
                      isEditing
                        ? "border-neutral-900 bg-white ring-2 ring-neutral-900/15"
                        : "border-neutral-200 bg-white"
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      aria-label={t(`Cùng ăn với ${member.name}`, `Include ${member.name}`)}
                      onClick={() => toggleActiveMember(member.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-l-full px-2.5 py-1.5 font-semibold cursor-pointer",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )}
                      title={
                        isActive
                          ? t(
                              "Đang bật lọc cho thành viên này (bấm để bỏ chọn)",
                              "Screening active for this member (click to deselect)"
                            )
                          : t(
                              "Bấm để bật lọc chung bữa cho thành viên này",
                              "Click to include this member in the meal check"
                            )
                      }
                    >
                      <span
                        className={cn(
                          "flex size-4 items-center justify-center rounded-full border",
                          isActive
                            ? "border-primary bg-primary text-white"
                            : "border-input"
                        )}
                      >
                        {isActive && <Check className="size-2.5 stroke-[3]" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isEditing}
                      onClick={() => { setEditingMemberId(member.id); setAllergyInput(""); }}
                      className="pr-2.5 py-1.5 font-medium text-neutral-800 hover:text-neutral-950 cursor-pointer"
                    >
                      {member.name}
                      <span className="ml-1 text-[10px] text-neutral-400">
                        ({member.conditions.length}{t("b", "c")}/{member.medications.length}{t("t", "m")})
                      </span>
                    </button>

                    {profile.members.length > 1 && member.id !== "self" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              t(
                                `Xóa ${member.name} và mọi bữa ăn đã ghi của người này?`,
                                `Remove ${member.name} and all their logged meals?`
                              )
                            )
                          ) {
                            removeFamilyMember(member.id);
                          }
                        }}
                        className="pr-2 text-neutral-400 hover:text-red-600 cursor-pointer"
                        aria-label={t(`Xóa ${member.name}`, `Remove ${member.name}`)}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick presets + custom add */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-neutral-200/70">
              <span className="text-[11px] text-neutral-400 mr-1">
                {t("Thêm nhanh:", "Quick add:")}
              </span>
              {FAMILY_MEMBER_PRESETS.map((preset) => {
                const exists = profile.members.some(
                  (m) => m.name.toLowerCase() === preset.name.toLowerCase()
                );
                if (exists) return null;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      addFamilyMember(preset);
                      toast.success(
                        t(
                          `Đã thêm "${preset.name}" vào hồ sơ gia đình.`,
                          `Added "${preset.name}" to household profile.`
                        )
                      );
                    }}
                    className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                  >
                    + {preset.name}
                  </button>
                );
              })}

              <form
                onSubmit={handleCreateMember}
                className="flex items-center gap-1.5 ml-auto"
              >
                <Input
                  aria-label={t("Tên thành viên", "Member name")}
                  maxLength={60}
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder={t("Tên người mới...", "New member name...")}
                  className="h-7 w-32 rounded-full text-xs px-2.5"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={!newMemberName.trim()}
                  className="h-7 rounded-full px-2.5 text-[11px]"
                >
                  <Plus className="size-3" />
                  {t("Thêm", "Add")}
                </Button>
              </form>
            </div>
          </div>

          <p className="text-xs text-neutral-500">
            {t("Đang chỉnh chi tiết cho:", "Editing details for:")}{" "}
            <strong className="text-neutral-900">{editingMember.name}</strong>
          </p>

          <Tabs defaultValue="conditions" className="w-full">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="conditions">
                {t("Bệnh nền", "Conditions")} ({editingMember.conditions.length})
              </TabsTrigger>
              <TabsTrigger value="medications">
                {t("Thuốc kê đơn", "Medications")} ({editingMember.medications.length})
              </TabsTrigger>
              <TabsTrigger value="allergies">
                {t("Dị ứng", "Allergies")} ({editingMember.allergies.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="conditions">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CONDITIONS_LIST.map((cond) => {
                  const active = editingMember.conditions.includes(cond.id);
                  return (
                    <button
                      key={cond.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCondition(cond.id)}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold">
                          {translateDomainText(cond.name, locale)}
                        </div>
                        <p
                          className={cn(
                            "text-xs leading-relaxed",
                            active ? "text-neutral-300" : "text-neutral-500"
                          )}
                        >
                          {translateDomainText(cond.summary, locale)}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                          active
                            ? "border-white bg-white text-neutral-900"
                            : "border-neutral-300"
                        )}
                      >
                        {active && <Check className="size-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="medications">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {MEDICATIONS_LIST.map((med) => {
                  const active = editingMember.medications.includes(med.id);
                  return (
                    <button
                      key={med.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMedication(med.id)}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-indigo-600 bg-indigo-50/80 text-indigo-950"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold">
                          {translateDomainText(med.name, locale)}
                        </div>
                        <div className="text-[11px] font-medium text-neutral-500">
                          {translateDomainText(med.examples, locale)}
                        </div>
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {translateDomainText(med.summary, locale)}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-neutral-300"
                        )}
                      >
                        {active && <Check className="size-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="allergies" className="space-y-4">
              <form onSubmit={handleAddAllergy} className="flex gap-2">
                <Input
                  aria-label={t("Dị ứng thực phẩm", "Food allergy")}
                  maxLength={120}
                  value={allergyInput}
                  onChange={(e) => setAllergyInput(e.target.value)}
                  placeholder={t(
                    "Nhập nguyên liệu gây dị ứng (VD: đậu phộng, tôm, sữa bò...)",
                    "Enter an allergen (e.g. peanuts, shrimp, cow's milk...)"
                  )}
                />
                <Button type="submit" disabled={!allergyInput.trim()}>
                  <Plus className="size-4" />
                  {t("Thêm", "Add")}
                </Button>
              </form>

              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGIES.map((item) => {
                  const added = editingMember.allergies.some(
                    (a) => a.toLowerCase() === item.toLowerCase()
                  );
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={added}
                      onClick={() =>
                        added ? removeAllergy(item) : addAllergy(item)
                      }
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                        added
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                      )}
                    >
                      {added ? `✓ ${item}` : `+ ${item}`}
                    </button>
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end pt-2">
            <Button onClick={() => setOpen(false)}>{t("Xong", "Done")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
