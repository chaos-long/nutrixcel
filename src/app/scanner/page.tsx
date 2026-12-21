"use client";

import * as React from "react";
import { Barcode, Camera, ExternalLink, FileText, Loader2, ScanLine, ShieldCheck, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ActiveConditionsBar } from "@/components/analyzer/ActiveConditionsBar";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { useLocale } from "@/lib/i18n/locale";
import { MEDICAL_TEXT } from "@/lib/i18n/medical-text";
import { SCANNER_TEXT } from "@/lib/i18n/scanner-text";
import { translateDomainText } from "@/lib/i18n/text";
import { aiProviderLabel, getAiStatusClient, scanLabelClient, type LiveAiProvider } from "@/lib/client-api";
import { IS_STATIC_EXPORT } from "@/lib/base-path";
import { decodeBarcodeFromImageUrl } from "@/lib/barcode/decoder";
import { validateBarcodeImageFile, type GtinValidationSuccess } from "@/lib/barcode/gtin";
import { SAMPLE_VN_LABELS } from "@/lib/medical/additives";
import { hasActiveHealthCriteria } from "@/lib/medical/criteria";
import { auditPackagedLabel, type LabelNutritionPer100g } from "@/lib/medical/label-scanner";
import { cn } from "@/lib/utils";

type ScanPreview =
  | { mode: "barcode"; barcode: string }
  | { mode: "image"; imageDataUrl: string; provider: LiveAiProvider };

const nutritionFields = [
  { key: "caloriesKcal", labelVi: "Năng lượng (kcal)", labelEn: "Energy (kcal)" },
  { key: "sodiumMg", labelVi: "Natri (mg)", labelEn: "Sodium (mg)" },
  { key: "sugarG", labelVi: "Đường (g)", labelEn: "Sugar (g)" },
  { key: "saturatedFatG", labelVi: "Chất béo bão hòa (g)", labelEn: "Saturated fat (g)" },
] as const;

const primary = "rounded-md bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--surface)] motion-reduce:transition-none";
const card = "min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6";
const tabStyle = "min-w-0 flex-1 justify-center gap-1 whitespace-normal text-xs sm:text-sm data-[state=active]:border-[var(--primary)] data-[state=active]:text-[var(--primary)] motion-reduce:transition-none";

export default function ScannerPage() {
  const { locale, t } = useLocale();
  const { profile, isSample, rememberOnDevice, useSampleProfile: activateSampleProfile, leaveSampleProfile } = useHealthProfile();

  const translateScannerDomain = React.useCallback(
    (text: string): string => {
      if (locale === "vi" || !text) return text;
      if (SCANNER_TEXT[text]) return SCANNER_TEXT[text];
      if (MEDICAL_TEXT[text]) return MEDICAL_TEXT[text];
      const exactLengthMatch = text.match(/^Mã vạch (EAN_8|EAN_13|UPC_A|UPC_E) cần đúng (\d+) chữ số\.$/);
      if (exactLengthMatch) {
        return `Barcode ${exactLengthMatch[1].replace("_", "-")} must be exactly ${exactLengthMatch[2]} digits.`;
      }
      if (text.startsWith("Dị ứng: ")) {
        const allergen = text.slice("Dị ứng: ".length);
        return `Allergy: ${MEDICAL_TEXT[allergen] ?? allergen}`;
      }
      if (text.startsWith("Thuốc: ")) {
        const med = text.slice("Thuốc: ".length);
        return `Medication: ${MEDICAL_TEXT[med] ?? med}`;
      }
      if (text.startsWith("Thuốc ")) {
        const med = text.slice("Thuốc ".length);
        return `Medication ${MEDICAL_TEXT[med] ?? med}`;
      }
      if (text.includes(" · ")) {
        return text
          .split(" · ")
          .map((part) => {
            if (part.startsWith("Thuốc ")) {
              const med = part.slice("Thuốc ".length);
              return `Medication ${MEDICAL_TEXT[med] ?? med}`;
            }
            return SCANNER_TEXT[part] ?? MEDICAL_TEXT[part] ?? translateDomainText(part, locale);
          })
          .join(" · ");
      }
      const allergyTitleMatch = text.match(/^Có thể chứa dị nguyên đã khai báo \((.+)\)$/);
      if (allergyTitleMatch) {
        const allergen = allergyTitleMatch[1];
        return `May contain declared allergen (${MEDICAL_TEXT[allergen] ?? allergen})`;
      }
      return translateDomainText(text, locale);
    },
    [locale]
  );

  const [tab, setTab] = React.useState("text");
  const [productName, setProductName] = React.useState("");
  const [ingredientsText, setIngredientsText] = React.useState("");
  const [nutritionPer100g, setNutritionPer100g] = React.useState<LabelNutritionPer100g>({});
  const [sampleId, setSampleId] = React.useState("");
  const [source, setSource] = React.useState("");
  const [evaluated, setEvaluated] = React.useState(false);
  const [barcodeInput, setBarcodeInput] = React.useState("");
  const [barcodePhotoUrl, setBarcodePhotoUrl] = React.useState("");
  const [barcodePhotoName, setBarcodePhotoName] = React.useState("");
  const [decodingBarcode, setDecodingBarcode] = React.useState(false);
  const [decodedBarcode, setDecodedBarcode] = React.useState<GtinValidationSuccess | null>(null);
  const [imageDataUrl, setImageDataUrl] = React.useState("");
  const [imageName, setImageName] = React.useState("");
  const [reading, setReading] = React.useState(false);
  const [consent, setConsent] = React.useState<ScanPreview | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [status, setStatus] = React.useState<Awaited<ReturnType<typeof getAiStatusClient>> | null>(null);
  const [statusError, setStatusError] = React.useState(false);
  const [statusRetry, setStatusRetry] = React.useState(0);
  const requestRef = React.useRef<AbortController | null>(null);
  const readRef = React.useRef<FileReader | null>(null);
  const barcodeDecodeAbortRef = React.useRef<AbortController | null>(null);
  const barcodeDecodeSeqRef = React.useRef(0);
  const barcodePhotoUrlRef = React.useRef("");
  const editorRef = React.useRef<HTMLTextAreaElement>(null);
  const resultRef = React.useRef<HTMLHeadingElement>(null);
  const consentTriggerRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (IS_STATIC_EXPORT) return;
    const controller = new AbortController();
    getAiStatusClient(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setStatus(data); })
      .catch(() => { if (!controller.signal.aborted) setStatusError(true); });
    return () => controller.abort();
  }, [statusRetry]);

  React.useEffect(() => () => {
    requestRef.current?.abort();
    readRef.current?.abort();
    barcodeDecodeAbortRef.current?.abort();
    if (barcodePhotoUrlRef.current) {
      URL.revokeObjectURL(barcodePhotoUrlRef.current);
      barcodePhotoUrlRef.current = "";
    }
  }, []);

  const hasCriteria = hasActiveHealthCriteria(profile);
  const missingNutrition = nutritionFields
    .filter(({ key }) => typeof nutritionPer100g[key] !== "number")
    .map(({ labelVi, labelEn }) => t(labelVi, labelEn));
  const photoProvider = status?.hasServerKey && status.configuredProvider !== "demo" ? status.configuredProvider : null;
  const photoEnabled = !IS_STATIC_EXPORT && photoProvider !== null;

  const auditResult = React.useMemo(() => evaluated ? auditPackagedLabel({
    productName, ingredientsText, nutritionPer100g,
    activeConditions: profile.conditions,
    activeMedications: profile.medications,
    activeAllergies: profile.allergies,
  }) : null, [evaluated, productName, ingredientsText, nutritionPer100g, profile.conditions, profile.medications, profile.allergies]);

  const flaggedTokenSet = React.useMemo(() => {
    const map = new Map<string, "blocked" | "caution">();
    for (const finding of auditResult?.findings ?? []) {
      if (map.get(finding.token) !== "blocked") map.set(finding.token, finding.severity);
    }
    return map;
  }, [auditResult]);

  const invalidate = () => setEvaluated(false);
  const resetLabel = () => {
    setProductName("");
    setIngredientsText("");
    setNutritionPer100g({});
    setSampleId("");
    setSource("");
    invalidate();
  };
  const clearBarcodePhoto = () => {
    barcodeDecodeSeqRef.current += 1;
    barcodeDecodeAbortRef.current?.abort();
    barcodeDecodeAbortRef.current = null;
    if (barcodePhotoUrlRef.current) {
      URL.revokeObjectURL(barcodePhotoUrlRef.current);
      barcodePhotoUrlRef.current = "";
    }
    setBarcodePhotoUrl("");
    setBarcodePhotoName("");
    setDecodedBarcode(null);
    setDecodingBarcode(false);
  };

  const changeTab = (value: string) => {
    requestRef.current?.abort();
    requestRef.current = null;
    readRef.current?.abort();
    readRef.current = null;
    clearBarcodePhoto();
    setReading(false);
    setBusy(false);
    setError("");
    setTab(value);
    invalidate();
    if (value !== "text") resetLabel();
    if (value !== "barcode") setBarcodeInput("");
    if (value !== "photo") { setImageDataUrl(""); setImageName(""); }
  };

  const handleUploadBarcodePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    clearBarcodePhoto();
    resetLabel();
    setError("");

    const fileCheck = validateBarcodeImageFile(file);
    if (!fileCheck.valid) {
      setError(fileCheck.message);
      return;
    }

    const seq = barcodeDecodeSeqRef.current + 1;
    barcodeDecodeSeqRef.current = seq;
    const controller = new AbortController();
    barcodeDecodeAbortRef.current = controller;

    const objectUrl = URL.createObjectURL(file);
    barcodePhotoUrlRef.current = objectUrl;
    setBarcodePhotoUrl(objectUrl);
    setBarcodePhotoName(file.name);
    setDecodingBarcode(true);

    try {
      const outcome = await decodeBarcodeFromImageUrl(objectUrl, controller.signal);
      if (barcodeDecodeSeqRef.current !== seq || controller.signal.aborted) return;
      if (outcome.ok) {
        setDecodedBarcode(outcome.result);
        setBarcodeInput(outcome.result.lookupCode);
      } else {
        setDecodedBarcode(null);
        setError(outcome.message);
      }
    } catch (err) {
      if (barcodeDecodeSeqRef.current !== seq || controller.signal.aborted) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      setDecodedBarcode(null);
      setError("Không thể giải mã mã vạch từ ảnh. Hãy thử lại hoặc nhập thủ công.");
    } finally {
      if (barcodeDecodeSeqRef.current === seq) {
        barcodeDecodeAbortRef.current = null;
        setDecodingBarcode(false);
      }
    }
  };

  const loadSample = (sample: (typeof SAMPLE_VN_LABELS)[number]) => {
    setProductName(sample.productName);
    setIngredientsText(sample.ingredientsText);
    setNutritionPer100g(sample.nutritionPer100g ?? {});
    setSampleId(sample.id);
    setSource("sample");
    invalidate();
  };

  const handleUploadImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    readRef.current?.abort();
    setImageDataUrl("");
    setImageName("");
    resetLabel();
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024 || file.size === 0) {
      setError("Chọn ảnh JPEG, PNG hoặc WebP hợp lệ, tối đa 4 MiB.");
      setReading(false);
      return;
    }

    const reader = new FileReader();
    readRef.current = reader;
    setReading(true);
    reader.onload = () => {
      if (readRef.current !== reader) return;
      setImageDataUrl(String(reader.result));
      setImageName(file.name);
      setReading(false);
    };
    reader.onerror = () => {
      if (readRef.current !== reader) return;
      setError("Không đọc được tệp ảnh. Vui lòng chọn lại.");
      setReading(false);
    };
    reader.readAsDataURL(file);
  };

  const previewRequest = (request: ScanPreview) => {
    consentTriggerRef.current = document.activeElement as HTMLElement;
    setConsent(request);
  };

  const submitRequest = async () => {
    if (!consent || requestRef.current) return;
    const request = consent;
    if (IS_STATIC_EXPORT || (request.mode === "image" && !photoEnabled)) return;
    setConsent(null);
    resetLabel();
    setBusy(true);
    setError("");
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const data = await scanLabelClient({ ...request, consent: true }, controller.signal);
      if (controller.signal.aborted) return;
      setProductName(data.productName || "");
      setIngredientsText(data.ingredientsText || "");
      setNutritionPer100g(data.nutritionPer100g ?? {});
      setSource(request.mode === "image" ? "image" : "barcode");
      setTab("text");
      setBarcodeInput("");
      clearBarcodePhoto();
      if (request.mode === "image") {
        setImageDataUrl("");
        setImageName("");
      }
      requestAnimationFrame(() => editorRef.current?.focus());
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : "Không thể xử lý nhãn. Vui lòng thử lại.");
        requestAnimationFrame(() => consentTriggerRef.current?.focus());
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setBusy(false);
      }
    }
  };

  const verdictStyle =
    auditResult?.verdict === "avoid"
      ? { badge: "border border-[var(--blocked)]/30 bg-[var(--blocked-bg)] text-[var(--blocked)]", dot: "bg-[var(--blocked)]", label: t("Khuyên KHÔNG MUA", "AVOID") }
      : auditResult?.verdict === "caution"
        ? { badge: "border border-[var(--caution)]/30 bg-[var(--caution-bg)] text-[var(--caution)]", dot: "bg-[var(--caution)]", label: t("Cân nhắc kỹ", "Use caution") }
        : auditResult?.verdict === "insufficient_data"
          ? { badge: "border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)]", dot: "bg-[var(--muted-foreground)]", label: t("Chưa đủ dữ liệu", "Insufficient data") }
          : { badge: "border border-[var(--neutral)]/30 bg-[var(--muted)] text-[var(--neutral)]", dot: "bg-[var(--neutral)]", label: t("Chưa thấy cảnh báo", "No warnings found") };

  const localizedVerdictHeadline = React.useMemo(() => {
    if (!auditResult) return "";
    if (locale === "vi") return auditResult.verdictHeadline;
    const blockedCount = auditResult.findings.filter((f) => f.severity === "blocked").length;
    const cautionCount = auditResult.findings.filter((f) => f.severity === "caution").length;
    const highNutritionFlags = auditResult.trafficLights.filter((tl) => tl.level === "high").length;
    if (auditResult.verdict === "avoid") {
      return `${blockedCount} warning${blockedCount === 1 ? "" : "s"} to avoid for your selected profile`;
    }
    if (auditResult.verdict === "caution") {
      const total = cautionCount + highNutritionFlags;
      return `${total} item${total === 1 ? "" : "s"} to watch`;
    }
    return translateScannerDomain(auditResult.verdictHeadline);
  }, [auditResult, locale, translateScannerDomain]);

  const sourceBannerText =
    source === "sample"
      ? t("Nhãn minh họa", "Sample label")
      : source === "image"
        ? t("Văn bản trích xuất từ ảnh", "Text extracted from image")
        : source === "barcode"
          ? t("Dữ liệu Open Food Facts", "Open Food Facts data")
          : source;

  const localizedError = React.useMemo(() => {
    if (!error) return "";
    if (locale === "vi") return error;
    const localUiErrors: Record<string, string> = {
      "Chọn ảnh JPEG, PNG hoặc WebP hợp lệ, tối đa 4 MiB.": "Choose a valid JPEG, PNG, or WebP image up to 4 MiB.",
      "Không đọc được tệp ảnh. Vui lòng chọn lại.": "Could not read the image file. Please select it again.",
      "Không thể xử lý nhãn. Vui lòng thử lại.": "Could not process the label. Please try again.",
      "Không thể hiển thị ảnh mã vạch. Vui lòng chọn lại.": "Could not display the barcode image. Please choose it again.",
      "Không thể hiển thị ảnh. Vui lòng chọn lại.": "Could not display the image. Please choose it again.",
    };
    return localUiErrors[error] ?? translateScannerDomain(error);
  }, [error, locale, translateScannerDomain]);

  return (
    <div className="nx-wrap nx-page space-y-6">
      <header className="space-y-2 border-b border-[var(--border)] pb-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          <ShieldCheck size={15} aria-hidden="true" />
          {t("Kiểm tra trên thiết bị", "On-device check")}
        </p>
        <h1 className="nx-title text-[var(--foreground)]">{t("Soi nhãn thực phẩm", "Food Label Scanner")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
          {t(
            "Dán thành phần trên bao bì để phát hiện các mục cần lưu ý theo hồ sơ sức khỏe. Bạn có thể tra mã vạch hoặc gửi ảnh sau khi xác nhận.",
            "Paste package ingredients to flag items relevant to your health profile. You can look up a barcode or send a label photo after confirming."
          )}
        </p>
      </header>

      <section aria-label={t("Hồ sơ sức khỏe", "Health profile")} className={cn(card, "space-y-3 !p-4")}>
        <ActiveConditionsBar />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-[var(--foreground)]">
            {isSample
              ? t("Đang dùng hồ sơ minh họa.", "Using sample profile.")
              : hasCriteria
                ? t(
                    `Áp dụng các tiêu chí sức khỏe đang bật (${rememberOnDevice ? "đã lưu trên thiết bị" : "tạm thời trong thẻ này"}).`,
                    `Applying active health criteria (${rememberOnDevice ? "saved on this device" : "temporary in this tab"}).`
                  )
                : t("Chưa chọn tiêu chí sức khỏe.", "No health criteria selected.")}
          </span>
          <Button variant="outline" size="sm" className="rounded-md" onClick={() => { invalidate(); if (isSample) leaveSampleProfile(); else activateSampleProfile(); }}>
            {isSample ? t("Thoát hồ sơ mẫu", "Exit sample profile") : t("Dùng hồ sơ mẫu", "Use sample profile")}
          </Button>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        <section aria-label={t("Nhập dữ liệu nhãn", "Enter label data")} className={cn(card, "space-y-5")}>
          <Tabs value={tab} onValueChange={changeTab}>
            <TabsList className="w-full gap-1">
              <TabsTrigger className={tabStyle} value="text"><FileText className="size-4 shrink-0" /> {t("Nhãn & Mẫu", "Label & Samples")}</TabsTrigger>
              <TabsTrigger className={tabStyle} value="barcode"><Barcode className="size-4 shrink-0" /> {t("Mã vạch", "Barcode")}</TabsTrigger>
              <TabsTrigger className={tabStyle} value="photo"><Camera className="size-4 shrink-0" /> {t("Ảnh nhãn", "Label photo")}</TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-4">
              {source && (
                <p role="status" className="rounded-md border border-[var(--border)] bg-[var(--accent)] p-3 text-sm text-[var(--foreground)]">
                  {sourceBannerText}. {t("Hãy đối chiếu với bao bì và sửa thông tin trước khi đánh giá.", "Check against the package and edit before evaluating.")}
                </p>
              )}
              <div className="space-y-1.5">
                <label htmlFor="scanner-product" className="text-sm font-medium text-[var(--foreground)]">{t("Tên sản phẩm (không bắt buộc)", "Product name (optional)")}</label>
                <Input id="scanner-product" maxLength={500} value={productName} onChange={(e) => {
                  setProductName(e.target.value); setSampleId(""); invalidate();
                }} placeholder={t("VD: Mì ăn liền", "e.g., Instant noodles")} className="rounded-md" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="scanner-ingredients" className="text-sm font-medium text-[var(--foreground)]">{t("Bảng thành phần", "Ingredients list")}</label>
                <textarea id="scanner-ingredients" maxLength={16000} ref={editorRef} value={ingredientsText} onChange={(e) => {
                  setIngredientsText(e.target.value); setSampleId(""); invalidate();
                }} rows={5} placeholder={t("Dán danh sách thành phần trên bao bì...", "Paste the ingredients list from the package...")}
                  className="w-full rounded-md border border-[var(--input)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]" />
              </div>
              <fieldset className="grid grid-cols-2 gap-3">
                <legend className="mb-2 text-sm font-semibold text-[var(--foreground)]">{t("Dinh dưỡng trên 100g (nếu có)", "Nutrition per 100g (optional)")}</legend>
                {nutritionFields.map(({ key, labelVi, labelEn }) => (
                  <div className="min-w-0 space-y-1" key={key}>
                    <label htmlFor={key} className="block text-xs text-[var(--muted-foreground)]">{t(labelVi, labelEn)}</label>
                    <Input id={key} type="number" min="0" step="any" placeholder={t("Chưa có", "Not set")} value={nutritionPer100g[key] ?? ""} onChange={(e) => {
                      const value = e.target.valueAsNumber;
                      setNutritionPer100g((previous) => ({ ...previous, [key]: Number.isFinite(value) && value >= 0 ? value : undefined }));
                      setSampleId(""); invalidate();
                    }} className="rounded-md" />
                  </div>
                ))}
              </fieldset>
              <div className="flex flex-wrap gap-2">
                <Button className={cn(primary, "flex-1")} onClick={() => {
                  setEvaluated(true);
                  requestAnimationFrame(() => {
                    resultRef.current?.focus({ preventScroll: true });
                    resultRef.current?.scrollIntoView({ block: "start" });
                  });
                }}><ScanLine className="size-4" /> {t("Đánh giá nhãn", "Evaluate label")}</Button>
                <Button variant="outline" className="rounded-md" onClick={resetLabel}>{t("Xóa dữ liệu nhãn", "Clear label data")}</Button>
              </div>
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <h2 className="text-sm font-semibold text-[var(--foreground)]">{t("Thử với 5 nhãn minh họa", "Try 5 sample labels")}</h2>
                {SAMPLE_VN_LABELS.map((sample) => (
                  <button key={sample.id} type="button" aria-pressed={sampleId === sample.id} onClick={() => loadSample(sample)}
                    className={cn("w-full rounded-md border px-3 py-2.5 text-left text-sm transition-colors hover:border-[var(--primary)]",
                      sampleId === sample.id ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--primary)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]")}>
                    <span className="block font-medium">{translateScannerDomain(sample.productName)}</span>
                    <span className="block text-xs text-[var(--muted-foreground)]">{translateScannerDomain(sample.category)}</span>
                  </button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="barcode" className="space-y-4">
              {IS_STATIC_EXPORT && <p role="status" className="text-sm text-[var(--muted-foreground)]">{t("Tra mã vạch chưa khả dụng trên bản tĩnh. Hãy nhập nhãn trực tiếp.", "Barcode lookup is unavailable in the static build. Enter label details directly.")}</p>}
              <div className="space-y-2">
                <label htmlFor="scanner-barcode-photo" className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                  <Camera className="size-4 text-[var(--primary)]" aria-hidden="true" /> {t("Chụp hoặc chọn ảnh mã vạch", "Take or choose a barcode photo")}
                </label>
                <Input
                  id="scanner-barcode-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handleUploadBarcodePhoto}
                  disabled={busy || IS_STATIC_EXPORT}
                  className="rounded-md"
                />
                <p className="text-xs text-[var(--muted-foreground)]">
                  {t(
                    "JPEG, PNG hoặc WebP tối đa 10 MiB. Hỗ trợ EAN-8, EAN-13, UPC-A, UPC-E. Giải mã ngay trên trình duyệt, không gửi ảnh mã vạch ra ngoài.",
                    "JPEG, PNG, or WebP up to 10 MiB. Supports EAN-8, EAN-13, UPC-A, and UPC-E. Decoded locally in your browser; the photo is never uploaded."
                  )}
                </p>
              </div>
              {decodingBarcode && (
                <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--muted)] p-3 text-sm text-[var(--foreground)]">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                    {t("Đang giải mã mã vạch trên thiết bị...", "Decoding barcode on device...")}
                  </span>
                  <Button variant="outline" size="sm" className="rounded-md" onClick={() => { clearBarcodePhoto(); setError(""); }}>
                    {t("Hủy đọc ảnh", "Cancel decoding")}
                  </Button>
                </div>
              )}
              {barcodePhotoUrl && (
                <div className="space-y-2.5 rounded-md border border-[var(--border)] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={barcodePhotoUrl}
                    alt={t("Ảnh mã vạch đã chọn để xem trước", "Selected barcode photo preview")}
                    className="mx-auto max-h-48 max-w-full rounded-md object-contain"
                    onError={() => {
                      clearBarcodePhoto();
                      setError("Không thể hiển thị ảnh mã vạch. Vui lòng chọn lại.");
                    }}
                  />
                  <p className="break-all text-xs text-[var(--muted-foreground)]">{barcodePhotoName}</p>
                  {decodedBarcode && (
                    <div role="status" className="space-y-1.5 rounded-md border border-[var(--primary)]/30 bg-[var(--accent)] p-3 text-sm text-[var(--foreground)]">
                      <p className="font-semibold">
                        {t(
                          `Đã đọc mã (${decodedBarcode.format.replace("_", "-")}):`,
                          `Decoded (${decodedBarcode.format.replace("_", "-")}):`
                        )}{" "}
                        <span className="font-mono">{decodedBarcode.lookupCode}</span>
                      </p>
                      {decodedBarcode.expandedFromUpce && (
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {t("Mở rộng từ UPC-E", "Expanded from UPC-E")} <span className="font-mono">{decodedBarcode.rawCode}</span> {t("sang GTIN-12 để tra cứu.", "to GTIN-12 for lookup.")}
                        </p>
                      )}
                      <Button
                        type="button"
                        className={cn(primary, "w-full")}
                        disabled={busy || IS_STATIC_EXPORT}
                        onClick={() => previewRequest({ mode: "barcode", barcode: decodedBarcode.lookupCode })}
                      >
                        {busy
                          ? <><Loader2 className="size-4 motion-safe:animate-spin" /> {t("Đang tra mã vạch...", "Looking up barcode...")}</>
                          : t("Xem trước tra mã đã đọc", "Preview decoded barcode lookup")}
                      </Button>
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="rounded-md" disabled={busy} onClick={() => { clearBarcodePhoto(); setError(""); }}>
                    {t("Bỏ ảnh mã vạch", "Remove barcode photo")}
                  </Button>
                </div>
              )}
              <details open className="rounded-md border border-[var(--border)] p-3">
                <summary className="cursor-pointer text-sm font-medium text-[var(--foreground)]">
                  {t("Hoặc nhập mã vạch thủ công", "Or enter barcode manually")}
                </summary>
                <form className="mt-3 space-y-3" onSubmit={(e) => {
                  e.preventDefault();
                  if (/^\d{8,14}$/.test(barcodeInput) && !busy && !IS_STATIC_EXPORT) previewRequest({ mode: "barcode", barcode: barcodeInput });
                }}>
                  <label htmlFor="scanner-barcode" className="block text-sm font-medium text-[var(--foreground)]">{t("Mã vạch (8–14 chữ số)", "Barcode (8–14 digits)")}</label>
                  <Input id="scanner-barcode" value={barcodeInput} disabled={busy || IS_STATIC_EXPORT}
                    onChange={(e) => { setBarcodeInput(e.target.value.replace(/\D/g, "")); setError(""); }}
                    placeholder={t("VD: 8934563138165", "e.g., 8934563138165")} inputMode="numeric" maxLength={14} className="rounded-md" />
                  <Button className={cn(primary, "w-full")} type="submit" disabled={barcodeInput.length < 8 || busy || IS_STATIC_EXPORT}>
                    {busy
                      ? <><Loader2 className="size-4 motion-safe:animate-spin" /> {t("Đang tra mã vạch...", "Looking up barcode...")}</>
                      : t("Xem trước tra mã vạch", "Preview barcode lookup")}
                  </Button>
                </form>
              </details>
              <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                {t(
                  "Chỉ mã vạch được gửi qua máy chủ NutriXcel đến Open Food Facts. Dữ liệu của cơ sở này có thể chưa đầy đủ.",
                  "Only the barcode digits are sent via the NutriXcel server to Open Food Facts. Their database may be incomplete."
                )}
              </p>
            </TabsContent>

            <TabsContent value="photo" className="space-y-4">
              {!photoEnabled && <div role="status" className="rounded-md border border-[var(--border)] bg-[var(--muted)] p-3 text-sm text-[var(--foreground)]">
                {IS_STATIC_EXPORT
                  ? t("Đọc ảnh chưa khả dụng trên bản tĩnh.", "Photo OCR is unavailable in the static build.")
                  : statusError
                    ? t("Không kiểm tra được trạng thái AI.", "Could not check AI status.")
                    : status
                      ? t("Máy chủ chưa bật hoặc chưa xác nhận được tính năng đọc ảnh AI.", "The server has not enabled or verified AI photo OCR.")
                      : t("Đang kiểm tra tính năng đọc ảnh...", "Checking photo OCR availability...")}
                <p>{t("Hãy nhập bảng thành phần trực tiếp.", "Please enter the ingredients list directly.")}</p>
                {!IS_STATIC_EXPORT && (statusError || status) && <Button className="mt-2 rounded-md" variant="outline" size="sm" onClick={() => { setStatus(null); setStatusError(false); setStatusRetry((previous) => previous + 1); }}>{t("Thử lại kiểm tra AI", "Retry AI status check")}</Button>}
              </div>}
              <div className="space-y-2">
                <label htmlFor="scanner-image" className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]"><Upload className="size-4 text-[var(--primary)]" aria-hidden="true" /> {t("Chọn ảnh mặt sau bao bì", "Choose package label photo")}</label>
                <Input id="scanner-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadImage} disabled={!photoEnabled || busy} className="rounded-md" />
                <p className="text-xs text-[var(--muted-foreground)]">{t("JPEG, PNG hoặc WebP tối đa 4 MiB. Chụp rõ chữ, tránh thông tin cá nhân.", "JPEG, PNG, or WebP up to 4 MiB. Capture clear text and avoid personal info.")}</p>
              </div>
              {reading && <p role="status" className="text-sm text-[var(--foreground)]">{t("Đang đọc tệp...", "Reading file...")}</p>}
              {imageDataUrl && (
                <div className="space-y-2 rounded-md border border-[var(--border)] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageDataUrl} alt={t("Ảnh nhãn đã chọn để xem trước", "Selected label image preview")} className="mx-auto max-h-64 max-w-full rounded-md object-contain" onError={() => { setImageDataUrl(""); setError("Không thể hiển thị ảnh. Vui lòng chọn lại."); }} />
                  <p className="break-all text-xs text-[var(--muted-foreground)]">{imageName}</p>
                  <Button variant="outline" size="sm" className="rounded-md" disabled={busy} onClick={() => { setImageDataUrl(""); setImageName(""); setError(""); }}>{t("Bỏ ảnh", "Remove photo")}</Button>
                </div>
              )}
              <Button className={cn(primary, "w-full")} disabled={!photoEnabled || !imageDataUrl || busy || reading}
                onClick={() => { if (photoProvider) previewRequest({ mode: "image", imageDataUrl, provider: photoProvider }); }}>
                {busy
                  ? <><Loader2 className="size-4 motion-safe:animate-spin" /> {t("Đang đọc ảnh...", "Reading photo...")}</>
                  : t("Xem trước gửi ảnh", "Preview photo upload")}
              </Button>
            </TabsContent>
          </Tabs>
          {localizedError && (
            <p role="alert" className="rounded-md border border-[var(--blocked)]/30 bg-[var(--blocked-bg)] p-3 text-sm text-[var(--blocked)]">
              {localizedError} {t("Bạn có thể kiểm tra dữ liệu rồi thử lại.", "You can check the input and try again.")}
            </p>
          )}
        </section>

        <section aria-labelledby="scanner-result-heading" className="min-w-0 space-y-4">
          <h2 id="scanner-result-heading" tabIndex={-1} ref={resultRef} className="nx-heading text-[var(--foreground)]">{t("Kết quả đánh giá", "Evaluation results")}</h2>
          {!auditResult ? (
            <div className={cn(card, "space-y-3")}>
              <ScanLine aria-hidden="true" className="size-7 text-[var(--primary)]" />
              <h3 role="status" className="font-semibold text-[var(--foreground)]">{busy ? t("Đang lấy dữ liệu nhãn", "Fetching label data") : t("Chưa đánh giá nhãn", "Label not evaluated yet")}</h3>
              <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                {busy
                  ? t("Kết quả sẽ được hiển thị sau khi bạn kiểm tra và đánh giá nội dung.", "Results will appear after you review and evaluate the label.")
                  : t("Nhập thành phần hoặc chọn nhãn minh họa, kiểm tra nội dung rồi bấm Đánh giá nhãn.", "Enter ingredients or choose a sample label, review the text, then select Evaluate label.")}
              </p>
            </div>
          ) : (
            <div className="space-y-4 break-words">
                {/* Verdict Card */}
                <div className={cn(card, "space-y-4")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold",
                        verdictStyle.badge
                      )}
                    >
                      <span className={cn("size-2 rounded-full", verdictStyle.dot)} />
                      {verdictStyle.label}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                      {t(
                        `Đã quét ${auditResult.parsedTokens.length} thành phần`,
                        `Scanned ${auditResult.parsedTokens.length} ingredient${auditResult.parsedTokens.length === 1 ? "" : "s"}`
                      )}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="break-words text-xl font-bold text-[var(--foreground)]">
                      {translateScannerDomain(auditResult.productName)}
                    </h2>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {localizedVerdictHeadline}
                    </p>
                    <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                      {translateScannerDomain(auditResult.verdictSummary)}
                    </p>
                  </div>

                  {(!hasCriteria || missingNutrition.length > 0 || !ingredientsText.trim()) && (
                    <div className="space-y-1 rounded-md border border-[var(--border)] bg-[var(--muted)] p-3 text-sm text-[var(--foreground)]">
                      {!hasCriteria && <p>{t("Chưa chọn tiêu chí sức khỏe (bệnh nền, thuốc hoặc dị ứng).", "No health criteria selected (conditions, medications, or allergies).")}</p>}
                      {!ingredientsText.trim() && <p>{t("Chưa có danh sách thành phần.", "No ingredients list entered.")}</p>}
                      {missingNutrition.length > 0 && (
                        <p>{t("Thiếu dữ liệu dinh dưỡng trên 100g:", "Missing nutrition data per 100g:")} {missingNutrition.join(", ")}.</p>
                      )}
                    </div>
                  )}
                  {/* Per-100g Nutrition Traffic Lights */}
                  {auditResult.trafficLights.length > 0 && (
                    <div className="grid gap-2.5 border-t border-[var(--border)] pt-4 sm:grid-cols-2 xl:grid-cols-3">
                      {auditResult.trafficLights.map((tl) => (
                        <div
                          key={tl.label}
                          className={cn(
                            "rounded-md border p-3 text-xs space-y-1",
                            tl.level === "high"
                              ? "border-[var(--blocked)]/30 bg-[var(--blocked-bg)] text-[var(--blocked)]"
                              : tl.level === "medium"
                                ? "border-[var(--caution)]/30 bg-[var(--caution-bg)] text-[var(--caution)]"
                                : "border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)]"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-medium">{translateScannerDomain(tl.label)}</span>
                            <span className="font-bold tabular-nums">
                              {tl.valueText}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-90">{translateScannerDomain(tl.note)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Detected Traps & Additive Findings */}
                {auditResult.findings.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[var(--foreground)]">
                      {t(
                        `Cảnh báo phát hiện trên nhãn (${auditResult.findings.length})`,
                        `Warnings found on label (${auditResult.findings.length})`
                      )}
                    </h3>
                    {auditResult.findings.map((finding) => (
                      <article
                        key={finding.id}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5"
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
                              {translateScannerDomain(finding.codeLabel)}
                            </Badge>
                            <span className="max-w-full break-all rounded-sm bg-[var(--muted)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--foreground)]">
                              {finding.token}
                            </span>
                          </div>
                          <a
                            href={finding.citation.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] underline underline-offset-4 hover:text-[var(--primary-hover)]"
                          >
                            {translateScannerDomain(finding.citation.shortLabel)}
                            <ExternalLink className="size-3" />
                          </a>
                        </div>

                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {translateScannerDomain(finding.title)}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                          {translateScannerDomain(finding.mechanism)}
                        </p>
                        <p className="text-xs text-[var(--foreground)]">
                          <span className="font-semibold">
                            {t(
                              `Ảnh hưởng (${finding.affectedLabel}):`,
                              `Affects (${translateScannerDomain(finding.affectedLabel)}):`
                            )}
                          </span>{" "}
                          {translateScannerDomain(finding.advice)}
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {/* Parsed label token breakdown */}
                {auditResult.parsedTokens.length > 0 && (
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                      {t("Toàn bộ thành phần đã đọc trên nhãn", "All parsed label ingredients")}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {auditResult.parsedTokens.map((tok, i) => {
                        const sev = flaggedTokenSet.get(tok);
                        return (
                          <span
                            key={`${tok}-${i}`}
                            className={cn(
                              "max-w-full break-words rounded-md px-2.5 py-1 text-xs font-medium",
                              sev === "blocked"
                                ? "border border-[var(--blocked)]/30 bg-[var(--blocked-bg)] text-[var(--blocked)]"
                                : sev === "caution"
                                  ? "border border-[var(--caution)]/30 bg-[var(--caution-bg)] text-[var(--caution)]"
                                  : "bg-[var(--muted)] text-[var(--foreground)]"
                            )}
                          >
                            {tok}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

              <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">{translateScannerDomain(auditResult.disclaimer)}</p>
            </div>
          )}
        </section>
      </div>
      <Dialog open={consent !== null} onOpenChange={(open) => { if (!open) setConsent(null); }}>
        <DialogContent className="max-w-lg rounded-xl motion-reduce:animate-none" onCloseAutoFocus={(event) => {
          event.preventDefault();
          consentTriggerRef.current?.focus();
        }}>
          <DialogHeader>
            <DialogTitle>
              {consent?.mode === "image"
                ? t("Xác nhận gửi ảnh nhãn", "Confirm sending label photo")
                : t("Xác nhận gửi mã vạch", "Confirm sending barcode")}
            </DialogTitle>
            <DialogDescription>
              {consent?.mode === "image"
                ? t(
                    `Ảnh bên dưới sẽ được gửi đến máy chủ NutriXcel, xử lý và chuyển cho ${aiProviderLabel(consent.provider)} để nhận dạng chữ.`,
                    `The image below will be sent to the NutriXcel server, processed, and forwarded to ${translateScannerDomain(aiProviderLabel(consent.provider))} for text recognition.`
                  )
                : t(
                    "Mã vạch bên dưới sẽ được gửi qua máy chủ NutriXcel đến Open Food Facts để tra cứu sản phẩm.",
                    "The barcode below will be sent via the NutriXcel server to Open Food Facts to look up the product."
                  )}
              {" "}
              {t(
                "Hồ sơ sức khỏe và thành phần bạn nhập được giữ trong trình duyệt.",
                "Your health profile and entered ingredients stay in your browser."
              )}
            </DialogDescription>
          </DialogHeader>
          {consent?.mode === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={consent.imageDataUrl} alt={t("Ảnh nhãn sẽ được gửi", "Label image to be sent")} className="mx-auto max-h-64 max-w-full rounded-md object-contain" />
          ) : (
            <div className="rounded-md border border-[var(--border)] bg-[var(--muted)] p-4 font-mono text-lg break-all">{consent?.barcode}</div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-md" onClick={() => setConsent(null)}>{t("Hủy", "Cancel")}</Button>
            <Button className={cn(primary, "h-auto min-h-10 whitespace-normal")} onClick={submitRequest}>
              {consent?.mode === "image"
                ? t("Đồng ý và gửi ảnh", "Confirm and send photo")
                : t("Đồng ý và gửi mã vạch", "Confirm and send barcode")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
