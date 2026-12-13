"use client";

import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import type { AuditedIngredient, IngredientFlag } from "@/lib/medical/types";
import { cn } from "@/lib/utils";

interface IngredientAuditListProps {
  ingredients: AuditedIngredient[];
  acceptedSubstitutes: ReadonlySet<string>;
  onToggleSubstitute: (ingredientId: string) => void;
}

function CitationPopover({ flag }: { flag: IngredientFlag }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="text-[11px] font-medium text-neutral-500 underline decoration-neutral-300 underline-offset-3 hover:text-neutral-900 hover:decoration-neutral-900 cursor-pointer"
        >
          {flag.citation.shortLabel}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2.5 rounded-2xl text-xs">
        <div className="font-semibold text-neutral-900">
          {flag.citation.organization} ({flag.citation.year})
        </div>
        <p className="text-neutral-600">{flag.citation.title}</p>
        <p className="rounded-xl bg-neutral-50 p-3 text-neutral-800 leading-relaxed">
          {flag.citation.keyThreshold}
        </p>
        <a
          href={flag.citation.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-neutral-900 hover:underline"
        >
          Mở tài liệu gốc
          <ExternalLink className="size-3" />
        </a>
      </PopoverContent>
    </Popover>
  );
}

function FlaggedRow({
  ingredient,
  substituteEnabled,
  onToggleSubstitute,
}: {
  ingredient: AuditedIngredient;
  substituteEnabled: boolean;
  onToggleSubstitute: () => void;
}) {
  const isBlocked = ingredient.severity === "blocked";

  return (
    <article className="rounded-2xl border border-neutral-200/80 bg-white p-5 space-y-3.5 transition-colors hover:border-neutral-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <h4
            className={cn(
              "text-base font-semibold",
              isBlocked && substituteEnabled
                ? "line-through text-neutral-400"
                : "text-neutral-900"
            )}
          >
            {ingredient.name}
          </h4>
          <span className="text-xs font-medium tabular-nums text-neutral-500">
            {ingredient.displayQuantity}
          </span>
        </div>

        <Badge variant={isBlocked ? "blocked" : "caution"}>
          {isBlocked ? "Đã chặn" : "Cần hạn chế"}
        </Badge>
      </div>

      <div className="space-y-3">
        {ingredient.flags.map((flag) => (
          <div
            key={`${ingredient.id}-${flag.ruleId}`}
            className={cn(
              "rounded-xl p-3.5 text-xs space-y-1.5",
              flag.flagType === "medication"
                ? "bg-indigo-50/60"
                : flag.severity === "blocked"
                  ? "bg-red-50/60"
                  : "bg-amber-50/60"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {flag.affectedMembers && flag.affectedMembers.length > 0 && (
                  <Badge variant="default">
                    {flag.affectedMembers.join(" & ")}
                  </Badge>
                )}
                <Badge
                  variant={
                    flag.flagType === "medication"
                      ? "medication"
                      : flag.severity === "blocked"
                        ? "blocked"
                        : "caution"
                  }
                >
                  {flag.conditionName}
                </Badge>
                <span className="font-semibold text-neutral-900">
                  {flag.title}
                </span>
              </div>
              <CitationPopover flag={flag} />
            </div>
            <p className="text-neutral-600 leading-relaxed">{flag.mechanism}</p>
            <p className="text-neutral-900 leading-relaxed">
              <span className="font-semibold">Cách xử lý:</span>{" "}
              {flag.actionableAdvice}
            </p>
          </div>
        ))}
      </div>

      {ingredient.recommendedSubstitute && (
        <div
          className={cn(
            "flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
            substituteEnabled
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-neutral-200/80 bg-neutral-50/80"
          )}
        >
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-neutral-900">
              Gợi ý thay thế:{" "}
              <span className="text-emerald-700">
                {ingredient.recommendedSubstitute.name}
              </span>
            </div>
            <p className="text-neutral-600">
              {ingredient.recommendedSubstitute.ratioHint} —{" "}
              {ingredient.recommendedSubstitute.cookingTip}
            </p>
          </div>

          <label className="flex shrink-0 items-center gap-2 self-start sm:self-center cursor-pointer">
            <Switch
              checked={substituteEnabled}
              onCheckedChange={onToggleSubstitute}
              aria-label={`Thay thế ${ingredient.name}`}
            />
            <span className="text-xs font-medium text-neutral-800 whitespace-nowrap">
              {substituteEnabled ? "Đang thay thế" : "Dùng món này"}
            </span>
          </label>
        </div>
      )}
    </article>
  );
}

export function IngredientAuditList({
  ingredients,
  acceptedSubstitutes,
  onToggleSubstitute,
}: IngredientAuditListProps) {
  const blocked = ingredients.filter((i) => i.severity === "blocked");
  const caution = ingredients.filter((i) => i.severity === "caution");
  const safe = ingredients.filter((i) => i.severity === "safe");

  return (
    <div className="space-y-7">
      {blocked.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-bold text-neutral-900">
              Nguyên liệu bị chặn ({blocked.length})
            </h3>
            <span className="text-xs text-neutral-400">
              Tự động loại khỏi danh sách đi chợ
            </span>
          </div>
          <div className="space-y-3">
            {blocked.map((ing) => (
              <FlaggedRow
                key={ing.id}
                ingredient={ing}
                substituteEnabled={acceptedSubstitutes.has(ing.id)}
                onToggleSubstitute={() => onToggleSubstitute(ing.id)}
              />
            ))}
          </div>
        </section>
      )}

      {caution.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-neutral-900">
            Cần hạn chế hoặc sơ chế đặc biệt ({caution.length})
          </h3>
          <div className="space-y-3">
            {caution.map((ing) => (
              <FlaggedRow
                key={ing.id}
                ingredient={ing}
                substituteEnabled={acceptedSubstitutes.has(ing.id)}
                onToggleSubstitute={() => onToggleSubstitute(ing.id)}
              />
            ))}
          </div>
        </section>
      )}

      {safe.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-neutral-900">
            Nguyên liệu an toàn ({safe.length})
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {safe.map((ing) => (
              <div
                key={ing.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50/90 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-neutral-900 truncate">
                    {ing.name}
                  </div>
                  <div className="text-xs text-neutral-400">{ing.role}</div>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-neutral-600">
                  {ing.displayQuantity}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
