import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/500.css";
import "@fontsource/spectral/600.css";
import "@fontsource-variable/source-sans-3";
import "./globals.css";
import "@/features/auth/account.css";
import { Header } from "@/components/Header";
import { SessionGate } from "@/features/auth/SessionGate";
import { ConnectionGuard, InstallAndUpdate } from "@/features/pwa/AppControls";

export const viewport: Viewport = { themeColor: "#0d1420" };
export const metadata: Metadata = {
  title: {
    default: "Xem Phim AI Mỗi Ngày",
    template: "%s · Xem Phim AI Mỗi Ngày",
  },
  description:
    "Xem phim AI nguyên bản, lưu bộ yêu thích và xem tiếp đúng chỗ đang dở.",
  robots: { index: false, follow: false },
  icons: { apple: "/icons/phim-192.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <ConnectionGuard>
          <a className="skip" href="#main">
            Đến nội dung
          </a>
          <Header />
          <main id="main" tabIndex={-1}>
            <SessionGate>{children}</SessionGate>
          </main>
          <footer className="wrap">
            <span>✦ &nbsp; Xem Phim AI Mỗi Ngày</span>
            <InstallAndUpdate />
            <Link href="/kham-pha">Khám phá danh mục ↗</Link>
          </footer>
        </ConnectionGuard>
      </body>
    </html>
  );
}
