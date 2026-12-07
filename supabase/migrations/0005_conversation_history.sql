alter table public.conversations
  add column last_search_id text references public.searches(id) on delete set null;

create index conversations_user_updated_at on public.conversations (user_id, updated_at desc);

create policy "Users delete own conversations" on public.conversations
  for delete to authenticated using (auth.uid() = user_id);

grant delete on public.conversations to authenticated;
