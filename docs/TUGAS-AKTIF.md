# TUGAS AKTIF — Fase 19 (vendor lanjutan)

> Sumber urutan tugas. Aturan umum: `CLAUDE.md` §3. Dibaca: `docs/17` (penuh) dan
> `docs/ROADMAP.md` Fase 19. Angka level/diskon/poin di docs/17 hanya **contoh** → disimpan
> sebagai konfigurasi yang bisa diubah super admin (`vendor_levels`, `vendor_reward_tiers`),
> bukan hardcode di UI.
> Selesai: unit + e2e area terdampak, commit per bagian, push, lapor, **BERHENTI**.

Folder: `D:/undangan digital resmi` (pakai kutip). Remote `wedlink-id/undangan-platform`, `main`.

## [x] 1 — Level, diskon modal, poin reward
> Selesai. Konfigurasi tabel + kalkulasi lib, ledger idempoten & anti-negatif. Bukti: `85987ae`.
- Level dihitung dari jumlah undangan aktif vendor (konfigurasi `vendor_levels`).
- Diskon modal per level dipakai saat menghitung tagihan vendor.
- `point_ledger`: entri poin idempoten (tidak dobel), saldo **tidak boleh negatif**, poin bisa
  memotong tagihan.

## [x] 2 — Kuota bundel
> Selesai (repo + masa berlaku). Belum ada UI pembelian.
`vendor_quota_bundles`: beli, kurangi saat aktivasi, punya masa berlaku (kedaluwarsa tidak
dipakai).

## [x] 3 — Alur aktivasi vendor
> Selesai di server + settlement idempoten dari approval & webhook. E2E tombol aktivasi belum.
Kuota dulu → poin → bayar sisa (manual atau otomatis lewat jalur pembayaran yang ada). Satu
fungsi server yang sama dengan aktivasi biasa. Webhook idempoten. Naik level otomatis dan
menambah poin setelah aktivasi berhasil.

## [x] 4 — Halaman
> Selesai: /mitra (level/poin/kuota/riwayat), /vendor dari konfigurasi. Bukti: `9567321`.
`/vendor` kalkulator membaca konfigurasi nyata (bukan angka hardcode). `/mitra` menampilkan
level, poin, riwayat, dan kuota.

## [x] 5 — Admin
> Selesai: level, diskon, tier reward, koreksi poin + log `admin_actions`.
Kelola level, diskon, tier reward, dan koreksi poin **dengan log aksi** (`admin_actions`).

## [x] 6 — Uji isolasi
> Selesai lewat unit test repo (vendor A/B, klien tanpa harga modal). Bukti: `9a7ca79`.
RLS/isolation lintas vendor dan klien diuji otomatis: vendor A tidak melihat vendor B, klien
tidak melihat harga modal.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak menyentuh produksi. Migrasi lama tidak diubah; perubahan skema lewat migrasi baru.
- Jangan menampilkan nilai rahasia. Jangan menandai terverifikasi tanpa bukti.
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, unit + e2e, commit per bagian, push, lapor.
