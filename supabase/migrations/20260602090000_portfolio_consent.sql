-- Portofolio klien WAJIB opt-in (keputusan pemilik, docs/ROADMAP §5.4 no. 4).
-- Izin tidak pernah diisi otomatis: default false, dan klien bisa mencabutnya.

alter table public.invitations
  add column if not exists portfolio_consent boolean not null default false,
  add column if not exists consent_at timestamptz;

comment on column public.invitations.portfolio_consent is
  'Izin eksplisit menampilkan undangan ini sebagai contoh di halaman tema. Default false.';
comment on column public.invitations.consent_at is
  'Kapan izin diberikan/dicabut terakhir kali (null bila belum pernah).';

-- Hanya undangan aktif dan berizin yang ditanyakan blok "Dipakai oleh".
create index if not exists invitations_portfolio_idx
  on public.invitations (theme_slug, consent_at desc)
  where portfolio_consent = true and status = 'active';

/*
 * Baca portofolio publik untuk satu tema.
 * SECURITY DEFINER supaya anon tidak perlu (dan tidak boleh) membaca tabel
 * invitations, dan yang keluar HANYA kolom aman: nama pasangan, slug, dan
 * tanggal acara. Alamat, nomor HP, dan daftar tamu tidak pernah dikirim.
 */
create or replace function public.public_portfolio(p_theme_slug text, p_limit int default 8)
returns table (
  slug text,
  bride_name text,
  groom_name text,
  event_date text,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    i.slug,
    coalesce(i.content #>> '{couple,bride,name}', ''),
    coalesce(i.content #>> '{couple,groom,name}', ''),
    coalesce(i.content #>> '{events,0,date}', ''),
    i.updated_at
  from public.invitations i
  where i.portfolio_consent = true
    and i.status = 'active'
    and i.theme_slug = p_theme_slug
  order by i.consent_at desc nulls last
  limit greatest(1, least(coalesce(p_limit, 8), 24));
$$;

revoke all on function public.public_portfolio(text, int) from public;
grant execute on function public.public_portfolio(text, int) to anon, authenticated;
