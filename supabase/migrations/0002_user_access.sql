create table public.user_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.user_access enable row level security;

create unique index user_access_single_admin on public.user_access ((role)) where role = 'admin';

create policy "Users select own access" on public.user_access
  for select to authenticated using (auth.uid() = user_id);

drop policy "Users insert own conversations" on public.conversations;
drop policy "Users update own conversations" on public.conversations;
drop policy "Users insert own searches" on public.searches;
drop policy "Users update own searches" on public.searches;

create policy "Approved users insert own conversations" on public.conversations
  for insert to authenticated with check (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  );
create policy "Approved users update own conversations" on public.conversations
  for update to authenticated using (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  ) with check (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  );

create policy "Approved users insert own searches" on public.searches
  for insert to authenticated with check (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  );
create policy "Approved users update own searches" on public.searches
  for update to authenticated using (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  ) with check (
    auth.uid() = user_id and exists (
      select 1 from public.user_access where user_id = auth.uid() and approved
    )
  );
