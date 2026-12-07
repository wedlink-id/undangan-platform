-- ============================================================================
-- 04 — Daftar kata terlarang (docs/05 §13)
-- Bisa diubah admin/reseller dari dashboard tanpa deploy.
-- ============================================================================

create table public.blocked_words (
  word text primary key check (char_length(trim(word)) between 2 and 40),
  created_at timestamptz not null default now()
);

alter table public.blocked_words enable row level security;

-- Pemilik undangan/reseller perlu membaca daftar ini untuk filter ucapan,
-- tapi hanya super admin yang boleh mengubah.
create policy blocked_words_select_authenticated
  on public.blocked_words for select to authenticated
  using (true);

create policy blocked_words_write_admin
  on public.blocked_words for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

revoke all on public.blocked_words from anon;
