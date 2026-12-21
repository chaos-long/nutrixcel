import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource-variable/newsreader";
import { AppShell } from "@/components/layout/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "NutriXcel · Kiểm tra nguyên liệu", template: "%s · NutriXcel" },
  description: "Đối chiếu món ăn và nhãn thực phẩm với hồ sơ gia đình ngay trên thiết bị của bạn.",
  referrer: "no-referrer",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="flex min-h-screen flex-col">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
