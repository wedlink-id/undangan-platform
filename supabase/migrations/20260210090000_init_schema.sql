-- ============================================================================
-- 01 — Skema inti (docs/04 §3)
-- enum, tabel, index, trigger updated_at
-- ============================================================================

create extension if not exists pgcrypto;

-- --- Enum ------------------------------------------------------------------
-- CATATAN: `trial` BUKAN tier. Trial adalah `invitations.status`.
create type public.plan_tier as enum ('basic', 'premium', 'eksklusif', 'luxury');
create type public.user_role as enum ('super_admin', 'reseller', 'client');

-- --- Fungsi util -----------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- --- profiles --------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role public.user_role not null default 'client',
  reseller_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create index profiles_reseller_idx on public.profiles (reseller_id);
create index profiles_role_idx on public.profiles (role);

-- --- plans (harga & kuota dari DB, bukan hardcode — docs/11 §4) ------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  tier public.plan_tier unique not null,
  name text not null,
  price numeric(12, 2) not null check (price >= 0),
  price_before numeric(12, 2) check (price_before is null or price_before >= price),
  gallery_limit int not null default 2 check (gallery_limit >= 0),
  guest_limit int check (guest_limit is null or guest_limit >= 0), -- null = tanpa batas
  features jsonb not null default '{}'::jsonb,                     -- gating fitur
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

-- --- themes ----------------------------------------------------------------
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  category text[] not null default '{}',
  tier public.plan_tier not null default 'basic',
  badges text[] not null default '{}',
  palette text[] not null default '{}',
  preview_image text,
  demo_video text,
  is_published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger themes_set_updated_at
  before update on public.themes
  for each row execute function public.set_updated_at();

create index themes_published_idx on public.themes (is_published, sort_order);

-- --- invitations -----------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  theme_slug text not null,
  plan public.plan_tier not null default 'basic',
  status text not null default 'draft' check (status in ('draft', 'trial', 'active', 'expired')),
  trial_ends_at timestamptz,
  activated_at timestamptz,
  lang text not null default 'id' check (lang in ('id', 'en')),
  content jsonb not null default '{}'::jsonb,      -- semua data 16 section (docs/05)
  design jsonb not null default '{}'::jsonb,       -- override warna/font/background
  section_order text[] not null default '{}',
  section_visible jsonb not null default '{}'::jsonb,
  music jsonb not null default '{}'::jsonb,
  custom_domain text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

create index invitations_owner_idx on public.invitations (owner_id);
create index invitations_status_idx on public.invitations (status);

-- --- guest_groups (versi undangan per kelompok) ----------------------------
create table public.guest_groups (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  name text not null,
  content_override jsonb not null default '{}'::jsonb, -- partial content per grup
  created_at timestamptz not null default now(),
  unique (invitation_id, name)
);

create index guest_groups_invitation_idx on public.guest_groups (invitation_id);

-- --- guests ----------------------------------------------------------------
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  group_id uuid references public.guest_groups (id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  salutation text,
  phone text,
  email text,
  code text not null check (code ~ '^[a-z0-9-]{4,64}$'),
  pax_limit int not null default 2 check (pax_limit between 1 and 20),
  opened_at timestamptz,
  open_count int not null default 0 check (open_count >= 0),
  rsvp_status text not null default 'pending'
    check (rsvp_status in ('pending', 'hadir', 'tidak', 'ragu')),
  rsvp_pax int check (rsvp_pax is null or rsvp_pax between 0 and 20),
  rsvp_note text check (rsvp_note is null or char_length(rsvp_note) <= 500),
  rsvp_at timestamptz,
  checked_in_at timestamptz,
  selfie_url text,
  table_no text,
  meal_choice text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, code)
);

create trigger guests_set_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

create index guests_invitation_name_idx on public.guests (invitation_id, name);
create index guests_group_idx on public.guests (group_id);
create index guests_rsvp_idx on public.guests (invitation_id, rsvp_status);

-- --- wishes (ucapan & doa) -------------------------------------------------
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid references public.guests (id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 100),
  message text not null check (char_length(trim(message)) between 1 and 500),
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index wishes_invitation_idx on public.wishes (invitation_id, created_at desc);
create index wishes_approved_idx on public.wishes (invitation_id, is_approved, created_at desc);

-- --- gifts (konfirmasi hadiah) --------------------------------------------
create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid references public.guests (id) on delete set null,
  name text,
  amount numeric(14, 2) check (amount is null or amount >= 0),
  method text,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index gifts_invitation_idx on public.gifts (invitation_id, created_at desc);

-- --- media -----------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video', 'audio', 'bg')),
  section text,
  url text not null,
  width int,
  height int,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index media_invitation_idx on public.media (invitation_id, kind, sort_order);

-- --- orders (pembayaran) ---------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  plan public.plan_tier not null,
  amount numeric(12, 2) not null check (amount >= 0),
  admin_fee numeric(12, 2) not null default 0 check (admin_fee >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  provider text,
  provider_ref text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_invitation_idx on public.orders (invitation_id);

-- --- invitation_views (statistik buka) -------------------------------------
create table public.invitation_views (
  id bigserial primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid references public.guests (id) on delete set null,
  ua text,
  created_at timestamptz not null default now()
);

create index invitation_views_invitation_idx on public.invitation_views (invitation_id, created_at desc);
