-- ============================================================================
-- Batas riwayat versi: maksimal 20 versi per undangan (Fase 13C).
--
-- Versi dibuat otomatis saat undangan aktif dan saat pemilik menekan "Simpan
-- versi". Tanpa batas, tabel ini bisa tumbuh tanpa kendali karena setiap
-- pemulihan juga menyimpan satu baris cadangan. Trigger di bawah menjaga hanya
-- 20 versi terbaru yang disimpan; versi lama dihapus otomatis.
--
-- Migrasi ini hanya MENAMBAH objek baru (tidak mengubah migrasi sebelumnya).
-- RLS tetap seperti di 20261215100000_invitation_versions.sql
-- (pemilik/vendor induk/super admin lewat public.can_manage_invitation).
-- ============================================================================

-- Batas versi yang disimpan per undangan. Dipakai trigger; angka tidak
-- di-hardcode di beberapa tempat.
create or replace function public.invitation_version_limit()
returns int
language sql
immutable
as $$ select 20 $$;

create or replace function public.prune_invitation_versions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.invitation_versions
   where invitation_id = new.invitation_id
     and id not in (
       select id
         from public.invitation_versions
        where invitation_id = new.invitation_id
        order by created_at desc, id desc
        limit public.invitation_version_limit()
     );
  return null;
end;
$$;

drop trigger if exists invitation_versions_prune on public.invitation_versions;

create trigger invitation_versions_prune
  after insert on public.invitation_versions
  for each row
  execute function public.prune_invitation_versions();

comment on function public.invitation_version_limit() is
  'Batas jumlah versi per undangan (20). Dipakai trigger pemangkas.';
comment on trigger invitation_versions_prune on public.invitation_versions is
  'Setelah setiap versi baru disimpan, hapus versi tertua di luar 20 terbaru.';
