import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BmiTdeeCard } from "@/components/profile/BmiTdeeCard";
import { ConditionSelector } from "@/components/profile/ConditionSelector";

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Hồ sơ Bệnh nền, Thuốc kê đơn &amp; BMI
          </h1>
          <p className="text-sm text-neutral-500">
            Dữ liệu lưu cục bộ trên trình duyệt của bạn và áp dụng tức thì cho
            toàn bộ món ăn.
          </p>
        </div>

        <Link href="/">
          <Button variant="outline" size="sm" className="gap-1.5 rounded-full">
            <ArrowLeft className="size-3.5" />
            Về trang khám phá
          </Button>
        </Link>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
        <ConditionSelector />
        <BmiTdeeCard />
      </div>
    </div>
  );
}
