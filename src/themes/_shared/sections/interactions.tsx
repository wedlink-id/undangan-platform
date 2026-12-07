'use client';

import { useActionState, useState } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import { submitRsvpAction, type RsvpActionState } from '@/features/rsvp/actions';
import { submitWishAction, type WishActionState } from '@/features/wishes/actions';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

const initialRsvp: RsvpActionState = { status: 'idle' };
const initialWish: WishActionState = { status: 'idle' };

const inputClass =
  'min-h-11 w-full rounded-xl border border-current/20 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-current/30';

export function Rsvp({ data, invitation, guest, isPreview }: SectionProps<'rsvp'>) {
  const [state, formAction, isPending] = useActionState(submitRsvpAction, initialRsvp);

  if (!data.enabled) {
    return (
      <Section id="rsvp" className="text-center">
        <SectionTitle eyebrow="Konfirmasi" title="RSVP" />
        <p className="text-sm opacity-75">
          {data.closedMessage || 'Konfirmasi kehadiran telah ditutup.'}
        </p>
      </Section>
    );
  }

  return (
    <Section id="rsvp">
      <SectionTitle eyebrow="Konfirmasi Kehadiran" title="Apakah Anda dapat hadir?" />
      <Reveal>
        {guest && invitation ? (
          <form
            action={formAction}
            className="space-y-4"
            aria-label="Formulir konfirmasi kehadiran"
          >
            <input type="hidden" name="invitationId" value={invitation.id} />
            <input type="hidden" name="code" value={guest.code} />

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Kehadiran</legend>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'hadir', label: 'Hadir' },
                  { value: 'tidak', label: 'Tidak Hadir' },
                  { value: 'ragu', label: 'Masih Ragu' },
                ].map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-current/20 px-2 text-center text-xs font-medium has-checked:border-current has-checked:bg-[color-mix(in_oklab,var(--c-primary)_12%,transparent)]"
                  >
                    <input
                      type="radio"
                      name="status"
                      value={option.value}
                      defaultChecked={option.value === guest.rsvpStatus}
                      className="sr-only"
                      required
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label htmlFor="pax" className="text-sm font-medium">
                Jumlah Tamu (maks {guest.paxLimit})
              </label>
              <input
                id="pax"
                name="pax"
                type="number"
                min={1}
                max={guest.paxLimit}
                defaultValue={guest.rsvpPax ?? 1}
                className={inputClass}
              />
            </div>

            {data.askMeal && data.mealOptions.length > 0 ? (
              <div className="space-y-1.5">
                <label htmlFor="meal" className="text-sm font-medium">
                  Pilihan Menu
                </label>
                <select
                  id="meal"
                  name="meal"
                  className={inputClass}
                  defaultValue={data.mealOptions[0]}
                >
                  {data.mealOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {data.askNote ? (
              <div className="space-y-1.5">
                <label htmlFor="note" className="text-sm font-medium">
                  Catatan (opsional)
                </label>
                <textarea id="note" name="note" rows={3} maxLength={500} className={inputClass} />
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isPreview || isPending}
              data-testid="rsvp-submit"
              className="min-h-11 w-full rounded-full text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
            >
              {isPending ? 'Mengirim…' : 'Kirim Konfirmasi'}
            </button>

            {isPreview ? (
              <p className="text-xs opacity-70">Mode pratinjau: konfirmasi tidak dikirim.</p>
            ) : null}
            {state.status === 'success' ? (
              <p role="status" className="text-sm font-medium">
                {state.message}
              </p>
            ) : null}
            {state.status === 'error' ? (
              <p role="alert" className="text-sm text-red-600">
                {state.message}
              </p>
            ) : null}
          </form>
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-current/25 p-5 text-sm opacity-80">
            Konfirmasi kehadiran tersedia melalui link personal yang kami kirimkan ke Anda.
          </p>
        )}
      </Reveal>
    </Section>
  );
}

export function Wishes({ data, invitation, guest, isPreview }: SectionProps<'wishes'>) {
  const [state, formAction, isPending] = useActionState(submitWishAction, initialWish);

  if (!data.enabled) return null;

  const list = state.wish ? [state.wish] : [];

  return (
    <Section id="wishes">
      <SectionTitle eyebrow="Doa & Ucapan" title={data.intro || 'Sampaikan doa terbaik Anda'} />

      <form action={formAction} className="space-y-3" aria-label="Formulir ucapan dan doa">
        <input type="hidden" name="invitationId" value={invitation?.id ?? ''} />
        {guest ? <input type="hidden" name="guestCode" value={guest.code} /> : null}

        <input
          name="name"
          required
          maxLength={100}
          defaultValue={guest?.name ?? ''}
          placeholder="Nama Anda"
          aria-label="Nama"
          className={inputClass}
        />
        <textarea
          name="message"
          required
          maxLength={data.maxLength}
          rows={3}
          placeholder="Tulis ucapan dan doa…"
          aria-label="Ucapan dan doa"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={isPreview || isPending || !invitation}
          className="min-h-11 w-full rounded-full border border-current/30 text-sm font-semibold disabled:opacity-60"
        >
          {isPending ? 'Mengirim…' : 'Kirim Ucapan & Doa'}
        </button>
        {isPreview ? (
          <p className="text-xs opacity-70">Mode pratinjau: ucapan tidak dikirim.</p>
        ) : null}
        {state.status === 'error' ? (
          <p role="alert" className="text-sm text-red-600">
            {state.message}
          </p>
        ) : null}
        {state.status === 'success' ? (
          <p role="status" className="text-sm font-medium">
            {state.message}
          </p>
        ) : null}
      </form>

      <ul className="mt-6 space-y-3" aria-live="polite">
        {list.length === 0 ? (
          <li className="rounded-[var(--radius)] border border-dashed border-current/20 p-4 text-sm opacity-70">
            Belum ada ucapan. Jadilah yang pertama memberi doa.
          </li>
        ) : null}
        {list.map((wish) => (
          <li key={wish.id} className="rounded-[var(--radius)] border border-current/10 p-4">
            <p className="text-sm font-semibold">{wish.name}</p>
            <p className="mt-1 text-sm leading-relaxed opacity-85">{wish.message}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-current/15 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[0.65rem] tracking-[0.18em] uppercase opacity-60">{label}</p>
        <p className="truncate text-sm font-semibold tracking-wide">{value}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        className="min-h-9 shrink-0 rounded-full border border-current/25 px-3 text-xs font-medium"
        aria-label={`Salin ${label} ${value}`}
      >
        {copied ? 'Tersalin' : 'Salin'}
      </button>
    </div>
  );
}

export function Gift({ data }: SectionProps<'gift'>) {
  const hasBanks = data.banks.some((bank) => bank.number);
  const hasWallets = data.ewallets.some((wallet) => wallet.number);
  if (!hasBanks && !hasWallets && !data.qrisImage && !data.address) return null;

  return (
    <Section id="gift">
      <SectionTitle eyebrow="Amplop Digital" title="Tanda kasih" />
      <Reveal>
        {data.note ? <p className="mb-4 text-sm leading-relaxed opacity-80">{data.note}</p> : null}

        <div className="space-y-2.5">
          {data.banks
            .filter((bank) => bank.number)
            .map((bank) => (
              <CopyRow
                key={`${bank.bank}-${bank.number}`}
                label={`${bank.bank} · ${bank.holder}`}
                value={bank.number}
              />
            ))}
          {data.ewallets
            .filter((wallet) => wallet.number)
            .map((wallet) => (
              <CopyRow
                key={`${wallet.name}-${wallet.number}`}
                label={`${wallet.name} · ${wallet.holder}`}
                value={wallet.number}
              />
            ))}
        </div>

        {data.qrisImage ? (
          <div className="mt-4">
            <Photo
              src={data.qrisImage}
              alt="QRIS"
              aspect="aspect-square"
              className="mx-auto max-w-56"
            />
          </div>
        ) : null}

        {data.address ? (
          <div className="mt-4 space-y-1 rounded-xl border border-current/15 p-3 text-sm">
            <p className="text-[0.65rem] tracking-[0.18em] uppercase opacity-60">Kirim hadiah ke</p>
            <p>{data.addressName}</p>
            <p className="opacity-80">{data.address}</p>
            {data.addressPhone ? <p className="opacity-80">{data.addressPhone}</p> : null}
          </div>
        ) : null}
      </Reveal>
    </Section>
  );
}
