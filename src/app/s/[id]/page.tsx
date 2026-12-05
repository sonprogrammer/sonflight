import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { ResultsView } from "@/components/results/ResultsView";
import { formatKrw } from "@/lib/format";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { getSearch } from "@/services/supabase/repo";
import { createSupabaseServerClient } from "@/services/supabase/server";

type Props = { params: Promise<{ id: string }> };

async function loadSearch(id: string) {
  if (!/^[A-Za-z0-9_-]{16,}$/.test(id)) notFound();
  const search = await getSearch(createSupabaseAdminClient(), id);
  if (!search) notFound();
  return search;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const search = await loadSearch((await params).id);
  const { destination, departDate, returnDate, adults } = search.query;
  const start = departDate ? Number(departDate.slice(5, 7)) : undefined;
  const end = returnDate ? Number(returnDate.slice(5, 7)) : undefined;
  const dates = departDate && returnDate
    ? `${start}월 ${Number(departDate.slice(8, 10))}일~${start === end ? "" : `${end}월 `}${Number(returnDate.slice(8, 10))}일`
    : "날짜 미정";
  const title = `${destination?.name ?? "여행지"} 여행 · ${dates} · ${adults ?? 0}명`;
  const lowest = search.results.combos.length > 0 ? Math.min(...search.results.combos.map((combo) => combo.totalKrw)) : null;
  const description = lowest === null ? "추천 조합 없음" : `추천 조합 최저 ${formatKrw(lowest)}`;
  return { title, description, openGraph: { title, description } };
}

export default async function SharePage({ params }: Props) {
  const search = await loadSearch((await params).id);
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  const canSave = user ? (await getUserAccess(createSupabaseAdminClient(), user.id))?.approved === true : false;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(search.results.searchedAt));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const searchedAt = `${part("month")}월 ${part("day")}일 ${part("hour")}:${part("minute")}`;

  return <>
    <AppHeader variant="bar" />
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">여행 검색 결과</h1>
      <p className="text-lg leading-relaxed text-body">{searchedAt} 기준 가격이에요. 실제 가격은 예약 사이트에서 확인해 주세요.</p>
      <ResultsView query={search.query} results={search.results} hotelPricesEnabled={false} saveSearchId={canSave ? search.id : undefined} />
      <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask">나도 검색해 보기</Link>
    </main>
  </>;
}
