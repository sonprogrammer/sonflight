import { redirect } from "next/navigation";
import Link from "next/link";
import { getUserAccess, listUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";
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
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">사용자 관리</h1>
      <Link href="/" className="text-lg text-[#1d5fd1] underline">여행 검색으로 돌아가기</Link>
      <ul className="space-y-4">
        {users.map((item) => (
          <li key={item.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-300 p-4">
            <div>
              <p className="break-all text-lg font-semibold">{item.email || item.userId}</p>
              <p className="text-base text-neutral-700">{item.role === "admin" ? "관리자" : item.approved ? "승인됨" : "승인 대기"}</p>
            </div>
            {item.role !== "admin" && <ApprovalButton userId={item.userId} approved={item.approved} />}
          </li>
        ))}
      </ul>
    </main>
  );
}
