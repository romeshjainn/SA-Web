-- Private storage buckets for encrypted attachment blobs and encrypted share bundles.
-- Object paths: attachments/<user_id>/<attachment_id>, shares/<user_id>/<share_id>/<file>.
-- Recipients of a share never touch storage directly: the server issues short-lived signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('attachments', 'attachments', false, 27262976, null),
  ('shares', 'shares', false, 27262976, null)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit;

drop policy if exists vault_attachments_select_own on storage.objects;
drop policy if exists vault_attachments_insert_own on storage.objects;
drop policy if exists vault_attachments_update_own on storage.objects;
drop policy if exists vault_attachments_delete_own on storage.objects;
drop policy if exists vault_shares_select_own on storage.objects;
drop policy if exists vault_shares_insert_own on storage.objects;
drop policy if exists vault_shares_update_own on storage.objects;
drop policy if exists vault_shares_delete_own on storage.objects;

create policy vault_attachments_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
create policy vault_attachments_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) = 1
  );
create policy vault_attachments_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) = 1
  );
create policy vault_attachments_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy vault_shares_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
create policy vault_shares_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) >= 2
  );
create policy vault_shares_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) >= 2
  );
create policy vault_shares_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
