"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Toaster } from "sonner";
import { HealthProfileProvider, useHealthProfile } from "@/hooks/use-health-profile";
import { LocaleProvider, useLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

const primaryItems = [
  { href: "/", nameVi: "Kiểm tra món", nameEn: "Check dish", labelVi: "Kiểm tra món", labelEn: "Check dish" },
  { href: "/scanner", nameVi: "Soi nhãn", nameEn: "Scan label", labelVi: "Soi nhãn", labelEn: "Scan label" },
  { href: "/diary", nameVi: "Nhật ký", nameEn: "Diary", labelVi: "Nhật ký", labelEn: "Diary" },
  { href: "/profile", nameVi: "Hồ sơ & BMI", nameEn: "Profile & BMI", labelVi: "Hồ sơ", labelEn: "Profile" },
];

const secondaryItems = [
  { href: "/medical-sources", nameVi: "Nguồn tham khảo", nameEn: "Sources", labelVi: "Nguồn tham khảo", labelEn: "Sources" },
  { href: "/privacy", nameVi: "Quyền riêng tư", nameEn: "Privacy", labelVi: "Riêng tư", labelEn: "Privacy" },
];

export function LocaleSwitch({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLocale();
  return (
    <div
      role="group"
      aria-label={t("Ngôn ngữ giao diện", "Interface language")}
      className={cn(
        "inline-flex shrink-0 items-center overflow-hidden rounded-md border border-border bg-surface text-xs font-medium",
        className
      )}
    >
      <button
        type="button"
        aria-pressed={locale === "vi"}
        aria-label={t("Chuyển sang tiếng Việt", "Switch to Vietnamese")}
        onClick={() => setLocale("vi")}
        className={cn(
          "min-h-8 px-2 transition-colors",
          locale === "vi"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        VI
      </button>
      <button
        type="button"
        aria-pressed={locale === "en"}
        aria-label={t("Chuyển sang tiếng Anh", "Switch to English")}
        onClick={() => setLocale("en")}
        className={cn(
          "min-h-8 border-l border-border px-2 transition-colors",
          locale === "en"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        EN
      </button>
    </div>
  );
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "nx-brand inline-flex shrink-0 items-center rounded-sm tracking-tight",
        inverse ? "text-white focus-visible:outline-white" : "text-foreground"
      )}
    >
      NutriXcel
    </Link>
  );
}

function Navbar() {
  const path = usePathname().replace(/\/$/, "") || "/";
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const { isSample, leaveSampleProfile } = useHealthProfile();
  const { t } = useLocale();
  React.useEffect(() => setOpen(false), [path]);

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs print:hidden"
        onKeyDown={e => {
          if (open && e.key === "Escape") {
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        <div className="nx-wrap flex h-14 items-center justify-between gap-3 sm:h-16">
          <div className="flex items-center gap-6 lg:gap-8">
            <Brand />
            <nav className="hidden items-center gap-5 xl:flex" aria-label={t("Chính", "Primary")}>
              {primaryItems.map(({ href, nameVi, nameEn, labelVi, labelEn }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  aria-label={t(nameVi, nameEn)}
                  className={cn(
                    "nx-nav-item whitespace-nowrap text-foreground transition-colors"
                  )}
                >
                  {t(labelVi, labelEn)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="hidden items-center gap-4 border-r border-border pr-3 xl:flex">
              {secondaryItems.map(({ href, nameVi, nameEn, labelVi, labelEn }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  aria-label={t(nameVi, nameEn)}
                  className={cn(
                    "inline-flex min-h-10 items-center whitespace-nowrap text-[13px] text-muted-foreground hover:text-primary hover:underline underline-offset-4",
                    path === href && "font-semibold text-primary underline decoration-2"
                  )}
                >
                  {t(labelVi, labelEn)}
                </Link>
              ))}
            </div>

            <Link
              href="/scanner"
              aria-current={path === "/scanner" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center px-2 text-sm font-medium text-foreground hover:text-primary xl:hidden",
                path === "/scanner" && "text-primary font-semibold underline underline-offset-4"
              )}
            >
              {t("Soi nhãn", "Scan")}
            </Link>

            <LocaleSwitch className="hidden sm:inline-flex" />

            <Link
              href="/demo"
              lang="en"
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-10 shrink-0 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-muted-foreground hover:border-foreground/40 hover:text-foreground sm:inline-flex"
            >
              Demo
            </Link>

            <button
              ref={trigger}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-nav"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-foreground hover:bg-muted xl:hidden"
              aria-label={open ? t("Đóng menu", "Close menu") : t("Mở menu", "Open menu")}
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              <span>{open ? t("Đóng", "Close") : "Menu"}</span>
            </button>
          </div>
        </div>

        <nav id="mobile-nav" aria-label={t("Di động", "Mobile")} hidden={!open} className="border-t border-border bg-surface px-4 py-3 xl:hidden">
          <div className="mx-auto flex max-w-lg flex-col divide-y divide-border/70">
            <div className="flex flex-col pb-2">
              {primaryItems.map(({ href, nameVi, nameEn, labelVi, labelEn }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={path === href ? "page" : undefined}
                  aria-label={t(nameVi, nameEn)}
                  className={cn(
                    "inline-flex min-h-11 items-center text-sm font-medium text-foreground hover:text-primary",
                    path === href && "text-primary font-semibold underline underline-offset-4 decoration-2"
                  )}
                >
                  {t(labelVi, labelEn)}
                </Link>
              ))}
            </div>
            <div className="flex flex-col pt-2">
              {secondaryItems.map(({ href, nameVi, nameEn, labelVi, labelEn }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={path === href ? "page" : undefined}
                  aria-label={t(nameVi, nameEn)}
                  className={cn(
                    "inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary",
                    path === href && "text-primary font-semibold underline underline-offset-4"
                  )}
                >
                  {t(labelVi, labelEn)}
                </Link>
              ))}
              <Link
                href="/demo"
                lang="en"
                prefetch={false}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-primary"
              >
                Demo
              </Link>
              <div className="flex items-center justify-between py-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {t("Ngôn ngữ", "Language")}
                </span>
                <LocaleSwitch />
              </div>
            </div>
          </div>
        </nav>
      </header>
      {isSample && path !== "/scanner" && path !== "/privacy" && (
        <div className="border-b border-caution/20 bg-caution-bg px-4 py-1.5 text-center text-xs text-caution print:hidden">
          <div className="nx-wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
            <span>{t("Hồ sơ mẫu · Chỉ dùng để minh họa", "Sample profile · Illustration only")}</span>
            <button type="button" onClick={leaveSampleProfile} className="font-semibold underline underline-offset-4 hover:text-foreground">
              {t("Thoát hồ sơ mẫu", "Exit sample profile")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const demo = usePathname().replace(/\/$/, "") === "/demo";
  const { locale, t } = useLocale();
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-surface text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:rounded-md focus:border focus:border-primary focus:p-3">
        {demo ? "Skip to content" : t("Đến nội dung chính", "Skip to content")}
      </a>
      {demo ? <main id="main" lang={locale} className="flex-1">{children}</main> : (
        <HealthProfileProvider>
          <Navbar />
          <main id="main" className="flex-1">{children}</main>
          <footer className="mt-12 border-t border-border py-6 text-xs text-muted-foreground print:hidden">
            <div className="nx-wrap flex flex-wrap items-center justify-between gap-4 leading-5">
              <p>{t(
                "NutriXcel hỗ trợ tra cứu thành phần. Kết quả chỉ để tham khảo và cần được kiểm chứng.",
                "NutriXcel helps review ingredients. Results are for reference only and should be verified."
              )}</p>
              <Link className="nx-link" href="/privacy">{t("Cách xử lý dữ liệu", "How data is handled")}</Link>
            </div>
          </footer>
          <Toaster position="bottom-right" />
        </HealthProfileProvider>
      )}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <AppShellInner>{children}</AppShellInner>
    </LocaleProvider>
  );
}
