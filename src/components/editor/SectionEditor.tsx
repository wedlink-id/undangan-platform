'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DraftStatusBar } from '@/components/editor/DraftStatusBar';
import { MobilePreview } from '@/components/preview/MobilePreview';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { CoverForm, CoupleForm, type SectionFormProps } from '@/components/editor/forms/people';
import { CountdownForm, EventsForm } from '@/components/editor/forms/events';
import {
  ClosingForm,
  DresscodeForm,
  QuoteForm,
  StoryForm,
} from '@/components/editor/forms/content';
import { GalleryForm, GiftForm, LivestreamForm, VideoForm } from '@/components/editor/forms/media';
import { cn } from '@/lib/utils';
import { FEATURE_LABEL, SECTION_FEATURE, isSectionLocked } from '@/lib/plans/gating';
import type { PlanFeatures } from '@/types/dto';
import type { SectionKey } from '@/types/section-data';

type FormKey =
  | 'couple'
  | 'events'
  | 'quote'
  | 'story'
  | 'gallery'
  | 'video'
  | 'livestream'
  | 'gift'
  | 'dresscode'
  | 'closing'
  | 'cover'
  | 'countdown';

const TABS: Array<{ key: FormKey; label: string; section?: SectionKey }> = [
  { key: 'couple', label: 'Mempelai' },
  { key: 'events', label: 'Acara' },
  { key: 'countdown', label: 'Hitung mundur' },
  { key: 'quote', label: 'Kutipan / Ayat' },
  { key: 'story', label: 'Love Story', section: 'story' },
  { key: 'gallery', label: 'Galeri' },
  { key: 'video', label: 'Video', section: 'video' },
  { key: 'livestream', label: 'Live Streaming', section: 'livestream' },
  { key: 'gift', label: 'Amplop Digital', section: 'gift' },
  { key: 'dresscode', label: 'Dress Code' },
  { key: 'closing', label: 'Penutup' },
  { key: 'cover', label: 'Cover & Hero' },
];

export function SectionEditor({
  invitationId,
  features,
  galleryLimit,
}: {
  invitationId: string;
  features: PlanFeatures;
  galleryLimit: number;
}) {
  const [active, setActive] = useState<FormKey>('couple');
  const isDesktop = useMediaQuery('(min-width: 1280px)');
  const props: SectionFormProps = { invitationId };

  const tab = TABS.find((item) => item.key === active) ?? TABS[0];
  const locked = tab?.section ? isSectionLocked(tab.section, features) : false;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl">Konten undangan</h1>
            <p className="text-muted text-sm">
              Perubahan langsung tampil di pratinjau dan tersimpan otomatis.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DraftStatusBar />
            {isDesktop ? null : <MobilePreview invitationId={invitationId} />}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[190px_minmax(0,1fr)]">
          <nav
            aria-label="Bagian konten"
            className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible"
          >
            {TABS.map((item) => {
              const itemLocked = item.section ? isSectionLocked(item.section, features) : false;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActive(item.key)}
                  data-testid={`content-tab-${item.key}`}
                  aria-current={active === item.key ? 'true' : undefined}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-left text-xs font-medium whitespace-nowrap lg:w-full',
                    active === item.key
                      ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white'
                      : 'text-ink/75 bg-white/60 hover:bg-black/[0.04]',
                  )}
                >
                  {itemLocked ? <span aria-hidden="true">🔒</span> : null}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <section className="bg-surface rounded-card min-w-0 border border-black/5 p-4 shadow-sm">
            {locked && tab?.section ? (
              <div className="space-y-2 py-6 text-center" data-testid="section-locked">
                <p className="text-2xl" aria-hidden="true">
                  🔒
                </p>
                <h2 className="text-sm font-semibold">
                  {SECTION_FEATURE[tab.section]
                    ? FEATURE_LABEL[SECTION_FEATURE[tab.section] as keyof typeof FEATURE_LABEL]
                    : 'Fitur'}{' '}
                  terkunci
                </h2>
                <p className="text-muted mx-auto max-w-sm text-xs">
                  Section {tab.label} tersedia pada paket yang lebih tinggi. Konten lain tetap bisa
                  diedit seperti biasa.
                </p>
                <Link
                  href={`/configuration/${invitationId}/settings`}
                  className="text-primary inline-block text-xs font-semibold underline underline-offset-4"
                >
                  Lihat paket &amp; upgrade
                </Link>
              </div>
            ) : (
              <>
                {active === 'couple' ? <CoupleForm {...props} /> : null}
                {active === 'events' ? <EventsForm {...props} /> : null}
                {active === 'countdown' ? <CountdownForm {...props} /> : null}
                {active === 'quote' ? <QuoteForm {...props} /> : null}
                {active === 'story' ? <StoryForm {...props} /> : null}
                {active === 'gallery' ? (
                  <GalleryForm {...props} galleryLimit={galleryLimit} />
                ) : null}
                {active === 'video' ? <VideoForm {...props} /> : null}
                {active === 'livestream' ? <LivestreamForm {...props} /> : null}
                {active === 'gift' ? <GiftForm {...props} /> : null}
                {active === 'dresscode' ? <DresscodeForm {...props} /> : null}
                {active === 'closing' ? <ClosingForm {...props} /> : null}
                {active === 'cover' ? <CoverForm {...props} /> : null}
              </>
            )}
          </section>
        </div>
      </div>

      {isDesktop ? (
        <aside>
          <div className="sticky top-6">
            <PreviewPanel invitationId={invitationId} />
          </div>
        </aside>
      ) : null}
    </div>
  );
}
