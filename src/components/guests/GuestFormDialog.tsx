'use client';

import { useActionState, useEffect } from 'react';
import { addGuestAction } from '@/features/guests/actions';
import { updateGuestAction as updateGuestFormAction } from '@/features/guests/manage-actions';
import type { GuestActionResult } from '@/features/guests/manage-actions';
import { Labeled, Select, TextInput } from '@/components/editor/fields';
import { Alert } from '@/components/ui/card';
import type { GuestDTO, GuestGroupDTO } from '@/types/dto';

const IDLE: GuestActionResult = { status: 'idle' };

export function GuestFormDialog({
  invitationId,
  groups,
  guest,
  onClose,
  onSaved,
}: {
  invitationId: string;
  groups: GuestGroupDTO[];
  guest?: GuestDTO;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(guest);
  const [addState, addAction, adding] = useActionState(addGuestAction, {
    status: 'idle' as const,
  });
  const [editState, editAction, editing] = useActionState(updateGuestFormAction, IDLE);

  const state = isEdit ? editState : addState;
  const pending = isEdit ? editing : adding;

  useEffect(() => {
    if (state.status === 'success') onSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya dipicu status sukses
  }, [state.status]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit tamu' : 'Tambah tamu'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
      data-testid="guest-dialog"
    >
      <form
        action={isEdit ? editAction : addAction}
        className="bg-surface w-full max-w-md space-y-3 rounded-2xl p-4 shadow-xl"
        noValidate
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{isEdit ? 'Edit tamu' : 'Tambah tamu'}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="text-muted px-2">
            ✕
          </button>
        </div>

        <input type="hidden" name="invitationId" value={invitationId} />
        {guest ? <input type="hidden" name="guestId" value={guest.id} /> : null}

        <Labeled label="Nama tamu (boleh beberapa orang)" htmlFor="guest-name">
          <TextInput
            id="guest-name"
            name="name"
            required
            maxLength={120}
            defaultValue={guest?.name ?? ''}
            data-testid="guest-name-input"
          />
        </Labeled>

        <div className="grid gap-2 sm:grid-cols-2">
          <Labeled label="Sapaan" htmlFor="guest-salutation">
            <TextInput
              id="guest-salutation"
              name="salutation"
              maxLength={40}
              defaultValue={guest?.salutation ?? 'Bapak/Ibu'}
            />
          </Labeled>
          <Labeled label="Jumlah maksimal (pax)" htmlFor="guest-pax">
            <TextInput
              id="guest-pax"
              name="paxLimit"
              type="number"
              min={1}
              max={20}
              defaultValue={guest?.paxLimit ?? 2}
            />
          </Labeled>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Labeled label="Nomor WhatsApp" htmlFor="guest-phone" hint="08xx / 62xx">
            <TextInput
              id="guest-phone"
              name="phone"
              inputMode="tel"
              defaultValue={guest?.phone ?? ''}
              data-testid="guest-phone-input"
            />
          </Labeled>
          <Labeled label="Grup" htmlFor="guest-group">
            <Select id="guest-group" name="groupId" defaultValue={guest?.groupId ?? ''}>
              <option value="">Tanpa grup</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </Select>
          </Labeled>
        </div>

        {state.status === 'error' ? (
          <Alert tone="error" className="text-xs">
            {state.message}
          </Alert>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={pending}
            data-testid="save-guest"
            className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  );
}
