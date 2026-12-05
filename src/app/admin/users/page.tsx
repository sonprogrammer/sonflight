import { redirect } from "next/navigation";
import Link from "next/link";
import { getUserAccess, listUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";
import { AccountLinks, AppHeader } from "@/components/layout/AppHeader";
import ApprovalButton from "./ApprovalButton";

export default async function AdminUsersPage() {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const admin = createSupabaseAdminClient();
  const access = await getUserAccess(admin, user.id);
  if (access?.role !== "admin") redirect("/");
  const users = await listUserAccess(admin);

  return (
    <>
    <AppHeader variant="bar"><AccountLinks /></AppHeader>
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">사용자 관리</h1>
      <Link href="/" className="inline-flex min-h-12 items-center text-lg font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">여행 검색으로 돌아가기</Link>
      <ul className="space-y-4">
        {users.map((item) => (
          <li key={item.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card p-5 shadow-sm">
            <div>
              <p className="break-all text-lg font-semibold">{item.email || item.userId}</p>
              {item.role === "admin" && <p className="text-base text-muted">관리자</p>}
            </div>
            {item.role !== "admin" && <ApprovalButton userId={item.userId} approved={item.approved} />}
          </li>
        ))}
      </ul>
    </main>
    </>
  );
}
