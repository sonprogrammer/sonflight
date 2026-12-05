import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountLinks, AppHeader } from "@/components/layout/AppHeader";
import { SavedTripView } from "@/components/saved/SavedTripView";
import { kstToday } from "@/lib/saved";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { listSavedTrips } from "@/services/supabase/saved";
import { createSupabaseServerClient } from "@/services/supabase/server";

export default async function SavedPage() {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const access = await getUserAccess(createSupabaseAdminClient(), user.id);
  if (!access?.approved) redirect("/pending");

  const now = new Date();
  const trips = await listSavedTrips(db, user.id, kstToday(now));

  return <>
    <AppHeader variant="bar"><AccountLinks isAdmin={access.role === "admin"} /></AppHeader>
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">저장함</h1>
      {trips.length === 0 ? <div className="space-y-4">
        <p className="text-lg leading-relaxed text-body">아직 저장한 항목이 없어요. 검색 결과에서 저장 버튼을 눌러 보세요.</p>
        <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask">여행 검색하러 가기</Link>
      </div> : trips.map((trip) => <SavedTripView key={trip.id} trip={trip} now={now.toISOString()} editable />)}
    </main>
  </>;
}
