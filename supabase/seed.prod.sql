-- ============================================================================
-- seed.prod.sql — DATA AWAL PRODUKSI (TANPA AKUN)
-- ----------------------------------------------------------------------------
-- Aman dijalankan berulang kali (idempoten: semua pakai "on conflict do nothing")
-- dan TIDAK membuat satu pun akun pengguna. Super admin pertama dibuat lewat
--   pnpm admin:create
-- sehingga kata sandinya tidak pernah tertulis di repo maupun riwayat shell.
--
-- Pakai di produksi:  psql "$DATABASE_URL" -f supabase/seed.prod.sql
-- Untuk pengembangan lokal, jalankan juga supabase/seed.dev.sql (akun demo).
-- ============================================================================

-- --- Plans (harga contoh, bisa diubah dari admin) --------------------------
insert into public.plans (tier, name, price, price_before, gallery_limit, guest_limit, features, sort_order)
values
  ('basic', 'Basic', 50000, 75000, 2, 0,
   '{"gift":false,"story":false,"bilingual":false,"customDomain":false,"livestream":false,"coverVideo":false,"groupVersions":false,"qrCheckin":false,"privateGuests":false}',
   1),
  ('premium', 'Premium', 110000, 160000, 10, 100,
   '{"gift":true,"story":true,"bilingual":false,"customDomain":false,"livestream":false,"coverVideo":false,"groupVersions":false,"qrCheckin":false,"privateGuests":true}',
   2),
  ('eksklusif', 'Eksklusif', 180000, 250000, 20, null,
   '{"gift":true,"story":true,"bilingual":true,"customDomain":false,"livestream":true,"coverVideo":false,"groupVersions":true,"qrCheckin":true,"privateGuests":true}',
   3),
  ('luxury', 'Luxury', 280000, 350000, 20, null,
   '{"gift":true,"story":true,"bilingual":true,"customDomain":true,"livestream":true,"coverVideo":true,"groupVersions":true,"qrCheckin":true,"privateGuests":true}',
   4)
on conflict (tier) do nothing;

-- --- Themes (M1: 3 tema) ---------------------------------------------------
insert into public.themes (
  slug, name, description, category, tier, badges, palette, preview_image,
  is_published, sort_order, family, tags, released_at, flexible, event_types
)
values
  ('minimal-mono', 'Minimal Mono', 'Tipografi besar, garis tipis, ruang lega.', '{minimalis}', 'basic', '{}',
   '{#111111,#f5f5f4}', '/themes/minimal-mono/thumbnail.webp', true, 1,
   'minimal-editorial', '{minimalis,editorial,monokrom,modern}', '2026-01-05', true, '{pernikahan,lainnya}'),
  ('rose-garden', 'Rose Garden', 'Pintu taman dan mawar yang mekar saat scroll.', '{floral}', 'premium', '{populer}',
   '{#e11d48,#fdf2f8}', '/themes/rose-garden/thumbnail.webp', true, 2,
   'garden-romance', '{floral,romantis,mawar,taman}', '2026-01-20', true, '{pernikahan}'),
  ('vintage-letter', 'Vintage Letter', 'Amplop kertas tua, segel lilin, dan cap pos.', '{vintage}', 'premium', '{baru}',
   '{#6b1d2b,#b08d57,#f5ecd9}', '/themes/vintage-letter/mockups/burgundy.webp', true, 4,
   'letter-archive', '{vintage,surat,pos,klasik,emas}', '2026-03-05', true, '{pernikahan,lainnya}'),
  ('islami-geometric', 'Islami Geometric', 'Gerbang arabesque, pola bintang delapan segi, ayat Arab.', '{islami}', 'premium', '{baru}',
   '{#0f5132,#c9a24b,#f7f3e8}', '/themes/islami-geometric/mockups/emerald-gold.webp', true, 5,
   'geometric-sacred', '{islami,geometris,emas,ayat,tenang}', '2026-03-06', true, '{pernikahan,khitan,aqiqah}'),
  ('javanese-batik', 'Javanese Batik', 'Gebyok berukir, gunungan wayang, batik parang-kawung.', '{adat}', 'eksklusif', '{baru}',
   '{#5a3a22,#c9a24b,#f3e6cf}', '/themes/javanese-batik/mockups/soga.webp', true, 6,
   'javanese-heritage', '{adat,jawa,batik,gunungan,emas}', '2026-03-07', true, '{pernikahan}'),
  ('bali-ornament', 'Bali Ornament', 'Gerbang candi bentar, ukiran karang bentulu, penjor berayun.', '{adat}', 'eksklusif', '{baru}',
   '{#1f3d2b,#c9a24b,#fbf6e6}', '/themes/bali-ornament/mockups/gold-green.webp', true, 7,
   'bali-temple', '{adat,bali,ukiran,penjor,emas}', '2026-03-08', true, '{pernikahan}'),
  ('royal-gold', 'Royal Gold', 'Tirai beludru menyibak, lampu sorot, kilau emas menyapu nama.', '{luxury}', 'luxury', '{baru}',
   '{#d4af37,#0e0e0e}', '/themes/royal-gold/mockups/gold-black.webp', true, 8,
   'royal-stage', '{luxury,emas,tirai,elegan,panggung}', '2026-03-09', true, '{pernikahan,lainnya}'),
  ('dark-moody', 'Dark Moody', 'Sinematik gelap: sorot melebar, film grain, judul kapital raksasa.', '{luxury}', 'premium', '{baru}',
   '{#c8b27a,#0b0b0c}', '/themes/dark-moody/mockups/noir.webp', true, 9,
   'cinematic-noir', '{gelap,sinematik,film,kontras,modern}', '2026-03-10', true, '{pernikahan,lainnya}'),
  ('korean-polaroid', 'Korean Polaroid', 'Studio bersih, polaroid berjatuhan, caption tulisan tangan.', '{minimalis}', 'premium', '{baru}',
   '{#2b2b2e,#6b6b70,#e9e9eb}', '/themes/korean-polaroid/mockups/grey.webp', true, 10,
   'korean-studio', '{korea,polaroid,studio,bersih,pastel}', '2026-03-11', true, '{pernikahan,lainnya}'),
  ('starry-night', 'Starry Night', 'Langit bintang, bulan sabit, nama berkilau tipis.', '{luxury}', 'premium', '{baru}',
   '{#f2e9c9,#0b1230,#e8d9a0}', '/themes/starry-night/mockups/navy.webp', true, 11,
   'celestial-night', '{bintang,malam,gelap,megah,glow}', '2026-03-12', true, '{pernikahan,lainnya}'),
  ('beach-sunset', 'Beach Sunset', 'Senja pantai: gradasi langit, ombak berlapis, pasir hangat.', '{modern}', 'premium', '{baru}',
   '{#a63a1e,#e8743f,#fff7f0}', '/themes/beach-sunset/mockups/sunset.webp', true, 12,
   'coastal-dusk', '{pantai,senja,ombak,hangat,santai}', '2026-03-13', true, '{pernikahan}'),
  ('rustic-wood', 'Rustic Wood', 'Papan kayu, lampu string, dan foto tergantung di tali.', '{rustic}', 'eksklusif', '{baru}',
   '{#5a3a1e,#4a6b3a,#f6efe3}', '/themes/rustic-wood/mockups/natural.webp', true, 13,
   'rustic-cabin', '{kayu,rustic,lampu,alam,hangat}', '2026-03-14', true, '{pernikahan}')
on conflict (slug) do nothing;

-- --- Kata terlarang bawaan (bisa diubah admin) ----------------------------
insert into public.blocked_words (word)
values
  ('anjing'), ('bangsat'), ('bajingan'), ('bego'), ('goblok'), ('idiot'),
  ('jancok'), ('kampret'), ('kimak'), ('kontol'), ('memek'), ('ngentot'),
  ('pepek'), ('sialan'), ('tai'), ('tolol')
on conflict (word) do nothing;
