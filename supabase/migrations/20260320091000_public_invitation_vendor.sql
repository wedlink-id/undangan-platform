-- ============================================================================
-- Fase 15 — Vendor tampil di undangan publik ("Presented by").
-- RPC public_invitation mengembalikan data vendor pembuat undangan, hanya
-- kolom yang aman ditampilkan (tanpa email, tanpa data internal vendor).
-- ============================================================================

-- Drop dulu: tipe kembalian (OUT) berubah vs versi sebelumnya, dan
-- `create or replace` menolak perubahan tipe pada database baru.
drop function if exists public.public_invitation(text);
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
  music jsonb,
  vendor_slug text,
  vendor_name text,
  vendor_logo_url text,
  vendor_instagram text,
  vendor_whatsapp text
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
    i.music,
    v.slug,
    v.business_name,
    v.logo_url,
    v.instagram,
    v.whatsapp
  from public.invitations i
  left join public.vendors v on v.id = i.vendor_id
  where i.slug = p_slug
    and i.status in ('trial', 'active')
  limit 1;
$$;

grant execute on function public.public_invitation(text) to anon, authenticated;
