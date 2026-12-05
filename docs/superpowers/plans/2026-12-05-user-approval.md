# User Approval Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow anyone to complete OAuth login, then require an in-app administrator's approval before using travel search.

**Architecture:** Store role and approval by Supabase user ID in `user_access`. Server services perform every access query and approval write; pages and API routes enforce access before showing search or calling external providers. The first administrator is bootstrapped with a confirmed OAuth email matching server-only `INITIAL_ADMIN_EMAIL`.

**Tech Stack:** Next.js App Router, TypeScript strict, Supabase Auth/Postgres, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-05-user-approval-design.md`

## Global Constraints

- Preserve the user's unrelated edit to `phases/0-mvp/step0.md`.
- Keep Supabase calls in `src/services/` and server-side only, except the existing browser OAuth client.
- Keep service-role credentials out of client bundles.
- Write a failing test before each product-code change. Tests must not call the network.
- Do not require an email to be pre-registered before OAuth login.

## Review Focus

- Missing `user_access` row: register a pending user on callback; deny access on other requests.
- Existing approved user logs in again: preserve role and approval.
- `INITIAL_ADMIN_EMAIL` matches an unconfirmed account: keep it pending.
- Non-admin posts an approval request: return 403 without a write.
- Approval is revoked while a session is active: reject the next search request.

---

### Task 1: Access Data

**Files:** Create `supabase/migrations/0002_user_access.sql`, `src/services/supabase/access.ts`, `src/services/supabase/access.test.ts`.

**Interfaces:** `ensureUserAccess(admin, user, initialAdminEmail): Promise<UserAccess>`, `getUserAccess(admin, userId): Promise<UserAccess | null>`, `listUserAccess(admin): Promise<UserAccess[]>`, `setUserApproved(admin, userId, approved): Promise<void>`. `UserAccess` contains `userId`, `email`, `role`, `approved`.

- [ ] Write tests for pending registration, repeat login preserving approval, confirmed first admin, unconfirmed admin candidate, and approval update.
- [ ] Run `npm test -- src/services/supabase/access.test.ts` and observe expected failures.
- [ ] Implement the migration and minimal service functions. Enable RLS; users can select their own row; only trusted server code writes approval/role.
- [ ] Run the focused test and `npm test`; commit this task.

### Task 2: Login and Pending State

**Files:** Modify `src/app/auth/callback/route.ts` and its test, `src/app/page.tsx` and its test, `src/app/login/page.tsx`; create `src/app/pending/page.tsx` and test.

**Interfaces:** Callback uses Task 1 `ensureUserAccess`. Home page uses `getUserAccess`. Pending page shows approval status and logout/reload navigation.

- [ ] Write tests that new OAuth users reach `/pending`, approved users reach `/`, and unapproved home visitors redirect to `/pending`.
- [ ] Run focused tests and observe failures.
- [ ] Implement the minimal callback/page changes, including pending copy.
- [ ] Run focused tests and `npm test`; commit this task.

### Task 3: Administrator Approval

**Files:** Create `src/app/admin/users/page.tsx`, `src/app/admin/users/page.test.tsx`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/users/[id]/route.test.ts`; use Task 1 access service.

**Interfaces:** `POST /api/admin/users/[id]` accepts `{ approved: boolean }`, verifies current user's `admin` role on the server, then calls `setUserApproved`.

- [ ] Write tests for admin list, non-admin page denial, admin approve/revoke, non-admin API 403, and invalid request 400.
- [ ] Run focused tests and observe failures.
- [ ] Implement the administrator page and small interactive approval control, with all Supabase calls in services.
- [ ] Run focused tests and `npm test`; commit this task.

### Task 4: Search Enforcement and Setup

**Files:** Modify `src/app/api/chat/route.ts`, `src/app/api/hotels/[token]/route.ts` and their tests, `.env.example`, `docs/SETUP.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ADR.md`.

**Interfaces:** Both search routes call `getUserAccess` and return 403 before SerpApi calls if `approved` is not true.

- [ ] Write tests for pending and revoked users being denied before external provider calls.
- [ ] Run focused tests and observe failures.
- [ ] Replace allowed-email checks with approval checks and document `0001` then `0002` migration setup plus `INITIAL_ADMIN_EMAIL`.
- [ ] Run `npm test`, `npm run lint`, `npm run build`; commit this task.
