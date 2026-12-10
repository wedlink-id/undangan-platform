-- ============================================================================
-- SEED DEVELOPMENT — akun uji dan data demo
-- ----------------------------------------------------------------------------
-- BERISI AKUN DEMO dengan kata sandi yang tertulis di dokumentasi publik:
--   superadmin@undangan.test / Rahasia123!
-- JANGAN pernah menjalankan berkas ini di database produksi.
--
-- Untuk produksi gunakan:
--   1. supabase/seed.prod.sql   (paket, tema, kata terlarang — tanpa akun)
--   2. pnpm admin:create        (super admin pertama, kata sandi interaktif)
--
-- Berkas ini dipanggil otomatis oleh "supabase db reset" (lihat
-- supabase/config.jsonc) dan dijaga oleh blok di bawah.
-- ============================================================================
do $$
declare
  v_host text := coalesce(inet_server_addr()::text, '');
  v_is_local boolean;
  v_override text := coalesce(current_setting('app.seed_allow_remote', true), '');
begin
  -- Koneksi lokal: unix socket (addr null) atau loopback / alamat private
  -- (container Docker Supabase lokal memakai 172.16.0.0/12).
  v_is_local :=
    v_host = ''
    or v_host in ('127.0.0.1', '::1')
    or v_host like '10.%'
    or v_host like '192.168.%'
    or v_host ~ '^172\.(1[6-9]|2[0-9]|3[01])\.';

  if not v_is_local and v_override <> 'ya' then
    raise exception
      'seed.dev.sql MENOLAK berjalan: koneksi bukan database lokal (host %). Berkas ini berisi akun demo dengan kata sandi publik dan tidak boleh dijalankan di produksi. Gunakan supabase/seed.prod.sql lalu "pnpm admin:create".',
      coalesce(nullif(v_host, ''), 'unix-socket')
      using hint = 'Bila memang disengaja pada lingkungan uji terisolasi: SET LOCAL app.seed_allow_remote = ''ya'';';
  end if;
end;
$$;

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
