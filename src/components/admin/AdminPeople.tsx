'use client';

import { useState, useTransition } from 'react';
import {
  deleteInvitationAdminAction,
  duplicateInvitationAdminAction,
  setProfileActiveAction,
  transferInvitationAction,
} from '@/features/admin/actions';
import { getTranslator } from '@/lib/i18n';
import type { InvitationDTO, ProfileDTO } from '@/types/dto';

const t = getTranslator('id');

type Status = { kind: 'ok' | 'error'; message: string } | null;

/** Tabel akun: nonaktifkan / aktifkan (super_admin tidak bisa dinonaktifkan). */
export function AdminProfiles({ profiles }: { profiles: ProfileDTO[] }) {
  const [status, setStatus] = useState<Status>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (profile: ProfileDTO): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await setProfileActiveAction({
        profileId: profile.id,
        isActive: profile.isActive === false,
      });
      setStatus({ kind: result.status === 'ok' ? 'ok' : 'error', message: result.message });
    });
  };

  return (
    <div className="space-y-2">
      {status ? (
        <p
          role="status"
          data-testid="profile-status"
          className={status.kind === 'ok' ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
        >
          {status.message}
        </p>
      ) : null}
      <div className="rounded-card overflow-x-auto border border-black/5 bg-white">
        <table className="w-full min-w-[520px] text-left text-xs" data-testid="profiles-table">
          <thead className="text-muted text-[0.6rem] tracking-[0.12em] uppercase">
            <tr>
              <th className="px-3 py-2">Nama</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Peran</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((profile) => {
              const active = profile.isActive !== false;
              return (
                <tr key={profile.id} className="border-t border-black/5" data-testid="profile-row">
                  <td className="px-3 py-2 font-medium">{profile.fullName}</td>
                  <td className="px-3 py-2">{profile.email}</td>
                  <td className="px-3 py-2">{profile.role}</td>
                  <td className="px-3 py-2">{active ? 'Aktif' : 'Nonaktif'}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={pending || profile.role === 'super_admin'}
                      onClick={() => toggle(profile)}
                      data-testid={`profile-toggle-${profile.email}`}
                      className="rounded-lg border border-black/10 px-2 py-1 text-[0.62rem] font-semibold disabled:opacity-40"
                    >
                      {active ? t('admin.users.deactivate') : t('admin.users.activate')}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Tabel undangan: pindah kepemilikan, duplikat, hapus dengan konfirmasi slug. */
export function AdminInvitations({
  invitations,
  owners,
}: {
  invitations: InvitationDTO[];
  owners: ProfileDTO[];
}) {
  const [status, setStatus] = useState<Status>(null);
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [confirmSlug, setConfirmSlug] = useState('');
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [duplicateSlug, setDuplicateSlug] = useState('');

  const run = (task: () => Promise<{ status: string; message: string }>): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await task();
      setStatus({ kind: result.status === 'ok' ? 'ok' : 'error', message: result.message });
    });
  };

  return (
    <div className="space-y-2">
      {status ? (
        <p
          role="status"
          data-testid="invitation-status"
          className={status.kind === 'ok' ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
        >
          {status.message}
        </p>
      ) : null}
      <div className="rounded-card overflow-x-auto border border-black/5 bg-white">
        <table className="w-full min-w-[720px] text-left text-xs" data-testid="invitations-table">
          <thead className="text-muted text-[0.6rem] tracking-[0.12em] uppercase">
            <tr>
              <th className="px-3 py-2">Slug</th>
              <th className="px-3 py-2">Paket</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Pemilik</th>
              <th className="px-3 py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {invitations.map((invitation) => (
              <tr
                key={invitation.id}
                className="border-t border-black/5 align-top"
                data-testid="invitation-row"
              >
                <td className="px-3 py-2 font-medium">/{invitation.slug}</td>
                <td className="px-3 py-2">{invitation.plan}</td>
                <td className="px-3 py-2">{invitation.status}</td>
                <td className="px-3 py-2">
                  <select
                    aria-label={`Pemilik /${invitation.slug}`}
                    value={invitation.ownerId}
                    disabled={pending}
                    data-testid={`owner-select-${invitation.slug}`}
                    onChange={(event) =>
                      run(() =>
                        transferInvitationAction({
                          invitationId: invitation.id,
                          ownerId: event.target.value,
                        }),
                      )
                    }
                    className="max-w-[180px] rounded-lg border border-black/10 px-2 py-1 text-[0.7rem]"
                  >
                    {owners.map((owner) => (
                      <option key={owner.id} value={owner.id}>
                        {owner.fullName} ({owner.role})
                      </option>
                    ))}
                  </select>
                </td>
                <td className="space-y-1 px-3 py-2">
                  {duplicating === invitation.id ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <input
                        value={duplicateSlug}
                        onChange={(event) => setDuplicateSlug(event.target.value)}
                        placeholder={`${invitation.slug}-salinan`}
                        data-testid={`duplicate-slug-${invitation.slug}`}
                        className="w-36 rounded-lg border border-black/10 px-2 py-1 text-[0.68rem]"
                      />
                      <button
                        type="button"
                        disabled={pending || duplicateSlug.trim().length < 3}
                        onClick={() =>
                          run(() =>
                            duplicateInvitationAdminAction({
                              invitationId: invitation.id,
                              slug: duplicateSlug,
                            }),
                          )
                        }
                        data-testid={`duplicate-confirm-${invitation.slug}`}
                        className="rounded-lg bg-[#e11d48] px-2 py-1 text-[0.62rem] font-semibold text-white disabled:opacity-50"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDuplicating(invitation.id);
                        setDuplicateSlug(`${invitation.slug}-salinan`);
                      }}
                      className="rounded-lg border border-black/10 px-2 py-1 text-[0.62rem] font-semibold"
                    >
                      {t('admin.users.duplicate')}
                    </button>
                  )}

                  {confirming === invitation.id ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <input
                        value={confirmSlug}
                        onChange={(event) => setConfirmSlug(event.target.value)}
                        placeholder={invitation.slug}
                        data-testid={`delete-confirm-slug-${invitation.slug}`}
                        className="w-32 rounded-lg border border-black/10 px-2 py-1 text-[0.68rem]"
                      />
                      <button
                        type="button"
                        disabled={pending || confirmSlug.trim() !== invitation.slug}
                        onClick={() =>
                          run(() =>
                            deleteInvitationAdminAction({
                              invitationId: invitation.id,
                              confirmSlug,
                            }),
                          )
                        }
                        data-testid={`delete-confirm-${invitation.slug}`}
                        className="rounded-lg bg-red-600 px-2 py-1 text-[0.62rem] font-semibold text-white disabled:opacity-50"
                      >
                        {t('admin.users.delete')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(invitation.id);
                        setConfirmSlug('');
                      }}
                      className="rounded-lg border border-red-200 px-2 py-1 text-[0.62rem] font-semibold text-red-600"
                    >
                      {t('admin.users.delete')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
