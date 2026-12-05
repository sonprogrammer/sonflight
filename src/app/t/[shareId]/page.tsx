import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { SavedTripView } from "@/components/saved/SavedTripView";
import { kstToday } from "@/lib/saved";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { getSharedTrip } from "@/services/supabase/saved";

type Props = { params: Promise<{ shareId: string }> };

export const metadata: Metadata = { title: "저장한 여행 후보" };

export default async function SharedTripPage({ params }: Props) {
  const { shareId } = await params;
  if (!/^[A-Za-z0-9_-]{16,}$/.test(shareId)) notFound();
  const now = new Date();
  const trip = await getSharedTrip(createSupabaseAdminClient(), shareId, kstToday(now));
  if (!trip) notFound();

  return <>
    <AppHeader variant="bar" />
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">저장한 여행 후보</h1>
      <SavedTripView trip={trip} now={now.toISOString()} editable={false} />
      <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask">나도 검색해 보기</Link>
    </main>
  </>;
}
