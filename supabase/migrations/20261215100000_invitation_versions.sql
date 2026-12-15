-- ============================================================================
-- Riwayat versi isi undangan (Fase 13C).
--
-- Satu baris = satu cuplikan utuh `content`, `design`, `theme_slug`,
-- `section_order`, `section_visible` pada satu waktu. Data tamu, pesanan, dan
-- statistik TIDAK ikut disalin, jadi memulihkan versi tidak menghapus tamu.
-- RLS mengikuti batas undangan yang sudah ada (`can_manage_invitation`).
-- ============================================================================

create table if not exists public.invitation_versions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  label text not null,
  kind text not null default 'manual' check (kind in ('activation', 'manual', 'restore')),
  snapshot jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists invitation_versions_invitation_idx
  on public.invitation_versions (invitation_id, created_at desc);

-- Satu versi "Saat undangan aktif" per undangan (aman dari tab ganda).
create unique index if not exists invitation_versions_activation_uniq
  on public.invitation_versions (invitation_id)
  where kind = 'activation';

alter table public.invitation_versions enable row level security;

-- Pemilik, vendor induk, dan super admin boleh mengelola versi undangan.
create policy invitation_versions_manage
  on public.invitation_versions for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

revoke all on public.invitation_versions from anon;

comment on table public.invitation_versions is
  'Cuplikan isi/desain undangan untuk undo tingkat dokumen. Tanpa data tamu/order.';
