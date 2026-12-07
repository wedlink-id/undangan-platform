'use client';

import { useActionState, useEffect, useState } from 'react';
import { createInvitationAction } from '@/features/invitations/dashboard-actions';
import { checkSlugAction } from '@/features/invitations/dashboard-actions';
import { Labeled, TextInput } from '@/components/editor/fields';
import { Alert } from '@/components/ui/card';
import { slugify } from '@/lib/utils';
import { validateSlug } from '@/lib/slug/blocklist';

const INITIAL = { status: 'idle' as const };

export function UseThemeButton({
  themeSlug,
  themeName,
  isLoggedIn,
  loginHref,
}: {
  themeSlug: string;
  themeName: string;
  isLoggedIn: boolean;
  loginHref: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createInvitationAction, INITIAL);
  const [bride, setBride] = useState('');
  const [groom, setGroom] = useState('');
  const [slug, setSlug] = useState('');
  const [touched, setTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState<string | null>(null);
  const [slugOk, setSlugOk] = useState(false);

  useEffect(() => {
    if (!touched) setSlug(slugify(`${bride}-${groom}`));
  }, [bride, groom, touched]);

  useEffect(() => {
    if (!slug) {
      setSlugStatus(null);
      return;
    }
    const invalid = validateSlug(slug);
    if (invalid) {
      setSlugOk(false);
      setSlugStatus(invalid);
      return;
    }
    const timer = window.setTimeout(async () => {
      const result = await checkSlugAction(slug);
      setSlugOk(result.available);
      setSlugStatus(result.message);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [slug]);

  return (
    <>
      {isLoggedIn ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="use-theme"
          className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#e11d48] shadow-sm"
        >
          Gunakan desain ini
        </button>
      ) : (
        <a
          href={loginHref}
          data-testid="use-theme"
          className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#e11d48] shadow-sm"
        >
          Masuk &amp; gunakan desain ini
        </a>
      )}

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Gunakan desain ${themeName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
        >
          <form action={action} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Gunakan {themeName}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="px-2"
              >
                ✕
              </button>
            </div>
            <input type="hidden" name="themeSlug" value={themeSlug} />
            <input type="hidden" name="lang" value="id" />

            <Labeled label="Mempelai wanita" htmlFor="catalog-bride">
              <TextInput
                id="catalog-bride"
                name="brideName"
                required
                value={bride}
                onChange={(event) => setBride(event.target.value)}
              />
            </Labeled>
            <Labeled label="Mempelai pria" htmlFor="catalog-groom">
              <TextInput
                id="catalog-groom"
                name="groomName"
                required
                value={groom}
                onChange={(event) => setGroom(event.target.value)}
              />
            </Labeled>
            <Labeled label="Alamat undangan (slug)" htmlFor="catalog-slug">
              <TextInput
                id="catalog-slug"
                name="slug"
                required
                value={slug}
                onChange={(event) => {
                  setTouched(true);
                  setSlug(event.target.value.toLowerCase());
                }}
              />
            </Labeled>
            {slugStatus ? (
              <p
                data-testid="catalog-slug-status"
                className={slugOk ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
              >
                {slugStatus}
              </p>
            ) : null}
            {state.status === 'error' ? (
              <Alert tone="error" className="text-xs">
                {state.message}
              </Alert>
            ) : null}

            <button
              type="submit"
              disabled={pending || !slugOk}
              className="w-full rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {pending ? 'Membuat…' : 'Buat undangan ini'}
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
