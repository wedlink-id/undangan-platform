'use client';

import Image from 'next/image';
import { useState } from 'react';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

/**
 * Pratinjau hidup tersemat di halaman detail tema (docs/21 §1.7).
 *
 * Iframe baru dimuat setelah pengguna memintanya. Alasannya performa: demo
 * memuat chunk tema penuh, jadi memuatnya otomatis akan menjatuhkan LCP
 * halaman detail. Bingkai memakai rasio tetap supaya tidak ada pergeseran
 * tata letak saat iframe masuk.
 */
export function EmbeddedDemo({
  slug,
  variantId,
  themeName,
  poster,
}: {
  slug: string;
  variantId?: string;
  themeName: string;
  poster: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const src = `/design/coba/${slug}${variantId ? `?varian=${variantId}` : ''}`;

  return (
    <section className="mt-12" data-testid="detail-embed">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl">{t('catalog.tryTitle')}</h2>
          <p className="text-muted mt-1 max-w-xl text-xs">{t('catalog.tryNote')}</p>
        </div>
        {loaded ? (
          <a
            href={src}
            className="text-xs font-semibold underline underline-offset-4"
            data-testid="detail-embed-full"
          >
            {t('catalog.tryFullscreen')}
          </a>
        ) : null}
      </div>

      <div className="mt-3 overflow-hidden rounded-[24px] border border-black/10 bg-[#f5f5f4]">
        {loaded ? (
          <iframe
            src={src}
            title={t('catalog.tryFrameTitle', { name: themeName })}
            loading="lazy"
            className="h-[70vh] max-h-[720px] w-full border-0 bg-white"
            data-testid="detail-embed-frame"
          />
        ) : (
          <div className="relative aspect-[4/3] w-full">
            <Image
              src={poster}
              alt={t('catalog.imageAlt', { name: themeName })}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 640px"
              className="object-cover opacity-90"
            />
            <div className="absolute inset-0 grid place-items-center bg-black/25 p-4 text-center">
              <div>
                <button
                  type="button"
                  onClick={() => setLoaded(true)}
                  data-testid="detail-embed-load"
                  className="min-h-11 rounded-2xl bg-white px-5 text-sm font-semibold text-black shadow-lg"
                >
                  {t('catalog.tryCta')}
                </button>
                <p className="mt-2 text-[0.68rem] font-medium text-white/90">
                  {t('catalog.tryLoadHint')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
