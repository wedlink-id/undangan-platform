import { readFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';

/**
 * Uji alur NYATA terhadap proyek Supabase staging.
 *
 * Dinonaktifkan secara bawaan supaya CI/`pnpm test:e2e` tidak menyentuh database
 * sungguhan. Jalankan dengan server dev + env:
 *
 *   $env:E2E_STAGING="1"
 *   $env:E2E_BASE_URL="http://localhost:3000"
 *   npx playwright test tests/e2e/staging-real.spec.ts --project=desktop-chromium
 *
 * Akun uji memakai email ber-timestamp; tidak ada reset database. Hasil uji
 * dilaporkan apa adanya — kegagalan berarti bug nyata pada integrasi Supabase.
 *
 * Pengaman produksi (Fase 26D): uji ini MENOLAK berjalan bila berkas env
 * menandai produksi (`DEPLOY_ENV=production` atau nama berkas memuat
 * "production"), atau bila E2E_BASE_URL bukan localhost tanpa
 * `E2E_ALLOW_NONLOCAL=1` (mis. domain staging).
 */

const STAGING = process.env.E2E_STAGING === '1';
const APP_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const ENV_FILE = process.env.E2E_ENV_FILE ?? '.env.local';
const stamp = Date.now().toString(36);
const PASSWORD = `Stg-${randomBytes(9).toString('hex')}!`;

function loadEnv(file: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!existsSync(file)) return result;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index < 0) continue;
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[trimmed.slice(0, index).trim()] = value;
  }
  return result;
}

const env = loadEnv(ENV_FILE);

if (STAGING) {
  const declared = (env.DEPLOY_ENV ?? '').trim().toLowerCase();
  const fileSaysProduction = /(^|[._-])prod(uction)?([._-]|$)/.test(ENV_FILE.toLowerCase());
  if (declared === 'production' || declared === 'prod' || fileSaysProduction) {
    throw new Error(
      `DITOLAK: ${ENV_FILE} menandai target PRODUKSI. staging-real.spec.ts hanya untuk staging ` +
        '(membuat akun & berkas uji). Gunakan .env.staging.local atau .env.local.',
    );
  }
  let host = '';
  try {
    host = new URL(APP_URL).hostname;
  } catch {
    host = '';
  }
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  if (!isLocal && process.env.E2E_ALLOW_NONLOCAL !== '1') {
    throw new Error(
      `DITOLAK: E2E_BASE_URL (${host || 'tidak valid'}) bukan localhost. Bila ini domain staging ` +
        'yang disengaja, set E2E_ALLOW_NONLOCAL=1. Jangan arahkan ke produksi.',
    );
  }
}
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

const admin: SupabaseClient | null =
  STAGING && SUPABASE_URL && SERVICE_KEY
    ? createClient(SUPABASE_URL, SERVICE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

interface TestUser {
  email: string;
  password: string;
  id: string;
  invitationId: string;
  slug: string;
  orderId: string;
}

const registered: TestUser = {
  email: `stg-reg-${stamp}@example.com`,
  password: PASSWORD,
  id: '',
  invitationId: '',
  slug: '',
  orderId: '',
};
const onboarded: TestUser = {
  email: `stg-onboard-${stamp}@example.com`,
  password: PASSWORD,
  id: '',
  invitationId: '',
  slug: '',
  orderId: '',
};
const adminUser = {
  email: `stg-admin-${stamp}@example.com`,
  password: PASSWORD,
};

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wD/6XwAAAAASUVORK5CYII=',
  'base64',
);

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.skip(!STAGING, 'Set E2E_STAGING=1 untuk menguji Supabase staging sungguhan.');
  test.skip(!admin, '.env.local tanpa NEXT_PUBLIC_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY.');

  const registeredUser = await createConfirmedUser(
    registered.email,
    registered.password,
    'Staging Reg',
  );
  const adminCreated = await createConfirmedUser(
    adminUser.email,
    adminUser.password,
    'Staging Admin',
  );

  const profiles = await admin!
    .from('profiles')
    .update({ role: 'super_admin' })
    .eq('id', adminCreated.id)
    .select('id');
  if (profiles.error) throw new Error(`Gagal menjadikan admin: ${profiles.error.message}`);

  const registeredProfile = await admin!
    .from('profiles')
    .select('id')
    .eq('id', registeredUser.id)
    .maybeSingle();
  if (registeredProfile.error || !registeredProfile.data) {
    throw new Error('Profil pengguna terdaftar tidak terbentuk (trigger profiles_autocreate).');
  }
  registered.id = String(registeredProfile.data.id);
});

async function createConfirmedUser(email: string, password: string, fullName: string) {
  const { data, error } = await admin!.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) throw new Error(`Gagal membuat user uji: ${error?.message ?? '?'}`);
  return data.user;
}

async function recoveryLink(email: string, next: string): Promise<string> {
  const { data, error } = await admin!.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo: `${APP_URL}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  const properties = data?.properties;
  if (error || !properties?.hashed_token) {
    throw new Error(`Gagal membuat tautan pemulihan: ${error?.message ?? '?'}`);
  }
  // Sama seperti `createRecoveryLink` aplikasi: token OTP, bukan fragmen implicit.
  return `${APP_URL}/auth/callback?token_hash=${encodeURIComponent(
    properties.hashed_token,
  )}&type=${encodeURIComponent(properties.verification_type ?? 'recovery')}&next=${encodeURIComponent(
    next,
  )}`;
}

async function goto(page: Page, path: string) {
  // `load` bisa menggantung di dev karena aset eksternal; DOM sudah cukup.
  const response = await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  // Dev server mengompilasi route saat pertama dibuka; beri waktu hidrasi React
  // supaya klik tidak jatuh sebelum handler terpasang.
  await page.waitForTimeout(1_500);
  return response;
}

async function login(page: Page, email: string, password: string) {
  await goto(page, '/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
}

async function logout(page: Page) {
  await page.context().clearCookies();
}

/**
 * Nomor tujuan dari tautan WhatsApp. wa.me mengalihkan ke
 * `api.whatsapp.com/send/?phone=...`, jadi kedua bentuk diterima.
 */
function waPhone(rawUrl: string): string | null {
  const match = rawUrl.match(/wa\.me\/(\d+)/) ?? rawUrl.match(/[?&]phone=(\d+)/);
  return match?.[1] ?? null;
}

/** Setiap test Playwright punya konteks baru; akun onboarding tidak punya kata sandi. */
async function loginAsOnboarded(page: Page) {
  const link = await recoveryLink(onboarded.email, '/configuration');
  await goto(page, link);
  await expect(page).toHaveURL(/\/configuration$/, { timeout: 40_000 });
}

test.describe('Alur nyata Supabase staging', () => {
  test.setTimeout(180_000);

  // Rate limit login/signup dihitung per IP. Beri tiap run IP uji sendiri supaya
  // pengujian berulang tidak saling memblokir (bukan bagian dari skenario).
  test.use({
    extraHTTPHeaders: {
      'x-forwarded-for': `10.${(Date.now() % 250) + 1}.${(Date.now() % 250) + 1}.1`,
    },
  });

  test('registrasi mengirim konfirmasi, lalu login setelah email dikonfirmasi', async ({
    page,
  }) => {
    await goto(page, '/register');
    await page.getByLabel('Nama lengkap', { exact: true }).fill('Staging Reg');
    await page.getByLabel('Email', { exact: true }).fill(registered.email);
    await page.getByLabel('Kata sandi', { exact: true }).fill(registered.password);
    await page.getByLabel('Ulangi kata sandi', { exact: true }).fill(registered.password);
    await page.getByRole('button', { name: 'Daftar', exact: true }).click();

    // mailer_autoconfirm=false: pendaftaran belum memberi sesi.
    await expect(page.getByText(/Cek email|cek email/i)).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/register/);

    const confirmed = await admin!.auth.admin.updateUserById(registered.id, {
      email_confirm: true,
    });
    expect(confirmed.error).toBeNull();

    await login(page, registered.email, registered.password);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Undangan saya' })).toBeVisible();
  });

  test('reset kata sandi lewat tautan pemulihan, kata sandi baru berlaku', async ({ page }) => {
    await logout(page);
    const link = await recoveryLink(registered.email, '/reset-password');
    await goto(page, link);
    await expect(page).toHaveURL(/\/reset-password/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /Atur kata sandi/i })).toBeVisible();

    const newPassword = `${PASSWORD}-baru`;
    await page.getByLabel('Kata sandi baru', { exact: true }).fill(newPassword);
    await page.getByLabel('Ulangi kata sandi baru', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: /Simpan kata sandi/i }).click();
    await expect(page.getByText(/berhasil diperbarui/i)).toBeVisible({ timeout: 20_000 });
    registered.password = newPassword;

    await logout(page);
    await login(page, registered.email, newPassword);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });
  });

  test('onboarding tanpa kata sandi membuat undangan dan sesi', async ({ page }) => {
    await logout(page);
    await goto(page, '/design/buat/minimal-mono');
    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill(`Staging Onboard ${stamp}`);
    await form.locator('input[name="email"]').fill(onboarded.email);
    await page.getByTestId('onboarding-submit').click();

    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}/, { timeout: 40_000 });
    onboarded.invitationId = new URL(page.url()).pathname.split('/').pop() ?? '';
    await expect(page.getByText(`Staging Onboard ${stamp}`).first()).toBeVisible();

    const invitation = await admin!
      .from('invitations')
      .select('id, owner_id, slug, theme_slug, status')
      .eq('id', onboarded.invitationId)
      .maybeSingle();
    expect(invitation.error).toBeNull();
    expect(invitation.data?.theme_slug).toBe('minimal-mono');
    onboarded.id = String(invitation.data?.owner_id);
    onboarded.slug = String(invitation.data?.slug);

    // Tema terpilih ikut tersimpan di menu Tampilan.
    await goto(page, `/configuration/${onboarded.invitationId}?menu=appearance`);
    await expect(page.getByTestId('theme-grid')).toContainText('Minimal Mono', {
      timeout: 20_000,
    });
  });

  test('unggah foto mempelai ke bucket publik', async ({ page }) => {
    await loginAsOnboarded(page);
    await goto(page, `/configuration/${onboarded.invitationId}/content`);
    await expect(page.getByTestId('form-couple')).toBeVisible({ timeout: 30_000 });

    const input = page.getByTestId('upload-bride-photo-input');
    await input.setInputFiles({ name: 'mempelai.png', mimeType: 'image/png', buffer: PNG_1PX });

    await expect(page.locator('[data-testid="form-couple"] img').first()).toHaveAttribute(
      'src',
      /public-media/,
      { timeout: 40_000 },
    );
  });

  test('magic link (tautan pemulihan) memberi sesi tanpa kata sandi', async ({ page }) => {
    await logout(page);
    const link = await recoveryLink(onboarded.email, '/configuration');
    await goto(page, link);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });
    await expect(page.getByText(`Staging Onboard ${stamp}`).first()).toBeVisible();
  });

  test('buat order lalu unggah bukti transfer', async ({ page }) => {
    await loginAsOnboarded(page);
    await goto(page, `/configuration/${onboarded.invitationId}/activate`);
    await expect(page.getByTestId('activate-panel')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('create-order').click();
    await expect(page.getByTestId('open-order')).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('proof-file').setInputFiles({
      name: 'bukti.png',
      mimeType: 'image/png',
      buffer: PNG_1PX,
    });
    await page.getByTestId('upload-proof').click();
    await expect(page.getByTestId('open-order')).toContainText('Menunggu verifikasi admin', {
      timeout: 40_000,
    });

    const order = await admin!
      .from('orders')
      .select('id, status, amount, payment_proofs(id, file_url)')
      .eq('invitation_id', onboarded.invitationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    expect(order.error).toBeNull();
    expect(order.data?.status).toBe('pending_review');
    expect(order.data?.payment_proofs?.length).toBeGreaterThan(0);
    onboarded.orderId = String(order.data?.id);
    const fileUrl = String(order.data?.payment_proofs?.[0]?.file_url ?? '');
    expect(fileUrl).toContain(
      `supabase://private-media/proofs/${onboarded.invitationId}/${onboarded.orderId}/`,
    );
  });

  test('admin melihat bukti lewat signed URL berumur pendek', async ({ page }) => {
    await logout(page);
    await login(page, adminUser.email, adminUser.password);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });
    await goto(page, '/admin/pesanan');

    const card = page
      .locator('[data-testid^="order-card-"]')
      .filter({ hasText: `/${onboarded.slug}` })
      .first();
    await expect(card).toBeVisible({ timeout: 30_000 });

    const link = card.locator('a[href*="/storage/v1/object/sign/"]').first();
    await expect(link).toBeVisible();
    const href = await link.getAttribute('href');
    expect(href).toContain('/storage/v1/object/sign/private-media/');
    expect(href).toContain('token=');

    const signed = await page.request.get(href!);
    expect(signed.status()).toBe(200);

    // URL tanpa token tidak boleh bisa dibaca (bukan URL publik permanen).
    const publicUrl = (href ?? '').split('?')[0]!.replace('/object/sign/', '/object/public/');
    const denied = await page.request.get(publicUrl);
    expect(denied.status()).toBeGreaterThanOrEqual(400);

    // Token JWT: masa berlaku <= 5 menit.
    const token = new URL(href!).searchParams.get('token') ?? '';
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'),
    ) as { iat?: number; exp?: number };
    expect(payload.iat).toBeTruthy();
    expect(payload.exp).toBeTruthy();
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBeLessThanOrEqual(300);

    await card.locator('[data-testid^="approve-order-"]').first().click();
    await expect(page.getByText('Order disetujui. Undangan otomatis aktif.')).toBeVisible({
      timeout: 30_000,
    });

    const active = await admin!
      .from('invitations')
      .select('status')
      .eq('id', onboarded.invitationId)
      .maybeSingle();
    expect(active.data?.status).toBe('active');
  });

  test('antrean WhatsApp massal menyimpan status kirim per tamu di database', async ({ page }) => {
    await loginAsOnboarded(page);
    await goto(page, `/configuration/${onboarded.invitationId}/guests`);
    await expect(page.getByTestId('guest-stats')).toContainText('0 tamu', { timeout: 30_000 });

    // Dua tamu dengan nomor 08xx (harus dinormalkan ke 628xx saat membuka wa.me).
    for (const [name, phone] of [
      ['Stg WA Satu', '081211110001'],
      ['Stg WA Dua', '081211110002'],
    ] as const) {
      await page.getByTestId('add-guest').click();
      await page.getByTestId('guest-name-input').fill(name);
      await page.getByTestId('guest-phone-input').fill(phone);
      await page.getByTestId('save-guest').click();
      await expect(page.getByTestId('guest-dialog')).toBeHidden({ timeout: 30_000 });
    }
    await expect(page.getByTestId('guest-stats')).toContainText('2 tamu', { timeout: 30_000 });

    // Nomor tersimpan seperti yang diketik (normalisasi 628xx terjadi saat
    // membuka wa.me — diuji lewat URL popup di bawah).
    const stored = await admin!
      .from('guests')
      .select('name, phone, wa_status')
      .eq('invitation_id', onboarded.invitationId)
      .order('name');
    expect(stored.error).toBeNull();
    // Urutan kolasi "Stg WA Dua" < "Stg WA Satu", jadi bandingkan sebagai himpunan.
    expect([...(stored.data ?? [])].map((row) => row.phone).sort()).toEqual([
      '081211110001',
      '081211110002',
    ]);
    expect(stored.data?.every((row) => row.wa_status === 'belum')).toBe(true);

    // Pilih kedua tamu → antrean menampilkan satu per satu.
    await page.getByLabel('Pilih Stg WA Satu').check();
    await page.getByLabel('Pilih Stg WA Dua').check();
    await page.getByTestId('wa-queue-selected').click();
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 2');

    // Urutan antrean mengikuti urutan daftar tamu (kolasi nama), jadi nomor
    // pertama ditentukan dari nama yang benar-benar tampil.
    const queueName = (await page.getByTestId('wa-queue-name').textContent())?.trim() ?? '';
    expect(['Stg WA Satu', 'Stg WA Dua']).toContain(queueName);
    const firstPhone = queueName === 'Stg WA Satu' ? '6281211110001' : '6281211110002';

    // Kirim pertama: wa.me dibuka dengan nomor 08xx yang dinormalkan ke 62xx.
    const [firstPopup] = await Promise.all([
      page.waitForEvent('popup', { timeout: 30_000 }),
      page.getByTestId('wa-send').click(),
    ]);
    expect(waPhone(firstPopup.url())).toBe(firstPhone);
    await firstPopup.close();
    await expect(page.getByTestId('wa-notice')).toContainText('1 tamu ditandai terkirim', {
      timeout: 40_000,
    });
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 1');

    const [secondPopup] = await Promise.all([
      page.waitForEvent('popup', { timeout: 30_000 }),
      page.getByTestId('wa-send').click(),
    ]);
    expect(waPhone(secondPopup.url())).toMatch(/^628121111000[12]$/);
    expect(waPhone(secondPopup.url())).not.toBe(firstPhone);
    await secondPopup.close();
    await expect(page.getByTestId('wa-queue-done')).toBeVisible({ timeout: 40_000 });

    // Status tersimpan di database (bukan hanya di UI).
    const afterSend = await admin!
      .from('guests')
      .select('name, wa_status, wa_status_at')
      .eq('invitation_id', onboarded.invitationId)
      .order('name');
    expect(afterSend.data?.every((row) => row.wa_status === 'terkirim')).toBe(true);
    expect(afterSend.data?.every((row) => row.wa_status_at)).toBe(true);

    // Tidak ada kiriman ganda: setelah muat ulang, antrean baru tidak bisa dimulai.
    await page.reload();
    await page.getByTestId('guest-tab-whatsapp').click();
    await expect(page.getByTestId('wa-stats')).toContainText('2 terkirim', { timeout: 30_000 });
    await expect(page.getByTestId('wa-start-queue')).toBeDisabled();

    // Opsi "tandai belum terkirim" mengembalikan tamu ke antrean.
    await page.getByTestId('wa-filter-terkirim').click();
    await page.getByTestId('wa-unsend-row').first().click();
    await expect(page.getByTestId('wa-notice')).toContainText('belum terkirim', {
      timeout: 40_000,
    });
    await expect(page.getByTestId('wa-start-queue')).toBeEnabled();
  });

  test('usher memakai PIN acara lalu mencatat kehadiran tamu', async ({ page }) => {
    await loginAsOnboarded(page);
    await goto(page, `/configuration/${onboarded.invitationId}/checkin`);
    await expect(page.getByTestId('usher-pin-card')).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('usher-pin-new').fill('246810');
    await page.getByTestId('usher-pin-save').click();
    await expect(page.getByTestId('usher-pin-card')).toContainText('Aktif', { timeout: 30_000 });

    // Aplikasi usher dipakai tanpa akun platform: hanya PIN acara.
    await logout(page);
    await goto(page, `/usher/${onboarded.slug}`);
    await expect(page.getByTestId('usher-gate')).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('usher-pin-input').fill('111111');
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-gate')).toBeVisible();
    await expect(page.getByText(/PIN salah|tidak cocok/i)).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('usher-pin-input').fill('246810');
    await page.getByTestId('usher-name-input').fill('Rina');
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-panel')).toBeVisible({ timeout: 40_000 });

    await page.getByTestId('usher-search').fill('Stg WA Satu');
    // Tombol per tamu ada di dalam daftar; jangan pakai `[data-testid^="usher-guest-"]`
    // karena itu juga cocok dengan wadah `<ul data-testid="usher-guest-list">`.
    const guestButton = page
      .getByTestId('usher-guest-list')
      .getByRole('button', { name: 'Catat hadir' });
    await expect(guestButton).toHaveCount(1, { timeout: 20_000 });
    await guestButton.click();

    // Kehadiran tersimpan di tabel checkin_events, sekali per tamu.
    await expect
      .poll(
        async () => {
          const { data } = await admin!
            .from('checkin_events')
            .select('guest_id, method, arrival_no, usher_name')
            .eq('invitation_id', onboarded.invitationId);
          return data ?? [];
        },
        { timeout: 40_000 },
      )
      .toHaveLength(1);

    const entry = await admin!
      .from('checkin_events')
      .select('guest_id, method, arrival_no, usher_name')
      .eq('invitation_id', onboarded.invitationId)
      .maybeSingle();
    expect(entry.data?.method).toBe('cari');
    expect(entry.data?.arrival_no).toBe(1);
    expect(entry.data?.usher_name).toBe('Rina');

    // Tombol "Catat hadir" untuk tamu itu hilang (tidak tercatat dua kali).
    await expect(
      page.getByTestId('usher-guest-list').getByRole('button', { name: 'Catat hadir' }),
    ).toHaveCount(0, { timeout: 40_000 });
    await expect(page.getByTestId('usher-recent')).toContainText('Stg WA Satu');
  });

  test('client A tidak bisa membaca undangan, order, atau bukti bayar client B', async ({
    page,
  }) => {
    await logout(page);
    await login(page, registered.email, registered.password);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });

    const response = await goto(page, `/configuration/${onboarded.invitationId}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('activate-panel')).toHaveCount(0);

    // Uji lapis database: RLS dengan JWT milik client A.
    const clientA = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const session = await clientA.auth.signInWithPassword({
      email: registered.email,
      password: registered.password,
    });
    expect(session.error).toBeNull();

    const invitation = await clientA
      .from('invitations')
      .select('id')
      .eq('id', onboarded.invitationId);
    expect(invitation.error).toBeNull();
    expect(invitation.data).toHaveLength(0);

    const order = await clientA.from('orders').select('id').eq('id', onboarded.orderId);
    expect(order.error).toBeNull();
    expect(order.data).toHaveLength(0);

    const proof = await clientA
      .from('payment_proofs')
      .select('id')
      .eq('order_id', onboarded.orderId);
    expect(proof.error).toBeNull();
    expect(proof.data).toHaveLength(0);
  });

  test('logout menghapus sesi dan melindungi dashboard', async ({ page }) => {
    await login(page, registered.email, registered.password);
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 30_000 });
    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });

    await goto(page, '/configuration');
    await expect(page).toHaveURL(/\/login\?next=/, { timeout: 20_000 });
  });
});
