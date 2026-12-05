import type { Metadata } from "next";
import localFont from "next/font/local";
import { Nanum_Myeongjo } from "next/font/google";
import "./globals.css";

const pretendard = localFont({ src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2", weight: "45 920", variable: "--font-pretendard" });
const nanumMyeongjo = Nanum_Myeongjo({ weight: "800", subsets: ["latin"], variable: "--font-nanum-myeongjo", preload: false });

export const metadata: Metadata = {
  title: "Son Flight",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${nanumMyeongjo.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
