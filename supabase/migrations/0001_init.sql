create table public.allowed_emails (
  email text primary key,
  constraint allowed_emails_lowercase check (email = lower(btrim(email)))
);

create function public.normalize_allowed_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  return new;
end;
$$;

create trigger normalize_allowed_email_before_write
before insert or update on public.allowed_emails
for each row execute function public.normalize_allowed_email();

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  query jsonb not null default '{}'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table public.searches (
  id text primary key,
  user_id uuid not null references auth.users(id),
  query jsonb not null,
  results jsonb not null,
  created_at timestamptz default now(),
  constraint searches_id_safe check (id ~ '^[A-Za-z0-9_-]{16,}$')
);

create table public.search_cache (
  key text primary key,
  payload jsonb not null,
  expires_at timestamptz not null
);

create table public.usage_daily (
  user_id uuid references auth.users(id),
  date date,
  count int not null default 0,
  primary key (user_id, date)
);

alter table public.allowed_emails enable row level security;
alter table public.conversations enable row level security;
alter table public.searches enable row level security;
alter table public.search_cache enable row level security;
alter table public.usage_daily enable row level security;

create policy "Users select own conversations" on public.conversations
  for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own conversations" on public.conversations
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own conversations" on public.conversations
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users select own searches" on public.searches
  for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own searches" on public.searches
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own searches" on public.searches
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create function public.increment_usage(p_user_id uuid, p_date date, p_limit int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_count int;
begin
  if p_limit <= 0 then
    return false;
  end if;

  insert into public.usage_daily (user_id, date, count)
  values (p_user_id, p_date, 1)
  on conflict (user_id, date) do update
    set count = public.usage_daily.count + 1
    where public.usage_daily.count < p_limit
  returning count into new_count;

  return new_count is not null;
end;
$$;

revoke all on function public.increment_usage(uuid, date, int) from public, anon, authenticated;
grant execute on function public.increment_usage(uuid, date, int) to service_role;
