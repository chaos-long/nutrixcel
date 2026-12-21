"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BmiTdeeCard } from "@/components/profile/BmiTdeeCard";
import { ConditionSelector } from "@/components/profile/ConditionSelector";
import { useLocale } from "@/lib/i18n/locale";

export default function ProfilePage() {
  const { t } = useLocale();

  return (
    <div className="nx-wrap nx-page space-y-6">
      <header className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            {t("Tiêu chí kiểm tra món ăn", "Dish screening criteria")}
          </p>
          <h1 className="nx-title text-[var(--foreground)]">
            {t("Hồ sơ gia đình", "Family Profile")}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[var(--muted-foreground)]">
            {t("Mặc định, hồ sơ chỉ dùng trong thẻ này.", "By default, your profile is kept in this tab only.")}{" "}
            <Link className="nx-link" href="/privacy">
              {t("Quản lý lưu trữ và quyền riêng tư", "Manage storage and privacy")}
            </Link>
          </p>
        </div>

        <Link
          href="/"
          className="nx-link gap-1.5 shrink-0"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {t("Về trang khám phá", "Back to dish explorer")}
        </Link>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <ConditionSelector />
        <BmiTdeeCard />
      </div>
    </div>
  );
}
