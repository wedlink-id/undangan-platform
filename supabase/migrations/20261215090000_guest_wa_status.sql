-- ============================================================================
-- Status pengiriman WhatsApp per tamu (Q2 / Fase 16 - T5).
--
-- Antrean kirim WhatsApp massal berjalan TANPA gateway pihak ketiga: pemilik
-- membuka wa.me satu per satu. Yang perlu disimpan adalah status per tamu agar
-- tamu tidak dikirimi dua kali dan pemilik bisa melihat siapa yang sudah/belum.
--
-- RLS: kolom ini menempel di `guests`, jadi otomatis mengikuti kebijakan
--   guests_manage (pemilik / vendor induk / super admin via
--   public.can_manage_invitation). Tamu publik TIDAK membaca kolom ini karena
--   akses tamu hanya lewat RPC get_guest_by_code yang memilih kolom eksplisit.
-- ============================================================================

alter table public.guests
  add column if not exists wa_status text not null default 'belum',
  add column if not exists wa_status_at timestamptz,
  add column if not exists wa_status_by uuid references public.profiles (id) on delete set null;

-- Nilai status dibatasi di database, bukan hanya di TypeScript/Zod.
alter table public.guests
  drop constraint if exists guests_wa_status_check;

alter table public.guests
  add constraint guests_wa_status_check
  check (wa_status in ('belum', 'terkirim', 'tidak_terkirim'));

comment on column public.guests.wa_status is
  'Status antrean WhatsApp manual: belum | terkirim | tidak_terkirim. Dipakai mencegah kirim ganda.';
comment on column public.guests.wa_status_at is
  'Waktu status WhatsApp terakhir diubah.';
comment on column public.guests.wa_status_by is
  'Akun yang mengubah status WhatsApp (null bila akun dihapus).';

-- Indeks bantu: hitung sisa antrean satu undangan.
create index if not exists guests_invitation_wa_status_idx
  on public.guests (invitation_id, wa_status);
