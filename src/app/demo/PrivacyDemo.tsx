"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, Eye, LockKeyhole, RotateCcw, ShieldCheck } from "lucide-react";
import { Brand, LocaleSwitch } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { findDemoDishDecomposition } from "@/lib/ai/demo-recipes";
import { useLocale } from "@/lib/i18n/locale";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import { buildSafeShoppingList } from "@/lib/shopping/shopping-builder";
import { buildShareableShoppingList } from "@/lib/shopping/supermarket-links";
import { cn } from "@/lib/utils";

const sample = findDemoDishDecomposition("Thịt kho tàu", 2);
if (!sample?.exactMatch) throw new Error("Missing demo recipe");
const recipe = sample.decomposition;
const ingredientLabelsEn: Record<string, string> = {
  "tkt-1": "Pork belly",
  "tkt-2": "Duck eggs",
  "tkt-3": "Coconut water",
  "tkt-4": "White sugar",
  "tkt-5": "Fish sauce",
  "tkt-6": "Shallots",
  "tkt-7": "Garlic",
  "tkt-8": "Chilli",
};

function OriginalIngredients() {
  const { locale, t } = useLocale();
  return (
    <table className="w-full table-fixed text-left text-sm">
      <caption className="sr-only">
        {t("Nguyên liệu và định lượng gốc", "Original recipe ingredients and quantities")}
      </caption>
      <thead className="border-b border-border text-xs font-medium text-muted-foreground">
        <tr>
          <th scope="col" className="pb-2 font-medium">{t("Nguyên liệu", "Ingredient")}</th>
          <th scope="col" className="w-18 pb-2 text-right font-medium">{t("Lượng", "Quantity")}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border/80">
        {recipe.ingredients.map(ingredient => (
          <tr key={ingredient.id}>
            <th scope="row" className="py-2 pr-2 font-medium break-words text-foreground">
              <span lang="vi">{ingredient.name.split(" (")[0]}</span>
              {locale === "en" && (
                <span className="text-xs font-normal text-muted-foreground"> · {ingredientLabelsEn[ingredient.id]}</span>
              )}
            </th>
            <td className="py-2 text-right text-foreground tabular-nums">
              {ingredient.amount}{" "}
              {locale === "en" && ingredient.unit === "quả"
                ? ingredient.amount === 1 ? "pc" : "pcs"
                : ingredient.unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrivacyDemo() {
  const { locale, t } = useLocale();
  const [step, setStep] = useState(0);
  const [eggAllergy, setEggAllergy] = useState(false);
  const [details, setDetails] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  const steps = [
    t("Chọn hồ sơ", "Choose a profile"),
    t("Kiểm tra quy tắc", "Inspect the rules"),
    t("Xem trước danh sách", "Preview the list"),
  ];

  const result = runMedicalGuardrail({
    decomposition: recipe,
    activeConditions: ["diabetes", "hypertension"],
    activeAllergies: eggAllergy ? ["trứng"] : [],
    activeMedications: [],
    providerLabel: t("Công thức mẫu", "Local recipe"),
    sourceMode: "demo_offline",
  });
  const findings = result.ingredients.filter(item => item.flags.length);
  const groceries = buildSafeShoppingList(result.ingredients, new Set());
  const list = buildShareableShoppingList(groceries.items);

  function go(next: number) {
    setDetails(false);
    setStep(next);
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 767px)").matches && next !== 0) {
        title.current?.scrollIntoView({ block: "start" });
      } else {
        window.scrollTo(0, 0);
      }
    });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="nx-wrap flex h-14 items-center justify-between gap-3 sm:h-16">
          <Brand />
          <div className="flex items-center gap-2">
            <LocaleSwitch />
            <button
              type="button"
              className="inline-flex min-h-9 items-center gap-2 rounded-md border border-input bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => { setEggAllergy(false); go(0); }}
            >
              <RotateCcw size={14} aria-hidden="true" /> {t("Đặt lại demo", "Reset demo")}
            </button>
          </div>
        </div>
      </header>
      <div className="nx-wrap py-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-t-2 border-foreground pt-4 sm:mb-8">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <LockKeyhole size={14} aria-hidden="true" />
              {t("Demo tương tác · Dữ liệu giả định", "Interactive demo · Fictional data")}
            </p>
            <h1 className="nx-title text-foreground">
              {t("Dữ liệu nào ở lại trong bếp?", "What stays in the kitchen?")}
            </h1>
          </div>
          <p className="max-w-sm text-sm leading-6 text-muted-foreground">
            {t(
              "Kiểm tra một món gia đình ngay trên trình duyệt. Sau đó xem đúng những gì người đi chợ sẽ nhận được.",
              "Check a family recipe in your browser. Then see exactly what a grocery shopper would receive."
            )}
          </p>
        </div>

        <div className="grid overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-[38%_minmax(0,1fr)]">
          <aside className="flex min-w-0 flex-col border-b border-border bg-muted/40 p-5 md:min-h-[500px] md:border-r md:border-b-0 lg:p-7">
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                {t(`Công thức gốc · ${recipe.servings} phần`, `Original recipe · ${recipe.servings} servings`)}
              </p>
              <h2 lang="vi" className="font-display text-2xl font-medium tracking-tight text-foreground lg:text-3xl">
                Thịt kho tàu
              </h2>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {t("Thịt kho trứng nước dừa", "Braised pork and eggs in coconut water")}
              </p>
            </div>
            <div className="mt-5 hidden md:block">
              <OriginalIngredients />
            </div>
            <details className="group mt-4 border-t border-border pt-3 md:hidden">
              <summary className="flex items-center justify-between gap-2 rounded-sm text-sm font-semibold text-foreground focus-visible:outline-primary">
                {t(`${recipe.ingredients.length} nguyên liệu`, `${recipe.ingredients.length} ingredients`)}
                <ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pt-4">
                <OriginalIngredients />
              </div>
            </details>
          </aside>
          <section className="flex min-w-0 flex-col gap-5 p-5 sm:p-8 lg:p-10" aria-labelledby="demo-step">
            <ol className="flex gap-2" aria-label={t("Tiến trình demo", "Demo progress")}>
              {steps.map((label, index) => (
                <li key={label} aria-current={index === step ? "step" : undefined}
                  className={cn("h-1 flex-1", index <= step ? "bg-primary" : "bg-border")}>
                  <span className="sr-only">{label}</span>
                </li>
              ))}
            </ol>
            <div>
              <p className="mb-1 text-xs font-semibold text-primary">
                {t(`Bước ${step + 1} / 3`, `Step ${step + 1} of 3`)}
              </p>
              <h2 id="demo-step" ref={title} tabIndex={-1} className="nx-heading text-foreground">
                {steps[step]}
              </h2>
            </div>
            {step === 0 && <>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(
                  "Hồ sơ giả định đang kiểm tra đường bổ sung và nguyên liệu nhiều natri. Bật thêm dị ứng trứng để xem một chi tiết nhỏ thay đổi kết quả thế nào.",
                  "Our fictional diner is checking for added sugar and high-sodium ingredients. Add an egg allergy to see how one extra detail changes the result."
                )}
              </p>
              <div className="space-y-3 rounded-md border border-border bg-background p-4 sm:p-5">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  {[
                    t("Đái tháo đường", "Diabetes"),
                    t("Tăng huyết áp", "High blood pressure"),
                  ].map(name => (
                    <span key={name} className="rounded-sm border border-border bg-surface px-2.5 py-1.5 text-foreground">
                      {name}
                    </span>
                  ))}
                </div>
                <label className="flex cursor-pointer items-center gap-3 border-t border-border pt-3 text-sm font-semibold text-foreground">
                  <input className="size-4.5 accent-primary" type="checkbox" checked={eggAllergy} onChange={e => setEggAllergy(e.target.checked)} />
                  {t("Bao gồm dị ứng trứng", "Include an egg allergy")}
                </label>
              </div>
              <p className="flex gap-2 text-xs leading-5 text-muted-foreground">
                <ShieldCheck size={16} className="shrink-0 text-primary" aria-hidden="true" />
                {t(
                  "Bản demo dùng dữ liệu mẫu riêng, không mở hồ sơ đã lưu và không gửi yêu cầu tới dịch vụ AI.",
                  "This demo uses its own sample. It does not open your saved profile or contact an AI service."
                )}
              </p>
            </>}
            {step === 1 && <>
              <p className="text-sm leading-6 text-muted-foreground" role="status">
                {t(
                  `Quy tắc cục bộ đánh dấu ${findings.length}/${result.counts.total} nguyên liệu. Mục bị chặn bị loại khỏi danh sách; mục cần xem lại vẫn giữ nguyên.`,
                  `The local rules flagged ${findings.length} of ${result.counts.total} ingredients. Blocked items are left off the list. Items marked for review stay on it.`
                )}
              </p>
              <ul className="divide-y divide-border border-y border-border">
                {findings.map(item => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {locale === "en" ? ingredientLabelsEn[item.id] : item.name.split(" (")[0]}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                        {item.flags.map(flag =>
                          flag.flagType === "allergy"
                            ? t("Dị ứng trứng · khớp tên", "Egg allergy · name match")
                            : flag.conditionId === "diabetes"
                              ? t("Đường bổ sung · quy tắc đái tháo đường", "Added sugar · diabetes rule")
                              : t("Natri · quy tắc huyết áp", "Sodium · blood pressure rule")
                        ).join(", ")}
                      </p>
                    </div>
                    <span className={cn("inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-xs font-semibold",
                      item.severity === "blocked" ? "border-blocked/25 bg-blocked-bg text-blocked" : "border-caution/25 bg-caution-bg text-caution")}>
                      <CircleAlert size={13} aria-hidden="true" />
                      {item.severity === "blocked" ? t("Bị chặn", "Blocked") : t("Cần xem", "Review")}
                    </span>
                  </li>
                ))}
              </ul>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                <input type="checkbox" checked={eggAllergy} className="size-4 accent-primary" onChange={e => setEggAllergy(e.target.checked)} />
                {t("Bao gồm dị ứng trứng", "Include an egg allergy")}
              </label>
            </>}
            {step === 2 && <>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(
                  `Chỉ ${list.length} tên nguyên liệu và số lượng còn lại xuất hiện ở đây. Danh sách đi chợ vẫn có thể hé lộ sở thích ăn uống — hãy xem lại trước khi gửi.`,
                  `Only the ${list.length} remaining product names and quantities appear here. A shopping list can still reveal preferences. Always review it first.`
                )}
              </p>
              <div className="border-y border-border">
                <ul aria-label={t("Xem trước danh sách đi chợ", "Shopping preview")} lang="vi" className="divide-y divide-border/80 text-sm">
                  {list.map(item => (
                    <li key={item.name} className="flex items-center justify-between gap-4 py-2">
                      <span className="flex items-center gap-2 text-foreground">
                        <Check size={14} className="text-primary" aria-hidden="true" />
                        {item.name}
                      </span>
                      <span className="font-medium tabular-nums text-foreground">{item.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <button type="button" aria-expanded={details} onClick={() => setDetails(!details)} className="nx-link gap-2">
                  <Eye size={15} aria-hidden="true" />
                  {details ? t("Ẩn trường dữ liệu", "Hide data fields") : t("Xem trường dữ liệu", "Inspect data fields")}
                </button>
                {details && <div className="mt-2 space-y-1.5 text-xs leading-5 text-muted-foreground">
                  <p>
                    {t(
                      "Chỉ giữ trong thẻ này · Hồ sơ, quy tắc khớp, mục bị chặn và lời giải thích.",
                      "Kept in this tab only · Profile, rule matches, blocked items and explanations."
                    )}
                  </p>
                  <p>
                    {t(
                      `Trường xem trước · ${Object.keys(list[0] ?? {}).join(", ")}. Không có dữ liệu nào được gửi đi.`,
                      `Preview fields · ${Object.keys(list[0] ?? {}).join(", ")}. No data has been shared.`
                    )}
                  </p>
                </div>}
              </div>
            </>}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
              {step !== 0 && (
                <Button variant="ghost" onClick={() => go(step - 1)}>
                  <ArrowLeft aria-hidden="true" />{t("Quay lại", "Back")}
                </Button>
              )}
              {step < 2 ? (
                <Button size="lg" className="ml-auto" onClick={() => go(step + 1)}>
                  {step === 0
                    ? t("Chạy kiểm tra cục bộ", "Run local check")
                    : t("Xem trước danh sách đi chợ", "Preview shopping list")}{" "}
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Button onClick={() => { setEggAllergy(false); go(0); }}>
                  {t("Bắt đầu lại", "Start again")} <RotateCcw aria-hidden="true" />
                </Button>
              )}
            </div>
          </section>
        </div>
        <p className="mt-5 text-xs leading-5 text-muted-foreground">
          {t(
            "Nguyên mẫu giáo dục. Quy tắc có thể bỏ sót thành phần và không thể khẳng định món ăn an toàn. Hãy đối chiếu nhãn gốc và tham khảo chuyên gia y tế.",
            "Educational prototype. Rules can miss ingredients and cannot establish that a food is safe. Check the original label and seek qualified medical guidance."
          )}
        </p>
      </div>
    </div>
  );
}
