"use client";

import { useState } from "react";
import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/locale";
import type { SearchInput } from "./DishSearchBox";

export function DishConsent({ query, provider, onCancel, onConfirm }: {
  query: SearchInput;
  provider: string;
  onCancel: () => void;
  onConfirm: (notes?: string) => void;
}) {
  const { t } = useLocale();
  const [notes, setNotes] = useState("");
  return (
    <Dialog open onOpenChange={open => { if (!open) onCancel(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CloudUpload size={19} />
            {t("Xác nhận gửi tới AI", "Confirm sending to AI")}
          </DialogTitle>
          <DialogDescription>
            {t(
              `Máy chủ NutriXcel sẽ chuyển dữ liệu bên dưới tới ${provider} để tách nguyên liệu. Hồ sơ của bạn được đối chiếu trên thiết bị.`,
              `The NutriXcel server will forward only the dish details below to ${provider} to extract ingredients. Your health profile stays on this device.`
            )}
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-950">
          {query.dishName} · {query.servings} {t("phần", query.servings === 1 ? "serving" : "servings")}
        </p>
        <label className="space-y-2 text-sm font-medium">
          <span>{t("Ghi chú công thức (tùy chọn)", "Recipe notes (optional)")}</span>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={300}
            className="block w-full rounded-xl border p-3 font-normal"
            placeholder={t("Ví dụ thêm nấm, bớt dầu…", "E.g. extra mushrooms, less oil…")} />
        </label>
        <p className="text-xs leading-5 text-neutral-700">
          {t(
            "Loại bỏ tên người và thông tin sức khỏe khỏi tên món, ghi chú trước khi gửi. Nhà cung cấp có thể lưu dữ liệu theo chính sách riêng. Xác nhận chỉ áp dụng cho lần này.",
            "Remove personal names and health information from the dish name and notes before sending. The provider may retain data under its own policy. This consent applies once."
          )}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>{t("Hủy", "Cancel")}</Button>
          <Button onClick={() => onConfirm(notes.trim() || undefined)}>
            {t("Đồng ý và gửi món", "Agree and send dish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
