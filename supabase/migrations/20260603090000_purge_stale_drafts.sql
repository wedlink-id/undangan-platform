-- Pembersihan draf akun belum-terverifikasi (docs/21 §3.5).
--
-- Hanya draf yang memenuhi tiga syarat yang dihapus:
--   1. status = 'draft' (belum pernah trial/aktif),
--   2. pemilik belum memverifikasi email (auth.users.email_confirmed_at is null),
--   3. created_at lebih tua dari batas yang dikirim cron (7 hari).
--
-- Keanggotaan tamu, RSVP, ucapan, dan pesanan ikut terhapus lewat ON DELETE
-- CASCADE pada tabel anak. Fungsi ini hanya untuk service_role (pemanggil cron),
-- bukan untuk anon/authenticated.

create or replace function public.purge_stale_drafts(p_before timestamptz)
returns table (slug text)
language sql
security definer
set search_path = public
as $$
  with target as (
    select i.id, i.slug
    from public.invitations i
    join auth.users u on u.id = i.owner_id
    where i.status = 'draft'
      and i.created_at < p_before
      and u.email_confirmed_at is null
  ), removed as (
    delete from public.invitations i
    using target t
    where i.id = t.id
    returning i.slug
  )
  select r.slug from removed r;
$$;

comment on function public.purge_stale_drafts(timestamptz) is
  'Hapus draf undangan milik akun belum-terverifikasi yang lebih tua dari p_before. Cron saja.';

revoke all on function public.purge_stale_drafts(timestamptz) from public;
revoke all on function public.purge_stale_drafts(timestamptz) from anon, authenticated;
grant execute on function public.purge_stale_drafts(timestamptz) to service_role;
