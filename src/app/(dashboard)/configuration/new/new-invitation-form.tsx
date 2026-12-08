'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState, useTransition } from 'react';
import {
  checkSlugAction,
  createInvitationAction,
  type CreateInvitationState,
} from '@/features/invitations/dashboard-actions';
import { validateSlug } from '@/lib/slug/blocklist';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Alert, Card } from '@/components/ui/card';
import type { ThemeRecord } from '@/types/dto';

const INITIAL: CreateInvitationState = { status: 'idle' };

export function NewInvitationForm({
  themes,
  initialThemeSlug,
  ownerId,
}: {
  themes: ThemeRecord[];
  initialThemeSlug?: string;
  /** Diisi bila vendor membuat undangan untuk klien. */
  ownerId?: string;
}) {
  const [state, formAction, pending] = useActionState(createInvitationAction, INITIAL);
  const preselected = themes.some((theme) => theme.slug === initialThemeSlug)
    ? (initialThemeSlug as string)
    : (themes[0]?.slug ?? 'minimal-mono');
  const [themeSlug, setThemeSlug] = useState(preselected);
  const [brideName, setBrideName] = useState('');
  const [groomName, setGroomName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugMessage, setSlugMessage] = useState<string | null>(null);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [checking, startChecking] = useTransition();

  const suggested = slugify(`${brideName}-${groomName}`);

  useEffect(() => {
    if (!slugTouched) setSlug(suggested);
  }, [suggested, slugTouched]);

  useEffect(() => {
    if (!slug) {
      setSlugMessage(null);
      setSlugAvailable(null);
      return;
    }
    const localError = validateSlug(slug);
    if (localError) {
      setSlugMessage(localError);
      setSlugAvailable(false);
      return;
    }
    const timer = window.setTimeout(() => {
      startChecking(async () => {
        const result = await checkSlugAction(slug);
        setSlugMessage(result.message);
        setSlugAvailable(result.available);
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [slug]);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="ownerId" value={ownerId ?? ''} />
      {state.status === 'error' && !state.fieldErrors ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">1. Pilih tema</h2>
        <input type="hidden" name="themeSlug" value={themeSlug} />
        <div className="grid gap-2 sm:grid-cols-3">
          {themes.map((theme) => (
            <button
              key={theme.slug}
              type="button"
              onClick={() => setThemeSlug(theme.slug)}
              aria-pressed={themeSlug === theme.slug}
              data-testid={`theme-option-${theme.slug}`}
              className={
                themeSlug === theme.slug
                  ? 'rounded-2xl border-2 border-[#e11d48] bg-[#e11d48]/5 p-3 text-left'
                  : 'rounded-2xl border border-black/10 bg-white p-3 text-left'
              }
            >
              <span className="block text-sm font-semibold">{theme.name}</span>
              <span className="text-muted mt-1 block text-[0.7rem] leading-snug">
                {theme.description}
              </span>
              <span className="mt-2 flex gap-1">
                {theme.palette.slice(0, 4).map((color) => (
                  <span
                    key={color}
                    className="h-3 w-3 rounded-full border border-black/10"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
            </button>
          ))}
        </div>
        {state.fieldErrors?.themeSlug ? (
          <p className="text-xs text-red-600">{state.fieldErrors.themeSlug}</p>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">2. Nama mempelai</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium">
            <span>Mempelai wanita</span>
            <input
              name="brideName"
              value={brideName}
              onChange={(event) => setBrideName(event.target.value)}
              maxLength={60}
              required
              placeholder="Laras"
              className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
            />
            {state.fieldErrors?.brideName ? (
              <span className="block text-red-600">{state.fieldErrors.brideName}</span>
            ) : null}
          </label>
          <label className="space-y-1 text-xs font-medium">
            <span>Mempelai pria</span>
            <input
              name="groomName"
              value={groomName}
              onChange={(event) => setGroomName(event.target.value)}
              maxLength={60}
              required
              placeholder="Bima"
              className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
            />
            {state.fieldErrors?.groomName ? (
              <span className="block text-red-600">{state.fieldErrors.groomName}</span>
            ) : null}
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium">
          <span>Tanggal acara (opsional)</span>
          <input
            type="date"
            name="date"
            className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2 sm:max-w-[220px]"
          />
        </label>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">3. Alamat undangan</h2>
        <label className="block space-y-1 text-xs font-medium">
          <span>Slug (tanpa spasi)</span>
          <input
            name="slug"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value.toLowerCase());
            }}
            maxLength={60}
            required
            data-testid="slug-input"
            className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
        </label>
        <p className="text-muted text-[0.7rem]">
          Link undangan: <span className="text-ink">/{slug || 'nama-pasangan'}</span>
        </p>
        {checking ? <p className="text-muted text-xs">Memeriksa slug…</p> : null}
        {!checking && slugMessage ? (
          <p
            data-testid="slug-status"
            className={slugAvailable ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
          >
            {slugMessage}
          </p>
        ) : null}
        {state.fieldErrors?.slug ? (
          <p className="text-xs text-red-600">{state.fieldErrors.slug}</p>
        ) : null}
      </Card>

      <input type="hidden" name="lang" value="id" />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={pending || slugAvailable === false}
          data-testid="submit-invitation"
        >
          {pending ? 'Membuat…' : 'Buat undangan'}
        </Button>
        <Link href="/configuration" className="text-muted text-sm underline underline-offset-4">
          Batal
        </Link>
      </div>
    </form>
  );
}
