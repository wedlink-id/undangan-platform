# 17 — Program Vendor & Reseller (Fitur Jual ke Client)

Ini fitur paling relevan untuk bisnis Anda: Anda (atau mitra) menjual undangan ke banyak client dengan merek sendiri. Ada dua tingkat:
- **Tingkat 1 — Anda sebagai pemilik platform (super admin).**
- **Tingkat 2 — Vendor/Reseller** (WO, MUA, fotografer, percetakan) yang menjual atas nama usaha masing-masing. Fitur ini opsional; bangun setelah penjualan langsung berjalan.

## 1. Peran & akun
`super_admin` → `vendor` (reseller) → `client` → tamu. Vendor punya banyak client. Client punya dasbor sendiri.

## 2. Fitur vendor
| Fitur | Penjelasan |
|---|---|
| Daftar gratis | Akun aktif langsung. Nama usaha → slug portofolio (permanen). Profil: logo (JPG/PNG ≤500KB), IG, WhatsApp |
| Buat undangan klien | Gratis, uji coba 3 hari, bayar saat aktivasi |
| Harga jual bebas | Vendor menentukan harga ke klien; modal = harga paket − diskon level |
| Nama & logo di undangan | Bagian penutup "Presented by {Vendor}" + logo menggantikan merek kita |
| Domain sendiri + etalase | `vendor.com` (portofolio, katalog bertema vendor dengan harga vendor, `/client_area/login`, `/i/{slug}` untuk undangan) |
| Klien tidak melihat halaman bayar | Sebelum aktif, klien diarahkan menghubungi vendor |
| Kunci desain | Vendor bisa melarang klien mengubah desain |
| Dasbor klien | Setelah aktif, klien menerima email berisi link & pembuatan kata sandi |
| Semua klien di satu akun | Cari, buka dasbor tiap klien; saldo amplop hanya terlihat klien |
| Portofolio otomatis | Undangan aktif tampil sebagai slider foto pasangan + tombol WA/IG (dengan opsi sembunyikan) |
| Level & diskon | Naik otomatis sesuai jumlah undangan aktif |
| Poin reward | Persen dari aktivasi yang dibayar, bisa memotong tagihan |
| Kuota bundel | Beli banyak aktivasi sekaligus dengan masa berlaku |
| Layanan terima jadi | Tim kita menyusun undangan atas permintaan (jasa) |
| Pembayaran | VA/QRIS/e-wallet otomatis atau transfer manual |

## 3. Level vendor (konfigurasi di tabel `vendor_levels`, angka CONTOH — tetapkan sendiri)
| Level | Syarat undangan aktif | Diskon modal |
|---|---|---|
| Bronze | 0–15 | 2% |
| Silver | 16–49 | 5% |
| Gold | 50–99 | 10% |
| Platinum | 100+ | 20% |

Poin reward (konfigurasi `vendor_reward_tiers`, CONTOH): Mitra 2% (0–1 bulan aktif dari 6), Setia 4% (2–3), Andalan 7% (4), Utama 15% (5–6). 1 poin = Rp1, tidak kedaluwarsa, dihitung dari nilai aktivasi tanpa biaya admin, bisa dipakai memotong tagihan berikutnya (sebagian/penuh).

## 4. Kalkulator keuntungan (halaman /vendor)
Input: paket, harga jual, jumlah klien/bulan, metode bayar. Output: modal per undangan (harga paket − diskon level + biaya admin bila online), untung per undangan, bulan pertama, 12 bulan (dengan simulasi kenaikan level dan poin). Rumus dari konfigurasi, bukan hardcode.

## 5. Skema database tambahan
```sql
create table vendors (
  id uuid primary key references profiles(id),
  business_name text not null, slug text unique not null,
  logo_url text, instagram text, whatsapp text,
  custom_domain text unique, domain_active_until timestamptz,
  allow_client_design boolean default true,
  level text default 'bronze', active_invitations int default 0,
  reward_points numeric default 0, welcome_text text, accent_color text
);
create table vendor_levels (level text primary key, min_active int, discount_pct numeric);
create table vendor_reward_tiers (tier text primary key, min_months int, reward_pct numeric);
create table vendor_prices (vendor_id uuid references vendors, plan plan_tier, sell_price numeric, primary key (vendor_id, plan));
create table vendor_quota_bundles (id uuid primary key default gen_random_uuid(), vendor_id uuid references vendors, plan plan_tier, qty int, remaining int, expires_at timestamptz);
create table point_ledger (id bigserial primary key, vendor_id uuid, delta numeric, reason text, order_id uuid, created_at timestamptz default now());
alter table invitations add column vendor_id uuid references vendors, add column activation_paid_by text; -- 'client' | 'vendor'
```
RLS: vendor hanya melihat undangan/klien miliknya; client hanya miliknya; super admin semua.

## 6. Alur aktivasi oleh vendor
1. Vendor membuat undangan untuk klien (trial 3 hari).
2. Klien setuju → vendor klik Aktifkan → hitung modal (diskon level, kuota bundel dulu bila ada) → opsi pakai poin → bayar.
3. Webhook sukses → status active → email ke klien (link undangan + buat kata sandi) → `active_invitations++` → cek naik level → tambah poin → catat `point_ledger`.
4. Idempotensi webhook wajib.

## 7. White-label teknis
- Resolusi host: middleware membaca `host` → cari `vendors.custom_domain` → render etalase/undangan bermerek vendor.
- Wajib: SSL otomatis (Vercel Domains API), verifikasi DNS berkala, bila langganan domain habis → domain berhenti, undangan tetap bisa dibuka lewat domain utama.
- Footer undangan: "Presented by {Vendor}" (logo), merek kita tersembunyi sesuai paket.

## 8. Kriteria selesai
- [ ] Vendor bisa daftar, membuat klien, mengatur harga jual, mengaktifkan, dan melihat poin/level.
- [ ] Klien menerima email, login ke dasbornya, tidak melihat harga modal.
- [ ] Domain kustom vendor berfungsi dengan SSL.
- [ ] Uji RLS lintas vendor/klien lulus.
