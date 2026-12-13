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

export default function MedicalSourcesPage() {
  const citationList = Object.values(CITATIONS).filter(
    (c) => c.id !== "allergy_standard"
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 space-y-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Cơ sở y khoa &amp; Bộ luật kiểm duyệt
          </h1>
          <p className="max-w-2xl text-sm text-neutral-500">
            NutriXcel tách biệt hoàn toàn{" "}
            <strong className="text-neutral-800">AI tách nguyên liệu</strong>{" "}
            khỏi{" "}
            <strong className="text-neutral-800">
              Bộ luật Y khoa &amp; Tương tác thuốc xác định
            </strong>{" "}
            có dẫn nguồn công khai.
          </p>
        </div>

        <Link href="/">
          <Button variant="outline" size="sm" className="gap-1.5 rounded-full">
            <ArrowLeft className="size-3.5" />
            Về trang khám phá
          </Button>
        </Link>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-6 space-y-2">
          <p className="text-xs font-semibold text-neutral-400">
            Lớp 1 · Xử lý ngôn ngữ
          </p>
          <h2 className="text-lg font-bold text-neutral-900">
            AI chỉ tách nguyên liệu &amp; cách nấu
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            AI nhận tên món ăn người dùng muốn nấu, liệt kê đầy đủ thành phần
            truyền thống, định lượng và hướng dẫn chế biến. Mô hình ngôn ngữ
            không giữ quyền phán quyết y tế.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-6 space-y-2">
          <p className="text-xs font-semibold text-emerald-700">
            Lớp 2 · Phán quyết xác định
          </p>
          <h2 className="text-lg font-bold text-neutral-900">
            Bộ luật Y khoa &amp; Tương tác thuốc độc lập
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Mọi nguyên liệu đi qua bộ đối chiếu 3 tầng (từ khóa bảo toàn dấu
            tiếng Việt, từ điển đa âm tiết và nhãn sinh hóa) để gắn mức{" "}
            <strong>Chặn</strong>, <strong>Hạn chế</strong> hoặc{" "}
            <strong>An toàn</strong> kèm nguồn tham chiếu kiểm chứng được.
          </p>
        </div>
      </section>

      <Alert variant="caution">
        <div>
          <AlertTitle>Phạm vi áp dụng &amp; Miễn trừ trách nhiệm</AlertTitle>
          <AlertDescription>{MEDICAL_DISCLAIMER}</AlertDescription>
        </div>
      </Alert>

      {/* Drug-Food Interactions */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">
          Bộ luật Tương tác Thuốc – Thực phẩm ({MEDICATION_INTERACTION_RULES.length} luật)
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
                    {med.name}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {med.examples} · {med.usedFor}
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
                          {rule.severity === "blocked" ? "Chặn" : "Cảnh báo"}
                        </Badge>
                        {cite && (
                          <a
                            href={cite.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
                          >
                            {cite.shortLabel}
                            <ExternalLink className="size-2.5" />
                          </a>
                        )}
                      </div>
                      <p className="font-semibold text-neutral-900">
                        {rule.title}
                      </p>
                      <p className="text-neutral-600 leading-relaxed">
                        {rule.mechanism}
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
          Bộ luật Dinh dưỡng theo 7 Bệnh nền ({CONTRAINDICATION_RULES.length} luật)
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
                      <span>{cond.name}</span>
                      <span className="text-xs font-normal text-neutral-400">
                        {cond.englishName} · {rules.length} quy tắc
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-3">
                    <p className="text-neutral-600">{cond.summary}</p>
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
                                    ? "Chặn"
                                    : "Hạn chế"}
                                </Badge>
                                <span className="font-semibold text-neutral-900">
                                  {rule.title}
                                </span>
                              </div>
                              {cite && (
                                <a
                                  href={cite.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
                                >
                                  {cite.shortLabel}
                                  <ExternalLink className="size-2.5" />
                                </a>
                              )}
                            </div>
                            <p className="text-neutral-600">{rule.mechanism}</p>
                            <p className="text-neutral-800">
                              <span className="font-semibold">Xử lý:</span>{" "}
                              {rule.actionableAdvice}
                            </p>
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
          Tài liệu tham chiếu ({citationList.length})
        </h2>
        <div className="rounded-2xl border border-neutral-200/80 bg-white divide-y divide-neutral-100">
          {citationList.map((cite) => (
            <div
              key={cite.id}
              className="flex flex-col gap-1.5 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-neutral-900">
                    {cite.shortLabel}
                  </span>
                  <span className="text-neutral-300">·</span>
                  <span className="text-neutral-500">
                    {cite.organization} ({cite.year})
                  </span>
                </div>
                <p className="text-sm font-medium text-neutral-900">
                  {cite.title}
                </p>
                <p className="text-xs text-neutral-500">{cite.keyThreshold}</p>
              </div>
              <a
                href={cite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-neutral-800 hover:underline pt-1"
              >
                Nguồn gốc
                <ExternalLink className="size-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
