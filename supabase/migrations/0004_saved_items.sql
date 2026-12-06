create table public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_key text not null,
  query jsonb not null,
  depart_date date not null,
  share_id text not null unique,
  created_at timestamptz not null default now(),
  unique (user_id, trip_key),
  constraint saved_trips_share_id_safe check (share_id ~ '^[A-Za-z0-9_-]{16,}$')
);

create table public.saved_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.saved_trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('combo', 'flight', 'hotel')),
  item_key text not null,
  search_id text not null references public.searches(id),
  payload jsonb not null,
  price_krw bigint not null,
  searched_at timestamptz not null,
  memo text not null default '' check (char_length(memo) <= 200),
  created_at timestamptz not null default now(),
  unique (trip_id, kind, item_key)
);

create index saved_items_trip_id on public.saved_items (trip_id);

alter table public.saved_trips enable row level security;
alter table public.saved_items enable row level security;

create policy "Users select own saved trips" on public.saved_trips
  for select to authenticated using (auth.uid() = user_id);
create policy "Approved users insert own saved trips" on public.saved_trips
  for insert to authenticated with check (
    auth.uid() = user_id and exists (select 1 from public.user_access where user_id = auth.uid() and approved)
  );
create policy "Users delete own saved trips" on public.saved_trips
  for delete to authenticated using (auth.uid() = user_id);

create policy "Users select own saved items" on public.saved_items
  for select to authenticated using (auth.uid() = user_id);
create policy "Approved users insert own saved items" on public.saved_items
  for insert to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.user_access where user_id = auth.uid() and approved)
    and exists (select 1 from public.saved_trips t where t.id = trip_id and t.user_id = auth.uid())
  );
create policy "Approved users update own saved items" on public.saved_items
  for update to authenticated using (
    auth.uid() = user_id and exists (select 1 from public.user_access where user_id = auth.uid() and approved)
  ) with check (auth.uid() = user_id);
create policy "Users delete own saved items" on public.saved_items
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, delete on public.saved_trips to authenticated;
grant select, insert, update, delete on public.saved_items to authenticated;
grant select on public.saved_trips to service_role;
grant select on public.saved_items to service_role;
