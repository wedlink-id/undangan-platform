-- ============================================================================
-- Fase 15 — Vendor / reseller (docs/17).
-- DB tetap memakai peran `reseller`; istilah UI adalah "Vendor".
-- Vendor punya banyak klien (profiles.reseller_id → vendors.id), menentukan
-- harga jual sendiri, dan namanya tampil di penutup undangan klien.
-- ============================================================================

-- --- vendors ----------------------------------------------------------------
create table if not exists public.vendors (
  id uuid primary key references public.profiles (id) on delete cascade,
  business_name text not null,
  slug text unique not null,
  logo_url text,
  instagram text,
  whatsapp text,
  welcome_text text not null default '',
  accent_color text,
  allow_client_design boolean not null default true,
  level text not null default 'bronze',
  active_invitations int not null default 0,
  reward_points numeric not null default 0,
  custom_domain text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists vendors_slug_idx on public.vendors (slug);

create trigger vendors_set_updated_at
  before update on public.vendors
  for each row execute function public.set_updated_at();

alter table public.vendors enable row level security;

-- Publik boleh membaca data usaha (dipakai penutup undangan "Presented by").
drop policy if exists vendors_select_public on public.vendors;
create policy vendors_select_public
  on public.vendors for select to anon, authenticated
  using (true);

drop policy if exists vendors_write_own on public.vendors;
create policy vendors_write_own
  on public.vendors for all to authenticated
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- --- vendor_prices ----------------------------------------------------------
create table if not exists public.vendor_prices (
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  plan public.plan_tier not null,
  sell_price numeric not null check (sell_price >= 0),
  updated_at timestamptz not null default now(),
  primary key (vendor_id, plan)
);

alter table public.vendor_prices enable row level security;

drop policy if exists vendor_prices_own on public.vendor_prices;
create policy vendor_prices_own
  on public.vendor_prices for all to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin())
  with check (vendor_id = auth.uid() or public.is_super_admin());

-- --- konfigurasi level & reward (angka bisa diubah admin) -------------------
create table if not exists public.vendor_levels (
  level text primary key,
  min_active int not null,
  discount_pct numeric not null
);

create table if not exists public.vendor_reward_tiers (
  tier text primary key,
  min_months int not null,
  reward_pct numeric not null
);

insert into public.vendor_levels (level, min_active, discount_pct) values
  ('bronze', 0, 2),
  ('silver', 16, 5),
  ('gold', 50, 10),
  ('platinum', 100, 20)
on conflict (level) do nothing;

insert into public.vendor_reward_tiers (tier, min_months, reward_pct) values
  ('mitra', 0, 2),
  ('setia', 2, 4),
  ('andalan', 4, 7),
  ('utama', 5, 15)
on conflict (tier) do nothing;

alter table public.vendor_levels enable row level security;
alter table public.vendor_reward_tiers enable row level security;

drop policy if exists vendor_levels_read on public.vendor_levels;
create policy vendor_levels_read on public.vendor_levels for select to anon, authenticated using (true);

drop policy if exists vendor_rewards_read on public.vendor_reward_tiers;
create policy vendor_rewards_read on public.vendor_reward_tiers for select to anon, authenticated using (true);

-- --- undangan milik vendor --------------------------------------------------
alter table public.invitations
  add column if not exists vendor_id uuid references public.vendors (id) on delete set null;

create index if not exists invitations_vendor_idx on public.invitations (vendor_id);

comment on column public.invitations.vendor_id is
  'Vendor yang membuat undangan untuk klien ini (null = dijual langsung platform).';

-- Vendor boleh mengelola undangan kliennya; klien tetap hanya miliknya.
drop policy if exists invitations_vendor_access on public.invitations;
create policy invitations_vendor_access
  on public.invitations for all to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin() or public.can_access_owner(owner_id))
  with check (vendor_id = auth.uid() or public.is_super_admin() or public.can_access_owner(owner_id));
