"use client";

import { Minus, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale";

export type SearchInput = { dishName: string; servings: number };

export function DishSearchBox({ value, onChange, onAnalyze, loading }: {
  value: SearchInput;
  onChange: (value: SearchInput) => void;
  onAnalyze: (params: SearchInput) => void;
  loading: boolean;
}) {
  const { t } = useLocale();
  return (
    <form
      className="space-y-2 sm:flex sm:items-stretch sm:gap-2 sm:space-y-0"
      onSubmit={e => {
        e.preventDefault();
        if (!loading && value.dishName.trim()) onAnalyze({ ...value, dishName: value.dishName.trim() });
      }}
    >
      <label className="flex h-11 w-full items-center gap-2 rounded-md border border-input bg-surface px-3 sm:min-w-0 sm:flex-1 sm:h-12 focus-within:outline-3 focus-within:outline-primary focus-within:outline-offset-0">
        <Search aria-hidden size={17} className="shrink-0 text-muted-foreground" />
        <input
          type="search"
          required
          autoComplete="off"
          maxLength={120}
          className="h-full w-full min-w-0 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none sm:text-sm"
          aria-label={t("Tên món ăn muốn nấu", "Dish name to check")}
          placeholder={t("Tìm món ăn, ví dụ phở bò…", "Search a dish, e.g. phở bò…")}
          disabled={loading}
          value={value.dishName}
          onChange={e => onChange({ ...value, dishName: e.target.value })}
        />
      </label>
      <div className="flex items-center gap-2 sm:shrink-0">
        <div className="flex h-11 items-center gap-0.5 rounded-md border border-border bg-surface px-1 sm:h-12">
          <button
            type="button"
            aria-label={t("Giảm khẩu phần", "Decrease servings")}
            className="grid size-9 place-items-center rounded-sm text-foreground hover:bg-muted disabled:opacity-40"
            disabled={loading || value.servings <= 1}
            onClick={() => onChange({ ...value, servings: value.servings - 1 })}
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <span className="min-w-[3.75rem] whitespace-nowrap px-1 text-center text-sm font-medium tabular-nums text-foreground" aria-live="polite">
            {value.servings} {t("phần", value.servings === 1 ? "serving" : "servings")}
          </span>
          <button
            type="button"
            aria-label={t("Tăng khẩu phần", "Increase servings")}
            className="grid size-9 place-items-center rounded-sm text-foreground hover:bg-muted disabled:opacity-40"
            disabled={loading || value.servings >= 12}
            onClick={() => onChange({ ...value, servings: value.servings + 1 })}
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>
        <Button type="submit" size="lg" className="h-11 flex-1 sm:h-12 sm:flex-none sm:px-6" disabled={loading}>
          {loading ? t("Đang xử lý…", "Checking…") : t("Kiểm tra", "Check")}
        </Button>
      </div>
    </form>
  );
}
