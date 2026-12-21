"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, Cloud, ListPlus, ScanBarcode, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ActiveConditionsBar } from "@/components/analyzer/ActiveConditionsBar";
import { AdaptedRecipeSteps } from "@/components/analyzer/AdaptedRecipeSteps";
import { AnalysisLoadingState } from "@/components/analyzer/AnalysisLoadingState";
import { DishConsent } from "@/components/analyzer/DishConsent";
import { DishSearchBox, type SearchInput } from "@/components/analyzer/DishSearchBox";
import { FeaturedDishGrid } from "@/components/analyzer/FeaturedDishGrid";
import { IngredientAuditList } from "@/components/analyzer/IngredientAuditList";
import { IngredientEditor } from "@/components/analyzer/IngredientEditor";
import { NutritionImpactCard } from "@/components/analyzer/NutritionImpactCard";
import { LandingDashboard } from "@/components/analyzer/LandingDashboard";
import { VerdictBanner } from "@/components/analyzer/VerdictBanner";
import { ShoppingListPanel } from "@/components/shopping/ShoppingListPanel";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { CURATED_DEMO_COUNT, detectLikelyPackagedProduct, findDemoDishDecomposition, getDemoSuggestions } from "@/lib/ai/demo-recipes";
import { ingredientsFromDishName } from "@/lib/ai/dish-name-ingredients";
import { aiProviderLabel, analyzeDishClient, getAiStatusClient, type ExtractedDish, type LiveAiProvider } from "@/lib/client-api";
import { useLocale } from "@/lib/i18n/locale";
import { getBilingualText, translateDomainText } from "@/lib/i18n/text";
import { runMedicalGuardrail } from "@/lib/medical/guardrail-engine";
import type { MealTrayDishEntry } from "@/lib/medical/meal-tray";
import type { RawDishDecomposition } from "@/lib/medical/types";

interface ReviewedDish extends ExtractedDish {
  fromName?: boolean;
}

interface LoadedDish extends ReviewedDish {
  id: string;
}

type View =
  | { kind: "search" }
  | { kind: "unmatched"; candidate?: RawDishDecomposition; message?: string }
  | { kind: "loading" }
  | { kind: "result"; dish: LoadedDish };

const initialQuery: SearchInput = { dishName: "", servings: 2 };

function sample(decomposition: RawDishDecomposition): ExtractedDish {
  return { decomposition, providerLabel: "Công thức mẫu", sourceMode: "demo_offline" };
}

export default function HomePage() {
  const { locale, t } = useLocale();
  const { profile, activeMembers, recordRecentDish, isSample, useSampleProfile: loadSample } = useHealthProfile();
  const [query, setQuery] = React.useState(initialQuery);
  const [view, setView] = React.useState<View>({ kind: "search" });
  const [edit, setEdit] = React.useState<ReviewedDish | null>(null);
  const [consentProvider, setConsentProvider] = React.useState<LiveAiProvider | null>(null);
  const [provider, setProvider] = React.useState<LiveAiProvider | null>(null);
  const [substitutes, setSubstitutes] = React.useState(new Set<string>());
  const [tray, setTray] = React.useState<(LoadedDish & { swaps: string[] })[]>([]);
  const abort = React.useRef<AbortController | null>(null);
  const hasProfile = Boolean(profile.conditions.length || profile.medications.length || profile.allergies.length);
  const current = view.kind === "result" ? view.dish : null;

  React.useEffect(() => {
    const check = new AbortController();
    getAiStatusClient(check.signal).then(status => {
      if (!check.signal.aborted && status.hasServerKey && status.configuredProvider !== "demo") setProvider(status.configuredProvider);
    }).catch(() => { if (!check.signal.aborted) setProvider(null); });
    return () => { check.abort(); abort.current?.abort(); };
  }, []);

  React.useEffect(() => {
    if (view.kind === "result" || view.kind === "unmatched") {
      document.getElementById(view.kind === "result" ? "dish-result" : "search-help")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [view]);

  const audit = React.useCallback((dish: LoadedDish) => runMedicalGuardrail({
    decomposition: dish.decomposition,
    activeConditions: profile.conditions,
    activeMedications: profile.medications,
    activeAllergies: profile.allergies,
    activeMembers,
    sourceMode: dish.sourceMode,
    providerLabel: dish.providerLabel,
  }), [activeMembers, profile.conditions, profile.medications, profile.allergies]);
  const result = React.useMemo(() => current && audit(current), [audit, current]);
  const evaluatedTray: MealTrayDishEntry[] = React.useMemo(() => tray.map(item => ({
    trayItemId: item.id, acceptedSubstituteIds: item.swaps, result: audit(item),
  })), [tray, audit]);
  const inTray = tray.some(item => item.id === current?.id);

  function showDish(input: ReviewedDish, replaceId?: string) {
    const { dishName, servings } = input.decomposition;
    const id = replaceId ?? `${dishName.toLowerCase()}-${servings}`;
    const dish = { ...input, id };
    setQuery({ dishName, servings });
    setSubstitutes(new Set<string>());
    setView({ kind: "result", dish });
    setEdit(null);
    setTray(items => items.map(item => item.id === id ? { ...dish, swaps: [] } : item));
    recordRecentDish(dishName);
  }

  function search(input: SearchInput) {
    setQuery(input);
    const match = findDemoDishDecomposition(input.dishName, input.servings);
    if (match?.exactMatch) showDish(sample(match.decomposition));
    else setView({ kind: "unmatched", candidate: match?.decomposition });
  }

  function startOver(clear: boolean) {
    abort.current?.abort();
    if (clear) setQuery(initialQuery);
    setView({ kind: "search" });
    window.scrollTo({ top: 0 });
    if (!clear) requestAnimationFrame(() => document.querySelector<HTMLInputElement>('input[type="search"]')?.select());
  }

  async function askAi(extraNotes?: string) {
    if (!consentProvider) return;
    setConsentProvider(null);
    const controller = new AbortController();
    abort.current = controller;
    setView({ kind: "loading" });
    try {
      const dish = await analyzeDishClient({ ...query, extraNotes, consent: true, provider: consentProvider }, controller.signal);
      if (controller.signal.aborted) return;
      setView({ kind: "search" });
      if (dish.sourceMode === "demo_offline") dish.providerLabel = "AI không khả dụng · Công thức mẫu";
      setEdit(dish);
    } catch (error) {
      if (!controller.signal.aborted) setView({ kind: "unmatched", message:
        error instanceof Error ? error.message : t("Không nhận được kết quả. Vui lòng thử lại.", "No result received. Please try again.") });
    }
  }

  function toggleSubstitute(id: string) {
    const next = new Set(substitutes);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSubstitutes(next);
    setTray(items => items.map(item => item.id === current?.id ? { ...item, swaps: [...next] } : item));
  }

  function toggleTray() {
    if (!current) return;
    if (inTray) setTray(tray.filter(item => item.id !== current.id));
    else if (tray.length < 4) setTray([...tray, { ...current, swaps: [...substitutes] }]);
    else toast.error(t("Mỗi mâm cơm chứa tối đa 4 món.", "A meal tray can hold up to 4 dishes."));
  }

  const onChange = (input: SearchInput) => {
    setQuery(input);
    if (view.kind === "unmatched") setView({ kind: "search" });
  };
  const namedIngredients = React.useMemo(() => view.kind === "unmatched"
    ? ingredientsFromDishName(query.dishName) : [], [query.dishName, view.kind]);
  const packagedQuery = view.kind === "unmatched" && detectLikelyPackagedProduct(query.dishName);
  const manual = (fromName: boolean) => setEdit({
    ...sample({ dishName: query.dishName, servings: query.servings,
      ingredients: fromName ? namedIngredients : [], steps: [],
      summary: "", prepTimeMinutes: 0, cookTimeMinutes: 0, itemType: "cooked_dish" }),
    providerLabel: fromName ? "Tách từ tên món trên thiết bị" : "Tự nhập",
    fromName,
  });
  const compact = view.kind === "unmatched" || view.kind === "loading";
  const aiButton = !!provider && (
    <Button
      type="button"
      variant={view.kind === "unmatched" && !packagedQuery && !namedIngredients.length ? "default" : "outline"}
      size="sm"
      onClick={() => setConsentProvider(provider)}
    >
      <Cloud aria-hidden="true" />{t("Tách bằng AI", "Extract with AI")}
    </Button>
  );
  const missingQuantities = Boolean(
    current &&
    (current.fromName || current.sourceMode === "live_ai") &&
    result?.ingredients.some(i => i.amount === null || !Number.isFinite(i.amount) || i.amount <= 0 || !i.unit.trim())
  );

  return (
    <div className="nx-wrap pb-4">
      {edit && <IngredientEditor dish={edit.decomposition} fromName={edit.fromName} isAiDraft={edit.sourceMode === "live_ai"} onCancel={() => setEdit(null)}
        onAccept={(decomposition, changed) => showDish({
          ...edit,
          decomposition,
          providerLabel: changed && !edit.fromName && edit.providerLabel !== "Tự nhập" ? "Đã chỉnh sửa trên thiết bị" : edit.providerLabel,
        }, current?.id)} />}
      {consentProvider && <DishConsent query={query} provider={aiProviderLabel(consentProvider)} onCancel={() => setConsentProvider(null)} onConfirm={askAi} />}
      {current && result ? (
        <div className="space-y-2.5 pt-2 sm:space-y-4 sm:pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <button type="button" className="nx-link gap-1.5" onClick={() => startOver(true)}>
              <ArrowLeft size={15} aria-hidden="true" />{t("Tất cả món ăn", "All dishes")}
            </button>
            <button type="button" className="nx-link gap-1.5" onClick={() => startOver(false)}>
              <Search size={15} aria-hidden="true" />{t("Tìm món khác", "Search another dish")}
            </button>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
            <div className="min-w-0 space-y-2.5 sm:space-y-3.5">
              <VerdictBanner result={result} inMealTray={inTray} onAddToMealTray={toggleTray} onEdit={() => setEdit(current)} hasProfile={hasProfile} />
              {current.sourceMode === "live_ai" && (
                <p role="note" className="rounded-md border border-caution/30 bg-caution-bg px-3 py-2 text-xs leading-5 text-caution">
                  {t(
                    `Bản nháp từ AI (${current.providerLabel}). Nguyên liệu và định lượng có thể chưa chính xác — hãy đối chiếu trước khi nấu hoặc ghi nhật ký.`,
                    `AI draft (${current.providerLabel}). Ingredients and amounts may be approximate — verify before cooking or logging.`
                  )}
                </p>
              )}
              {current.fromName && <p className="rounded-md border border-caution/25 bg-caution-bg px-3 py-2 text-xs leading-5 text-caution">
                {t(
                  "Chỉ kiểm tra nguyên liệu đã xác nhận. Kiểm tra thêm dầu, gia vị và nước sốt.",
                  "Only confirmed ingredients are checked. Also check oil, seasoning, and sauces."
                )}
              </p>}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-border pt-2">
                <ActiveConditionsBar />
                {!isSample && !hasProfile && (
                  <button type="button" className="nx-link text-xs" onClick={loadSample}>{t("Dùng hồ sơ mẫu", "Use sample profile")}</button>
                )}
              </div>
              <IngredientAuditList
                key={current.id}
                packaged={result.itemType === "beverage_packaged"}
                ingredients={result.ingredients}
                acceptedSubstitutes={substitutes}
                onToggleSubstitute={toggleSubstitute}
                navigation={
                  <nav aria-label={t("Đi đến nội dung phân tích", "Jump to analysis section")} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a href="#nutrition-result" className="nx-link text-xs">{t("Dinh dưỡng & nhật ký", "Nutrition & diary")}</a>
                    {result.itemType !== "beverage_packaged" && (
                      <a href="#shopping-result" className="nx-link text-xs lg:hidden">{t("Đi chợ", "Shopping")}</a>
                    )}
                  </nav>
                }
              />
              {(result.steps.length > 0 || result.summary) && <details className="group border-t border-border py-3">
                <summary className="flex items-center justify-between text-sm font-semibold text-foreground">
                  {result.steps.length ? t("Cách nấu và điều chỉnh", "Cooking steps and adjustments") : t("Mô tả sản phẩm", "Product description")}<ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
                </summary>
                {result.summary && <p className="my-3 text-sm leading-6 text-muted-foreground">{getBilingualText(result.summary, result.summaryEn, locale)}</p>}
                {result.steps.length > 0 && <AdaptedRecipeSteps steps={result.steps} ingredients={result.ingredients}
                  acceptedSubstitutes={substitutes} familySplitGuide={result.familySplitGuide} itemType={result.itemType} />}
              </details>}
              <div id="nutrition-result" tabIndex={-1}>
              {missingQuantities ? (
                <section className="space-y-2 border-t-2 border-foreground pt-3">
                  <h2 className="nx-heading">{t("Chưa đủ định lượng để ước tính dinh dưỡng", "Missing quantities for nutrition estimate")}</h2>
                  <p className="text-sm leading-6 text-muted-foreground">{t("Điền lượng và đơn vị của từng nguyên liệu cho cả món trước khi ghi nhật ký.", "Fill in the amount and unit for each ingredient before logging.")}</p>
                  <Button size="sm" variant="outline" onClick={() => setEdit(current)}>{t("Bổ sung định lượng", "Add quantities")}</Button>
                </section>
              ) : <NutritionImpactCard result={result} acceptedSubstitutes={substitutes} />}
              </div>
              {aiButton}
              <p className="text-xs leading-5 text-muted-foreground">{translateDomainText(result.disclaimer, locale)}</p>
            </div>
            {result.itemType === "beverage_packaged" ? (
              <aside className="space-y-3 rounded-lg border border-border bg-surface p-5">
                <h2 className="font-semibold text-foreground">{t("Sản phẩm đóng gói", "Packaged product")}</h2>
                <p className="text-sm leading-6 text-muted-foreground">{t("Không thể thay riêng từng thành phần trong lon. Kiểm tra nhãn gốc để đối chiếu đúng phiên bản và khẩu phần.", "Individual ingredients inside a can cannot be swapped. Check the physical label for the exact variant and serving.")}</p>
                <Button asChild size="sm"><Link href="/scanner"><ScanBarcode aria-hidden="true" />{t("Soi nhãn thực tế", "Scan physical label")}</Link></Button>
              </aside>
            ) : <ShoppingListPanel key={current.id} dishName={result.dishName} servings={result.servings}
              activeConditions={result.activeConditions} activeMedications={result.activeMedications}
              ingredients={result.ingredients} acceptedSubstitutes={substitutes} onToggleSubstitute={toggleSubstitute}
              mealTray={evaluatedTray} onRemoveFromTray={id => setTray(items => items.filter(item => item.id !== id))} />}
          </div>
        </div>
      ) : !compact ? (
        <LandingDashboard servings={query.servings} onSelectDish={dishName => search({ dishName, servings: query.servings })}>
          <DishSearchBox value={query} onChange={onChange} onAnalyze={search} loading={false} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <ActiveConditionsBar />
            {!isSample && !hasProfile && (
              <button type="button" onClick={loadSample} className="nx-link text-xs">
                {t("Dùng hồ sơ mẫu", "Use sample profile")}
              </button>
            )}
          </div>
        </LandingDashboard>
      ) : (
        <div className="space-y-6 pt-4 sm:space-y-8 sm:pt-7">
          <section className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
            <button type="button" className="nx-link gap-1.5" onClick={() => startOver(true)}>
              <ArrowLeft size={15} aria-hidden="true" />{t("Tất cả món ăn", "All dishes")}
            </button>
            <DishSearchBox value={query} onChange={onChange} onAnalyze={search} loading={view.kind === "loading"} />
            {view.kind === "loading" && <AnalysisLoadingState dishName={query.dishName} onCancel={() => startOver(false)} />}
            {view.kind === "unmatched" && (
              <div className="space-y-4 rounded-lg border border-border border-t-2 border-t-foreground bg-surface p-5 sm:p-6">
                <h1 id="search-help" tabIndex={-1} className="font-display text-2xl font-medium leading-tight text-foreground">
                  {view.message || (namedIngredients.length
                    ? t(`Nhận ra ${namedIngredients.length} nguyên liệu trong “${query.dishName}”`, `Recognized ${namedIngredients.length} ingredients in “${query.dishName}”`)
                    : t(`Chưa có công thức khớp với “${query.dishName}”`, `No saved recipe matches “${query.dishName}”`))}
                </h1>
                {namedIngredients.length > 0 ? (
                  <div className="space-y-4">
                    <ul className="flex flex-wrap gap-2" aria-label={t("Nguyên liệu nhận ra từ tên món", "Ingredients recognized from dish name")}>
                      {namedIngredients.map(item => <li key={item.id} className="rounded-sm border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground">{translateDomainText(item.name, locale)}</li>)}
                    </ul>
                    <p className="text-sm leading-6 text-muted-foreground">{t("Đây là bản nháp từ tên món. Kiểm tra lại và thêm nguyên liệu còn thiếu, kể cả dầu, gia vị và nước sốt.", "This is a draft parsed from the dish name. Verify and add missing items, including oil, seasonings, and sauces.")}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => manual(true)}>{t("Xem và bổ sung nguyên liệu", "Review and add ingredients")}</Button>
                      {provider && (
                        <Button type="button" variant="outline" onClick={() => setConsentProvider(provider)}>
                          <Cloud aria-hidden="true" />{t("Tách bằng AI", "Extract with AI")}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : packagedQuery ? (
                  <p className="text-sm leading-6 text-foreground">{t("Với đồ đóng gói, hãy soi nhãn để kiểm tra đúng thành phần và phiên bản sản phẩm.", "For packaged products, scan the label to check the exact ingredients and variant.")}</p>
                ) : (
                  <p className="text-sm leading-6 text-foreground">{t("Tên món chưa cho biết đủ thành phần. Thử tên cụ thể hơn như “gà xào sả ớt” hoặc nhập danh sách nguyên liệu của bạn.", "The dish name alone does not list enough ingredients. Try a more specific name or enter your ingredient list.")}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {!namedIngredients.length && !packagedQuery && provider && aiButton}
                  <Button size="sm" variant="outline" onClick={() => manual(false)}><ListPlus aria-hidden="true" />{t("Tự nhập nguyên liệu", "Enter ingredients manually")}</Button>
                  <Button asChild size="sm" variant={packagedQuery ? "default" : "outline"}><Link href="/scanner"><ScanBarcode aria-hidden="true" />{t("Soi nhãn", "Scan label")}</Link></Button>
                  {packagedQuery && provider && aiButton}
                </div>
                {!view.message && !provider && (
                  <p role="status" className="rounded-md border border-border bg-muted/60 px-3 py-2 text-xs leading-5 text-muted-foreground">
                    {t(
                      `AI tách công thức chưa được kích hoạt hoặc đang ngoại tuyến. Chế độ trên máy có ${CURATED_DEMO_COUNT} công thức mẫu — bạn vẫn có thể tự nhập nguyên liệu hoặc soi nhãn sản phẩm.`,
                      `AI recipe extraction is unavailable or offline. Local mode includes ${CURATED_DEMO_COUNT} sample recipes — you can still enter ingredients manually or scan a product label.`
                    )}
                  </p>
                )}
                {view.candidate && (
                  <div className="space-y-2 border-t border-border pt-4">
                    <p className="text-sm leading-6 text-foreground">{t("Có một công thức gần giống. Chỉ dùng nếu thành phần đúng với món của bạn.", "A similar recipe was found. Use it only if the ingredients match your dish.")}</p>
                    <button type="button" className="rounded-md border border-input bg-surface px-4 py-2.5 text-left text-sm font-semibold text-primary hover:bg-muted hover:underline"
                      onClick={() => { if (view.candidate) showDish(sample(view.candidate)); }}>{t(`Dùng mẫu ${view.candidate.dishName}`, `Use sample ${translateDomainText(view.candidate.dishName, "en")}`)}</button>
                  </div>
                )}
                {!view.candidate && !view.message && !packagedQuery && !namedIngredients.length && <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {getDemoSuggestions(query.dishName, 4).map(name => (
                    <button type="button" className="nx-link text-xs" key={name}
                      onClick={() => search({ dishName: name, servings: query.servings })}>{translateDomainText(name, locale)}</button>
                  ))}
                </div>}
              </div>
            )}
          </section>
          {view.kind !== "loading" && <FeaturedDishGrid onSelectDish={dishName => search({ dishName, servings: query.servings })} />}
        </div>
      )}
    </div>
  );
}
