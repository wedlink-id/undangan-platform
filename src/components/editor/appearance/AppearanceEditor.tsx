'use client';

import { useState } from 'react';
import { DesignControls } from '@/components/editor/appearance/DesignControls';
import { MusicPicker } from '@/components/editor/appearance/MusicPicker';
import { SectionSortable } from '@/components/editor/appearance/SectionSortable';
import { ThemeGrid } from '@/components/editor/appearance/ThemeGrid';
import { MobilePreview } from '@/components/preview/MobilePreview';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { cn } from '@/lib/utils';
import type { InvitationDTO, PlanFeatures, PlanTier, ThemeRecord } from '@/types/dto';
import type { ThemeManifest } from '@/themes/_core/contract';

type Tab = 'tema' | 'desain' | 'urutan' | 'musik';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'tema', label: 'Tema' },
  { key: 'desain', label: 'Warna & Font' },
  { key: 'urutan', label: 'Urutan Section' },
  { key: 'musik', label: 'Musik' },
];

export function AppearanceEditor({
  invitation,
  themes,
  manifest,
  plan,
  features,
}: {
  invitation: InvitationDTO;
  themes: ThemeRecord[];
  manifest: ThemeManifest;
  plan: PlanTier;
  features: PlanFeatures;
}) {
  const [tab, setTab] = useState<Tab>('tema');
  const isDesktop = useMediaQuery('(min-width: 1280px)');

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl">Tampilan</h1>
            <p className="text-muted text-sm">
              Ganti tema, warna, font, dan urutan tanpa kehilangan konten.
            </p>
          </div>
          {isDesktop ? null : <MobilePreview invitationId={invitation.id} />}
        </div>

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Menu tampilan">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              data-testid={`appearance-tab-${item.key}`}
              onClick={() => setTab(item.key)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-medium',
                tab === item.key
                  ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white'
                  : 'text-ink/75 bg-white/70',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <section className="bg-surface rounded-card border border-black/5 p-4 shadow-sm">
          {tab === 'tema' ? (
            <ThemeGrid
              invitationId={invitation.id}
              plan={plan}
              currentThemeSlug={invitation.themeSlug}
              themes={themes}
            />
          ) : null}

          {tab === 'desain' ? <DesignControls manifest={manifest} /> : null}

          {tab === 'urutan' ? (
            <SectionSortable
              invitationId={invitation.id}
              features={features}
              initialOrder={invitation.sectionOrder}
              initialVisible={invitation.sectionVisible}
            />
          ) : null}

          {tab === 'musik' ? (
            <MusicPicker invitationId={invitation.id} plan={plan} initialMusic={invitation.music} />
          ) : null}
        </section>
      </div>

      {isDesktop ? (
        <aside>
          <div className="sticky top-6">
            <PreviewPanel invitationId={invitation.id} />
          </div>
        </aside>
      ) : null}
    </div>
  );
}
