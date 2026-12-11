-- ============================================================================
-- Buku tamu hari H — fondasi check-in (Fase 20A).
--
-- Isi migrasi ini HANYA fondasi yang dipakai aplikasi sekarang:
--   1. token QR per tamu (acak 128-bit, terpisah dari `code` yang tampil di URL),
--   2. tabel `checkin_events` (satu baris per tamu, nomor kedatangan unik),
--   3. kolom PIN usher per undangan (hash, bukan PIN mentah).
--
-- Belum termasuk (fase 20B/20C): meja & menu, souvenir, catat hadiah, laporan
-- Excel/PDF, selfie, doorprize, disposable camera.
-- ============================================================================

-- --- 1. Token QR per tamu ---------------------------------------------------
alter table public.guests
  add column if not exists qr_token text,
  add column if not exists guest_type text not null default 'reguler';

-- Backfill tamu lama, lalu jadikan wajib + ber-default supaya tamu baru otomatis
-- mendapat token tanpa mengubah semua jalur insert yang sudah ada.
update public.guests
   set qr_token = encode(gen_random_bytes(16), 'hex')
 where qr_token is null or qr_token = '';

alter table public.guests alter column qr_token set default encode(gen_random_bytes(16), 'hex');
alter table public.guests alter column qr_token set not null;

create unique index if not exists guests_qr_token_key on public.guests (qr_token);

comment on column public.guests.qr_token is
  'Token acak 128-bit untuk QR check-in hari H. Berbeda dari `code` (URL undangan) agar QR yang tersebar tidak membuka tautan personal.';

-- --- 2. PIN usher per undangan (hash) --------------------------------------
alter table public.invitations
  add column if not exists usher_pin_hash text;

comment on column public.invitations.usher_pin_hash is
  'Hash SHA-256 dari PIN usher (lihat lib/checkin/logic.ts). Null = PIN belum diatur.';

-- --- 3. Kehadiran hari H ---------------------------------------------------
create table if not exists public.checkin_events (
  id bigserial primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid not null references public.guests (id) on delete cascade,
  method text not null check (method in ('qr', 'cari', 'manual')),
  pax int not null default 1 check (pax >= 0),
  arrival_no int not null check (arrival_no > 0),
  usher_name text,
  note text,
  created_at timestamptz not null default now(),
  -- Satu tamu hanya boleh check-in sekali; sinkronisasi offline yang terlambat
  -- akan ditolak di sini (bukan menggandakan kehadiran).
  unique (invitation_id, guest_id),
  unique (invitation_id, arrival_no)
);

create index if not exists checkin_events_invitation_idx
  on public.checkin_events (invitation_id, created_at desc);

alter table public.checkin_events enable row level security;

-- Pemilik/vendor induk undangan boleh membaca & mencatat; tamu (anon) tidak.
create policy checkin_events_manage
  on public.checkin_events for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

revoke all on public.checkin_events from anon;
