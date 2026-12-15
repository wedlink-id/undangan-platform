-- Fase 18: domain kustom per undangan.
-- `invitations.custom_domain` sudah ada sejak skema awal (unique). Migrasi ini
-- menambah status verifikasi/SSL, kolom pendukung, indeks unik case-insensitive,
-- dan RPC publik untuk memetakan host → slug undangan di middleware.

alter table public.invitations
  add column if not exists domain_status text not null default 'none'
    check (domain_status in ('none', 'pending', 'verified', 'active', 'failed')),
  add column if not exists domain_checked_at timestamptz,
  add column if not exists domain_error text;

comment on column public.invitations.domain_status is
  'none | pending (menunggu DNS) | verified (DNS cocok) | active (SSL aktif) | failed';

-- Satu domain hanya boleh dipakai satu undangan, tanpa peduli huruf besar/kecil.
create unique index if not exists invitations_custom_domain_lower_key
  on public.invitations (lower(custom_domain))
  where custom_domain is not null;

create index if not exists invitations_domain_status_idx
  on public.invitations (domain_status)
  where custom_domain is not null;

-- Pemetaan host → slug untuk middleware. Hanya domain yang sudah terverifikasi
-- atau aktif, dan undangannya masih hidup (trial/active). Domain yang mati
-- (status lain) tidak dipetakan, sehingga tamu jatuh ke domain utama.
create or replace function public.public_invitation_slug_by_domain(p_host text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select i.slug
  from public.invitations i
  where i.custom_domain is not null
    and lower(i.custom_domain) = lower(btrim(p_host))
    and i.domain_status in ('verified', 'active')
    and i.status in ('trial', 'active')
  limit 1;
$$;

revoke all on function public.public_invitation_slug_by_domain(text) from public;
grant execute on function public.public_invitation_slug_by_domain(text) to anon, authenticated;

comment on function public.public_invitation_slug_by_domain(text) is
  'Host → slug undangan (Fase 18). Dipakai middleware /domain/[host]; hanya domain terverifikasi.';

-- Domain kustom yang sedang aktif untuk sebuah slug (dipakai canonical/OG di
-- halaman domain utama). Null bila tidak ada domain aktif.
create or replace function public.public_invitation_domain(p_slug text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select i.custom_domain
  from public.invitations i
  where i.slug = p_slug
    and i.custom_domain is not null
    and i.domain_status in ('verified', 'active')
    and i.status in ('trial', 'active')
  limit 1;
$$;

revoke all on function public.public_invitation_domain(text) from public;
grant execute on function public.public_invitation_domain(text) to anon, authenticated;
