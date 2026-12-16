-- ============================================================================
-- Uji RLS lintas tenant (docs/10 §D)
-- Jalankan setelah migrasi + seed:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql
-- atau: pnpm exec supabase db execute --file supabase/tests/rls.test.sql
--
-- Setiap blok memakai transaksi + `set local role` + JWT claims, jadi tidak ada
-- perubahan permanen. Gagal = exception (psql berhenti karena ON_ERROR_STOP).
--
-- Akun seed:
--   Client A = 33333333-3333-4333-8333-333333333333 (undangan laras-bima)
--   Client B = 44444444-4444-4444-8444-444444444444 (undangan rina-dito)
--   Tamu undangan A: kode 'budi-x5'
-- ============================================================================

-- ---------------------------------------------------------------------------
-- RLS-01: Client A hanya melihat undangannya sendiri
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_total int;
    v_other int;
    v_foreign int;
  begin
    -- Client A memiliki `laras-bima` dan `tema-uji` (2 undangan, paritas mock).
    select count(*) into v_total from public.invitations;
    select count(*) into v_other
      from public.invitations
     where id = '66666666-6666-4666-8666-666666666666';
    -- Pastikan semua yang terlihat memang milik client A (bukan kebetulan jumlah).
    select count(*) into v_foreign
      from public.invitations
     where owner_id <> '33333333-3333-4333-8333-333333333333';

    if v_total <> 2 then
      raise exception 'RLS-01a gagal: client A melihat % undangan (harus 2)', v_total;
    end if;
    if v_foreign <> 0 then
      raise exception 'RLS-01c gagal: client A melihat % undangan milik tenant lain', v_foreign;
    end if;
    if v_other <> 0 then
      raise exception 'RLS-01b gagal: client A bisa melihat undangan client B';
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-02: Client A TIDAK bisa mengubah undangan client B
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_rows int;
  begin
    update public.invitations
       set theme_slug = 'royal-gold'
     where id = '66666666-6666-4666-8666-666666666666';
    get diagnostics v_rows = row_count;

    if v_rows <> 0 then
      raise exception 'RLS-02 gagal: client A mengubah undangan client B (% baris)', v_rows;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-03: Client A TIDAK bisa membaca tamu undangan client B
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_own int;
    v_other int;
  begin
    select count(*) into v_own
      from public.guests
     where invitation_id = '55555555-5555-4555-8555-555555555555';
    select count(*) into v_other
      from public.guests
     where invitation_id = '66666666-6666-4666-8666-666666666666';

    if v_own <> 10 then
      raise exception 'RLS-03a gagal: client A melihat % tamu sendiri (harus 10)', v_own;
    end if;
    if v_other <> 0 then
      raise exception 'RLS-03b gagal: client A melihat % tamu client B', v_other;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-04: Client A TIDAK bisa menambah tamu ke undangan client B
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  begin
    begin
      insert into public.guests (invitation_id, name, code)
      values ('66666666-6666-4666-8666-666666666666', 'Tamu Selundupan', 'selundup-1');
      raise exception 'RLS-04 gagal: insert tamu lintas tenant berhasil';
    exception
      when insufficient_privilege then null; -- ditolak RLS: perilaku yang benar
    end;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-05: Client A TIDAK bisa memoderasi ucapan milik client B
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_visible int;
    v_rows int;
  begin
    select count(*) into v_visible
      from public.wishes
     where invitation_id = '66666666-6666-4666-8666-666666666666';
    if v_visible <> 1 then
      raise exception 'RLS-05a gagal: ucapan approved client B terlihat % (harus 1)', v_visible;
    end if;

    update public.wishes
       set is_approved = false
     where invitation_id = '66666666-6666-4666-8666-666666666666';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'RLS-05b gagal: client A memoderasi ucapan client B (% baris)', v_rows;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-06: Client A bisa memoderasi ucapannya sendiri
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_rows int;
  begin
    update public.wishes
       set is_approved = false
     where id = 'cccccccc-0000-4000-8000-000000000001';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-06 gagal: moderasi ucapan sendiri mengubah % baris (harus 1)', v_rows;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-07: Tamu (anon) tidak bisa membaca tabel guests/invitations/wishes
--         secara langsung — hanya lewat RPC.
-- ---------------------------------------------------------------------------
begin;
  -- Baris belum disetujui untuk membuktikan RLS menyaring moderasi.
  insert into public.wishes (invitation_id, name, message, is_approved)
  values ('55555555-5555-4555-8555-555555555555', 'Uji Moderasi', 'Belum disetujui', false);

  set local role anon;

  do $$
  declare
    v_total int;
    v_unapproved int;
  begin
    begin
      perform 1 from public.guests limit 1;
      raise exception 'RLS-07a gagal: anon bisa membaca tabel guests';
    exception
      when insufficient_privilege then null;
    end;

    begin
      perform 1 from public.invitations limit 1;
      raise exception 'RLS-07b gagal: anon bisa membaca tabel invitations';
    exception
      when insufficient_privilege then null;
    end;

    -- Ucapan publik boleh dibaca (halaman undangan menampilkan daftar ucapan),
    -- tetapi RLS hanya membuka baris yang sudah disetujui.
    select count(*) filter (where not is_approved), count(*)
      into v_unapproved, v_total
      from public.wishes;

    if v_unapproved > 0 then
      raise exception 'RLS-07c gagal: anon bisa membaca ucapan belum disetujui';
    end if;
    if v_total = 0 then
      raise exception 'RLS-07d gagal: anon tidak bisa membaca ucapan yang disetujui';
    end if;

    -- Ucapan publik masuk lewat RPC SECURITY DEFINER `submit_wish` (bukan
    -- insert langsung; anon tidak punya SELECT pada invitations yang dipakai
    -- policy insert langsung). Ini jalur yang dipakai aplikasi sebenarnya.
    perform public.submit_wish(
      '55555555-5555-4555-8555-555555555555',
      null,
      'Tamu Anon',
      'Uji ucapan anon'
    );
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-08: anon TIDAK bisa menyisipkan is_approved = false (bypass moderasi)
-- ---------------------------------------------------------------------------
begin;
  set local role anon;

  do $$
  begin
    begin
      insert into public.wishes (invitation_id, name, message, is_approved)
      values ('55555555-5555-4555-8555-555555555555', 'Tamu Nakal', 'Coba sembunyikan', false);
      raise exception 'RLS-08 gagal: anon bisa menyisipkan ucapan tersembunyi';
    exception
      when insufficient_privilege then null;
    end;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-09: RPC get_guest_by_code hanya mengembalikan tamu yang tepat
-- ---------------------------------------------------------------------------
begin;
  set local role anon;

  do $$
  declare
    v_name text;
    v_wrong int;
  begin
    select name into v_name
      from public.get_guest_by_code('55555555-5555-4555-8555-555555555555', 'budi-x5');
    if v_name is distinct from 'Bapak Budi Santoso' then
      raise exception 'RLS-09a gagal: RPC mengembalikan nama "%"', v_name;
    end if;

    select count(*) into v_wrong
      from public.get_guest_by_code('55555555-5555-4555-8555-555555555555', 'kode-ngawur');
    if v_wrong <> 0 then
      raise exception 'RLS-09b gagal: kode salah tetap mengembalikan % baris', v_wrong;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-10: RPC submit_rsvp menghormati pax_limit & status valid
-- ---------------------------------------------------------------------------
begin;
  set local role anon;

  do $$
  begin
    -- batas pax tamu 'budi-x5' = 2, minta 3 → harus gagal
    begin
      perform public.submit_rsvp('55555555-5555-4555-8555-555555555555', 'budi-x5', 'hadir', 3, null);
      raise exception 'RLS-10a gagal: submit_rsvp melewati pax_limit';
    exception
      when sqlstate '22023' then null;
    end;

    -- status tidak valid → harus gagal
    begin
      perform public.submit_rsvp('55555555-5555-4555-8555-555555555555', 'budi-x5', 'mungkin', 1, null);
      raise exception 'RLS-10b gagal: submit_rsvp menerima status tidak valid';
    exception
      when sqlstate '22023' then null;
    end;

    -- permintaan sah → berhasil
    perform public.submit_rsvp('55555555-5555-4555-8555-555555555555', 'budi-x5', 'hadir', 2, 'Siap hadir');
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-11: public_invitation hanya mengembalikan undangan aktif & slug valid
-- ---------------------------------------------------------------------------
begin;
  set local role anon;

  do $$
  declare
    v_count int;
  begin
    select count(*) into v_count from public.public_invitation('laras-bima');
    if v_count <> 1 then
      raise exception 'RLS-11a gagal: public_invitation(laras-bima) = % baris', v_count;
    end if;

    select count(*) into v_count from public.public_invitation('slug-tidak-ada');
    if v_count <> 0 then
      raise exception 'RLS-11b gagal: slug tidak ada mengembalikan % baris', v_count;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-12: Super admin melihat semua undangan
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';

  do $$
  declare
    v_total int;
  begin
    select count(*) into v_total from public.invitations;
    if v_total < 2 then
      raise exception 'RLS-12 gagal: super admin hanya melihat % undangan', v_total;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-13: Program vendor (Fase 19) — isolasi data vendor A vs vendor B.
-- Fixture dibuat di dalam transaksi (sebagai pemilik) lalu diuji sebagai
-- vendor A (2222…) memakai klaim JWT. Vendor A = reseller seed, vendor B =
-- profil client B yang diberi baris `vendors` (cukup untuk menguji RLS).
-- ---------------------------------------------------------------------------
begin;
  insert into public.vendors (id, business_name, slug)
  values
    ('22222222-2222-4222-8222-222222222222', 'Vendor A', 'vendor-a'),
    ('44444444-4444-4444-8444-444444444444', 'Vendor B', 'vendor-b')
  on conflict (id) do nothing;

  update public.invitations
     set vendor_id = '22222222-2222-4222-8222-222222222222'
   where id = '55555555-5555-4555-8555-555555555555';

  insert into public.vendor_prices (vendor_id, plan, sell_price)
  values
    ('22222222-2222-4222-8222-222222222222', 'premium', 175000),
    ('44444444-4444-4444-8444-444444444444', 'premium', 165000)
  on conflict (vendor_id, plan) do update set sell_price = excluded.sell_price;

  insert into public.vendor_quota_bundles (id, vendor_id, plan, qty, remaining)
  values
    ('dddddddd-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'premium', 2, 2),
    ('dddddddd-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'premium', 3, 3)
  on conflict (id) do nothing;

  insert into public.point_ledger (vendor_id, delta, reason, note)
  values
    ('22222222-2222-4222-8222-222222222222', 5000, 'admin', 'saldo uji A'),
    ('44444444-4444-4444-8444-444444444444', 7000, 'admin', 'saldo uji B');

  insert into public.vendor_activations
    (vendor_id, invitation_id, plan, basis, discount_pct, points_used, award_points)
  values
    ('22222222-2222-4222-8222-222222222222', '55555555-5555-4555-8555-555555555555',
     'premium', 100000, 2, 0, 2000)
  on conflict (invitation_id) do nothing;

  set local role authenticated;
  set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';

  do $$
  declare
    v_count int;
    v_foreign int;
    v_rows int;
  begin
    -- Harga jual/modal: hanya milik vendor A (1 baris), bukan milik vendor B.
    select count(*), count(*) filter (where vendor_id <> '22222222-2222-4222-8222-222222222222')
      into v_count, v_foreign
      from public.vendor_prices;
    if v_count <> 1 or v_foreign <> 0 then
      raise exception 'RLS-13a gagal: vendor A melihat % harga (% asing)', v_count, v_foreign;
    end if;

    -- Kuota: hanya bundel A, bundel B tidak terlihat.
    select count(*) into v_count from public.vendor_quota_bundles;
    select count(*) into v_foreign from public.vendor_quota_bundles
     where id = 'dddddddd-0000-4000-8000-000000000002';
    if v_count <> 1 or v_foreign <> 0 then
      raise exception 'RLS-13b gagal: kuota vendor A = % (asing %)', v_count, v_foreign;
    end if;

    -- Poin: hanya mutasi milik vendor A.
    select count(*) filter (where vendor_id <> '22222222-2222-4222-8222-222222222222')
      into v_foreign from public.point_ledger;
    select count(*) into v_count from public.point_ledger;
    if v_count < 1 or v_foreign <> 0 then
      raise exception 'RLS-13c gagal: ledger vendor A melihat % baris asing', v_foreign;
    end if;

    -- Aktivasi: hanya milik sendiri.
    select count(*) into v_foreign from public.vendor_activations
     where vendor_id <> '22222222-2222-4222-8222-222222222222';
    if v_foreign <> 0 then
      raise exception 'RLS-13d gagal: aktivasi asing terlihat % baris', v_foreign;
    end if;

    -- Vendor tidak boleh mencetak poin positif sendiri.
    begin
      insert into public.point_ledger (vendor_id, delta, reason, note)
      values ('22222222-2222-4222-8222-222222222222', 99999, 'admin', 'cetak sendiri');
      raise exception 'RLS-13e gagal: vendor bisa menambah poin positif sendiri';
    exception
      when insufficient_privilege then null;
    end;

    -- Pemotongan poin melebihi saldo ditolak (saldo tidak boleh negatif).
    begin
      insert into public.point_ledger (vendor_id, delta, reason, note)
      values ('22222222-2222-4222-8222-222222222222', -999999, 'redeem', 'melebihi saldo');
      raise exception 'RLS-13f gagal: saldo poin bisa negatif';
    exception
      when check_violation then null;
    end;

    -- Vendor tidak boleh menerbitkan kuota bundel sendiri.
    begin
      insert into public.vendor_quota_bundles (vendor_id, plan, qty, remaining)
      values ('22222222-2222-4222-8222-222222222222', 'premium', 5, 5);
      raise exception 'RLS-13g gagal: vendor bisa mencetak kuota bundel sendiri';
    exception
      when insufficient_privilege then null;
    end;

    -- Vendor tidak boleh mengubah bundel vendor B.
    update public.vendor_quota_bundles
       set remaining = 0
     where id = 'dddddddd-0000-4000-8000-000000000002';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'RLS-13h gagal: vendor A mengubah kuota vendor B (% baris)', v_rows;
    end if;

    -- Vendor hanya boleh MENGURANGI kuota sendiri (tidak menambah).
    begin
      update public.vendor_quota_bundles
         set remaining = 9
       where id = 'dddddddd-0000-4000-8000-000000000001';
      raise exception 'RLS-13i gagal: vendor bisa menambah sisa kuota';
    exception
      when insufficient_privilege then null;
    end;

    update public.vendor_quota_bundles
       set remaining = 1
     where id = 'dddddddd-0000-4000-8000-000000000001';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-13j gagal: vendor A mengurangi kuota sendiri (% baris)', v_rows;
    end if;

    -- Vendor tidak punya jalur insert aktivasi (harus lewat sistem).
    begin
      insert into public.vendor_activations (vendor_id, invitation_id, plan)
      values ('22222222-2222-4222-8222-222222222222', '66666666-6666-4666-8666-666666666666',
              'basic');
      raise exception 'RLS-13k gagal: vendor bisa mencatat aktivasi langsung';
    exception
      when insufficient_privilege then null;
    end;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-14: Klien TIDAK melihat harga modal (vendor_prices), poin, kuota, aktivasi
-- ---------------------------------------------------------------------------
begin;
  insert into public.vendors (id, business_name, slug)
  values ('22222222-2222-4222-8222-222222222222', 'Vendor A', 'vendor-a')
  on conflict (id) do nothing;
  insert into public.vendor_prices (vendor_id, plan, sell_price)
  values ('22222222-2222-4222-8222-222222222222', 'premium', 175000)
  on conflict (vendor_id, plan) do update set sell_price = excluded.sell_price;
  insert into public.vendor_quota_bundles (id, vendor_id, plan, qty, remaining)
  values ('dddddddd-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
          'premium', 2, 2)
  on conflict (id) do nothing;
  insert into public.point_ledger (vendor_id, delta, reason, note)
  values ('22222222-2222-4222-8222-222222222222', 5000, 'admin', 'saldo uji A');

  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_len int;
  begin
    select count(*) into v_len from public.vendor_prices;
    if v_len <> 0 then
      raise exception 'RLS-14a gagal: klien melihat % harga modal vendor', v_len;
    end if;

    select count(*) into v_len from public.vendor_quota_bundles;
    if v_len <> 0 then
      raise exception 'RLS-14b gagal: klien melihat % kuota bundel vendor', v_len;
    end if;

    select count(*) into v_len from public.point_ledger;
    if v_len <> 0 then
      raise exception 'RLS-14c gagal: klien melihat % mutasi poin vendor', v_len;
    end if;

    select count(*) into v_len from public.vendor_activations;
    if v_len <> 0 then
      raise exception 'RLS-14d gagal: klien melihat % catatan aktivasi vendor', v_len;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-15: Vendor B tidak melihat data vendor A dan tidak bisa menembus undangan A
-- ---------------------------------------------------------------------------
begin;
  insert into public.vendors (id, business_name, slug)
  values
    ('22222222-2222-4222-8222-222222222222', 'Vendor A', 'vendor-a'),
    ('44444444-4444-4444-8444-444444444444', 'Vendor B', 'vendor-b')
  on conflict (id) do nothing;
  update public.invitations
     set vendor_id = '22222222-2222-4222-8222-222222222222'
   where id = '55555555-5555-4555-8555-555555555555';
  insert into public.vendor_prices (vendor_id, plan, sell_price)
  values
    ('22222222-2222-4222-8222-222222222222', 'premium', 175000),
    ('44444444-4444-4444-8444-444444444444', 'premium', 165000)
  on conflict (vendor_id, plan) do update set sell_price = excluded.sell_price;
  insert into public.vendor_quota_bundles (id, vendor_id, plan, qty, remaining)
  values ('dddddddd-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
          'premium', 2, 2)
  on conflict (id) do nothing;
  insert into public.point_ledger (vendor_id, delta, reason, note)
  values ('22222222-2222-4222-8222-222222222222', 5000, 'admin', 'saldo uji A');

  set local role authenticated;
  set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}';

  do $$
  declare
    v_count int;
  begin
    select count(*) into v_count from public.vendor_prices
     where vendor_id = '22222222-2222-4222-8222-222222222222';
    if v_count <> 0 then
      raise exception 'RLS-15a gagal: vendor B melihat harga modal vendor A';
    end if;

    select count(*) into v_count from public.vendor_quota_bundles;
    if v_count <> 0 then
      raise exception 'RLS-15b gagal: vendor B melihat % kuota vendor A', v_count;
    end if;

    select count(*) into v_count from public.point_ledger;
    if v_count <> 0 then
      raise exception 'RLS-15c gagal: vendor B melihat % mutasi poin vendor A', v_count;
    end if;

    select count(*) into v_count from public.invitations
     where vendor_id = '22222222-2222-4222-8222-222222222222';
    if v_count <> 0 then
      raise exception 'RLS-15d gagal: vendor B melihat % undangan vendor A', v_count;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-16: Hardening — klien tidak bisa menaikkan peran / status aktif profilnya
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_rows int;
  begin
    begin
      update public.profiles set role = 'super_admin'
       where id = '33333333-3333-4333-8333-333333333333';
      raise exception 'RLS-16a gagal: klien bisa menaikkan perannya menjadi super_admin';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.profiles set reseller_id = '22222222-2222-4222-8222-222222222222'
       where id = '33333333-3333-4333-8333-333333333333';
      raise exception 'RLS-16b gagal: klien bisa memindahkan afiliasi vendor sendiri';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.profiles set is_active = false
       where id = '33333333-3333-4333-8333-333333333333';
      raise exception 'RLS-16c gagal: klien bisa menonaktifkan akun sendiri';
    exception
      when insufficient_privilege then null;
    end;

    -- Kolom biasa tetap boleh diubah pemiliknya.
    update public.profiles set full_name = 'Laras Ayu Kinanti'
     where id = '33333333-3333-4333-8333-333333333333';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-16d gagal: klien tidak bisa mengubah nama sendiri (% baris)', v_rows;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-17: Klien tidak bisa mengaktifkan / upgrade undangannya lewat UPDATE langsung
-- ---------------------------------------------------------------------------
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $$
  declare
    v_rows int;
  begin
    begin
      update public.invitations set plan = 'luxury'
       where id = '55555555-5555-4555-8555-555555555555';
      raise exception 'RLS-17a gagal: klien bisa menaikkan paket undangannya sendiri';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.invitations set status = 'active', activated_at = now()
       where id = '77777777-7777-4777-8777-777777777777';
      raise exception 'RLS-17b gagal: klien bisa mengaktifkan undangannya sendiri';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.invitations set custom_domain = 'palsu.test', domain_status = 'active'
       where id = '55555555-5555-4555-8555-555555555555';
      raise exception 'RLS-17c gagal: klien bisa memasang domain kustom tanpa server';
    exception
      when insufficient_privilege then null;
    end;

    begin
      insert into public.invitations (owner_id, slug, theme_slug, plan, status)
      values ('33333333-3333-4333-8333-333333333333', 'undangan-aktif-palsu',
              'minimal-mono', 'luxury', 'active');
      raise exception 'RLS-17d gagal: klien bisa membuat undangan langsung aktif';
    exception
      when insufficient_privilege then null;
    end;

    -- Perubahan sah (tema) tetap boleh.
    update public.invitations set theme_slug = 'royal-gold'
     where id = '55555555-5555-4555-8555-555555555555';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-17e gagal: klien tidak bisa mengganti tema undangannya (% baris)', v_rows;
    end if;
  end;
  $$;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-18: Order — pemilik tidak bisa membuat order lunas atau mengubah nominal
-- ---------------------------------------------------------------------------
begin;
  -- Order sah disiapkan server (service role); klien tidak bisa INSERT sendiri.
  insert into public.orders (id, invitation_id, user_id, plan, amount, status)
  values ('77777777-7777-4777-8777-777777777777',
          '55555555-5555-4555-8555-555555555555',
          '33333333-3333-4333-8333-333333333333', 'premium', 115500, 'pending');

  set local role authenticated;
  set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

  do $
  declare
    v_rows int;
  begin
    begin
      insert into public.orders (invitation_id, user_id, plan, amount, status)
      values ('55555555-5555-4555-8555-555555555555',
              '33333333-3333-4333-8333-333333333333', 'luxury', 0, 'approved');
      raise exception 'RLS-18a gagal: klien bisa membuat order berstatus approved';
    exception
      when insufficient_privilege then null;
    end;

    begin
      insert into public.orders (invitation_id, user_id, plan, amount, status)
      values ('55555555-5555-4555-8555-555555555555',
              '33333333-3333-4333-8333-333333333333', 'premium', 115500, 'pending');
      raise exception 'RLS-18a2 gagal: klien bisa menyisipkan order pending langsung';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.orders set amount = 0
       where id = '77777777-7777-4777-8777-777777777777';
      raise exception 'RLS-18b gagal: klien bisa mengubah nominal order';
    exception
      when insufficient_privilege then null;
    end;

    -- Unggah bukti (pending → pending_review) tetap boleh.
    update public.orders set status = 'pending_review'
     where id = '77777777-7777-4777-8777-777777777777';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-18c gagal: pemilik tidak bisa menandai bukti terunggah (% baris)', v_rows;
    end if;
  end;
  $;
rollback;

-- ---------------------------------------------------------------------------
-- RLS-19: Vendor tidak bisa menaikkan level/poin/undangan aktifnya sendiri
-- ---------------------------------------------------------------------------
begin;
  insert into public.vendors (id, business_name, slug, level, active_invitations, reward_points)
  values ('22222222-2222-4222-8222-222222222222', 'Vendor A', 'vendor-a', 'bronze', 0, 0)
  on conflict (id) do nothing;

  set local role authenticated;
  set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';

  do $$
  declare
    v_rows int;
  begin
    begin
      update public.vendors set active_invitations = 100, level = 'platinum'
       where id = '22222222-2222-4222-8222-222222222222';
      raise exception 'RLS-19a gagal: vendor bisa menaikkan level/undangan aktif sendiri';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.vendors set reward_points = 999999
       where id = '22222222-2222-4222-8222-222222222222';
      raise exception 'RLS-19b gagal: vendor bisa mencetak saldo poin sendiri';
    exception
      when insufficient_privilege then null;
    end;

    begin
      update public.vendors set slug = 'slug-baru'
       where id = '22222222-2222-4222-8222-222222222222';
      raise exception 'RLS-19c gagal: vendor bisa mengganti slug permanen';
    exception
      when insufficient_privilege then null;
    end;

    update public.vendors set business_name = 'Vendor A Baru'
     where id = '22222222-2222-4222-8222-222222222222';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'RLS-19d gagal: vendor tidak bisa mengubah nama usahanya (% baris)', v_rows;
    end if;
  end;
  $$;
rollback;

select 'RLS tests selesai: semua asersi lolos' as result;
