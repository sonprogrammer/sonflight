import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Conversation, ConversationSummary, NewSearch, SavedSearch } from "@/types/store";
import { isExpiredConversation } from "@/lib/history";

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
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
  const { data, error } = await db.from("conversations").select("id, user_id, query, messages, last_search_id, updated_at").eq("id", id).maybeSingle();
  check(error);
  return data ? { id: data.id, userId: data.user_id, query: data.query, messages: data.messages, lastSearchId: data.last_search_id ?? undefined, updatedAt: data.updated_at ?? undefined } : null;
}

export async function saveConversation(db: SupabaseClient, c: Conversation): Promise<Conversation> {
  const row = { user_id: c.userId, query: c.query, messages: c.messages, updated_at: new Date().toISOString(), ...(c.lastSearchId !== undefined ? { last_search_id: c.lastSearchId } : {}) };
  const query = c.id ? db.from("conversations").update(row).eq("id", c.id) : db.from("conversations").insert(row);
  const { data, error } = await query.select("id, user_id, query, messages, last_search_id, updated_at").single();
  check(error);
  if (!data) throw new Error("대화 저장 결과가 없습니다.");
  return { id: data.id, userId: data.user_id, query: data.query, messages: data.messages, lastSearchId: data.last_search_id ?? undefined, updatedAt: data.updated_at ?? undefined };
}

export async function listConversations(db: SupabaseClient, userId: string, today: string): Promise<ConversationSummary[]> {
  const { data, error } = await db.from("conversations")
    .select("id, query, messages, last_search_id, updated_at")
    .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50);
  check(error);
  const expiredIds: string[] = [];
  const summaries: ConversationSummary[] = [];
  for (const row of data ?? []) {
    if (isExpiredConversation(row.query, row.updated_at, today)) {
      expiredIds.push(row.id);
      continue;
    }
    if (row.messages.length === 0) continue;
    const lastUserMessage = [...row.messages].reverse().find((message: { role: string; content: string }) => message.role === "user");
    summaries.push({ id: row.id, query: row.query, lastMessage: lastUserMessage?.content ?? "", hasResults: row.last_search_id !== null, updatedAt: row.updated_at });
  }
  if (expiredIds.length) {
    const { error: deleteError } = await db.from("conversations").delete().eq("user_id", userId).in("id", expiredIds);
    check(deleteError);
  }
  return summaries;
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
