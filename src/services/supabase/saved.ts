import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findSearchItem, tripKey } from "@/lib/saved";
import type { SavedItem, SavedKind, SavedStatus, SavedTrip } from "@/types/saved";
import type { SavedSearch } from "@/types/store";
import type { TripQuery } from "@/types/trip";

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

type ItemRow = { id: string; kind: SavedKind; item_key: string; search_id: string; payload: unknown; price_krw: number; searched_at: string; memo: string };
type TripRow = { id: string; query: TripQuery; depart_date: string; share_id: string; saved_items: ItemRow[] };

const tripColumns = "id, query, depart_date, share_id, saved_items(id, kind, item_key, search_id, payload, price_krw, searched_at, memo)";

function toTrip(row: TripRow): SavedTrip {
  const items = row.saved_items
    .map((item) => ({
      id: item.id, kind: item.kind, itemKey: item.item_key, searchId: item.search_id, payload: item.payload,
      priceKrw: Number(item.price_krw), searchedAt: item.searched_at, memo: item.memo,
    }) as SavedItem)
    .sort((a, b) => a.priceKrw - b.priceKrw);
  return { id: row.id, query: row.query, departDate: row.depart_date, shareId: row.share_id, items };
}

export async function saveItem(db: SupabaseClient, input: { userId: string; search: SavedSearch; kind: SavedKind; itemKey: string }): Promise<{ id: string } | null> {
  const key = tripKey(input.search.query);
  const found = findSearchItem(input.search.results, input.kind, input.itemKey);
  if (!key || !found || !input.search.query.departDate) return null;

  const { error: tripError } = await db.from("saved_trips").upsert({
    user_id: input.userId, trip_key: key, query: input.search.query, depart_date: input.search.query.departDate,
    share_id: randomBytes(18).toString("base64url"),
  }, { onConflict: "user_id,trip_key", ignoreDuplicates: true });
  check(tripError);
  const { data: trip, error: tripReadError } = await db.from("saved_trips").select("id").eq("user_id", input.userId).eq("trip_key", key).single();
  check(tripReadError);
  if (!trip) throw new Error("저장 여행 조회 결과가 없습니다.");

  const { error: itemError } = await db.from("saved_items").upsert({
    trip_id: trip.id, user_id: input.userId, kind: input.kind, item_key: input.itemKey, search_id: input.search.id,
    payload: found.payload, price_krw: found.priceKrw, searched_at: input.search.results.searchedAt,
  }, { onConflict: "trip_id,kind,item_key", ignoreDuplicates: true });
  check(itemError);
  const { data: item, error: itemReadError } = await db.from("saved_items").select("id")
    .eq("trip_id", trip.id).eq("kind", input.kind).eq("item_key", input.itemKey).single();
  check(itemReadError);
  if (!item) throw new Error("저장 항목 조회 결과가 없습니다.");
  return { id: item.id };
}

export async function getSavedStatus(db: SupabaseClient, userId: string, query: TripQuery): Promise<SavedStatus[]> {
  const key = tripKey(query);
  if (!key) return [];
  const { data, error } = await db.from("saved_trips").select("saved_items(id, kind, item_key)").eq("user_id", userId).eq("trip_key", key).maybeSingle();
  check(error);
  return (data?.saved_items as { id: string; kind: SavedKind; item_key: string }[] | undefined ?? [])
    .map((item) => ({ id: item.id, kind: item.kind, itemKey: item.item_key }));
}

export async function listSavedTrips(db: SupabaseClient, userId: string, today: string): Promise<SavedTrip[]> {
  const { error: deleteError } = await db.from("saved_trips").delete().eq("user_id", userId).lt("depart_date", today);
  check(deleteError);
  const { data, error } = await db.from("saved_trips").select(tripColumns).eq("user_id", userId).order("depart_date");
  check(error);
  return (data as TripRow[] ?? []).map(toTrip);
}

export async function getSharedTrip(admin: SupabaseClient, shareId: string, today: string): Promise<SavedTrip | null> {
  const { data, error } = await admin.from("saved_trips").select(tripColumns).eq("share_id", shareId).gte("depart_date", today).maybeSingle();
  check(error);
  return data ? toTrip(data as TripRow) : null;
}

export async function updateSavedMemo(db: SupabaseClient, userId: string, id: string, memo: string): Promise<boolean> {
  const { data, error } = await db.from("saved_items").update({ memo }).eq("id", id).eq("user_id", userId).select("id").maybeSingle();
  check(error);
  return data !== null;
}

export async function deleteSavedItem(db: SupabaseClient, userId: string, id: string): Promise<boolean> {
  const { data, error } = await db.from("saved_items").delete().eq("id", id).eq("user_id", userId).select("trip_id").maybeSingle();
  check(error);
  if (!data) return false;
  const { data: remaining, error: remainingError } = await db.from("saved_items").select("id").eq("trip_id", data.trip_id);
  check(remainingError);
  if (remaining?.length === 0) {
    const { error: tripError } = await db.from("saved_trips").delete().eq("id", data.trip_id).eq("user_id", userId);
    check(tripError);
  }
  return true;
}
