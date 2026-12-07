"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "검색" },
  { href: "/saved", label: "저장함" },
  { href: "/history", label: "대화 기록" },
  { href: "/admin/users", label: "사용자 관리", adminOnly: true },
];

export function MemberNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return <nav aria-label="메뉴" className="flex flex-wrap items-center gap-1">
    {items.filter((item) => isAdmin || !item.adminOnly).map((item) => {
      const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
      return <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined}
        className={`flex min-h-11 items-center rounded-full px-3 text-base whitespace-nowrap ${current ? "bg-chip font-semibold text-ink" : "font-medium text-muted hover:text-ink"}`}>{item.label}</Link>;
    })}
    <form action="/auth/signout" method="post" className="ml-1">
      <button type="submit" className="min-h-11 rounded-full border border-line-strong px-4 text-base font-medium whitespace-nowrap text-ink hover:border-ink">로그아웃</button>
    </form>
  </nav>;
}
