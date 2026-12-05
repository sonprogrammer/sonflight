import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export interface UserAccess {
  userId: string;
  email: string;
  role: "admin" | "user";
  approved: boolean;
}

type AccessRow = { user_id: string; email: string; role: "admin" | "user"; approved: boolean };

function toAccess(row: AccessRow): UserAccess {
  return { userId: row.user_id, email: row.email, role: row.role, approved: row.approved };
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function ensureUserAccess(admin: SupabaseClient, user: Pick<User, "id" | "email" | "email_confirmed_at">, initialAdminEmail?: string): Promise<UserAccess> {
  const email = user.email?.trim().toLowerCase() ?? "";
  const existing = await getUserAccess(admin, user.id);
  if (existing) {
    if (existing.email !== email) {
      const { error } = await admin.from("user_access").update({ email }).eq("user_id", user.id);
      check(error);
    }
    return { ...existing, email };
  }

  let firstAdmin = false;
  if (email && user.email_confirmed_at && initialAdminEmail?.trim().toLowerCase() === email) {
    const { data, error } = await admin.from("user_access").select("user_id").eq("role", "admin").maybeSingle();
    check(error);
    firstAdmin = data === null;
  }
  const row: AccessRow = { user_id: user.id, email, role: firstAdmin ? "admin" : "user", approved: firstAdmin };
  const { error } = await admin.from("user_access").insert(row);
  check(error);
  return toAccess(row);
}

export async function getUserAccess(admin: SupabaseClient, userId: string): Promise<UserAccess | null> {
  const { data, error } = await admin.from("user_access").select("user_id, email, role, approved").eq("user_id", userId).maybeSingle();
  check(error);
  return data ? toAccess(data as AccessRow) : null;
}

export async function listUserAccess(admin: SupabaseClient): Promise<UserAccess[]> {
  const { data, error } = await admin.from("user_access").select("user_id, email, role, approved").order("email");
  check(error);
  return (data as AccessRow[] ?? []).map(toAccess);
}

export async function setUserApproved(admin: SupabaseClient, userId: string, approved: boolean): Promise<void> {
  const { error } = await admin.from("user_access").update({ approved }).eq("user_id", userId);
  check(error);
}
