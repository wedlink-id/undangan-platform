-- ============================================================================
-- Fase 14 — Panel admin: akun aktif/nonaktif, riwayat perubahan paket, log aksi.
-- Policy memakai helper yang sudah ada (public.is_super_admin()) dan hanya
-- untuk peran `authenticated`. Validasi input tetap di server action.
-- ============================================================================

-- --- profiles.is_active -----------------------------------------------------
alter table public.profiles
  add column if not exists is_active boolean not null default true;

comment on column public.profiles.is_active is
  'false = akun dinonaktifkan admin (tidak bisa masuk lagi).';

-- --- plan_changes -----------------------------------------------------------
create table if not exists public.plan_changes (
  id uuid primary key default gen_random_uuid(),
  plan_tier text not null,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  before jsonb not null default '{}'::jsonb,
  after jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists plan_changes_created_idx
  on public.plan_changes (created_at desc);

alter table public.plan_changes enable row level security;

drop policy if exists plan_changes_admin_all on public.plan_changes;
create policy plan_changes_admin_all
  on public.plan_changes for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- admin_actions ----------------------------------------------------------
create table if not exists public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  target text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists admin_actions_created_idx
  on public.admin_actions (created_at desc);

alter table public.admin_actions enable row level security;

drop policy if exists admin_actions_admin_all on public.admin_actions;
create policy admin_actions_admin_all
  on public.admin_actions for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin() and actor_id = auth.uid());

-- --- undangan: admin boleh memindahkan kepemilikan & menghapus --------------
drop policy if exists invitations_admin_all on public.invitations;
create policy invitations_admin_all
  on public.invitations for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());
