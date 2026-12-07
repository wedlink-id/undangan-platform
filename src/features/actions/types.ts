/** Kode kesalahan bersama untuk server action publik (diterjemahkan di UI). */
export type ActionErrorCode =
  | 'rate_limited'
  | 'pax_exceeded'
  | 'guest_not_found'
  | 'blocked_word'
  | 'invalid'
  | 'forbidden'
  | 'unknown';

export interface ActionStateBase<T> {
  status: 'idle' | 'success' | 'error';
  code?: T | 'success';
  message?: string;
}
