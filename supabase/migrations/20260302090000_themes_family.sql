-- ============================================================================
-- 07 — Tema sebagai keluarga + varian (Fase 9, docs/12 §3)
-- Kolom baru pada `themes` + job harian Top 10 (usage 30 hari).
-- ============================================================================

alter table public.themes
  add column family text not null default 'legacy',
  add column tags text[] not null default '{}',
  add column released_at timestamptz not null default now(),
  add column flexible boolean not null default false,
  add column event_types text[] not null default '{pernikahan}',
  add column usage_count_30d int not null default 0 check (usage_count_30d >= 0);

comment on column public.themes.family is
  'Keluarga tema (docs/12 §3): satu kode + aset, banyak template lewat colorway & layout.';
comment on column public.themes.usage_count_30d is
  'Jumlah undangan yang memakai tema ini 30 hari terakhir. Diperbarui refresh_theme_usage().';

create index themes_family_idx on public.themes (family);

-- Baris "Top 10" katalog: urut pemakaian 30 hari.
create index themes_top_used_idx
  on public.themes (usage_count_30d desc, sort_order)
  where is_published;

-- Baris "Baru rilis": released_at ≤ 30 hari.
create index themes_released_idx
  on public.themes (released_at desc)
  where is_published;

-- --- Job harian: hitung pemakaian tema 30 hari -----------------------------
create or replace function public.refresh_theme_usage()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated integer;
begin
  with counts as (
    select theme_slug, count(*)::int as total
    from public.invitations
    where created_at >= now() - interval '30 days'
    group by theme_slug
  ), touched as (
    update public.themes t
       set usage_count_30d = counts.total
      from counts
     where t.slug = counts.theme_slug
    returning 1
  )
  select count(*) into updated from touched;

  -- Tema yang tidak dipakai lagi 30 hari terakhir kembali ke 0.
  update public.themes t
     set usage_count_30d = 0
   where t.usage_count_30d <> 0
     and not exists (
       select 1
       from public.invitations i
       where i.theme_slug = t.slug
         and i.created_at >= now() - interval '30 days'
     );

  return updated;
end;
$$;

-- Fungsi maintenance: hanya service_role (dipanggil cron/CLI), bukan tamu.
revoke all on function public.refresh_theme_usage() from public;
revoke all on function public.refresh_theme_usage() from anon;
revoke all on function public.refresh_theme_usage() from authenticated;
grant execute on function public.refresh_theme_usage() to service_role;

-- Jadwalkan tiap hari 00:15 bila pg_cron tersedia (Supabase production).
-- Tanpa pg_cron (dev/CI) fungsi tetap bisa dipanggil manual:
--   select public.refresh_theme_usage();
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'refresh-theme-usage',
      '15 0 * * *',
      'select public.refresh_theme_usage()'
    );
  end if;
end;
$$;
