import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "여행 검색",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="bg-white text-neutral-900">{children}</body>
    </html>
  );
}
