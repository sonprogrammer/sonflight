import LoginButtons from "@/components/login-buttons";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error === "not_allowed"
    ? "등록되지 않은 계정입니다. 관리자에게 이메일 등록을 요청해 주세요."
    : error === "auth_failed"
      ? "로그인에 실패했습니다. 다시 시도해 주세요."
      : null;

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">여행 검색</h1>
      <p className="text-lg leading-relaxed text-neutral-800">가족·지인 전용입니다. 등록된 계정으로 로그인해 주세요.</p>
      {message && <p role="alert" className="text-lg text-[#b91c1c]">{message}</p>}
      <LoginButtons />
    </main>
  );
}
