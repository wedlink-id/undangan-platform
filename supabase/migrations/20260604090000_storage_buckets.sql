-- ============================================================================
-- Storage bucket untuk media undangan.
-- ----------------------------------------------------------------------------
-- Dua bucket, dipisah menurut tingkat kerahasiaannya:
--
--   public-media   Baca publik (foto mempelai, galeri, cover, musik undangan).
--                  Tulis hanya lewat service_role (server), karena berkas sudah
--                  divalidasi + di-resize (sharp) di route handler sebelum
--                  diunggah. Tidak ada policy INSERT untuk anon/authenticated.
--
--   private-media  TIDAK publik. Berisi bukti transfer dan dokumen sensitif.
--                  Hanya service_role yang boleh baca/tulis; UI memakai signed
--                  URL berumur pendek (5 menit) yang dibuat di server.
--
-- Catatan: `storage.buckets`/`storage.objects` dikelola Supabase; RLS sudah
-- aktif di sana. Policy di bawah menambah aturan kita, tidak menggantinya.
-- ============================================================================

-- --- Bucket -----------------------------------------------------------------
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

comment on table storage.buckets is
  'public-media = aset undangan publik; private-media = bukti bayar (signed URL saja).';
