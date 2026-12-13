"use client";

import * as React from "react";
import {
  Check,
  Pill,
  Plus,
  ShieldCheck,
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
    toast.success(`Đã thêm thành viên "${clean}".`);
  };

  const hasAny =
    profile.conditions.length > 0 ||
    profile.medications.length > 0 ||
    profile.allergies.length > 0;

  return (
    <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
        {activeMembers.length > 1 ? (
          <>
            <Users className="size-3.5 text-emerald-600" />
            Nấu chung ({activeMembers.map((m) => m.name).join(" + ")}):
          </>
        ) : (
          <>
            <ShieldCheck className="size-3.5 text-emerald-600" />
            {profile.members.length > 1
              ? `${activeMembers[0]?.name ?? "Hồ sơ"}:`
              : "Đang bảo vệ:"}
          </>
        )}
      </span>

      {hasAny ? (
        <>
          {profile.conditions.map((cid) => (
            <span
              key={cid}
              className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white"
            >
              {CONDITIONS_MAP[cid].shortName}
              {activeMembers.length === 1 && (
                <button
                  type="button"
                  onClick={() => toggleCondition(cid)}
                  className="ml-0.5 rounded-full p-0.5 text-neutral-400 hover:text-white cursor-pointer"
                  aria-label={`Tắt ${CONDITIONS_MAP[cid].name}`}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

          {profile.medications.map((mid) => (
            <span
              key={mid}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80"
            >
              <Pill className="size-3" />
              {MEDICATIONS_MAP[mid].shortName}
              {activeMembers.length === 1 && (
                <button
                  type="button"
                  onClick={() => toggleMedication(mid)}
                  className="ml-0.5 rounded-full p-0.5 text-indigo-400 hover:text-indigo-800 cursor-pointer"
                  aria-label={`Tắt thuốc ${MEDICATIONS_MAP[mid].name}`}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

          {profile.allergies.map((allergy) => (
            <span
              key={allergy}
              className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200/80"
            >
              Dị ứng: {allergy}
              {activeMembers.length === 1 && (
                <button
                  type="button"
                  onClick={() => removeAllergy(allergy)}
                  className="ml-0.5 rounded-full p-0.5 text-red-400 hover:text-red-800 cursor-pointer"
                  aria-label={`Xóa dị ứng ${allergy}`}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        </>
      ) : (
        <span className="text-xs text-neutral-400">
          Chưa chọn bệnh nền hay thuốc
        </span>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 shadow-2xs hover:border-neutral-300 hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="size-3" />
            Gia đình &amp; Bệnh nền
          </button>
        </DialogTrigger>

        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-neutral-900">
              Hồ sơ Gia đình, Bệnh nền &amp; Thuốc kê đơn
            </DialogTitle>
            <DialogDescription>
              Bạn có thể bật lọc cho 1 người hoặc gộp nhiều thành viên cùng ăn 1
              mâm cơm — hệ thống sẽ ghi rõ từng nguyên liệu kỵ ai.
            </DialogDescription>
          </DialogHeader>

          {/* Multi-Member Household Bar */}
          <div className="rounded-xl bg-neutral-50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">
                Thành viên trong nhà (Tích chọn người cùng ăn bữa này)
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
                      onClick={() => toggleActiveMember(member.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-l-full px-2.5 py-1.5 font-semibold cursor-pointer",
                        isActive ? "text-emerald-700" : "text-neutral-400"
                      )}
                      title={
                        isActive
                          ? "Đang bật lọc cho thành viên này (bấm để bỏ chọn)"
                          : "Bấm để bật lọc chung bữa cho thành viên này"
                      }
                    >
                      <span
                        className={cn(
                          "flex size-4 items-center justify-center rounded-full border",
                          isActive
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-neutral-300"
                        )}
                      >
                        {isActive && <Check className="size-2.5 stroke-[3]" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingMemberId(member.id)}
                      className="pr-2.5 py-1.5 font-medium text-neutral-800 hover:text-neutral-950 cursor-pointer"
                    >
                      {member.name}
                      <span className="ml-1 text-[10px] text-neutral-400">
                        ({member.conditions.length}b/{member.medications.length}t)
                      </span>
                    </button>

                    {profile.members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFamilyMember(member.id)}
                        className="pr-2 text-neutral-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Xóa ${member.name}`}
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
                Thêm nhanh:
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
                        `Đã thêm "${preset.name}" vào hồ sơ gia đình.`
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
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Tên người mới..."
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
                  Thêm
                </Button>
              </form>
            </div>
          </div>

          <p className="text-xs text-neutral-500">
            Đang chỉnh chi tiết cho:{" "}
            <strong className="text-neutral-900">{editingMember.name}</strong>
          </p>

          <Tabs defaultValue="conditions" className="w-full">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="conditions">
                Bệnh nền ({editingMember.conditions.length})
              </TabsTrigger>
              <TabsTrigger value="medications">
                Thuốc kê đơn ({editingMember.medications.length})
              </TabsTrigger>
              <TabsTrigger value="allergies">
                Dị ứng ({editingMember.allergies.length})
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
                      onClick={() => toggleCondition(cond.id)}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold">{cond.name}</div>
                        <p
                          className={cn(
                            "text-xs leading-relaxed",
                            active ? "text-neutral-300" : "text-neutral-500"
                          )}
                        >
                          {cond.summary}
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
                      onClick={() => toggleMedication(med.id)}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-indigo-600 bg-indigo-50/80 text-indigo-950"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold">{med.name}</div>
                        <div className="text-[11px] font-medium text-neutral-500">
                          {med.examples}
                        </div>
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {med.summary}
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
                  value={allergyInput}
                  onChange={(e) => setAllergyInput(e.target.value)}
                  placeholder="Nhập nguyên liệu gây dị ứng (VD: đậu phộng, tôm, sữa bò...)"
                />
                <Button type="submit" disabled={!allergyInput.trim()}>
                  <Plus className="size-4" />
                  Thêm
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
            <Button onClick={() => setOpen(false)}>Xong</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
