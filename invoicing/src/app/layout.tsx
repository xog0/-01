import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "نظام الفواتير", template: "%s · نظام الفواتير" },
  description: "إنشاء الفواتير وعروض الأسعار وإدارتها",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
