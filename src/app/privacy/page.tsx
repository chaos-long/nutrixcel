"use client";

import Link from "next/link";
import {
  ArrowRight,
  Database,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { useLocale } from "@/lib/i18n/locale";
import { SCANNER_TEXT } from "@/lib/i18n/scanner-text";

function ConfirmErase({ legacy = false, disabled, onConfirm }: {
  legacy?: boolean;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  const label = legacy
    ? t("Xóa hồ sơ cũ", "Delete legacy profile")
    : t("Xóa dữ liệu NutriXcel", "Erase NutriXcel data");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          disabled={disabled}
          variant="outline"
          className="h-11 rounded-md border-[var(--blocked)]/40 text-[var(--blocked)] hover:border-[var(--blocked)] hover:bg-[var(--blocked-bg)]"
        >
          <Trash2 aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-xl motion-reduce:animate-none">
        <DialogHeader>
          <DialogTitle>{label}?</DialogTitle>
          <DialogDescription className="leading-relaxed">
            {legacy
              ? t(
                  "Bản lưu từ phiên bản cũ sẽ bị xóa. Bạn vẫn giữ được hồ sơ đang dùng trong thẻ này.",
                  "The saved copy from the older version will be deleted. You will keep the profile currently active in this tab."
                )
              : t(
                  "Thao tác này xóa hồ sơ, nhật ký, các món gần đây, bản lưu cũ và bộ nhớ đệm của NutriXcel trong trình duyệt này. Chế độ lưu cũng sẽ tắt.",
                  "This deletes your profile, meal diary, recent dishes, legacy saves, and NutriXcel cache in this browser. Device storage will also be turned off."
                )}
            {" "}
            {t("Bạn sẽ không thể hoàn tác.", "This action cannot be undone.")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="h-11 rounded-md">{t("Hủy", "Cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button type="button" variant="destructive" className="h-11 rounded-md bg-[var(--blocked)] text-[var(--surface)] hover:bg-[var(--blocked)]/90" onClick={onConfirm}>
              {legacy ? t("Xác nhận xóa", "Confirm delete") : t("Xóa tất cả", "Erase everything")}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PrivacyPage() {
  const { locale, t } = useLocale();
  const {
    hydrated,
    isSample,
    useSampleProfile,
    leaveSampleProfile,
    rememberOnDevice,
    setRememberOnDevice,
    hasLegacyProfile,
    discardLegacyProfile,
    storageError,
    resetProfile,
  } = useHealthProfile();

  const localizedStorageError =
    storageError && locale === "en" ? (SCANNER_TEXT[storageError] ?? storageError) : storageError;

  return (
    <div className="nx-wrap nx-page space-y-6 text-[var(--foreground)]">
      <header className="space-y-2 border-b border-[var(--border)] pb-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          <LockKeyhole size={15} aria-hidden="true" />
          {t("Quyền kiểm soát dữ liệu", "Data controls")}
        </p>
        <h1 className="nx-title text-[var(--foreground)]">{t("Quyền riêng tư", "Privacy")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted-foreground)] sm:text-base">
          {t(
            "Bạn quyết định có lưu hồ sơ trên thiết bị này và khi nào chia sẻ dữ liệu.",
            "You decide whether to save your profile on this device and when to share any data."
          )}
        </p>
      </header>

      {localizedStorageError && (
        <p role="alert" className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-bg)] p-4 text-sm leading-6 text-[var(--caution)]">
          {localizedStorageError}
        </p>
      )}

      {hasLegacyProfile && (
        <section className="space-y-3 rounded-lg border border-[var(--caution)]/40 bg-[var(--caution-bg)] p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">{t("Tìm thấy hồ sơ cũ", "Legacy profile found")}</h2>
          <p className="max-w-3xl text-sm leading-6 text-[var(--foreground)]">
            {rememberOnDevice
              ? t(
                  "Hồ sơ đã được lưu ở phiên bản mới. Bạn có thể xóa bản cũ còn lại.",
                  "Your profile is already saved in the new format. You can remove the remaining legacy copy."
                )
              : t(
                  "Hồ sơ cũ chưa được sử dụng. Nếu chọn giữ, hồ sơ cũ sẽ thay thế các chỉnh sửa tạm thời trong thẻ này và được lưu trên thiết bị. Khóa AI cũ đã được loại bỏ.",
                  "The legacy profile is not active yet. If you choose to keep it, it will replace temporary edits in this tab and be saved on this device. Any old AI key has been stripped."
                )}
            {isSample && t(" Hãy thoát hồ sơ mẫu để chọn giữ hồ sơ cũ.", " Exit the sample profile first to keep the legacy profile.")}
          </p>
          <div className="flex flex-wrap gap-3">
            {!rememberOnDevice && (
              <Button
                type="button"
                className="h-11 rounded-md bg-[var(--primary)] text-[var(--surface)] hover:bg-[var(--primary-hover)]"
                disabled={isSample}
                onClick={() => setRememberOnDevice(true)}
              >
                {t("Giữ hồ sơ cũ", "Keep legacy profile")}
              </Button>
            )}
            <ConfirmErase legacy disabled={!hydrated} onConfirm={discardLegacyProfile} />
          </div>
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 sm:px-7">
          <section className="space-y-3 py-6">
            <div className="flex items-center justify-between gap-5">
              <h2 className="flex items-center gap-2.5 text-base font-semibold sm:text-lg">
                <Database className="size-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                <label htmlFor="remember-profile" className="cursor-pointer">{t("Lưu trên thiết bị này", "Save on this device")}</label>
              </h2>
              <Switch
                id="remember-profile"
                aria-describedby="storage-description"
                checked={rememberOnDevice}
                onCheckedChange={setRememberOnDevice}
                disabled={!hydrated || isSample || (hasLegacyProfile && !rememberOnDevice)}
                className="data-[state=checked]:bg-[var(--primary)]"
              />
            </div>
            <p id="storage-description" role="status" className="text-sm font-medium leading-6 text-[var(--primary)]">
              {!hydrated
                ? t("Đang kiểm tra bản lưu…", "Checking saved data…")
                : isSample
                  ? t(
                      "Hồ sơ mẫu chỉ dùng trong thẻ này. Thoát hồ sơ mẫu để thay đổi cài đặt lưu.",
                      "The sample profile stays in this tab only. Exit the sample profile to change storage settings."
                    )
                  : hasLegacyProfile && !rememberOnDevice
                    ? t("Chọn giữ hoặc xóa hồ sơ cũ để tiếp tục.", "Choose whether to keep or delete the legacy profile to continue.")
                    : rememberOnDevice
                      ? t(
                          "Đang lưu. Tắt lưu sẽ xóa cả bản hiện tại và bản cũ trên thiết bị. Hồ sơ đang dùng vẫn còn trong thẻ này.",
                          "Saving enabled. Turning this off deletes both the current and legacy copies on this device. Your active profile remains in this tab."
                        )
                      : t(
                          "Đang tắt. Hồ sơ sẽ mất khi tải lại hoặc đóng thẻ.",
                          "Off. Your profile will be cleared when you reload or close this tab."
                        )}
            </p>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {t(
                "Khi bật, trình duyệt lưu hồ sơ gia đình, bệnh nền, thuốc, dị ứng, chỉ số cơ thể, món gần đây và nhật ký ăn uống. Người khác dùng chung trình duyệt có thể xem các thông tin này. Chỉ bật trên thiết bị cá nhân.",
                "When enabled, your browser stores your family profile, conditions, medications, allergies, body metrics, recent dishes, and meal diary. Anyone sharing this browser can view this information. Enable only on a personal device."
              )}
            </p>
          </section>

          <section className="space-y-3 py-6">
            <h2 className="flex items-center gap-2.5 text-base font-semibold sm:text-lg">
              <UserRound className="size-5 text-[var(--primary)]" aria-hidden="true" />
              {t("Hồ sơ mẫu", "Sample profile")}
            </h2>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {isSample
                ? t(
                    "Bạn đang dùng dữ liệu giả. Khi thoát, các thay đổi trên hồ sơ mẫu sẽ bị bỏ và hồ sơ cá nhân sẽ trở lại.",
                    "You are using fictional sample data. When you exit, edits to the sample profile are discarded and your personal profile returns."
                  )
                : t(
                    "Dùng dữ liệu giả để thử các tính năng. Hồ sơ cá nhân được giữ riêng và sẽ trở lại khi bạn thoát chế độ mẫu.",
                    "Use fictional sample data to try features safely. Your personal profile is kept separate and returns when you exit sample mode."
                  )}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button
                type="button"
                disabled={!hydrated}
                className="h-11 rounded-md bg-[var(--primary)] text-[var(--surface)] hover:bg-[var(--primary-hover)]"
                onClick={isSample ? leaveSampleProfile : useSampleProfile}
              >
                {isSample ? t("Thoát hồ sơ mẫu", "Exit sample profile") : t("Dùng hồ sơ mẫu", "Use sample profile")}
              </Button>
              <Link href="/profile" className="nx-link gap-2">
                {t("Xem hồ sơ", "View profile")} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="space-y-3 py-6">
            <h2 className="text-base font-semibold sm:text-lg">{t("Xóa dữ liệu trên trình duyệt", "Erase browser data")}</h2>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {t(
                "Xóa cả hồ sơ cá nhân, dữ liệu mẫu, nhật ký và bản lưu cũ. Những bản bạn đã tải xuống, sao chép hoặc gửi đi vẫn còn ở nơi nhận.",
                "Removes your personal profile, sample data, meal diary, and legacy saves. Copies you already downloaded, copied, or shared remain wherever you sent them."
              )}
            </p>
            <ConfirmErase disabled={!hydrated} onConfirm={resetProfile} />
          </section>
        </div>

        <aside className="space-y-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
          <h2 className="flex items-center gap-2.5 text-lg font-semibold text-[var(--foreground)]">
            <ShieldCheck className="size-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            {t("Dữ liệu đi đâu?", "Where does your data go?")}
          </h2>
          <div className="space-y-1.5">
            <h3 className="font-semibold">{t("Trong trình duyệt", "In your browser")}</h3>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {t(
                "NutriXcel đối chiếu nguyên liệu với hồ sơ sức khỏe ngay trên thiết bị. Bạn có thể thử món có sẵn hoặc dán thành phần nhãn để kiểm tra tại đây.",
                "NutriXcel screens ingredients against your health profile directly on your device. You can try curated dishes or paste label ingredients locally."
              )}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold">{t("Khi bạn đồng ý gửi", "When you confirm sending")}</h3>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {t(
                "Dịch vụ AI có thể nhận tên món, khẩu phần và ghi chú hoặc ảnh nhãn. Tra cứu mã vạch sẽ gửi mã đến Open Food Facts. Hãy loại bỏ thông tin cá nhân trong ghi chú và ảnh trước khi gửi.",
                "AI services may receive the dish name, servings, notes, or a label photo. Barcode lookup sends only the barcode digits to Open Food Facts. Remove personal details from notes and photos before sending."
              )}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold">{t("Khi đi chợ", "When shopping")}</h3>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {t(
                "Chọn “Tìm mua” sẽ gửi tên nguyên liệu đến trang bán hàng. Bạn được xem trước danh sách chỉ gồm tên và số lượng cần mua trước khi sao chép, tải ảnh hoặc chia sẻ.",
                "Selecting 'Find online' sends only the ingredient name to the store page. You can preview the shopping list (names and quantities only) before copying, downloading, or sharing."
              )}
            </p>
          </div>
          <p className="flex gap-2 border-t border-[var(--border)] pt-4 text-sm font-medium leading-6 text-[var(--foreground)]">
            <LockKeyhole className="mt-1 size-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            {t(
              "Hồ sơ sức khỏe không được đính kèm khi gửi yêu cầu đến các dịch vụ này.",
              "Your health profile is never attached to requests sent to these services."
            )}
          </p>
        </aside>
      </div>
    </div>
  );
}
