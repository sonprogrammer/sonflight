import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { ensureUserAccess, getUserAccess, listUserAccess, setUserApproved } from "./access";

type Row = { user_id: string; email: string; role: "admin" | "user"; approved: boolean };

function fakeDb(initial?: Row) {
  const rows = new Map<string, Row>();
  if (initial) rows.set(initial.user_id, initial);
  const from = vi.fn(() => ({
    select: () => ({
      eq: (column: string, value: string) => ({ maybeSingle: async () => ({ data: column === "role" ? [...rows.values()].find((row) => row.role === value) ?? null : rows.get(value) ?? null, error: null }) }),
      order: async () => ({ data: [...rows.values()], error: null }),
    }),
    insert: async (row: Row) => { rows.set(row.user_id, row); return { error: null }; },
    update: (patch: Partial<Row>) => ({ eq: async (_column: string, id: string) => {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, ...patch });
      return { error: null };
    } }),
  }));
  return { client: { from } as unknown as SupabaseClient, rows, from };
}

const user = { id: "user-1", email: " New@Example.com ", email_confirmed_at: "2026-12-05T00:00:00Z" };

describe("user access", () => {
  it("registers a newly authenticated user as pending", async () => {
    const db = fakeDb();
    expect(await ensureUserAccess(db.client, user, "owner@example.com")).toEqual({ userId: "user-1", email: "new@example.com", role: "user", approved: false });
    expect(db.rows.get("user-1")?.approved).toBe(false);
  });

  it("preserves an existing user's approval and role on repeat login", async () => {
    const db = fakeDb({ user_id: "user-1", email: "old@example.com", role: "user", approved: true });
    expect(await ensureUserAccess(db.client, user, "new@example.com")).toEqual({ userId: "user-1", email: "new@example.com", role: "user", approved: true });
  });

  it("grants the first confirmed matching account administrator access", async () => {
    const db = fakeDb();
    expect(await ensureUserAccess(db.client, user, "NEW@example.com")).toMatchObject({ role: "admin", approved: true });
  });

  it("does not grant administrator access when the matching email is unconfirmed", async () => {
    const db = fakeDb();
    expect(await ensureUserAccess(db.client, { ...user, email_confirmed_at: undefined }, "new@example.com")).toMatchObject({ role: "user", approved: false });
  });

  it("does not grant administrator access to an account without an email when configuration is empty", async () => {
    const db = fakeDb();
    expect(await ensureUserAccess(db.client, { ...user, email: undefined }, "")).toMatchObject({ role: "user", approved: false });
  });

  it("does not grant a second administrator when the bootstrap email changes", async () => {
    const db = fakeDb({ user_id: "admin-1", email: "old@example.com", role: "admin", approved: true });
    expect(await ensureUserAccess(db.client, user, "new@example.com")).toMatchObject({ role: "user", approved: false });
  });

  it("updates approval without changing the user's role", async () => {
    const db = fakeDb({ user_id: "user-1", email: "new@example.com", role: "user", approved: false });
    await setUserApproved(db.client, "user-1", true);
    expect(await getUserAccess(db.client, "user-1")).toEqual({ userId: "user-1", email: "new@example.com", role: "user", approved: true });
  });

  it("lists registered accounts for the administrator", async () => {
    const db = fakeDb({ user_id: "user-1", email: "new@example.com", role: "user", approved: false });
    expect(await listUserAccess(db.client)).toEqual([{ userId: "user-1", email: "new@example.com", role: "user", approved: false }]);
  });
});
