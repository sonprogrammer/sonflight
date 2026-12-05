import Image from "next/image";

export function HeroShell({ header, children, footer }: { header: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-night text-white">
      <Image src="/images/flightbg.png" alt="" fill priority sizes="100vw" className="object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,17,14,0.65)_0%,rgba(20,17,14,0.5)_45%,rgba(20,17,14,0.85)_100%)]" />
      {header}
      <main className="relative mx-auto flex w-full max-w-[760px] flex-1 flex-col items-center justify-center gap-6 px-5 py-12 text-center">{children}</main>
      {footer && <footer className="relative px-6 pt-3 pb-6 text-center text-sm text-white/60">{footer}</footer>}
    </div>
  );
}
