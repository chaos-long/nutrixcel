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
import { COMMON_ALLERGIES, CONDITIONS_LIST } from "@/lib/medical/conditions";
import { MEDICATIONS_LIST } from "@/lib/medical/medications";
import { cn } from "@/lib/utils";

export function ConditionSelector() {
  const {
    profile,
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
  const [customAllergy, setCustomAllergy] = React.useState("");
  const [newMemberName, setNewMemberName] = React.useState("");

  const handleAddCustomAllergy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAllergy.trim()) return;
    addAllergy(customAllergy.trim());
    toast.success(`Đã thêm dị ứng "${customAllergy.trim()}".`);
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
    toast.success(`Đã thêm thành viên "${clean}".`);
  };

  return (
    <div className="space-y-6">
      {/* 0. Family Household Switcher */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Users className="size-5 text-neutral-700" />
            Thành viên gia đình ({profile.members.length})
          </CardTitle>
          <CardDescription>
            Lưu nhiều người trong cùng gia đình — tích chọn nhiều người để lọc
            chung 1 mâm cơm và biết chính xác nguyên liệu nào kỵ ai.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-800"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleActiveMember(member.id)}
                    className="pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                    title="Bật/tắt lọc chung bữa cho thành viên này"
                  >
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded-full border",
                        isActive
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-neutral-400"
                      )}
                    >
                      {isActive && <Check className="size-2.5 stroke-[3]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingMemberId(member.id)}
                    className="pr-3 py-1.5 font-semibold cursor-pointer"
                  >
                    {member.name}
                  </button>

                  {profile.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFamilyMember(member.id)}
                      className="pr-2.5 opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={`Xóa ${member.name}`}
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
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    addFamilyMember(preset);
                    toast.success(`Đã thêm "${preset.name}".`);
                  }}
                  className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                >
                  + {preset.name}
                </button>
              );
            })}

            <form
              onSubmit={handleCreateMember}
              className="flex items-center gap-2 ml-auto"
            >
              <Input
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Thêm thành viên..."
                className="h-8 w-40 rounded-full text-xs"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={!newMemberName.trim()}
                className="h-8 rounded-full text-xs"
              >
                <Plus className="size-3.5" />
                Thêm
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {/* 1. Chronic Conditions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-bold">
            Bệnh nền của {editingMember.name}
          </CardTitle>
          <CardDescription>
            Chọn nhiều bệnh đồng thời — hệ thống tự tổng hợp mức chặn nghiêm
            ngặt nhất cho từng nguyên liệu.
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
                  onClick={() => toggleCondition(cond.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all cursor-pointer",
                    selected
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm">{cond.name}</h3>
                      <p className="text-[11px] text-neutral-400">
                        {cond.englishName}
                      </p>
                    </div>
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full border",
                        selected
                          ? "border-white bg-white text-neutral-900"
                          : "border-neutral-300 bg-white"
                      )}
                    >
                      {selected && <Check className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <p
                    className={cn(
                      "text-xs leading-relaxed",
                      selected ? "text-neutral-300" : "text-neutral-500"
                    )}
                  >
                    {cond.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Prescription Medications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-bold">
            Thuốc kê đơn của {editingMember.name}
          </CardTitle>
          <CardDescription>
            Phát hiện các thực phẩm kỵ thuốc đang điều trị hằng ngày (trích dẫn
            FDA, AHA, KDIGO).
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
                  onClick={() => toggleMedication(med.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all cursor-pointer",
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 text-indigo-950"
                      : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm">{med.name}</h3>
                      <p className="text-[11px] text-neutral-500">
                        {med.examples}
                      </p>
                    </div>
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full border",
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-neutral-300 bg-white"
                      )}
                    >
                      {selected && <Check className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {med.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 3. Custom Allergies */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-bold">
            Dị ứng thực phẩm của {editingMember.name}
          </CardTitle>
          <CardDescription>
            Mọi nguyên liệu trùng khớp sẽ bị chặn tuyệt đối và loại khỏi giỏ đi
            chợ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddCustomAllergy} className="flex gap-2">
            <Input
              value={customAllergy}
              onChange={(e) => setCustomAllergy(e.target.value)}
              placeholder="Nhập tên dị nguyên (VD: đậu phộng, tôm, sữa bò, mè...)"
            />
            <Button type="submit" disabled={!customAllergy.trim()}>
              <Plus className="size-4" />
              Thêm
            </Button>
          </form>

          {editingMember.allergies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {editingMember.allergies.map((allergy) => (
                <span
                  key={allergy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200/80"
                >
                  {allergy}
                  <button
                    type="button"
                    onClick={() => removeAllergy(allergy)}
                    className="hover:text-red-900 cursor-pointer"
                    aria-label={`Xóa dị ứng ${allergy}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-400">Thêm nhanh:</span>
            {COMMON_ALLERGIES.map((item) => {
              const added = editingMember.allergies.some(
                (a) => a.toLowerCase() === item.toLowerCase()
              );
              return (
                <button
                  key={item}
                  type="button"
                  disabled={added}
                  onClick={() => addAllergy(item)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer",
                    added
                      ? "border-neutral-100 bg-neutral-50 text-neutral-300 cursor-default"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                  )}
                >
                  + {item}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
