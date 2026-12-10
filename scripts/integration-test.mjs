#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: ringkasan ke terminal adalah intinya. */
/**
 * Uji integrasi terhadap proyek Supabase NYATA (lokal atau cloud).
 *
 *   pnpm test:integration
 *   pnpm test:integration -- --base-url https://abc.supabase.co
 *
 * Kenapa skrip terpisah: unit test (vitest) hanya memverifikasi logika murni dan
 * adapter dengan klien tiruan. Skrip ini memeriksa perilaku yang HANYA terlihat
 * di database/storage sungguhan:
 *
 *   1. Koneksi REST API + tabel `plans` (migrasi + seed.prod.sql sudah jalan).
 *   2. Bucket `public-media` (public) dan `private-media` (privat) ada.
 *   3. Berkas publik bisa diunggah dan URL publiknya bisa diambil.
 *   4. Berkas privat TIDAK bisa dibuka lewat URL publik, tetapi signed URL-nya
 *      bisa (inilah janji "bukti bayar tanpa URL publik permanen").
 *   5. Supabase Auth: admin API membuat user, profil otomatis dibuat, user bisa
 *      masuk dengan kata sandi, lalu akun uji dihapus (tidak ada sisa).
 *
 * Kredensial dibaca dari `process.env` lalu `.env.local`/`.env` (lihat
 * docs/DEPLOY-CHECKLIST.md §3c). Bila Supabase belum dikonfigurasi, skrip
 * berhenti dengan status 0 dan pesan "SKIP" — bukan gagal.
 *
 * Yang dibutuhkan:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY      (untuk membuat/menghapus akun uji + storage)
 *
 * CATATAN: skrip membuat lalu menghapus satu user uji dan dua berkas uji. Aman
 * dijalankan pada proyek pengembangan; jangan menunjukannya ke produksi berisi
 * data pelanggan tanpa sepengetahuan pemilik.
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const RESET = '\u001b[0m';
const GREEN = '\u001b[32m';
const RED = '\u001b[31m';
const YELLOW = '\u001b[33m';
const DIM = '\u001b[2m';

/** PNG 1×1 piksel — cukup untuk menguji unggah tanpa file sungguhan. */
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const result = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function readEnv() {
  return {
    ...loadEnvFile(path.join(process.cwd(), '.env')),
    ...loadEnvFile(path.join(process.cwd(), '.env.local')),
    ...process.env,
  };
}

function arg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

const raw = readEnv();
const url = (arg('--base-url') ?? raw.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
const anonKey = (raw.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
const serviceKey = (raw.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

const results = [];
function pass(name, detail) {
  results.push({ ok: true, name });
  console.log(`${GREEN}✔${RESET} ${name}${detail ? ` ${DIM}${detail}${RESET}` : ''}`);
}
function fail(name, detail) {
  results.push({ ok: false, name });
  console.log(`${RED}✖${RESET} ${name}`);
  if (detail) console.log(`   ${detail}`);
}
function summaryAndExit() {
  const failed = results.filter((r) => !r.ok);
  const skipped = results.filter((r) => r.skipped);
  console.log('');
  if (failed.length > 0) {
    console.error(
      `${RED}✖ ${failed.length} pemeriksaan gagal${RESET} dari ${results.length} ` +
        `(${skipped.length} dilewati).`,
    );
    process.exit(1);
  }
  console.log(
    `${GREEN}✔ Semua ${results.length} pemeriksaan lulus${RESET}` +
      (skipped.length ? ` (${skipped.length} dilewati).` : '.'),
  );
  process.exit(0);
}

async function main() {
  if (!url || !anonKey || !serviceKey) {
    console.log(`${YELLOW}• SKIP: Supabase belum dikonfigurasi.${RESET}`);
    console.log('  Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan');
    console.log('  SUPABASE_SERVICE_ROLE_KEY di .env.local, lalu jalankan ulang:');
    console.log('    pnpm test:integration');
    process.exit(0);
  }

  console.log(`${DIM}Target: ${url}${RESET}\n`);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const stamp = Date.now();
  const testEmail = `integration-check-${stamp}@example.com`;
  const prefix = `integration-check-${stamp}`;
  let createdUserId = null;

  try {
    // --- 1. REST API + data seed ------------------------------------------
    const { data: plans, error: plansError } = await anon
      .from('plans')
      .select('tier, name, price')
      .order('tier');
    if (plansError) {
      fail('Koneksi REST API + tabel plans', plansError.message);
    } else if (!plans || plans.length === 0) {
      fail(
        'Koneksi REST API + tabel plans',
        'Tabel ada tetapi kosong. Jalankan: pnpm db:push lalu pnpm db:seed:prod.',
      );
    } else {
      pass('Koneksi REST API + tabel plans', `(${plans.length} paket)`);
    }

    // --- 2. Bucket storage ------------------------------------------------
    const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
    if (bucketsError) {
      fail('Bucket storage terbaca', bucketsError.message);
    } else {
      const publicBucket = buckets?.find((b) => b.id === 'public-media');
      const privateBucket = buckets?.find((b) => b.id === 'private-media');

      if (!publicBucket) {
        fail('Bucket public-media ada', 'Jalankan migrasi 20260604090000_storage_buckets.sql.');
      } else if (!publicBucket.public) {
        fail(
          'Bucket public-media bertanda public',
          'public=false; media undangan butuh URL publik.',
        );
      } else {
        pass('Bucket public-media ada dan publik');
      }

      if (!privateBucket) {
        fail('Bucket private-media ada', 'Jalankan migrasi 20260604090000_storage_buckets.sql.');
      } else if (privateBucket.public) {
        fail('Bucket private-media privat', 'public=true; bukti bayar TIDAK boleh publik.');
      } else {
        pass('Bucket private-media ada dan privat');
      }
    }

    // --- 3. Unggah berkas publik -----------------------------------------
    const publicKey = `${prefix}/pixel.png`;
    {
      const { error: upError } = await admin.storage
        .from('public-media')
        .upload(publicKey, TINY_PNG, { contentType: 'image/png', upsert: true });
      if (upError) {
        fail('Unggah ke public-media', upError.message);
      } else {
        pass('Unggah ke public-media');
        const { data: pub } = admin.storage.from('public-media').getPublicUrl(publicKey);
        const res = await fetch(pub.publicUrl);
        if (res.ok) {
          pass('URL publik public-media bisa diambil', `HTTP ${res.status}`);
        } else {
          fail('URL publik public-media bisa diambil', `HTTP ${res.status}`);
        }
        await admin.storage.from('public-media').remove([publicKey]);
      }
    }

    // --- 4. Berkas privat: tidak publik, tetapi signed URL bisa -----------
    const privateKey = `${prefix}/bukti.pdf`;
    {
      const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
      const { error: upError } = await admin.storage
        .from('private-media')
        .upload(privateKey, pdf, { contentType: 'application/pdf', upsert: true });
      if (upError) {
        fail('Unggah ke private-media', upError.message);
      } else {
        pass('Unggah ke private-media');

        // URL publik untuk bucket privat HARUS gagal.
        const { data: pub } = admin.storage.from('private-media').getPublicUrl(privateKey);
        const res = await fetch(pub.publicUrl);
        if (res.ok) {
          fail(
            'URL publik private-media DITOLAK',
            `HTTP ${res.status} — bucket privat ternyata bisa dibaca publik!`,
          );
        } else {
          pass('URL publik private-media ditolak', `HTTP ${res.status}`);
        }

        // Signed URL berumur pendek HARUS berhasil.
        const { data: signed, error: signError } = await admin.storage
          .from('private-media')
          .createSignedUrl(privateKey, 60);
        if (signError || !signed?.signedUrl) {
          fail('Signed URL private-media dibuat', signError?.message ?? 'tanpa URL');
        } else {
          const signedRes = await fetch(signed.signedUrl);
          if (signedRes.ok) {
            pass('Signed URL private-media bisa dibuka', 'HTTP ' + signedRes.status);
          } else {
            fail('Signed URL private-media bisa dibuka', `HTTP ${signedRes.status}`);
          }
        }

        await admin.storage.from('private-media').remove([privateKey]);
      }
    }

    // --- 5. Supabase Auth: buat → profil → masuk → hapus ------------------
    const password = randomBytes(18).toString('base64url');
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: testEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: 'Integration Check' },
    });

    if (createError || !created?.user) {
      fail('Admin API membuat user uji', createError?.message ?? 'tanpa user');
    } else {
      createdUserId = created.user.id;
      pass('Admin API membuat user uji', created.user.id);

      // Trigger auth.users → profiles harus membuat baris 'client'.
      const { data: profile, error: profileError } = await admin
        .from('profiles')
        .select('id, role, full_name')
        .eq('id', createdUserId)
        .maybeSingle();

      if (profileError) {
        fail('Profil otomatis dibuat', profileError.message);
      } else if (!profile) {
        fail(
          'Profil otomatis dibuat',
          'Tidak ada baris di profiles — trigger handle_new_user belum terpasang.',
        );
      } else if (profile.role !== 'client') {
        fail('Profil otomatis dibuat', `role = ${profile.role}, harusnya client`);
      } else {
        pass('Profil otomatis dibuat', `(role=${profile.role})`);
      }

      // User harus bisa masuk dengan kata sandinya (anon key, seperti browser).
      const { data: signIn, error: signInError } = await anon.auth.signInWithPassword({
        email: testEmail,
        password,
      });
      if (signInError || !signIn?.user) {
        fail('User bisa masuk dengan kata sandi', signInError?.message ?? 'tanpa sesi');
      } else {
        pass('User bisa masuk dengan kata sandi');
      }

      // RLS: user hanya bisa membaca profilnya sendiri, bukan semua profil.
      if (signIn?.session) {
        const userClient = createClient(url, anonKey, {
          global: { headers: { Authorization: `Bearer ${signIn.session.access_token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: visibleProfiles } = await userClient.from('profiles').select('id');
        const foreign = (visibleProfiles ?? []).filter((p) => p.id !== createdUserId);
        if (foreign.length > 0) {
          fail(
            'RLS: user hanya membaca profilnya sendiri',
            `${foreign.length} profil lain terlihat`,
          );
        } else {
          pass('RLS: user hanya membaca profilnya sendiri');
        }
      }
    }
  } catch (error) {
    fail('Menjalankan pemeriksaan', error instanceof Error ? error.message : String(error));
  } finally {
    // Selalu bersihkan user uji, apa pun hasilnya.
    if (createdUserId) {
      const { error } = await admin.auth.admin.deleteUser(createdUserId);
      if (error) console.error(`${YELLOW}!${RESET} Gagal menghapus user uji: ${error.message}`);
      else console.log(`${DIM}· user uji dihapus${RESET}`);
    }
  }

  summaryAndExit();
}

main().catch((error) => {
  console.error(`${RED}✖ ${error instanceof Error ? error.message : String(error)}${RESET}`);
  process.exit(1);
});
