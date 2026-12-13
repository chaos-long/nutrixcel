import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Toaster } from "sonner";
import { HealthProfileProvider } from "@/hooks/use-health-profile";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NutriXcel — Kiểm duyệt nguyên liệu & Tương tác thuốc trước khi nấu",
  description:
    "Chọn món bạn muốn nấu, tự động phát hiện nguyên liệu kỵ bệnh nền và kỵ thuốc kê đơn dựa trên khuyến nghị y khoa quốc tế.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen flex flex-col font-sans bg-white text-neutral-900">
        <HealthProfileProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="mt-20 border-t border-neutral-100 bg-neutral-50/60 print:hidden">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>
                <span className="font-semibold text-neutral-900">NutriXcel</span>{" "}
                — Sàng lọc nguyên liệu theo WHO, ADA, AHA, KDIGO, ACR, FDA &amp;
                Viện Dinh dưỡng Quốc gia.
              </p>
              <p>
                Công cụ hỗ trợ tham khảo, không thay thế chỉ định của bác sĩ điều
                trị.
              </p>
            </div>
          </footer>
          <Toaster position="bottom-right" />
        </HealthProfileProvider>
      </body>
    </html>
  );
}
