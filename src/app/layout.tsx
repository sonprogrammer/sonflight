import type { Metadata } from "next";
import localFont from "next/font/local";
import { Nanum_Myeongjo } from "next/font/google";
import "./globals.css";

const pretendard = localFont({ src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2", weight: "45 920", variable: "--font-pretendard" });
const nanumMyeongjo = Nanum_Myeongjo({ weight: "800", subsets: ["latin"], variable: "--font-nanum-myeongjo", preload: false });

export const metadata: Metadata = {
  title: "Son Flight",
  description: "항공권·호텔을 한 번에 찾는 여행 서비스",
  openGraph: {
    title: "Son Flight",
    description: "항공권·호텔을 한 번에 찾는 여행 서비스",
    siteName: "Son Flight",
    locale: "ko_KR",
    type: "website",
    images: [{ url: "/images/sonflight_og.png", width: 1731, height: 909, alt: "Son Flight" }],
  },
  twitter: { card: "summary_large_image", images: ["/images/sonflight_og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${nanumMyeongjo.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
