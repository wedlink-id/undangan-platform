'use client';

import { useState, useTransition } from 'react';
import { updateVendorProfileAction } from '@/features/vendor/actions';
import type { VendorDTO } from '@/types/dto';

/** Profil usaha vendor: logo (URL), Instagram, WhatsApp, warna aksen, kunci desain. */
export function VendorProfileForm({ vendor }: { vendor: VendorDTO }) {
  const [businessName, setBusinessName] = useState(vendor.businessName);
  const [logoUrl, setLogoUrl] = useState(vendor.logoUrl ?? '');
  const [instagram, setInstagram] = useState(vendor.instagram ?? '');
  const [whatsapp, setWhatsapp] = useState(vendor.whatsapp ?? '');
  const [welcomeText, setWelcomeText] = useState(vendor.welcomeText);
  const [accentColor, setAccentColor] = useState(vendor.accentColor ?? '#e11d48');
  const [allowClientDesign, setAllowClientDesign] = useState(vendor.allowClientDesign);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await updateVendorProfileAction({
        businessName,
        logoUrl,
        instagram,
        whatsapp,
        welcomeText,
        accentColor,
        allowClientDesign,
      });
      setStatus({ ok: result.status === 'ok', message: result.message });
    });
  };

  return (
    <div className="rounded-card space-y-3 border border-black/5 bg-white p-4 shadow-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-[0.68rem] font-semibold">
          Nama usaha
          <input
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            data-testid="vendor-name"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          URL logo (JPG/PNG ≤500 KB)
          <input
            value={logoUrl}
            onChange={(event) => setLogoUrl(event.target.value)}
            placeholder="https://…/logo.png"
            data-testid="vendor-logo"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          Instagram
          <input
            value={instagram}
            onChange={(event) => setInstagram(event.target.value)}
            placeholder="@nama-usaha atau URL"
            data-testid="vendor-instagram"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          WhatsApp
          <input
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            placeholder="62812xxxxxxx"
            data-testid="vendor-whatsapp"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
      </div>

      <label className="block text-[0.68rem] font-semibold">
        Sapaan di halaman vendor (maks 280 karakter)
        <textarea
          value={welcomeText}
          onChange={(event) => setWelcomeText(event.target.value)}
          rows={2}
          data-testid="vendor-welcome"
          className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-[0.68rem] font-semibold">
          Warna aksen
          <input
            type="color"
            value={accentColor}
            onChange={(event) => setAccentColor(event.target.value)}
            data-testid="vendor-accent"
            className="h-11 w-12 rounded border border-black/10"
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-[0.68rem] font-semibold">
          <input
            type="checkbox"
            checked={allowClientDesign}
            onChange={(event) => setAllowClientDesign(event.target.checked)}
            data-testid="vendor-allow-design"
          />
          Izinkan klien mengganti desain
        </label>
      </div>

      <p className="text-muted rounded-xl bg-amber-50 px-3 py-2 text-[0.68rem] text-amber-900">
        Slug portofolio <strong>/{vendor.slug}</strong> permanen dan tidak bisa diubah. Nama serta
        logo ini tampil pada penutup undangan klien (“Presented by”).
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          data-testid="vendor-save"
          className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Menyimpan…' : 'Simpan profil'}
        </button>
        {status ? (
          <p
            role="status"
            data-testid="vendor-status"
            className={status.ok ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
          >
            {status.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
