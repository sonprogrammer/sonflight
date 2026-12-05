grant select, insert, update, delete on public.user_access to service_role;
grant select, insert, update, delete on public.search_cache to service_role;
grant select on public.searches to service_role;

grant select on public.user_access to authenticated;
grant select, insert, update on public.conversations to authenticated;
grant select, insert, update on public.searches to authenticated;
