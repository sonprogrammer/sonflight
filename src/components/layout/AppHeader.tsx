import Link from "next/link";

export function PlaneIcon({ className }: { className?: string }) {
  return <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2.5 13.5l19-7-5.5 13-3.5-5.5-10-0.5z" /><path d="M12.5 14l9-7.5" /></svg>;
}

export function AppHeader({ variant, children }: { variant: "hero" | "bar"; children?: React.ReactNode }) {
  return (
    <header className={variant === "bar" ? "border-b border-line bg-card text-ink" : "relative text-white"}>
      <div className={`mx-auto flex flex-wrap items-center justify-between gap-3 px-4 ${variant === "bar" ? "max-w-3xl py-1" : "max-w-6xl py-4"}`}>
        <Link href="/" className="flex min-h-12 items-center gap-2 text-xl font-semibold tracking-tight">
          <PlaneIcon className="size-6" />
          Son Flight
        </Link>
        {children && <nav aria-label="계정" className="flex items-center gap-1">{children}</nav>}
      </div>
    </header>
  );
}

export function AccountLinks({ isAdmin, signOutLabel = "로그아웃" }: { isAdmin?: boolean; signOutLabel?: string }) {
  return <>
    {isAdmin && <Link href="/admin/users" className="flex min-h-12 items-center px-3 text-base font-medium opacity-90 hover:opacity-100">사용자 관리</Link>}
    <form action="/auth/signout" method="post">
      <button type="submit" className="min-h-11 rounded-full border border-current px-4 text-base font-medium whitespace-nowrap opacity-90 hover:opacity-100">{signOutLabel}</button>
    </form>
  </>;
}
