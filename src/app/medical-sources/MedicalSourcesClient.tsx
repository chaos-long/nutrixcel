"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale";
import { formatCitationYear } from "@/lib/i18n/presentation";
import { translateDomainText } from "@/lib/i18n/text";
import {
  CITATIONS,
  CONDITIONS_LIST,
  MEDICAL_DISCLAIMER,
} from "@/lib/medical/conditions";
import {
  MEDICATION_INTERACTION_RULES,
  MEDICATIONS_LIST,
} from "@/lib/medical/medications";
import { CONTRAINDICATION_RULES } from "@/lib/medical/rules";

export function MedicalSourcesClient() {
  const { locale, t } = useLocale();
  const citationList = Object.values(CITATIONS);

  return (
    <div className="nx-wrap space-y-7 py-6 sm:py-8">
      <header className="flex flex-col gap-4 border-t-2 border-foreground pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="nx-title text-foreground">
            {t(
              "Nguồn tham khảo và quy tắc kiểm tra",
              "Medical sources and screening rules"
            )}
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            {t(
              "Các tài liệu tham khảo cung cấp bối cảnh dinh dưỡng và tương tác thuốc. Mức cảnh báo, từ khóa và mốc so sánh do dự án xây dựng, chưa được đối chiếu đầy đủ với từng khuyến nghị và chưa được thẩm định lâm sàng.",
              "Reference documents provide nutrition and drug-interaction context. Severity levels, keywords, and comparison thresholds are defined by this project and have not been clinically validated."
            )}
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href="/">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t("Về trang khám phá", "Back to home")}
          </Link>
        </Button>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-6 space-y-2">
          <p className="text-xs font-semibold text-neutral-400">
            {t("Lớp 1 · Xử lý ngôn ngữ", "Layer 1 · Ingredient extraction")}
          </p>
          <h2 className="text-lg font-bold text-neutral-900">
            {t("Xác nhận nguyên liệu", "Confirm ingredients")}
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            {t(
              "Dùng công thức mẫu, nhập tay hoặc xem lại gợi ý từ AI khi bạn đồng ý gửi. Công thức có thể khác món thực tế.",
              "Use sample recipes, manual entry, or review AI suggestions when you consent to send a dish. Recipes may differ from actual preparations."
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-6 space-y-2">
          <p className="text-xs font-semibold text-emerald-700">
            {t("Lớp 2 · Đối chiếu trên thiết bị", "Layer 2 · On-device screening")}
          </p>
          <h2 className="text-lg font-bold text-neutral-900">
            {t("Tìm thành phần cần chú ý", "Flag items to review")}
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            {locale === "en" ? (
              <>
                The app matches ingredient names and tags against your profile and marks each as{" "}
                <strong>Blocked</strong>, <strong>Caution</strong>, or{" "}
                <strong>No warning</strong>. It can miss ingredients, aliases, or cross-contact risks.
              </>
            ) : (
              <>
                Ứng dụng so tên và thuộc tính nguyên liệu với hồ sơ, rồi hiển thị mức{" "}
                <strong>Chặn</strong>, <strong>Hạn chế</strong> hoặc{" "}
                <strong>Chưa có cảnh báo</strong>. Có thể bỏ sót thành phần, cách gọi khác hoặc nguy cơ nhiễm chéo.
              </>
            )}
          </p>
        </div>
      </section>

      <Alert variant="caution">
        <div>
          <AlertTitle>{t("Giới hạn của kết quả", "Limitations of results")}</AlertTitle>
          <AlertDescription>{translateDomainText(MEDICAL_DISCLAIMER, locale)}</AlertDescription>
        </div>
      </Alert>

      {/* Drug-Food Interactions */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">
          {t(
            `Quy tắc đối chiếu thuốc – thực phẩm (${MEDICATION_INTERACTION_RULES.length} luật)`,
            `Drug–food interaction rules (${MEDICATION_INTERACTION_RULES.length} rules)`
          )}
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {MEDICATIONS_LIST.map((med) => {
            const rules = MEDICATION_INTERACTION_RULES.filter(
              (r) => r.medicationId === med.id
            );
            return (
              <div
                key={med.id}
                className="rounded-2xl border border-neutral-200/80 bg-white p-5 space-y-3"
              >
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    {translateDomainText(med.name, locale)}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {translateDomainText(med.examples, locale)} · {translateDomainText(med.usedFor, locale)}
                  </p>
                </div>
                {rules.map((rule) => {
                  const cite = CITATIONS[rule.citationId];
                  return (
                    <div
                      key={rule.id}
                      className="rounded-xl bg-indigo-50/60 p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          variant={
                            rule.severity === "blocked" ? "blocked" : "caution"
                          }
                        >
                          {rule.severity === "blocked"
                            ? t("Chặn", "Blocked")
                            : t("Cảnh báo", "Caution")}
                        </Badge>
                        {cite && (
                          <a
                            href={cite.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
                          >
                            {translateDomainText(cite.shortLabel, locale)}
                            <ExternalLink className="size-2.5" />
                          </a>
                        )}
                      </div>
                      <p className="font-semibold text-neutral-900">
                        {translateDomainText(rule.title, locale)}
                      </p>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {/* Chronic Conditions Rulebook */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">
          {t(
            `Quy tắc đối chiếu theo ${CONDITIONS_LIST.length} nhóm bệnh (${CONTRAINDICATION_RULES.length} luật)`,
            `Condition screening rules across ${CONDITIONS_LIST.length} conditions (${CONTRAINDICATION_RULES.length} rules)`
          )}
        </h2>
        <div className="rounded-2xl border border-neutral-200/80 bg-white px-6">
          <Accordion type="multiple" defaultValue={["ckd", "diabetes"]}>
            {CONDITIONS_LIST.map((cond) => {
              const rules = CONTRAINDICATION_RULES.filter(
                (r) => r.conditionId === cond.id
              );
              return (
                <AccordionItem key={cond.id} value={cond.id}>
                  <AccordionTrigger>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span>{translateDomainText(cond.name, locale)}</span>
                      <span className="text-xs font-normal text-neutral-400">
                        {locale === "vi" ? `${cond.englishName} · ` : ""}
                        {t(`${rules.length} quy tắc`, `${rules.length} ${rules.length === 1 ? "rule" : "rules"}`)}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-3">
                    <p className="text-neutral-600">{translateDomainText(cond.summary, locale)}</p>
                    <div className="space-y-2.5">
                      {rules.map((rule) => {
                        const cite = CITATIONS[rule.citationId];
                        return (
                          <div
                            key={rule.id}
                            className="rounded-xl bg-neutral-50 p-3.5 space-y-1.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant={
                                    rule.severity === "blocked"
                                      ? "blocked"
                                      : "caution"
                                  }
                                >
                                  {rule.severity === "blocked"
                                    ? t("Chặn", "Blocked")
                                    : t("Hạn chế", "Caution")}
                                </Badge>
                                <span className="font-semibold text-neutral-900">
                                  {translateDomainText(rule.title, locale)}
                                </span>
                              </div>
                              {cite && (
                                <a
                                  href={cite.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
                                >
                                  {translateDomainText(cite.shortLabel, locale)}
                                  <ExternalLink className="size-2.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      </section>

      {/* Authoritative References */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">
          {t(
            `Tài liệu tham chiếu (${citationList.length})`,
            `Reference documents (${citationList.length})`
          )}
        </h2>
        <p className="text-sm text-neutral-600">
          {t(
            "Mỗi tài liệu nêu phạm vi tham khảo riêng. Ngày truy cập được ghi khi chưa xác định được năm xuất bản.",
            "Each source defines its own scope. Access dates are shown when a publication year is unavailable."
          )}
        </p>
        <div className="rounded-2xl border border-neutral-200/80 bg-white divide-y divide-neutral-100">
          {citationList.map((cite) => (
            <div
              key={cite.id}
              className="flex flex-col gap-1.5 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-neutral-900">
                    {translateDomainText(cite.shortLabel, locale)}
                  </span>
                  <span className="text-neutral-300">·</span>
                  <span className="text-neutral-500">
                    {translateDomainText(cite.organization, locale)} ({formatCitationYear(cite.year, locale)})
                  </span>
                </div>
                <p className="text-sm font-medium text-neutral-900">
                  {translateDomainText(cite.title, locale)}
                </p>
                <p className="text-xs text-neutral-500">
                  {translateDomainText(cite.keyThreshold, locale)}
                </p>
              </div>
              <a
                href={cite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-neutral-800 hover:underline pt-1"
              >
                {t("Nguồn gốc", "Original source")}
                <ExternalLink className="size-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
