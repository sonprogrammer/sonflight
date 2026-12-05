import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Conversation, NewSearch, SavedSearch } from "@/types/store";

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function isEmailAllowed(admin: SupabaseClient, email: string): Promise<boolean> {
  const { data, error } = await admin.from("allowed_emails").select("email").eq("email", email.trim().toLowerCase()).maybeSingle();
  check(error);
  return data !== null;
}

export async function tryConsumeUsage(admin: SupabaseClient, userId: string, date: string, limit: number): Promise<boolean> {
  const { data, error } = await admin.rpc("increment_usage", { p_user_id: userId, p_date: date, p_limit: limit });
  check(error);
  return data === true;
}

export async function getCache<T>(admin: SupabaseClient, key: string, now: Date): Promise<T | null> {
  const { data, error } = await admin.from("search_cache").select("payload, expires_at").eq("key", key).maybeSingle();
  check(error);
  return data && new Date(data.expires_at).getTime() > now.getTime() ? data.payload as T : null;
}

export async function setCache(admin: SupabaseClient, key: string, payload: unknown, ttlMs: number, now: Date): Promise<void> {
  const { error } = await admin.from("search_cache").upsert({ key, payload, expires_at: new Date(now.getTime() + ttlMs).toISOString() });
  check(error);
}

export async function getConversation(db: SupabaseClient, id: string): Promise<Conversation | null> {
  const { data, error } = await db.from("conversations").select("id, user_id, query, messages").eq("id", id).maybeSingle();
  check(error);
  return data ? { id: data.id, userId: data.user_id, query: data.query, messages: data.messages } : null;
}

export async function saveConversation(db: SupabaseClient, c: Conversation): Promise<Conversation> {
  const row = { user_id: c.userId, query: c.query, messages: c.messages, updated_at: new Date().toISOString() };
  const query = c.id ? db.from("conversations").update(row).eq("id", c.id) : db.from("conversations").insert(row);
  const { data, error } = await query.select("id, user_id, query, messages").single();
  check(error);
  if (!data) throw new Error("대화 저장 결과가 없습니다.");
  return { id: data.id, userId: data.user_id, query: data.query, messages: data.messages };
}

export async function createSearch(db: SupabaseClient, s: NewSearch): Promise<string> {
  const id = randomBytes(18).toString("base64url");
  const { error } = await db.from("searches").insert({ id, user_id: s.userId, query: s.query, results: s.results });
  check(error);
  return id;
}

export async function getSearch(admin: SupabaseClient, id: string): Promise<SavedSearch | null> {
  const { data, error } = await admin.from("searches").select("id, user_id, query, results, created_at").eq("id", id).maybeSingle();
  check(error);
  return data ? { id: data.id, userId: data.user_id, query: data.query, results: data.results, createdAt: data.created_at } : null;
}
