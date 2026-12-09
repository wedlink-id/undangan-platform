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

select 'RLS tests selesai: semua asersi lolos' as result;
