"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { RawDishDecomposition, RawIngredient } from "@/lib/medical/types";
import { parseIngredientList } from "@/lib/ai/ingredient-list";
import { useLocale } from "@/lib/i18n/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function emptyRow(): RawIngredient {
  return {
    id: crypto.randomUUID(), name: "", amount: null, unit: "g", displayQuantity: "",
    category: "other", purchaseQuery: "", role: "Tự nhập", riskTags: [],
  };
}

// Keep quantities and rule hints attached to the ingredient they describe.
// When text or quantities change, invalidate stale English metadata and AI suggestions.
function normalizeRow(row: RawIngredient, original?: RawIngredient): RawIngredient {
  const name = row.name.trim();
  const unit = row.unit.trim();
  const sameName = Boolean(original && original.name === name);
  const sameQty = Boolean(sameName && original && original.amount === row.amount && original.unit === unit);
  const displayQuantity = sameQty && original
    ? original.displayQuantity
    : row.amount ? [row.amount, unit].join(" ").trim() : "Chưa định lượng";
  return {
    ...row,
    name,
    unit,
    displayQuantity,
    ...(sameQty ? {} : { displayQuantityEn: undefined }),
    ...(sameName ? {} : {
      nameEn: undefined,
      role: "Tự nhập",
      roleEn: undefined,
      category: "other" as const,
      purchaseQuery: name,
      riskTags: [],
      isOptional: false,
      aiSuggestedSubstitute: undefined,
    }),
  };
}

export function IngredientEditor({ dish, fromName = false, isAiDraft = false, onCancel, onAccept }: {
  fromName?: boolean;
  isAiDraft?: boolean;
  dish: RawDishDecomposition;
  onCancel: () => void;
  onAccept: (dish: RawDishDecomposition, changed: boolean) => void;
}) {
  const { t } = useLocale();
  const [rows, setRows] = useState(() => dish.ingredients.length ? dish.ingredients : [emptyRow()]);
  const opener = useRef<HTMLElement | null>(null);
  const accepted = useRef(false);
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState("");
  const pastePanel = useRef<HTMLDetailsElement>(null);
  const changed = rows !== dish.ingredients;
  function addList() {
    const keep = rows.filter(row => row.name.trim() || row.amount !== null);
    const parsed = parseIngredientList(paste, 100 - keep.length);
    if ("error" in parsed) {
      setPasteError(parsed.error);
      return;
    }
    setRows([...keep, ...parsed.rows.map(row => ({ ...emptyRow(), ...row }))]);
    setPaste("");
    setPasteError("");
    if (pastePanel.current) {
      pastePanel.current.open = false;
      pastePanel.current.querySelector("summary")?.focus();
    }
  }
  function update(id: string, patch: Partial<RawIngredient>) {
    setRows(old => old.map(r => r.id === id ? { ...r, ...patch } : r));
  }
  return (
    <Dialog open onOpenChange={open => { if (!open) onCancel(); }}>
      <DialogContent
        className="p-4 sm:p-6"
        onOpenAutoFocus={() => {
          if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (accepted.current) return;
          if (opener.current?.isConnected && opener.current !== document.body) opener.current.focus();
          else document.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("Kiểm tra nguyên liệu", "Review ingredients")}</DialogTitle>
          <DialogDescription className="leading-6">
            <strong>{dish.dishName} · {dish.servings} {t("phần", "servings")}.</strong>{" "}
            {isAiDraft
              ? t(
                  "Bản nháp do AI gợi ý — có thể thiếu hoặc ước lượng sai. Hãy đối chiếu và điền đủ định lượng trước khi ghi nhật ký.",
                  "AI-suggested draft — items or amounts may be missing or approximate. Verify and fill quantities before logging."
                )
              : fromName
                ? t(
                    "Kiểm tra các mục tách từ tên món và bổ sung thành phần còn thiếu. Có thể để trống lượng nếu chỉ muốn xem cảnh báo.",
                    "Check items extracted from the dish name and add missing ingredients. Amounts may be left blank to view warnings only."
                  )
                : t(
                    "Đối chiếu danh sách với công thức của bạn. Nhập lượng thực tế cho cả món trước khi kiểm tra.",
                    "Compare this list with your recipe. Enter actual amounts for the whole dish before checking."
                  )}
          </DialogDescription>
        </DialogHeader>
        <form className="min-w-0 space-y-4" onSubmit={e => {
          e.preventDefault();
          if (paste.trim() || !rows.length || rows.some(r => !r.name.trim())) return;
          const ingredients = rows.map(r => normalizeRow(r, dish.ingredients.find(o => o.id === r.id)));
          accepted.current = true;
          onAccept({ ...dish, ingredients, ...(changed ? { steps: [], summary: "", summaryEn: undefined } : {}) }, changed);
        }}>
          <details className="rounded-xl border bg-[#f6faf6] px-3 py-2.5 text-sm" ref={pastePanel}>
            <summary className="font-semibold text-[#006b56]">{t("Dán danh sách nguyên liệu", "Paste ingredient list")}</summary>
            <p className="my-2 text-xs leading-5 text-neutral-600">{t("Ngăn cách bằng dấu phẩy hoặc xuống dòng. Kiểm tra từng dòng sau khi tách.", "Separate with commas or new lines. Review each row after parsing.")}</p>
            <textarea value={paste} onChange={e => { setPaste(e.target.value); setPasteError(""); }}
              aria-label={t("Danh sách nguyên liệu", "Ingredient list")} placeholder={t("150 g cá hồi, 1/2 quả chanh, 2 tép tỏi", "150 g salmon, 1/2 lime, 2 cloves garlic")}
              className="mb-2 min-h-20 w-full rounded-lg border bg-white p-2.5" />
            {pasteError && <p role="alert" className="mb-2 text-sm text-red-800">{pasteError}</p>}
            <Button type="button" size="sm" variant="outline" onClick={addList}>{t("Tách thành từng dòng", "Split into rows")}</Button>
          </details>
          <div className="space-y-3">
            <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_6rem_6rem_2.5rem] gap-2 text-xs font-medium text-neutral-600 sm:grid">
              <span>{t("Nguyên liệu", "Ingredient")}</span><span>{t("Lượng", "Amount")}</span><span>{t("Đơn vị", "Unit")}</span>
            </div>
            {rows.map((row, i) => (
              <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-end gap-2 border-b pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_6rem_6rem_2.5rem] sm:border-0 sm:pb-0">
                <Input className="col-span-3 min-w-0 sm:col-auto" aria-label={t(`Tên nguyên liệu ${i+1}`, `Ingredient name ${i+1}`)} placeholder={t("Tên nguyên liệu", "Ingredient name")} maxLength={120} required value={row.name}
                  onChange={e => update(row.id, { name: e.target.value })} />
                <label className="grid min-w-0 gap-1 text-xs text-neutral-600">
                  <span className="sm:hidden">{t("Lượng", "Amount")}</span>
                  <Input className="min-w-0" aria-label={t(`Lượng ${i+1}`, `Amount ${i+1}`)} type="number" min={0.001} max={100000} step="any"
                    value={row.amount ?? ""} onChange={e => update(row.id, { amount: e.target.value ? Number(e.target.value) : null })} />
                </label>
                <label className="grid min-w-0 gap-1 text-xs text-neutral-600">
                  <span className="sm:hidden">{t("Đơn vị", "Unit")}</span>
                  <Input className="min-w-0" aria-label={t(`Đơn vị ${i+1}`, `Unit ${i+1}`)} maxLength={25} value={row.unit}
                    onChange={e => update(row.id, { unit: e.target.value })} />
                </label>
                <button type="button" className="grid size-10 place-items-center rounded-lg text-red-800 hover:bg-red-50 disabled:opacity-50"
                  disabled={rows.length === 1} aria-label={t(`Xóa nguyên liệu ${i+1}`, `Remove ingredient ${i+1}`)}
                  onClick={() => setRows(rows.filter(r => r.id !== row.id))}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" disabled={rows.length >= 100}
            onClick={() => setRows([...rows, emptyRow()])}><Plus />{t("Thêm nguyên liệu", "Add ingredient")}</Button>
          {!!paste.trim() && <p role="status" className="text-sm text-amber-900">{t("Hãy tách danh sách vừa dán hoặc xóa nội dung đã dán trước khi xác nhận.", "Split or clear the pasted list before confirming.")}</p>}
          {changed && dish.steps.length > 0 && <p className="text-xs leading-5 text-neutral-600">{t("Sau khi chỉnh sửa, hướng dẫn nấu cũ sẽ được ẩn. Với nguyên liệu nhập tay, ứng dụng đối chiếu theo tên và có thể phải ước lượng dinh dưỡng.", "After editing, previous cooking steps will be hidden. Manual items are matched by name and nutrition may be estimated.")}</p>}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onCancel}>{t("Hủy", "Cancel")}</Button>
            <Button type="submit" disabled={!!paste.trim() || rows.some(r => !r.name.trim())}>{t("Xác nhận và kiểm tra", "Confirm and check")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
