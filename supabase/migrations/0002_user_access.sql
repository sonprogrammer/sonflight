create table public.user_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.user_access enable row level security;

create policy "Users select own access" on public.user_access
  for select to authenticated using (auth.uid() = user_id);
