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
        {children}
      </div>
    </header>
  );
}
