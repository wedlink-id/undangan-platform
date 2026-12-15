-- ============================================================================
-- Fase 16 — Tamu private (paket Premium ke atas).
--
-- `invitations.is_private = true` berarti undangan hanya boleh dibuka oleh tamu
-- terdaftar yang membawa kode valid. Penjagaannya di SERVER/DATABASE:
--   1. RPC public_invitation(p_slug, p_code) hanya mengembalikan baris bila
--      kode cocok dengan tamu undangan itu (tanpa kode / kode salah → 0 baris,
--      jadi isi, nama mempelai, dan vendor tidak pernah terkirim ke klien),
--   2. RPC public_invitation_state(p_slug) hanya memberi tahu "privat" agar
--      halaman bisa menampilkan pesan netral (bukan 404 yang menyesatkan),
--   3. trigger pada `wishes` menolak ucapan tanpa kode valid untuk undangan
--      privat (submit_wish tidak bisa dipakai menembus privasi).
--
-- Tidak ada migrasi lama yang diubah; fungsi lama di-drop lalu dibuat ulang
-- karena daftar kolom keluarannya berubah.
-- ============================================================================

alter table public.invitations
  add column if not exists is_private boolean not null default false;

comment on column public.invitations.is_private is
  'Undangan privat: hanya tamu terdaftar dengan kode valid yang bisa membuka.';

-- --- Baca undangan publik dengan kode opsional ------------------------------
drop function if exists public.public_invitation(text);

create or replace function public.public_invitation(p_slug text, p_code text default null)
returns table (
  id uuid,
  slug text,
  theme_slug text,
  lang text,
  status text,
  plan public.plan_tier,
  is_indexable boolean,
  is_private boolean,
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
    i.is_private,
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
    and (
      i.is_private = false
      or exists (
        select 1
          from public.guests g
         where g.invitation_id = i.id
           and coalesce(trim(p_code), '') <> ''
           and g.code = lower(trim(p_code))
      )
    )
  limit 1;
$$;

grant execute on function public.public_invitation(text, text) to anon, authenticated;

-- --- Status privasi saja (untuk halaman netral) ----------------------------
create or replace function public.public_invitation_state(p_slug text)
returns table (found boolean, is_private boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select true, i.is_private
    from public.invitations i
   where i.slug = p_slug
     and i.status in ('trial', 'active')
   limit 1;
$$;

grant execute on function public.public_invitation_state(text) to anon, authenticated;

-- --- Ucapan tidak boleh menembus privasi ----------------------------------
create or replace function public.enforce_private_wish()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.invitations i
     where i.id = new.invitation_id and i.is_private
  ) then
    if new.guest_id is null or not exists (
      select 1 from public.guests g
       where g.id = new.guest_id and g.invitation_id = new.invitation_id
    ) then
      raise exception 'undangan_privat' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists wishes_private_guard on public.wishes;
create trigger wishes_private_guard
  before insert on public.wishes
  for each row
  execute function public.enforce_private_wish();

comment on function public.enforce_private_wish() is
  'Undangan privat menolak ucapan tanpa kode tamu valid.';

-- --- Fitur paket: tamu private mulai Premium -------------------------------
-- Flag baru ditambahkan tanpa mengubah harga atau flag lain. `db push` idempoten
-- karena memakai operator jsonb ||.
update public.plans
   set features = features || '{"privateGuests": true}'::jsonb
 where tier in ('premium', 'eksklusif', 'luxury');

update public.plans
   set features = features || '{"privateGuests": false}'::jsonb
 where tier = 'basic';
