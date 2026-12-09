-- ============================================================================
-- Seed data (docs/09 Fase 1)
-- Akun demo: password sama untuk semua → Rahasia123!
--   superadmin@undangan.test  (super_admin)
--   reseller@undangan.test    (reseller)
--   client@undangan.test      (client — pemilik undangan Laras & Bima)
--   client2@undangan.test     (client kedua, untuk uji RLS lintas tenant)
-- Data di sini SAMA dengan src/lib/repositories/mock/data.ts (mode tanpa Supabase).
-- ============================================================================

-- --- Auth users ------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111',
   'authenticated', 'authenticated', 'superadmin@undangan.test',
   crypt('Rahasia123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Super Admin"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222',
   'authenticated', 'authenticated', 'reseller@undangan.test',
   crypt('Rahasia123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Reseller Nusantara"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333',
   'authenticated', 'authenticated', 'client@undangan.test',
   crypt('Rahasia123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Laras Ayu"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-444444444444',
   'authenticated', 'authenticated', 'client2@undangan.test',
   crypt('Rahasia123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Rina Maharani"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values
  (gen_random_uuid(), '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   '{"sub":"11111111-1111-4111-8111-111111111111","email":"superadmin@undangan.test","email_verified":true}',
   'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222',
   '{"sub":"22222222-2222-4222-8222-222222222222","email":"reseller@undangan.test","email_verified":true}',
   'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333',
   '{"sub":"33333333-3333-4333-8333-333333333333","email":"client@undangan.test","email_verified":true}',
   'email', now(), now(), now()),
  (gen_random_uuid(), '44444444-4444-4444-8444-444444444444', '44444444-4444-4444-8444-444444444444',
   '{"sub":"44444444-4444-4444-8444-444444444444","email":"client2@undangan.test","email_verified":true}',
   'email', now(), now(), now())
on conflict do nothing;

-- --- Profiles --------------------------------------------------------------
-- Upsert, bukan `do nothing`: trigger auth.users → profiles (handle_new_user)
-- sudah membuat baris ini sebagai 'client', jadi INSERT ... DO NOTHING akan
-- melewati role super_admin/reseller yang sebenarnya. Upsert menimpanya.
insert into public.profiles (id, full_name, phone, role, reseller_id)
values
  ('11111111-1111-4111-8111-111111111111', 'Super Admin', '081200000001', 'super_admin', null),
  ('22222222-2222-4222-8222-222222222222', 'Reseller Nusantara', '081200000002', 'reseller', null),
  ('33333333-3333-4333-8333-333333333333', 'Laras Ayu', '081200000003', 'client',
   '22222222-2222-4222-8222-222222222222'),
  ('44444444-4444-4444-8444-444444444444', 'Rina Maharani', '081200000004', 'client',
   '22222222-2222-4222-8222-222222222222')
on conflict (id) do update set
  full_name = excluded.full_name,
  phone = excluded.phone,
  role = excluded.role,
  reseller_id = excluded.reseller_id;

-- --- Plans (harga contoh, bisa diubah dari admin) --------------------------
insert into public.plans (tier, name, price, price_before, gallery_limit, guest_limit, features, sort_order)
values
  ('basic', 'Basic', 50000, 75000, 2, 0,
   '{"gift":false,"story":false,"bilingual":false,"customDomain":false,"livestream":false,"coverVideo":false,"groupVersions":false,"qrCheckin":false}',
   1),
  ('premium', 'Premium', 110000, 160000, 10, 100,
   '{"gift":true,"story":true,"bilingual":false,"customDomain":false,"livestream":false,"coverVideo":false,"groupVersions":false,"qrCheckin":false}',
   2),
  ('eksklusif', 'Eksklusif', 180000, 250000, 20, null,
   '{"gift":true,"story":true,"bilingual":true,"customDomain":false,"livestream":true,"coverVideo":false,"groupVersions":true,"qrCheckin":true}',
   3),
  ('luxury', 'Luxury', 280000, 350000, 20, null,
   '{"gift":true,"story":true,"bilingual":true,"customDomain":true,"livestream":true,"coverVideo":true,"groupVersions":true,"qrCheckin":true}',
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

-- --- Undangan contoh -------------------------------------------------------
insert into public.invitations (
  id, owner_id, slug, theme_slug, plan, status, activated_at, lang,
  content, design, section_order, section_visible, music
)
values
  (
    '55555555-5555-4555-8555-555555555555',
    '33333333-3333-4333-8333-333333333333',
    'laras-bima',
    'minimal-mono',
    'premium',
    'active',
    now(),
    'id',
    '{
      "cover": {"label":"The Wedding Of","backgroundImage":"/images/placeholder/cover.webp","showGuestName":true},
      "hero": {"photo":"/images/placeholder/hero.webp","tagline":"Kami akan menikah"},
      "quote": {"text":"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya.","source":"QS. Ar-Rum: 21","arabic":"","rtl":false},
      "couple": {
        "groom":{"name":"Bima","full":"Bima Aditya Pratama, S.T.","father":"Bapak H. Sutrisno","mother":"Ibu Hj. Endang Wulandari","birthOrder":"Putra kedua","photo":"/images/placeholder/groom.webp","instagram":"bimaaditya"},
        "bride":{"name":"Laras","full":"Laras Ayu Kinanti, S.Pd.","father":"Bapak Ir. Haryanto","mother":"Ibu Sri Rahayu","birthOrder":"Putri pertama","photo":"/images/placeholder/bride.webp","instagram":"larasayu"}
      },
      "countdown": {"eventKey":"akad","timezone":"Asia/Jakarta","label":"Menuju hari bahagia","expiredText":"Acara telah berlangsung"},
      "events": [
        {"key":"akad","title":"Akad Nikah","date":"2027-06-12","start":"08:00","end":"10:00","tz":"WIB","venue":"Masjid Al-Ikhlas","address":"Jl. Melati No. 12, Bandung","mapUrl":"https://maps.google.com/?q=-6.917464,107.619123","lat":-6.917464,"lng":107.619123,"visibleForGroups":[]},
        {"key":"resepsi","title":"Resepsi","date":"2027-06-12","start":"11:00","end":"14:00","tz":"WIB","venue":"Gedung Graha Asri","address":"Jl. Kenanga No. 8, Bandung","mapUrl":"https://maps.google.com/?q=-6.903,107.618","lat":-6.903,"lng":107.618,"visibleForGroups":[]}
      ],
      "location": {"venue":"Gedung Graha Asri","address":"Jl. Kenanga No. 8, Bandung","lat":-6.903,"lng":107.618,"mapEmbedUrl":"","note":"","parkingNote":"Parkir tersedia di basement gedung."},
      "story": [
        {"date":"2019","title":"Pertemuan","text":"Kami bertemu di acara kampus dan mulai sering berdiskusi.","photo":""},
        {"date":"2023","title":"Lamaran","text":"Dengan restu keluarga, kami memutuskan melangkah ke jenjang yang lebih serius.","photo":""}
      ],
      "gallery": [{"url":"/images/placeholder/gallery-1.webp","alt":"Foto prewedding 1"}],
      "video": {"url":"","provider":"youtube","title":""},
      "livestream": {"url":"","title":"","note":""},
      "rsvp": {"enabled":true,"askMeal":false,"mealOptions":[],"askNote":true,"closedMessage":"Konfirmasi kehadiran telah ditutup."},
      "wishes": {"enabled":true,"intro":"Sampaikan doa dan ucapan terbaik Anda.","maxLength":500},
      "gift": {
        "banks":[{"bank":"BCA","number":"1234567890","holder":"Laras Ayu Kinanti"}],
        "ewallets":[{"name":"GoPay","number":"081200000003","holder":"Laras Ayu Kinanti"}],
        "qrisImage":"","address":"Jl. Melati No. 12, Bandung","addressName":"Laras Ayu","addressPhone":"081200000003",
        "note":"Doa restu Anda merupakan karunia yang sangat berarti bagi kami."
      },
      "dresscode": {"palette":["#e11d48","#c9a24b","#fdf2f8"],"note":"Kami akan senang bila Anda hadir dengan nuansa warna tersebut.","protocol":""},
      "closing": {"text":"Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.","family":"Keluarga Besar Bapak Ir. Haryanto","signature":"Laras & Bima"}
    }'::jsonb,
    '{"colors":{"primary":"#e11d48","accent":"#c9a24b"},"fonts":{},"background":""}'::jsonb,
    '{cover,hero,quote,couple,countdown,events,location,story,gallery,rsvp,wishes,gift,dresscode,closing}',
    '{"video":false,"livestream":false}'::jsonb,
    '{"url":"/music/placeholder.mp3","title":"Akad","muted":false}'::jsonb
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    '44444444-4444-4444-8444-444444444444',
    'rina-dito',
    'rose-garden',
    'basic',
    'active',
    now(),
    'id',
    '{
      "cover": {"label":"The Wedding Of","backgroundImage":"","showGuestName":true},
      "hero": {"photo":"","tagline":"Kami akan menikah"},
      "quote": {"text":"Kami menantikan hari bahagia ini.","source":"","arabic":"","rtl":false},
      "couple": {
        "groom":{"name":"Dito","full":"Dito Saputra","father":"Bapak Agus","mother":"Ibu Wati","birthOrder":"Putra pertama","photo":"","instagram":""},
        "bride":{"name":"Rina","full":"Rina Maharani","father":"Bapak Joko","mother":"Ibu Siti","birthOrder":"Putri kedua","photo":"","instagram":""}
      },
      "countdown": {"eventKey":"resepsi","timezone":"Asia/Jakarta","label":"Menuju hari bahagia","expiredText":"Acara telah berlangsung"},
      "events": [
        {"key":"resepsi","title":"Resepsi","date":"2027-08-20","start":"10:00","end":"13:00","tz":"WIB","venue":"Gedung Serbaguna","address":"Jl. Merdeka No. 1, Jakarta","mapUrl":"","lat":-6.2,"lng":106.8,"visibleForGroups":[]}
      ],
      "location": {"venue":"Gedung Serbaguna","address":"Jl. Merdeka No. 1, Jakarta","lat":-6.2,"lng":106.8,"mapEmbedUrl":"","note":"","parkingNote":""},
      "story": [],
      "gallery": [],
      "video": {"url":"","provider":"youtube","title":""},
      "livestream": {"url":"","title":"","note":""},
      "rsvp": {"enabled":true,"askMeal":false,"mealOptions":[],"askNote":true,"closedMessage":"Konfirmasi kehadiran telah ditutup."},
      "wishes": {"enabled":true,"intro":"Sampaikan doa dan ucapan terbaik Anda.","maxLength":500},
      "gift": {"banks":[],"ewallets":[],"qrisImage":"","address":"","addressName":"","addressPhone":"","note":""},
      "dresscode": {"palette":[],"note":"","protocol":""},
      "closing": {"text":"Terima kasih atas doa restunya.","family":"Keluarga Besar Bapak Agus","signature":"Rina & Dito"}
    }'::jsonb,
    '{}'::jsonb,
    '{cover,hero,quote,couple,countdown,events,location,rsvp,wishes,dresscode,closing}',
    '{"story":false,"gallery":false,"gift":false,"video":false,"livestream":false}'::jsonb,
    '{}'::jsonb
  )
on conflict (id) do nothing;

-- --- Undangan uji tema tidak dikenal (fallback ke minimal-mono) -----------
insert into public.invitations (id, owner_id, slug, theme_slug, plan, status, activated_at, lang, content)
values (
  '77777777-7777-4777-8777-777777777777',
  '33333333-3333-4333-8333-333333333333',
  'tema-uji',
  'royal-gold',
  'basic',
  'active',
  now(),
  'id',
  '{
    "couple": {
      "groom": {"name":"Bima","full":"Bima Aditya Pratama","father":"Bapak H. Sutrisno","mother":"Ibu Hj. Endang","birthOrder":"Putra kedua","photo":"","instagram":""},
      "bride": {"name":"Laras","full":"Laras Ayu Kinanti","father":"Bapak Ir. Haryanto","mother":"Ibu Sri Rahayu","birthOrder":"Putri pertama","photo":"","instagram":""}
    },
    "events": [{"key":"akad","title":"Akad Nikah","date":"2027-06-12","start":"08:00","end":"10:00","tz":"WIB","venue":"Masjid Al-Ikhlas","address":"Jl. Melati No. 12, Bandung","mapUrl":"","lat":null,"lng":null,"visibleForGroups":[]}]
  }'::jsonb
)
on conflict (id) do nothing;

-- --- Grup tamu (undangan Laras & Bima) ------------------------------------
insert into public.guest_groups (id, invitation_id, name, content_override)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'Keluarga', '{}'::jsonb),
  ('aaaaaaaa-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', 'Teman Kantor', '{}'::jsonb),
  ('aaaaaaaa-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555555', 'VIP', '{"events":[{"key":"akad","title":"Akad Nikah (Khusus VIP)","date":"2027-06-12","start":"08:00","end":"10:00","tz":"WIB","venue":"Masjid Al-Ikhlas","address":"Jl. Melati No. 12, Bandung","mapUrl":"","lat":-6.917464,"lng":107.619123,"visibleForGroups":[]}]}'::jsonb)
on conflict (id) do nothing;

-- --- 10 tamu --------------------------------------------------------------
insert into public.guests (id, invitation_id, group_id, name, salutation, phone, code, pax_limit)
values
  ('bbbbbbbb-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000001', 'Bapak H. Sutrisno & Ibu Hj. Endang', 'Bapak/Ibu', '081211110001', 'sutrisno-x1', 4),
  ('bbbbbbbb-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000001', 'Bapak Ir. Haryanto & Ibu Sri Rahayu', 'Bapak/Ibu', '081211110002', 'haryanto-x2', 4),
  ('bbbbbbbb-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000001', 'Keluarga Bapak Bambang', 'Keluarga', '081211110003', 'bambang-x3', 6),
  ('bbbbbbbb-0000-4000-8000-000000000004', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000001', 'Saudari Nadia Putri', 'Saudari', '081211110004', 'nadia-x4', 2),
  ('bbbbbbbb-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000002', 'Bapak Budi Santoso', 'Bapak', '081211110005', 'budi-x5', 2),
  ('bbbbbbbb-0000-4000-8000-000000000006', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000002', 'Ibu Ratna Dewi', 'Ibu', '081211110006', 'ratna-x6', 2),
  ('bbbbbbbb-0000-4000-8000-000000000007', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000002', 'Saudara Adi Firmansyah', 'Saudara', '081211110007', 'adi-x7', 2),
  ('bbbbbbbb-0000-4000-8000-000000000008', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000003', 'Bapak Dr. Hendra Wijaya', 'Bapak', '081211110008', 'hendra-x8', 2),
  ('bbbbbbbb-0000-4000-8000-000000000009', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000003', 'Ibu Maya Kusuma, S.H.', 'Ibu', '081211110009', 'maya-x9', 2),
  ('bbbbbbbb-0000-4000-8000-00000000000a', '55555555-5555-4555-8555-555555555555', 'aaaaaaaa-0000-4000-8000-000000000003', 'Saudara Rio Pratama', 'Saudara', '081211110010', 'rio-xa', 2),
  -- tamu undangan kedua (dipakai uji RLS lintas tenant)
  ('bbbbbbbb-0000-4000-8000-000000000101', '66666666-6666-4666-8666-666666666666', null, 'Bapak Agus Setiawan', 'Bapak', '081211110101', 'agus-f1', 2),
  ('bbbbbbbb-0000-4000-8000-000000000102', '66666666-6666-4666-8666-666666666666', null, 'Ibu Wati Lestari', 'Ibu', '081211110102', 'wati-f2', 2)
on conflict (id) do nothing;

-- --- Ucapan contoh (satu per undangan) ------------------------------------
insert into public.wishes (id, invitation_id, guest_id, name, message, is_approved)
values
  ('cccccccc-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555',
   'bbbbbbbb-0000-4000-8000-000000000005', 'Bapak Budi Santoso',
   'Selamat menempuh hidup baru, semoga menjadi keluarga sakinah mawaddah warahmah.', true),
  ('cccccccc-0000-4000-8000-000000000002', '66666666-6666-4666-8666-666666666666',
   'bbbbbbbb-0000-4000-8000-000000000101', 'Bapak Agus Setiawan',
   'Selamat menempuh hidup baru, bahagia selalu.', true)
on conflict (id) do nothing;

-- --- Kata terlarang bawaan (bisa diubah admin) ----------------------------
insert into public.blocked_words (word)
values
  ('anjing'), ('bangsat'), ('bajingan'), ('bego'), ('goblok'), ('idiot'),
  ('jancok'), ('kampret'), ('kimak'), ('kontol'), ('memek'), ('ngentot'),
  ('pepek'), ('sialan'), ('tai'), ('tolol')
on conflict (word) do nothing;
