import Image from "next/image";
import Link from "next/link";

export function Logo({ className }: { className?: string }) {
  return <Image src="/images/sonflight-logo.png" alt="" width={96} height={96} className={className} />;
}

export function AppHeader({ variant, children }: { variant: "hero" | "bar"; children?: React.ReactNode }) {
  return (
    <header className={variant === "bar" ? "border-b border-line bg-card text-ink" : "relative text-white"}>
      <div className={`mx-auto flex flex-wrap items-center justify-between gap-3 px-4 ${variant === "bar" ? "max-w-3xl py-1" : "max-w-6xl py-4"}`}>
        <Link href="/" className="flex min-h-12 items-center gap-2 text-xl font-semibold tracking-tight">
          <Logo className="size-10" />
          Son Flight
        </Link>
        {children && <nav aria-label="계정" className="flex items-center gap-1">{children}</nav>}
      </div>
    </header>
  );
}

export function AccountLinks({ isAdmin, signOutLabel = "로그아웃" }: { isAdmin?: boolean; signOutLabel?: string }) {
  return <>
    <Link href="/saved" className="flex min-h-12 items-center px-3 text-base font-medium opacity-90 hover:opacity-100">저장함</Link>
    {isAdmin && <Link href="/admin/users" className="flex min-h-12 items-center px-3 text-base font-medium opacity-90 hover:opacity-100">사용자 관리</Link>}
    <form action="/auth/signout" method="post">
      <button type="submit" className="min-h-11 rounded-full border border-current px-4 text-base font-medium whitespace-nowrap opacity-90 hover:opacity-100">{signOutLabel}</button>
    </form>
  </>;
}
