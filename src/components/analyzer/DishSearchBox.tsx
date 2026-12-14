"use client";

import * as React from "react";
import { Loader2, Minus, Plus, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DishSearchBoxProps {
  onAnalyze: (params: {
    dishName: string;
    servings: number;
    extraNotes?: string;
  }) => void;
  loading: boolean;
  initialDish?: string;
}

export function DishSearchBox({
  onAnalyze,
  loading,
  initialDish = "",
}: DishSearchBoxProps) {
  const [dishName, setDishName] = React.useState(initialDish);
  const [servings, setServings] = React.useState(2);
  const [showNotes, setShowNotes] = React.useState(false);
  const [extraNotes, setExtraNotes] = React.useState("");

  React.useEffect(() => {
    setDishName(initialDish);
  }, [initialDish]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim() || loading) return;
    onAnalyze({
      dishName: dishName.trim(),
      servings,
      extraNotes: extraNotes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-3">
      {/* Elevated Airbnb-style Search Pill */}
      <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200/90 bg-white p-2 shadow-[0_6px_24px_rgba(0,0,0,0.06)] transition-shadow focus-within:border-neutral-400 focus-within:shadow-[0_8px_30px_rgba(0,0,0,0.09)] sm:flex-row sm:items-center">
        <div className="relative flex-1 flex items-center">
          <Search className="pointer-events-none absolute left-3.5 size-4.5 text-neutral-400" />
          <input
            type="text"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Nhập món ăn hoặc đồ uống (VD: Bún đậu mắm tôm, Thịt kho tàu, Red Bull...)"
            className="h-11 w-full bg-transparent pl-10 pr-3 text-sm sm:text-base text-neutral-900 placeholder:text-neutral-400 focus:outline-none disabled:opacity-50"
            disabled={loading}
            aria-label="Tên món ăn muốn nấu"
          />
        </div>

        <div className="hidden sm:block h-7 w-px bg-neutral-200" />

        {/* Inline servings stepper */}
        <div className="flex h-10 items-center justify-between gap-2.5 rounded-xl bg-neutral-50 px-3 sm:bg-transparent">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
            <Users className="size-3.5" />
            Phần
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setServings((s) => Math.max(1, s - 1))}
              className="flex size-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 cursor-pointer disabled:opacity-35"
              disabled={servings <= 1 || loading}
              aria-label="Giảm khẩu phần"
            >
              <Minus className="size-3" />
            </button>
            <span className="w-5 text-center text-sm font-semibold tabular-nums text-neutral-900">
              {servings}
            </span>
            <button
              type="button"
              onClick={() => setServings((s) => Math.min(12, s + 1))}
              className="flex size-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 cursor-pointer disabled:opacity-35"
              disabled={servings >= 12 || loading}
              aria-label="Tăng khẩu phần"
            >
              <Plus className="size-3" />
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={!dishName.trim() || loading}
          className="h-11 rounded-xl px-6"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Đang kiểm duyệt
            </>
          ) : (
            "Kiểm duyệt"
          )}
        </Button>
      </div>

      {/* Subtle optional extra notes */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          className="text-xs text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer"
        >
          {showNotes
            ? "Ẩn ghi chú công thức riêng"
            : "+ Thêm nguyên liệu nhà bạn hay cho riêng vào món này"}
        </button>
      </div>

      {showNotes && (
        <Input
          value={extraNotes}
          onChange={(e) => setExtraNotes(e.target.value)}
          placeholder="VD: Nhà hay cho thêm tôm khô, mắm ruốc hoặc nước cốt dừa..."
          className="text-sm"
          disabled={loading}
        />
      )}
    </form>
  );
}
