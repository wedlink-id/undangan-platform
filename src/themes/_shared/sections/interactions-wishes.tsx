'use client';

import { useActionState, useCallback, useEffect, useState } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import {
  loadWishesAction,
  submitWishAction,
  type WishActionState,
} from '@/features/wishes/actions';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import type { WishDTO } from '@/types/dto';
import { Section, SectionTitle } from '@/themes/_shared/ui';
import { ErrorText } from '@/themes/_shared/sections/ErrorText';

const initialWish: WishActionState = { status: 'idle' };

const inputClass =
  'min-h-11 w-full rounded-xl border border-current/20 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-current/30';

export function Wishes({ data, invitation, guest, isPreview }: SectionProps<'wishes'>) {
  const { t } = useLanguage();
  const [state, formAction, isPending] = useActionState(submitWishAction, initialWish);
  const [items, setItems] = useState<WishDTO[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const loadPage = useCallback(
    async (nextCursor: string | null) => {
      if (!invitation) return;
      setLoadingMore(true);
      const page = await loadWishesAction({
        invitationId: invitation.id,
        cursor: nextCursor,
        limit: 8,
      });
      setItems((current) => {
        const ids = new Set(current.map((wish) => wish.id));
        return [...current, ...page.items.filter((wish) => !ids.has(wish.id))];
      });
      setCursor(page.nextCursor);
      setLoadingMore(false);
      setLoadedOnce(true);
    },
    [invitation],
  );

  useEffect(() => {
    void loadPage(null);
  }, [loadPage]);

  useEffect(() => {
    if (!state.wish) return;
    setItems((current) =>
      current.some((wish) => wish.id === state.wish?.id)
        ? current
        : [state.wish as WishDTO, ...current],
    );
  }, [state.wish]);

  if (!data.enabled) return null;

  return (
    <Section id="wishes">
      <SectionTitle eyebrow={t('wishes.eyebrow')} title={data.intro || t('wishes.titleFallback')} />

      <form action={formAction} className="space-y-3" aria-label={t('wishes.eyebrow')}>
        <input type="hidden" name="invitationId" value={invitation?.id ?? ''} />
        {guest ? <input type="hidden" name="guestCode" value={guest.code} /> : null}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="wish-company">Company</label>
          <input id="wish-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <input
          name="name"
          required
          maxLength={100}
          defaultValue={guest?.name ?? ''}
          placeholder={t('wishes.nameLabel')}
          aria-label={t('wishes.nameLabel')}
          className={inputClass}
        />
        <textarea
          name="message"
          required
          maxLength={data.maxLength}
          rows={3}
          placeholder={t('wishes.messagePlaceholder')}
          aria-label={t('wishes.messageLabel')}
          aria-describedby="wish-hint"
          className={inputClass}
        />
        <p id="wish-hint" className="text-[0.7rem] opacity-70">
          {t('wishes.maxHint', { max: data.maxLength })}
        </p>
        <button
          type="submit"
          disabled={isPreview || isPending || !invitation}
          data-testid="wish-submit"
          className="min-h-11 w-full rounded-full border border-current/30 text-sm font-semibold disabled:opacity-60"
        >
          {isPending ? t('wishes.sending') : t('wishes.submit')}
        </button>
        {isPreview ? <p className="text-xs opacity-70">{t('common.previewNoteWish')}</p> : null}
        {state.status === 'success' ? (
          <p role="status" data-testid="wish-success" className="text-sm font-medium">
            {t('wishes.success')}
          </p>
        ) : null}
        {state.status === 'error' ? (
          <ErrorText state={state} scope="wish" testId="wish-error" />
        ) : null}
      </form>

      <ul className="mt-6 space-y-3" data-testid="wish-list" aria-live="polite">
        {items.length === 0 && loadedOnce ? (
          <li
            data-testid="wish-empty"
            className="rounded-[var(--radius)] border border-dashed border-current/20 p-4 text-sm opacity-70"
          >
            {t('wishes.empty')}
          </li>
        ) : null}
        {items.map((wish) => (
          <li
            key={wish.id}
            data-testid="wish-item"
            className="rounded-[var(--radius)] border border-current/10 p-4"
          >
            <p className="text-sm font-semibold">{wish.name}</p>
            <p className="mt-1 text-sm leading-relaxed break-words opacity-85">{wish.message}</p>
          </li>
        ))}
      </ul>

      {cursor ? (
        <button
          type="button"
          onClick={() => void loadPage(cursor)}
          disabled={loadingMore}
          data-testid="wish-load-more"
          className="mt-4 min-h-10 w-full rounded-full border border-current/25 text-xs font-semibold disabled:opacity-60"
        >
          {loadingMore ? t('common.loading') : t('wishes.loadMore')}
        </button>
      ) : null}
    </Section>
  );
}

export function Gift({ data }: SectionProps<'gift'>) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  const hasBanks = data.banks.some((bank) => bank.number);
  const hasWallets = data.ewallets.some((wallet) => wallet.number);
  if (!hasBanks && !hasWallets && !data.qrisImage && !data.address) return null;

  return (
    <Section id="gift">
      <SectionTitle eyebrow={t('gift.eyebrow')} title={t('gift.title')} />
      {data.note ? <p className="mb-4 text-sm leading-relaxed opacity-80">{data.note}</p> : null}

      <div className="space-y-2.5">
        {data.banks
          .filter((bank) => bank.number)
          .map((bank) => (
            <div
              key={`${bank.bank}-${bank.number}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-current/15 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-[0.65rem] tracking-[0.18em] uppercase opacity-60">
                  {bank.bank} · {bank.holder}
                </p>
                <p className="truncate text-sm font-semibold tracking-wide">{bank.number}</p>
              </div>
              <button
                type="button"
                onClick={() => void copy(bank.number)}
                aria-label={`${t('gift.copy')} ${bank.number}`}
                className="min-h-11 shrink-0 rounded-full border border-current/25 px-3 text-xs font-medium"
              >
                {copied === bank.number ? t('gift.copied') : t('gift.copy')}
              </button>
            </div>
          ))}
        {data.ewallets
          .filter((wallet) => wallet.number)
          .map((wallet) => (
            <div
              key={`${wallet.name}-${wallet.number}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-current/15 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-[0.65rem] tracking-[0.18em] uppercase opacity-60">
                  {wallet.name} · {wallet.holder}
                </p>
                <p className="truncate text-sm font-semibold tracking-wide">{wallet.number}</p>
              </div>
              <button
                type="button"
                onClick={() => void copy(wallet.number)}
                aria-label={`${t('gift.copy')} ${wallet.number}`}
                className="min-h-11 shrink-0 rounded-full border border-current/25 px-3 text-xs font-medium"
              >
                {copied === wallet.number ? t('gift.copied') : t('gift.copy')}
              </button>
            </div>
          ))}
      </div>

      {data.qrisImage ? (
        <div className="mt-4">
          <p className="mb-1 text-[0.65rem] tracking-[0.18em] uppercase opacity-60">
            {t('gift.qris')}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- aset foto tamu */}
          <img
            src={data.qrisImage}
            alt={t('gift.qris')}
            loading="lazy"
            className="mx-auto max-w-56 rounded-xl"
          />
        </div>
      ) : null}

      {data.address ? (
        <div className="mt-4 space-y-1 rounded-xl border border-current/15 p-3 text-sm">
          <p className="text-[0.65rem] tracking-[0.18em] uppercase opacity-60">
            {t('gift.sendTo')}
          </p>
          <p>{data.addressName}</p>
          <p className="opacity-80">{data.address}</p>
          {data.addressPhone ? <p className="opacity-80">{data.addressPhone}</p> : null}
        </div>
      ) : null}
    </Section>
  );
}
