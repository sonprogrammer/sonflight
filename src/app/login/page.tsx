import LoginButtons from "@/components/login-buttons";
import { AppHeader } from "@/components/layout/AppHeader";
import { HeroShell } from "@/components/layout/HeroShell";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error === "auth_failed"
      ? "로그인에 실패했습니다. 다시 시도해 주세요."
      : null;

  return (
    <HeroShell header={<AppHeader variant="hero" />}>
      <h1 className="text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">어디로, 누구와<br /><span className="font-serif text-accent-soft">떠나세요?</span></h1>
      <p className="max-w-xl text-lg leading-relaxed text-pretty text-white/80">로그인 후 관리자의 승인을 받으면 여행 검색을 이용할 수 있어요.</p>
      {message && <p role="alert" className="rounded-2xl bg-[#FEE2E2] px-4 py-3 text-lg font-medium text-bad">{message}</p>}
      <div className="w-full max-w-sm"><LoginButtons /></div>
    </HeroShell>
  );
}
