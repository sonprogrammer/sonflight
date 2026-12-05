import LoginButtons from "@/components/login-buttons";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error === "auth_failed"
      ? "로그인에 실패했습니다. 다시 시도해 주세요."
      : null;

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">여행 검색</h1>
      <p className="text-lg leading-relaxed text-neutral-800">로그인 후 관리자의 승인을 받으면 여행 검색을 이용할 수 있어요.</p>
      {message && <p role="alert" className="text-lg text-[#b91c1c]">{message}</p>}
      <LoginButtons />
    </main>
  );
}
