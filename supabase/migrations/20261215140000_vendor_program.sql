-- ============================================================================
-- Fase 19 — program vendor lanjutan (docs/17).
-- Angka level/diskon/reward adalah DATA yang bisa diubah super admin, bukan
-- hardcode: tabel vendor_levels & vendor_reward_tiers yang sudah ada dipakai,
-- di sini ditambah label, urutan, dan kebijakan tulis untuk admin.
-- ============================================================================

alter table public.vendor_levels
  add column if not exists label text not null default '',
  add column if not exists sort_order int not null default 0,
  add column if not exists updated_at timestamptz not null default now();

alter table public.vendor_reward_tiers
  add column if not exists label text not null default '',
  add column if not exists sort_order int not null default 0,
  add column if not exists updated_at timestamptz not null default now();

update public.vendor_levels set label = initcap(level) where label = '';
update public.vendor_reward_tiers set label = initcap(tier) where label = '';
update public.vendor_levels set sort_order = min_active where sort_order = 0;
update public.vendor_reward_tiers set sort_order = min_months where sort_order = 0;

-- Hanya super admin yang boleh mengubah konfigurasi (vendor hanya membaca).
drop policy if exists vendor_levels_admin_write on public.vendor_levels;
create policy vendor_levels_admin_write
  on public.vendor_levels for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists vendor_rewards_admin_write on public.vendor_reward_tiers;
create policy vendor_rewards_admin_write
  on public.vendor_reward_tiers for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- kuota bundel -----------------------------------------------------------
create table if not exists public.vendor_quota_bundles (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  plan public.plan_tier not null,
  qty int not null check (qty > 0),
  remaining int not null check (remaining >= 0 and remaining <= qty),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists vendor_quota_bundles_vendor_idx
  on public.vendor_quota_bundles (vendor_id, expires_at);

alter table public.vendor_quota_bundles enable row level security;

drop policy if exists vendor_quota_own on public.vendor_quota_bundles;
create policy vendor_quota_own
  on public.vendor_quota_bundles for all to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin())
  with check (vendor_id = auth.uid() or public.is_super_admin());

-- --- point ledger -----------------------------------------------------------
create table if not exists public.point_ledger (
  id bigserial primary key,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  delta numeric(12, 2) not null check (delta <> 0),
  reason text not null,
  order_id uuid references public.orders (id) on delete set null,
  invitation_id uuid references public.invitations (id) on delete set null,
  note text not null default '',
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists point_ledger_vendor_idx
  on public.point_ledger (vendor_id, created_at desc);

-- Idempoten: satu aktivasi / order / koreksi tidak boleh tercatat dua kali.
create unique index if not exists point_ledger_activation_key
  on public.point_ledger (vendor_id, invitation_id, reason)
  where invitation_id is not null;

create unique index if not exists point_ledger_order_key
  on public.point_ledger (vendor_id, order_id, reason)
  where order_id is not null;

alter table public.point_ledger enable row level security;

drop policy if exists point_ledger_read_own on public.point_ledger;
create policy point_ledger_read_own
  on public.point_ledger for select to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin());

drop policy if exists point_ledger_write_admin on public.point_ledger;
create policy point_ledger_write_admin
  on public.point_ledger for insert to authenticated
  with check (vendor_id = auth.uid() or public.is_super_admin());

-- Saldo poin tidak boleh negatif, dan nilainya harus sama dengan isi ledger.
create or replace function public.point_ledger_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  balance numeric;
begin
  select coalesce(sum(delta), 0) into balance
  from public.point_ledger
  where vendor_id = new.vendor_id;

  if balance + new.delta < 0 then
    raise exception 'Saldo poin tidak cukup (saldo %, diminta %)', balance, -new.delta
      using errcode = 'check_violation';
  end if;

  update public.vendors
    set reward_points = balance + new.delta
  where id = new.vendor_id;

  return new;
end;
$$;

drop trigger if exists point_ledger_apply on public.point_ledger;
create trigger point_ledger_apply
  before insert on public.point_ledger
  for each row execute function public.point_ledger_guard();

-- --- satu aktivasi hanya diproses sekali ------------------------------------
create table if not exists public.vendor_activations (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  invitation_id uuid not null unique references public.invitations (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  plan public.plan_tier not null,
  basis numeric(12, 2) not null default 0,
  discount_pct numeric(5, 2) not null default 0,
  quota_bundle_id uuid references public.vendor_quota_bundles (id) on delete set null,
  points_used numeric(12, 2) not null default 0,
  award_points numeric(12, 2) not null default 0,
  level_before text,
  level_after text,
  created_at timestamptz not null default now()
);

alter table public.vendor_activations enable row level security;

drop policy if exists vendor_activations_own on public.vendor_activations;
create policy vendor_activations_own
  on public.vendor_activations for select to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin());

alter table public.invitations
  add column if not exists activation_paid_by text
    check (activation_paid_by in ('client', 'vendor'));

comment on column public.invitations.activation_paid_by is
  'Siapa yang membayar aktivasi (Fase 19): klien sendiri atau vendornya.';
