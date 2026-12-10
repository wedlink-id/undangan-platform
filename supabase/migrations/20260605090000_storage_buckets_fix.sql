-- ============================================================================
-- Storage bucket untuk media undangan — perbaikan penerapan di staging.
-- ----------------------------------------------------------------------------
-- Migrasi 20260604090000_storage_buckets.sql gagal di `comment on table
-- storage.buckets` karena role migrasi bukan owner tabel internal Storage.
-- Komentar itu tidak diperlukan untuk perilaku aplikasi. Migrasi ini
-- mengulang bagian yang penting (bucket + policy) secara idempoten, tanpa
-- menyentuh komentar/owner tabel internal Supabase.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'public-media',
    'public-media',
    true,
    8388608, -- 8 MB, sama dengan batas upload gambar di aplikasi
    array['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg']
  ),
  (
    'private-media',
    'private-media',
    false,
    5242880, -- 5 MB, batas bukti transfer
    array['image/jpeg', 'image/png', 'application/pdf']
  )
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- --- public-media: baca untuk semua, tulis hanya service_role ---------------
drop policy if exists public_media_read on storage.objects;
create policy public_media_read
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'public-media');

drop policy if exists public_media_write_service_role on storage.objects;
create policy public_media_write_service_role
  on storage.objects for insert
  to service_role
  with check (bucket_id = 'public-media');

drop policy if exists public_media_update_service_role on storage.objects;
create policy public_media_update_service_role
  on storage.objects for update
  to service_role
  using (bucket_id = 'public-media')
  with check (bucket_id = 'public-media');

drop policy if exists public_media_delete_service_role on storage.objects;
create policy public_media_delete_service_role
  on storage.objects for delete
  to service_role
  using (bucket_id = 'public-media');

-- --- private-media: hanya service_role -------------------------------------
-- Tidak ada policy SELECT untuk anon/authenticated: signed URL dibuat server.
drop policy if exists private_media_service_role on storage.objects;
create policy private_media_service_role
  on storage.objects for all
  to service_role
  using (bucket_id = 'private-media')
  with check (bucket_id = 'private-media');

-- --- Pastikan anon/authenticated tidak bisa membaca bucket privat ----------
drop policy if exists private_media_read_owner on storage.objects;
