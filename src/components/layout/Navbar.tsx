"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiSettingsDialog } from "./AiSettingsDialog";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Khám phá" },
  { href: "/scanner", label: "Soi nhãn" },
  { href: "/diary", label: "Nhật ký" },
  { href: "/profile", label: "Hồ sơ & BMI" },
  { href: "/medical-sources", label: "Nguồn y khoa" },
];

export function Navbar() {
  const pathname = usePathname();
  const { profile, activeMembers } = useHealthProfile();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const activeTotal =
    profile.conditions.length +
    profile.medications.length +
    profile.allergies.length;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-100 bg-white/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex size-8 items-center justify-center rounded-xl bg-neutral-900 text-white transition-transform group-hover:scale-105">
            <ShieldCheck className="size-4.5" />
          </div>
          <span className="text-base font-bold tracking-tight text-neutral-900">
            NutriXcel
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-neutral-100 font-semibold text-neutral-900"
                    : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            className="hidden sm:inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 transition-colors"
          >
            <span
              className={cn(
                "size-2 rounded-full",
                activeTotal > 0 ? "bg-emerald-500" : "bg-amber-500"
              )}
            />
            {activeMembers.length > 1
              ? `${activeMembers.length} người · ${profile.conditions.length} bệnh`
              : activeTotal > 0
                ? `${profile.conditions.length} bệnh${
                    profile.medications.length > 0
                      ? ` · ${profile.medications.length} thuốc`
                      : ""
                  }`
                : "Thiết lập hồ sơ"}
          </Link>

          <AiSettingsDialog />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-neutral-100 bg-white px-4 py-2 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3 py-2.5 text-sm",
                    isActive
                      ? "bg-neutral-100 font-semibold text-neutral-900"
                      : "text-neutral-600"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
