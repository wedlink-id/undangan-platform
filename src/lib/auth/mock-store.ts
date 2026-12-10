import { MOCK_PASSWORD, MOCK_PROFILES, type MockAuthUser } from '@/lib/repositories/mock/data';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import type { UserRole } from '@/types/dto';

/**
 * Penyimpanan user untuk AUTH MOCK (in-memory).
 * Disimpan di globalThis supaya state tetap sama antar lapisan bundle Next dev
 * (server action dan RSC tidak berbagi module registry).
 * Setelah Supabase Auth tersedia, file ini tidak dipakai lagi.
 */

type MockUserStore = Map<string, MockAuthUser>;

const GLOBAL_KEY = '__ud_mock_users__';

function store(): MockUserStore {
  const holder = globalThis as typeof globalThis & { [GLOBAL_KEY]?: MockUserStore };
  if (!holder[GLOBAL_KEY]) holder[GLOBAL_KEY] = new Map<string, MockAuthUser>();
  return holder[GLOBAL_KEY];
}

function seedUsers(): void {
  const users = store();
  if (users.size > 0) return;
  const passwordHash = hashPassword(MOCK_PASSWORD);
  for (const profile of MOCK_PROFILES) {
    users.set(profile.id, {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: profile.role,
      resellerId: profile.resellerId,
      passwordHash,
    });
  }
}

seedUsers();

export function findUserById(id: string): MockAuthUser | null {
  return store().get(id) ?? null;
}

export function findUserByEmail(email: string): MockAuthUser | null {
  const normalized = email.trim().toLowerCase();
  for (const user of store().values()) {
    if (user.email.toLowerCase() === normalized) return user;
  }
  return null;
}

export function verifyCredentials(email: string, password: string): MockAuthUser | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? user : null;
}

export interface CreateUserInput {
  email: string;
  password: string;
  fullName: string;
  role?: Extract<UserRole, 'client' | 'reseller'>;
}

export type CreateUserResult = { ok: true; user: MockAuthUser } | { ok: false; message: string };

export function createMockUser({
  email,
  password,
  fullName,
  role = 'client',
}: CreateUserInput): CreateUserResult {
  if (findUserByEmail(email)) {
    return { ok: false, message: 'Email sudah terdaftar. Silakan masuk.' };
  }
  const user: MockAuthUser = {
    id: crypto.randomUUID(),
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
    role,
    resellerId: null,
    passwordHash: hashPassword(password),
  };
  store().set(user.id, user);
  return { ok: true, user };
}

/**
 * Akun tanpa kata sandi (onboarding 25B, docs/21 §3).
 *
 * Kata sandi tidak pernah diketahui siapa pun: hash-nya dibuat dari nilai acak
 * yang dibuang. Pengguna masuk lewat magic link / sesi cookie, dan bisa membuat
 * kata sandi belakangan lewat tautan di email. Ini membuat "akun tanpa kata
 * sandi" bukan berarti "kata sandi kosong" (yang akan berbahaya).
 */
export function createPasswordlessUser({
  email,
  fullName,
  role = 'client',
}: {
  email: string;
  fullName: string;
  role?: Extract<UserRole, 'client' | 'reseller'>;
}): CreateUserResult {
  if (findUserByEmail(email)) {
    return { ok: false, message: 'Email sudah terdaftar.' };
  }
  const unguessable = crypto.randomUUID() + crypto.randomUUID();
  const user: MockAuthUser = {
    id: crypto.randomUUID(),
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
    role,
    resellerId: null,
    passwordHash: hashPassword(unguessable),
    emailVerified: false,
  };
  store().set(user.id, user);
  return { ok: true, user };
}

/** Tandai email terverifikasi (dipakai saat pengguna membuka magic link). */
export function markEmailVerified(userId: string): boolean {
  const user = store().get(userId);
  if (!user) return false;
  user.emailVerified = true;
  return true;
}

/** Apakah akun sudah memverifikasi emailnya? Akun lama seed dianggap terverifikasi. */
export function isEmailVerified(userId: string): boolean {
  const user = store().get(userId);
  if (!user) return false;
  return user.emailVerified !== false;
}

/**
 * Ganti kata sandi (mock). Mengembalikan false bila user tidak ada.
 * Hanya dipakai alur "atur ulang kata sandi" di mode pengembangan.
 */
export function updateMockPassword(userId: string, password: string): boolean {
  const user = store().get(userId);
  if (!user) return false;
  user.passwordHash = hashPassword(password);
  return true;
}

/** Hanya untuk test: kembalikan store ke kondisi seed. */
export function resetMockUsers(): void {
  store().clear();
  seedUsers();
}
