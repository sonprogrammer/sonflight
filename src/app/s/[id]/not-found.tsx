import Link from "next/link";
import { AppHeader } from "@/components/layout/AppHeader";

export default function NotFound() {
  return <>
    <AppHeader variant="bar" />
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">공유된 검색 결과를 찾을 수 없어요.</h1>
      <Link href="/" className="inline-flex min-h-12 items-center text-lg font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">여행 검색으로 돌아가기</Link>
    </main>
  </>;
}
