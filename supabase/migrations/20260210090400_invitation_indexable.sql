-- ============================================================================
-- 05 — Pengaturan privasi (noindex) untuk undangan
-- `is_indexable = false` (default) → halaman undangan mengirim robots noindex,
-- sesuai docs/10 §E. Pemilik dapat mengaktifkan dari Pengaturan (Fase 5).
-- ============================================================================

alter table public.invitations
  add column is_indexable boolean not null default false;

-- Perbarui RPC agar halaman publik bisa membaca status privasi.
create or replace function public.public_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  theme_slug text,
  lang text,
  status text,
  plan public.plan_tier,
  is_indexable boolean,
  content jsonb,
  design jsonb,
  section_order text[],
  section_visible jsonb,
  music jsonb
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    i.id,
    i.slug,
    i.theme_slug,
    i.lang,
    i.status,
    i.plan,
    i.is_indexable,
    i.content,
    i.design,
    i.section_order,
    i.section_visible,
    i.music
  from public.invitations i
  where i.slug = p_slug
    and i.status in ('trial', 'active')
  limit 1;
$$;

grant execute on function public.public_invitation(text) to anon, authenticated;

-- Undangan contoh: tetap noindex (undangan pribadi).
update public.invitations set is_indexable = false where slug in ('laras-bima', 'rina-dito');

-- Undangan uji tema tidak dikenal (fallback ke minimal-mono di registry).
insert into public.invitations (id, owner_id, slug, theme_slug, plan, status, activated_at, lang, content)
values (
  '77777777-7777-4777-8777-777777777777',
  '33333333-3333-4333-8333-333333333333',
  'tema-uji',
  'royal-gold',
  'basic',
  'active',
  now(),
  'id',
  '{
    "couple": {
      "groom": {"name":"Bima","full":"Bima Aditya Pratama","father":"Bapak H. Sutrisno","mother":"Ibu Hj. Endang","birthOrder":"Putra kedua","photo":"","instagram":""},
      "bride": {"name":"Laras","full":"Laras Ayu Kinanti","father":"Bapak Ir. Haryanto","mother":"Ibu Sri Rahayu","birthOrder":"Putri pertama","photo":"","instagram":""}
    },
    "events": [{"key":"akad","title":"Akad Nikah","date":"2027-06-12","start":"08:00","end":"10:00","tz":"WIB","venue":"Masjid Al-Ikhlas","address":"Jl. Melati No. 12, Bandung","mapUrl":"","lat":null,"lng":null,"visibleForGroups":[]}]
  }'::jsonb
)
on conflict (id) do nothing;
