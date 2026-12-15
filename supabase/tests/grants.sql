-- Equivalente local de los grants por defecto de Supabase.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage on all sequences in schema public to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
grant all on all tables in schema public to service_role;
