# TUGAS AKTIF — Fase 19 (vendor lanjutan)

> Aturan: `CLAUDE.md` §3. Sudah dibaca: `docs/17-VENDOR-RESELLER.md` (penuh) dan
> `docs/ROADMAP.md` Fase 19. Angka level, diskon, dan poin di docs/17 hanya **contoh** →
> disimpan sebagai konfigurasi yang dapat diubah super admin, bukan hardcode.

Folder: `D:/undangan digital resmi` (pakai kutip). Remote `wedlink-id/undangan-platform`, `main`.
Selesai: unit dan e2e area terdampak, commit per bagian, push, lapor, **BERHENTI**.

## [x] 1 — Level, diskon modal, poin reward
> Konfigurasi `vendor_levels`/`vendor_reward_tiers` + `lib/vendor/config` (bukan hardcode).
> `point_ledger` idempoten (indeks unik per undangan/order + alasan), trigger menolak saldo
> negatif, bisa memotong tagihan. Bug produksi diperbaiki: `vendor_activations` kini menaikkan
> `vendors.active_invitations` + `level` lewat trigger (migrasi `20261215150000`), dan insert
> poin positif hanya admin/service role (settlement memakai service role).
- Level vendor dihitung dari undangan aktif (`vendor_levels`), diskon modal per level.
- Poin reward: `point_ledger` idempoten, saldo tidak bisa negatif, poin bisa memotong tagihan.

## [x] 2 — Kuota bundel
> Repo `buyBundle`/`consumeBundle` (expired ditolak) + jalur beli baru: admin mengeluarkan
> bundel setelah pembelian dikonfirmasi di `/admin/program-vendor` (tercatat `admin_actions`).
> RLS: insert/delete bundel hanya admin; vendor hanya bisa mengurangi (dijaga trigger
> `vendor_quota_guard`, termasuk masa berlaku).
- `vendor_quota_bundles`: beli, kurangi saat aktivasi, kedaluwarsa.

## [x] 3 — Alur aktivasi oleh vendor
> `activateInvitationAsVendor` + `quoteVendorActivationAction` (kuota → poin → sisa) dan
> `settleVendorActivation` dipanggil dari persetujuan order manual & webhook Midtrans
> (idempoten lewat `vendor_activations` + `point_ledger`). Tombol aktivasi kini menautkan ke
> halaman pembayaran untuk mengunggah bukti/auto-pay sisa tagihan. E2E: kuota, poin, dan
> bayar sisa lewat order manual.
- Kuota dulu → poin → bayar sisa (manual atau otomatis lewat jalur pembayaran yang ada).
- Webhook idempoten. Naik level otomatis dan menambah poin.
- Semua dalam **satu fungsi server yang sama** dengan aktivasi biasa.

## [x] 4 — Halaman
> `/vendor` + kalkulator membaca `vendor_levels`/`vendor_reward_tiers`; teks "angka contoh"
> dihapus. `/mitra` menampilkan level, poin, riwayat poin, kuota; `data-testid` ganda
> diperbaiki; `/mitra/harga` ikut konfigurasi. Konstanta level/reward hardcode di
> `lib/vendor/profit.ts` dihapus, beranda memakai konfigurasi.
- Kalkulator keuntungan di `/vendor` membaca konfigurasi nyata (bukan hardcode).
- Area `/mitra` menampilkan level, poin, riwayat, dan kuota.

## [x] 5 — Admin
> `/admin/program-vendor`: level/diskon, tier reward, koreksi poin (+ alasan, saldo tidak
> negatif), penerbitan kuota bundel; semuanya lewat server action ber-Zod dan tercatat di
> `admin_actions`.
- Kelola level, diskon, tier reward, dan koreksi poin dengan log aksi.

## [x] 6 — Uji isolasi
> Unit (mock repo): vendor A vs B, klien tanpa harga modal/poin/kuota/aktivasi. SQL RLS:
> `supabase/tests/rls.test.sql` RLS-13 s/d RLS-15 (harga modal, kuota, poin, aktivasi,
> larangan mencetak poin/kuota, hanya mengurangi kuota). Catatan jujur: SQL RLS **belum
> dijalankan** di sesi ini karena daemon Docker/Supabase lokal tidak aktif — perlu
> dijalankan di staging/lokal (`psql "$DATABASE_URL" -f supabase/tests/rls.test.sql`).
- RLS lintas vendor dan klien diuji otomatis: vendor A tidak melihat vendor B, klien tidak
  melihat harga modal.
