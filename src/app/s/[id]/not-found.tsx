import Link from "next/link";

export default function NotFound() {
  return <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
    <h1 className="text-3xl font-bold text-neutral-900">공유된 검색 결과를 찾을 수 없어요.</h1>
    <Link href="/" className="inline-flex min-h-12 items-center text-lg text-[#1d5fd1] underline-offset-4 hover:underline">여행 검색으로 돌아가기</Link>
  </main>;
}
