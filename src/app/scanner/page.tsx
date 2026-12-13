"use client";

import * as React from "react";
import {
  Barcode,
  Camera,
  ExternalLink,
  FileText,
  Loader2,
  ScanLine,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActiveConditionsBar } from "@/components/analyzer/ActiveConditionsBar";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { SAMPLE_VN_LABELS } from "@/lib/medical/additives";
import {
  auditPackagedLabel,
  type LabelNutritionPer100g,
} from "@/lib/medical/label-scanner";
import { cn } from "@/lib/utils";

export default function ScannerPage() {
  const { profile } = useHealthProfile();

  const [productName, setProductName] = React.useState(
    SAMPLE_VN_LABELS[0].productName
  );
  const [ingredientsText, setIngredientsText] = React.useState(
    SAMPLE_VN_LABELS[0].ingredientsText
  );
  const [nutritionPer100g, setNutritionPer100g] = React.useState<
    LabelNutritionPer100g | undefined
  >(SAMPLE_VN_LABELS[0].nutritionPer100g);

  const [barcodeInput, setBarcodeInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // Real-time deterministic additive + disease + drug audit (<1ms)
  const auditResult = React.useMemo(
    () =>
      auditPackagedLabel({
        productName,
        ingredientsText,
        nutritionPer100g,
        activeConditions: profile.conditions,
        activeMedications: profile.medications,
        activeAllergies: profile.allergies,
      }),
    [
      productName,
      ingredientsText,
      nutritionPer100g,
      profile.conditions,
      profile.medications,
      profile.allergies,
    ]
  );

  const flaggedTokenSet = React.useMemo(() => {
    const map = new Map<string, "blocked" | "caution">();
    for (const f of auditResult.findings) {
      if (map.get(f.token) === "blocked") continue;
      map.set(f.token, f.severity);
    }
    return map;
  }, [auditResult.findings]);

  const handleLoadSample = (sample: (typeof SAMPLE_VN_LABELS)[number]) => {
    setProductName(sample.productName);
    setIngredientsText(sample.ingredientsText);
    setNutritionPer100g(sample.nutritionPer100g);
    toast.success(`Đã nạp nhãn mẫu: ${sample.productName}`);
  };

  const handleLookupBarcode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/scan-label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "barcode", barcode: code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tìm thấy mã vạch.");

      setProductName(data.productName || `Sản phẩm ${code}`);
      setIngredientsText(
        data.ingredientsText ||
          "Chưa có dữ liệu chi tiết thành phần từ Open Food Facts."
      );
      setNutritionPer100g(data.nutritionPer100g);
      toast.success(`Đã tra được sản phẩm: ${data.productName}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi khi tra cứu mã vạch."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Vui lòng chọn ảnh dưới 4MB.");
      return;
    }

    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
        reader.readAsDataURL(file);
      });

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (profile.customAi.apiKey.trim()) {
        headers["x-custom-ai-provider"] = profile.customAi.provider;
        headers["x-custom-ai-key"] = profile.customAi.apiKey.trim();
        if (profile.customAi.model.trim()) {
          headers["x-custom-ai-model"] = profile.customAi.model.trim();
        }
      }

      const res = await fetch("/api/scan-label", {
        method: "POST",
        headers,
        body: JSON.stringify({ mode: "image", imageDataUrl: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể đọc ảnh nhãn.");

      setProductName(data.productName || "Sản phẩm chụp nhãn");
      setIngredientsText(data.ingredientsText || "");
      setNutritionPer100g(data.nutritionPer100g);
      toast.success("Đã trích xuất bảng thành phần từ ảnh!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể trích xuất ảnh nhãn."
      );
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const verdictStyle =
    auditResult.verdict === "avoid"
      ? {
          badge: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
          dot: "bg-red-500",
          label: "Khuyên KHÔNG MUA",
        }
      : auditResult.verdict === "caution"
        ? {
            badge: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
            dot: "bg-amber-500",
            label: "Cân nhắc kỹ",
          }
        : {
            badge:
              "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
            dot: "bg-emerald-500",
            label: "An toàn",
          };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      <header className="space-y-4 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-bold text-neutral-900">
            Soi nhãn thực phẩm &amp; Phụ gia siêu thị
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-neutral-500">
            Phát hiện tức thì 15 tên đường ẩn (HFCS, maltodextrin), phụ gia
            Phốt-pho vô cơ (E338–E452) cho suy thận, chất điều vị Purin
            (E627/E631) cho Gout và tương tác thuốc.
          </p>
        </div>

        <ActiveConditionsBar />
      </header>

      <div className="grid gap-8 lg:grid-cols-[420px_1fr] items-start">
        {/* Left: Input Card */}
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-5">
          <Tabs defaultValue="text" className="w-full">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="text">
                <FileText className="size-3.5" />
                Nhãn &amp; Mẫu
              </TabsTrigger>
              <TabsTrigger value="barcode">
                <Barcode className="size-3.5" />
                Mã vạch
              </TabsTrigger>
              <TabsTrigger value="photo">
                <Camera className="size-3.5" />
                Ảnh nhãn
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Paste / Sample Labels */}
            <TabsContent value="text" className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">
                  Tên sản phẩm
                </label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="VD: Mì ăn liền, Xúc xích, Nước sốt..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">
                  Bảng thành phần (dán từ bao bì / sàn TMĐT)
                </label>
                <textarea
                  value={ingredientsText}
                  onChange={(e) => {
                    setIngredientsText(e.target.value);
                    setNutritionPer100g(undefined);
                  }}
                  rows={5}
                  placeholder="Dán danh sách thành phần, mã E / INS..."
                  className="w-full rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                />
              </div>

              <div className="space-y-2 border-t border-neutral-100 pt-3.5">
                <p className="text-xs font-semibold text-neutral-500">
                  Thử nhanh 5 nhãn sản phẩm siêu thị Việt Nam:
                </p>
                <div className="space-y-1.5">
                  {SAMPLE_VN_LABELS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleLoadSample(sample)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer",
                        productName === sample.productName
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 bg-neutral-50/70 text-neutral-800 hover:bg-neutral-100"
                      )}
                    >
                      <span className="font-medium truncate">
                        {sample.productName}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-[10px]",
                          productName === sample.productName
                            ? "text-neutral-300"
                            : "text-neutral-400"
                        )}
                      >
                        {sample.category}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: Barcode Lookup */}
            <TabsContent value="barcode" className="space-y-4">
              <form onSubmit={handleLookupBarcode} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-700">
                    Nhập mã vạch EAN-13 trên bao bì (8–14 số)
                  </label>
                  <Input
                    value={barcodeInput}
                    onChange={(e) =>
                      setBarcodeInput(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="VD: 8934563138165 hoặc 3017620422003"
                    inputMode="numeric"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={barcodeInput.length < 8 || busy}
                >
                  {busy ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Đang tra Open Food Facts...
                    </>
                  ) : (
                    <>
                      <ScanLine className="size-4" />
                      Tra mã vạch miễn phí
                    </>
                  )}
                </Button>
              </form>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Tra cứu trực tiếp từ cơ sở dữ liệu mở{" "}
                <strong>Open Food Facts</strong> (miễn phí, không cần API key).
                Nếu sản phẩm nội địa chưa có trên hệ thống mã vạch, bạn chuyển
                sang tab <strong>Ảnh nhãn</strong> hoặc{" "}
                <strong>Nhãn &amp; Mẫu</strong>.
              </p>
            </TabsContent>

            {/* Tab 3: Photo OCR */}
            <TabsContent value="photo" className="space-y-4">
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-8 text-center transition-colors hover:border-neutral-400 hover:bg-neutral-50 cursor-pointer">
                {busy ? (
                  <Loader2 className="size-7 animate-spin text-neutral-600" />
                ) : (
                  <Upload className="size-7 text-neutral-400" />
                )}
                <div className="text-sm font-semibold text-neutral-900">
                  {busy
                    ? "AI Vision đang đọc bảng thành phần..."
                    : "Chụp hoặc tải ảnh mặt sau bao bì"}
                </div>
                <p className="text-xs text-neutral-500 max-w-xs">
                  Hỗ trợ PNG/JPG dưới 4MB. Chụp rõ khu vực chữ &ldquo;Thành
                  phần / Ingredients&rdquo; (cần cấu hình Gemini/OpenAI Key).
                </p>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleUploadImage}
                  disabled={busy}
                  className="hidden"
                />
              </label>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right: Real-time Audit Results */}
        <div className="space-y-5 min-w-0">
          {/* Verdict Card */}
          <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 space-y-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                  verdictStyle.badge
                )}
              >
                <span className={cn("size-2 rounded-full", verdictStyle.dot)} />
                {verdictStyle.label}
              </span>
              <span className="text-xs text-neutral-400 tabular-nums">
                Đã quét {auditResult.parsedTokens.length} thành phần
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-neutral-900">
                {auditResult.productName}
              </h2>
              <p className="text-sm font-semibold text-neutral-800">
                {auditResult.verdictHeadline}
              </p>
              <p className="text-sm text-neutral-500 leading-relaxed">
                {auditResult.verdictSummary}
              </p>
            </div>

            {/* Per-100g Nutrition Traffic Lights */}
            {auditResult.trafficLights.length > 0 && (
              <div className="grid gap-2.5 border-t border-neutral-100 pt-4 sm:grid-cols-3">
                {auditResult.trafficLights.map((tl) => (
                  <div
                    key={tl.label}
                    className={cn(
                      "rounded-xl p-3 text-xs space-y-1",
                      tl.level === "high"
                        ? "bg-red-50/70 text-red-950"
                        : tl.level === "medium"
                          ? "bg-amber-50/70 text-amber-950"
                          : "bg-emerald-50/70 text-emerald-950"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium opacity-80">{tl.label}</span>
                      <span className="font-bold tabular-nums">
                        {tl.valueText}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">{tl.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detected Traps & Additive Findings */}
          {auditResult.findings.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-neutral-900">
                Cảnh báo phát hiện trên nhãn ({auditResult.findings.length})
              </h3>
              {auditResult.findings.map((finding) => (
                <article
                  key={finding.id}
                  className="rounded-2xl border border-neutral-200/80 bg-white p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          finding.sourceType === "medication"
                            ? "medication"
                            : finding.severity === "blocked"
                              ? "blocked"
                              : "caution"
                        }
                      >
                        {finding.codeLabel}
                      </Badge>
                      <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs font-semibold text-neutral-800">
                        {finding.token}
                      </span>
                    </div>
                    <a
                      href={finding.citation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 hover:underline"
                    >
                      {finding.citation.shortLabel}
                      <ExternalLink className="size-3" />
                    </a>
                  </div>

                  <p className="text-sm font-semibold text-neutral-900">
                    {finding.title}
                  </p>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {finding.mechanism}
                  </p>
                  <p className="text-xs text-neutral-900">
                    <span className="font-semibold">
                      Ảnh hưởng ({finding.affectedLabel}):
                    </span>{" "}
                    {finding.advice}
                  </p>
                </article>
              ))}
            </div>
          )}

          {/* Parsed label token breakdown */}
          {auditResult.parsedTokens.length > 0 && (
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Toàn bộ thành phần đã đọc trên nhãn
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {auditResult.parsedTokens.map((tok, i) => {
                  const sev = flaggedTokenSet.get(tok);
                  return (
                    <span
                      key={`${tok}-${i}`}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium",
                        sev === "blocked"
                          ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
                          : sev === "caution"
                            ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                            : "bg-neutral-100 text-neutral-700"
                      )}
                    >
                      {tok}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
