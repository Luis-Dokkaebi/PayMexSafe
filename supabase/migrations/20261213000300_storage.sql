-- Bucket privado de documentos. Ruta obligatoria: <organization_id>/<archivo>.
insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
  on conflict (id) do nothing;

create policy documents_read on storage.objects for select to authenticated
  using (bucket_id = 'documents' and is_member(((storage.foldername(name))[1])::uuid));
create policy documents_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and has_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin', 'analyst']::member_role[])
  );
create policy documents_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and has_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin']::member_role[]));
