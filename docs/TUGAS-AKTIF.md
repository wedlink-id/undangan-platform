# TUGAS AKTIF — Antrean Kerja

> Berkas ini adalah **satu-satunya sumber urutan tugas**. Aturan pemakaian ada di `CLAUDE.md` §3.
> Kerjakan tugas pertama yang belum dicentang, satu per satu, sampai antrean habis atau ada
> instruksi berhenti. Tandai `[x]` setelah tugas benar-benar lulus lint, typecheck, tes terkait,
> build, commit, dan push.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai tanda kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## Aturan umum yang mengikat semua tugas

- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push, atau menulis ulang riwayat. Stage **per berkas**; periksa `git diff --stat` sebelum
  commit; push biasa.
- Jangan pernah menampilkan nilai kunci/rahasia di keluaran, log, atau pesan commit.
- Dilarang menyentuh lingkungan produksi dan dilarang mengerjakan Fase 20–23.
- Baca dokumen spesifikasi **satu kali** per tugas; jangan berulang-ulang.
- Tes unit dan e2e hanya pada area terdampak, `--workers=2`, log ke `tmp/`.
- Periksa ruang disk dan port 3000 sebelum menjalankan tes/build.
- Hapus `.next`, `test-results`, `playwright-report` setelah tiap tugas.
- Setelah tiap tugas: `pnpm lint`, `pnpm typecheck`, tes terkait, `pnpm build`, commit per bagian,
  push, centang di berkas ini, perbarui `docs/PROGRESS.md`, lalu langsung lanjut ke tugas berikutnya.
- Jika konteks hampir penuh atau kredit habis: selesaikan commit dengan state bersih, pastikan
  berkas ini mutakhir, lalu berhenti.

---

## [ ] T1 — Kecepatan undangan publik

Baca `docs/PROGRESS.md` dan `docs/06-ANIMASI.md`.

Ukur LCP halaman `/[slug]` dan `/[slug]/[guestCode]` di 5 keluarga tema (Lighthouse mobile,
median 3 kali). Jika masih di atas 2,5 detik:

- render cover (nama, tanggal, sapaan tamu, latar) di server sebagai HTML sebelum hidrasi,
- preload font cover,
- prioritaskan gambar hero,
- tunda Lottie/partikel/canvas/musik sampai gestur "Buka Undangan" atau idle,
- pecah chunk tema.

Tampilan dan perilaku tema tidak boleh berubah. Laporkan sebelum dan sesudah.

## [ ] T2 — Fase 8B: pembayaran otomatis dengan adapter

- Interface `PaymentProvider` (`createCharge`, `verifyWebhook`, `getStatus`, `mapStatus`).
- `MidtransProvider` (Snap) + implementasi mock untuk dev/tes.
- Penyedia dipilih lewat env `PAYMENT_PROVIDER`.
- Webhook `/api/webhooks/payment`: verifikasi signature, idempoten, tolak bila jumlah atau order
  tidak cocok, ubah status order + aktifkan undangan lewat fungsi yang sama dengan persetujuan
  manual (**satu jalur**, bukan duplikasi), catat log transaksi.
- Biaya admin pembayaran otomatis dari konfigurasi; transfer manual **tanpa** biaya.
- Halaman aktivasi menampilkan pilihan metode + rincian total sebelum bayar; QRIS pilihan utama.
- Tangani status kedaluwarsa dan gagal (order bisa dibayar ulang), halaman hasil pembayaran,
  dan email struk lewat adapter email yang ada.
- Jalur otomatis nonaktif bila tidak ada kunci valid (pesan jelas); transfer manual tetap tersedia.
- Uji unit: adapter, signature, idempotensi, pemetaan status.
- Uji sandbox **hanya jika** kunci sandbox ada di `.env.local`; jika tidak, tulis skrip yang bisa
  dijalankan manual. **Jangan menandai terverifikasi tanpa bukti.**
- Perbarui `.env.example`, `docs/DEPLOY-CHECKLIST.md` (URL webhook, kunci sandbox & produksi),
  `docs/PROGRESS.md`.

## [ ] T3 — Fitur pemasaran docs/22 tanpa akun luar

- Kalkulator biaya (paket + add-on, dari tabel `plans`).
- Kuis "Temukan tema" (3 pertanyaan, hasil dari manifest).
- Bandingkan tema (sampai 3).
- Favorit tema (localStorage dengan `try/catch`).
- Data hanya nyata, copy orisinal, mobile 360–430px tanpa overflow, Lighthouse beranda > 90.

## [ ] T4 — Hero interaktif beranda sesuai docs/22

- Input nama mempelai mengubah nama di pratinjau HP tema.
- Pratinjau berganti tema otomatis, dimuat malas setelah LCP, versi ringan di HP,
  `prefers-reduced-motion` dihormati.
- Tombol lanjut membawa nama ke `/design/buat/[slug]`.
- **BERHENTI setelah T4 dan lapor**, karena pemilik proyek harus memeriksa tampilannya.

## [ ] T5 — Kirim WhatsApp massal tanpa gateway

- Di Daftar tamu: pilih beberapa tamu → antrean dengan tombol "Berikutnya" yang membuka `wa.me`
  satu per satu memakai template pesan yang bisa diedit (variabel sesuai `docs/08`).
- Tandai status terkirim per tamu dan cegah kirim ganda.
- Tanpa API pihak ketiga. Uji unit + e2e area terdampak.
