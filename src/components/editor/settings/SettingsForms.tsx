'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { PortfolioConsentToggle } from '@/components/editor/PortfolioConsentToggle';
import {
  checkSlugAction,
  deleteInvitationAction,
  duplicateInvitationAction,
  updateSettingsAction,
  type DeleteInvitationState,
} from '@/features/invitations/dashboard-actions';
import { Labeled, Select, TextInput } from '@/components/editor/fields';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { validateSlug } from '@/lib/slug/blocklist';
import type { InvitationDTO, PlanFeatures } from '@/types/dto';

const DELETE_INITIAL: DeleteInvitationState = { status: 'idle' };

export function SettingsForms({
  invitation,
  features,
  timezone,
  publicBaseUrl,
}: {
  invitation: InvitationDTO;
  features: PlanFeatures;
  timezone: 'WIB' | 'WITA' | 'WIT';
  publicBaseUrl: string;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(invitation.slug);
  const [slugStatus, setSlugStatus] = useState<{ available: boolean; message: string } | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lang, setLang] = useState(invitation.lang);
  const [indexable, setIndexable] = useState(invitation.isIndexable);
  const [zone, setZone] = useState(timezone);
  const [delState, deleteAction, deleting] = useActionState(deleteInvitationAction, DELETE_INITIAL);
  const [checking, startChecking] = useTransition();

  const slugChanged = slug.trim().toLowerCase() !== invitation.slug;

  useEffect(() => {
    if (!slugChanged) {
      setSlugStatus(null);
      return;
    }
    const invalid = validateSlug(slug.trim().toLowerCase());
    if (invalid) {
      setSlugStatus({ available: false, message: invalid });
      return;
    }
    const timer = window.setTimeout(() => {
      startChecking(async () => {
        const result = await checkSlugAction(slug);
        setSlugStatus({ available: result.available, message: result.message });
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [slug, slugChanged]);

  const submit = (
    payload: {
      slug?: string;
      lang?: 'id' | 'en';
      isIndexable?: boolean;
      timezone?: 'WIB' | 'WITA' | 'WIT';
    },
    successMessage?: string,
  ): void => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await updateSettingsAction({ invitationId: invitation.id, ...payload });
      if (result.status === 'saved') {
        setNotice(successMessage ?? result.message ?? 'Pengaturan disimpan.');
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <div className="space-y-4" data-testid="settings-forms">
      {notice ? (
        <Alert tone="success" className="text-xs">
          {notice}
        </Alert>
      ) : null}
      {error ? (
        <Alert tone="error" className="text-xs">
          {error}
        </Alert>
      ) : null}

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Alamat undangan (slug)</h2>
          <p className="text-muted text-xs">
            Link saat ini: <span className="text-ink">/{invitation.slug}</span>
          </p>
        </div>
        <Labeled
          label="Slug baru"
          htmlFor="settings-slug"
          hint="Huruf kecil, angka, tanda hubung. Link lama akan berhenti berfungsi segera setelah disimpan."
        >
          <div className="flex flex-wrap items-center gap-2">
            <TextInput
              id="settings-slug"
              value={slug}
              maxLength={60}
              data-testid="settings-slug"
              onChange={(event) => setSlug(event.target.value.toLowerCase())}
              className="max-w-xs"
            />
            <Button
              size="sm"
              disabled={!slugChanged || pending || slugStatus?.available === false}
              onClick={() =>
                submit({ slug }, `Slug diperbarui menjadi /${slug.trim().toLowerCase()}.`)
              }
              data-testid="save-slug"
            >
              {pending ? 'Menyimpan…' : 'Simpan slug'}
            </Button>
          </div>
        </Labeled>
        {checking ? <p className="text-muted text-[0.7rem]">Memeriksa ketersediaan…</p> : null}
        {slugStatus ? (
          <p
            data-testid="slug-check"
            className={slugStatus.available ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
          >
            {slugStatus.message}
          </p>
        ) : null}
        <p className="text-muted rounded-xl bg-amber-50 px-3 py-2 text-[0.7rem] text-amber-800">
          ⚠️ Mengganti slug membuat link lama (termasuk link yang sudah dibagikan ke tamu) tidak
          berlaku. Pratinjau publik: {publicBaseUrl}/{slug || invitation.slug}
        </p>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Bahasa undangan</h2>
          <p className="text-muted text-xs">Label section mengikuti bahasa ini.</p>
        </div>
        <Labeled label="Bahasa" htmlFor="settings-lang">
          <Select
            id="settings-lang"
            value={lang}
            data-testid="settings-lang"
            onChange={(event) => setLang(event.target.value as 'id' | 'en')}
            className="max-w-xs"
          >
            <option value="id">Indonesia</option>
            <option value="en" disabled={features.bilingual !== true}>
              English {features.bilingual === true ? '' : '(🔒 Eksklusif+)'}
            </option>
          </Select>
        </Labeled>
        <Button
          size="sm"
          disabled={pending || lang === invitation.lang}
          onClick={() => submit({ lang })}
        >
          Simpan bahasa
        </Button>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Privasi & zona waktu</h2>
          <p className="text-muted text-xs">
            Undangan selalu noindex secara default agar tidak muncul di mesin pencari.
          </p>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={indexable}
            data-testid="settings-indexable"
            onChange={(event) => setIndexable(event.target.checked)}
            className="accent-primary h-4 w-4"
          />
          Izinkan mesin pencari mengindeks undangan ini
        </label>
        {/* Izin portofolio (keputusan docs/ROADMAP §5.4 no. 4): opt-in. */}
        <PortfolioConsentToggle
          invitationId={invitation.id}
          initialConsent={invitation.portfolioConsent === true}
        />
        <Labeled label="Zona waktu acara" htmlFor="settings-timezone">
          <Select
            id="settings-timezone"
            value={zone}
            data-testid="settings-timezone"
            onChange={(event) => setZone(event.target.value as 'WIB' | 'WITA' | 'WIT')}
            className="max-w-xs"
          >
            <option value="WIB">WIB (UTC+7)</option>
            <option value="WITA">WITA (UTC+8)</option>
            <option value="WIT">WIT (UTC+9)</option>
          </Select>
        </Labeled>
        <Button
          size="sm"
          disabled={pending || (indexable === invitation.isIndexable && zone === timezone)}
          onClick={() => submit({ isIndexable: indexable, timezone: zone })}
        >
          Simpan privasi & zona
        </Button>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Duplikat undangan</h2>
          <p className="text-muted text-xs">
            Menyalin konten, desain, dan urutan ke undangan baru (status draf, slug baru).
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          data-testid="duplicate-invitation"
          onClick={() =>
            startTransition(async () => {
              await duplicateInvitationAction(invitation.id);
            })
          }
        >
          Duplikat undangan
        </Button>
      </Card>

      <Card className="space-y-3 border-red-200">
        <div>
          <h2 className="text-sm font-semibold text-red-700">Hapus undangan</h2>
          <p className="text-muted text-xs">
            Tindakan ini permanen. Ketik <strong>{invitation.slug}</strong> untuk konfirmasi.
          </p>
        </div>
        <form action={deleteAction} className="space-y-2" data-testid="delete-form">
          <input type="hidden" name="invitationId" value={invitation.id} />
          <TextInput
            name="confirm"
            aria-label="Konfirmasi nama undangan"
            placeholder={invitation.slug}
            data-testid="delete-confirm"
            className="max-w-xs"
          />
          {delState.status === 'error' ? (
            <p className="text-xs text-red-600" role="alert">
              {delState.message}
            </p>
          ) : null}
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={deleting}
            data-testid="delete-invitation"
            className="border-red-300 text-red-700"
          >
            {deleting ? 'Menghapus…' : 'Hapus undangan'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
