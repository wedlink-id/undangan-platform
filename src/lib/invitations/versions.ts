/**
 * Aturan riwayat versi undangan (Fase 13C) yang dipakai UI dan repository.
 *
 * Batas 20 versi per undangan ditegakkan di database lewat trigger
 * (`20261215110000_invitation_versions_cap.sql`); konstanta ini harus sama
 * dengan `public.invitation_version_limit()`.
 */
export const VERSION_LIMIT = 20;
