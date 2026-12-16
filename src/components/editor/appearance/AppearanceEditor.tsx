'use client';

import { useState } from 'react';
import { AdvancedDesign } from '@/components/editor/appearance/AdvancedDesign';
import { DesignControls } from '@/components/editor/appearance/DesignControls';
import { MusicPicker } from '@/components/editor/appearance/MusicPicker';
import { SectionSortable } from '@/components/editor/appearance/SectionSortable';
import { ThemeGrid } from '@/components/editor/appearance/ThemeGrid';
import { cn } from '@/lib/utils';
import type { InvitationDTO, PlanFeatures, PlanTier, ThemeRecord } from '@/types/dto';
import type { ThemeManifest } from '@/themes/_core/contract';

type Tab = 'tema' | 'desain' | 'urutan' | 'musik' | 'lanjutan';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'tema', label: 'Tema' },
  { key: 'desain', label: 'Warna & Font' },
  { key: 'urutan', label: 'Urutan Section' },
  { key: 'musik', label: 'Musik' },
  { key: 'lanjutan', label: 'Kustom lanjutan' },
];

export function AppearanceEditor({
  invitation,
  themes,
  manifest,
  plan,
  features,
  initialForm = 'design',
  designLocked = false,
}: {
  invitation: InvitationDTO;
  themes: ThemeRecord[];
  manifest: ThemeManifest;
  plan: PlanTier;
  features: PlanFeatures;
  /** Sub-menu aktif dari URL (?form=design|edit|advanced). */
  initialForm?: 'design' | 'edit' | 'advanced';
  /** Vendor melarang klien mengubah desain (docs/17 §2). */
  designLocked?: boolean;
}) {
  const [tab, setTab] = useState<Tab>(
    initialForm === 'advanced' ? 'lanjutan' : initialForm === 'edit' ? 'desain' : 'tema',
  );

  return (
    <div className="space-y-4">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl">Tampilan</h1>
            <p className="text-muted text-sm">
              Ganti tema, warna, font, dan urutan tanpa kehilangan konten.
            </p>
          </div>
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
                'inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-medium',
                tab === item.key
                  ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white'
                  : 'text-ink/75 bg-white/70',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {designLocked ? (
          <p
            role="status"
            data-testid="design-locked"
            className="rounded-xl bg-amber-50 px-3 py-2 text-[0.72rem] text-amber-900"
          >
            Desain undangan ini dikunci oleh vendor Anda. Anda masih bisa mengubah konten, tamu, dan
            pengaturan; hubungi vendor untuk mengganti tema, warna, atau urutan section.
          </p>
        ) : null}

        <section
          data-testid="appearance-locked-area"
          className={
            'bg-surface rounded-card border border-black/5 p-4 shadow-sm ' +
            (designLocked ? 'pointer-events-none opacity-60' : '')
          }
          inert={designLocked || undefined}
        >
          {tab === 'tema' ? (
            <ThemeGrid
              invitationId={invitation.id}
              plan={plan}
              currentThemeSlug={invitation.themeSlug}
              themes={themes}
            />
          ) : null}

          {tab === 'desain' ? (
            <DesignControls
              manifest={manifest}
              coupleNames={{
                bride: invitation.content.couple.bride.name,
                groom: invitation.content.couple.groom.name,
              }}
            />
          ) : null}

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

          {tab === 'lanjutan' ? <AdvancedDesign themeSlug={invitation.themeSlug} /> : null}
        </section>
      </div>
    </div>
  );
}
