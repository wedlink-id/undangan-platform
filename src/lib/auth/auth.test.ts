import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  createMockUser,
  findUserByEmail,
  resetMockUsers,
  verifyCredentials,
} from '@/lib/auth/mock-store';
import { createSessionToken, verifySessionToken } from '@/lib/auth/token';
import { MOCK_PASSWORD } from '@/lib/repositories/mock/data';

describe('hash & verifikasi kata sandi (mock)', () => {
  it('hash konsisten dan verifikasi benar/salah', () => {
    const hash = hashPassword('Rahasia123!');
    expect(hash).toHaveLength(64);
    expect(verifyPassword('Rahasia123!', hash)).toBe(true);
    expect(verifyPassword('salah', hash)).toBe(false);
  });
});

describe('mock auth store', () => {
  beforeEach(() => {
    resetMockUsers();
  });

  it('menerima kredensial seed yang benar', () => {
    const user = verifyCredentials('client@undangan.test', MOCK_PASSWORD);
    expect(user?.role).toBe('client');
  });

  it('menolak kata sandi salah dan email tidak dikenal', () => {
    expect(verifyCredentials('client@undangan.test', 'salah-sekali')).toBeNull();
    expect(verifyCredentials('tidak-ada@undangan.test', MOCK_PASSWORD)).toBeNull();
  });

  it('mendaftarkan user baru sebagai client dan menolak email duplikat', () => {
    const created = createMockUser({
      email: 'baru@undangan.test',
      password: 'Rahasia123!',
      fullName: 'Tamu Baru',
    });
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.user.role).toBe('client');
      expect(findUserByEmail('baru@undangan.test')?.fullName).toBe('Tamu Baru');
    }

    const duplicate = createMockUser({
      email: 'baru@undangan.test',
      password: 'Rahasia123!',
      fullName: 'Duplikat',
    });
    expect(duplicate.ok).toBe(false);
  });

  it('email dinormalisasi (huruf besar & spasi)', () => {
    expect(verifyCredentials('  CLIENT@undangan.test ', MOCK_PASSWORD)?.id).toBeTruthy();
  });
});

describe('token sesi', () => {
  it('token valid mengembalikan userId', () => {
    const token = createSessionToken('user-123');
    expect(verifySessionToken(token)).toBe('user-123');
  });

  it('menolak token tanpa tanda tangan atau yang diubah', () => {
    expect(verifySessionToken(undefined)).toBeNull();
    expect(verifySessionToken('user-123')).toBeNull();
    expect(verifySessionToken('user-123.deadbeef')).toBeNull();
    expect(
      verifySessionToken(createSessionToken('user-123').replace('user-123', 'user-456')),
    ).toBeNull();
  });
});
