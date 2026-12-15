'use client';

import { m } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { cn } from '@/lib/utils';
import type { GuestDTO, InvitationDTO, Lang, PublicInvitationDTO } from '@/types/dto';
import type { SectionDataMap, SectionKey } from '@/types/section-data';
import type { CoverActions, SectionProps, ThemeModule } from '@/themes/_core/contract';
import {
  getThemeManifest,
  loadTheme,
  normalizeThemeSlug,
  peekTheme,
} from '@/themes/_core/registry';
import { resolveSections, bodySections, coverSection } from '@/themes/_core/sections';
import { applyColorway, resolveThemeTokens, themeTokensToCssVars } from '@/themes/_core/tokens';
import { resolveSectionLayouts } from '@/themes/_core/layouts';
import { overlayRgba, resolveThemeOptions } from '@/themes/_core/options';
import { OPENING_DURATIONS } from '@/themes/_core/openings/OpeningGate';
import { usePrefersReducedMotion } from '@/themes/_core/motion/useReducedMotion';
import { useScrollLock } from '@/themes/_core/motion/useScrollLock';
import { useMusic } from '@/themes/_core/music/useMusic';
import { MusicFab } from '@/themes/_core/music/MusicFab';
import { localizeContent } from '@/lib/content/localize';
import { LanguageProvider, useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { sharedSections } from '@/themes/_shared';
import { ScrollProgress } from '@/themes/_shared/global/ScrollProgress';
import { BottomNav } from '@/themes/_shared/global/BottomNav';
import { LanguageSwitch } from '@/themes/_shared/global/LanguageSwitch';

export interface ThemeRendererProps {
  invitation: InvitationDTO | PublicInvitationDTO;
  guest?: GuestDTO;
  /** Override tema (dipakai halaman preview/katalog). Default: invitation.themeSlug. */
  themeSlug?: string;
  /** Sapaan nama tamu untuk ?to=Nama (tanpa data tamu/RSVP personal). */
  guestName?: string;
  isPreview?: boolean;
  className?: string;
  /**
   * Cover tema yang sudah disiapkan Server Component (lihat `cover-registry.server`).
   * Bila diisi, cover dirender di HTML awal sehingga LCP tidak menunggu chunk tema.
   */
  coverComponent?: ComponentType<SectionProps<'cover'>>;
}

const BILINGUAL_PLANS = new Set(['eksklusif', 'luxury']);

function PreviewBanner() {
  const { t } = useLanguage();
  return (
    <div className="sticky top-0 z-30 bg-amber-100/95 px-4 py-1.5 text-center text-[0.65rem] font-semibold tracking-[0.2em] text-amber-900 uppercase">
      {t('common.previewBanner')}
    </div>
  );
}

/** Tombol "Lewati" selama opening (docs/19 §A). Esc/Enter juga melewati. */
function SkipOpeningButton({ onSkip }: { onSkip: () => void }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      data-testid="skip-opening"
      onClick={onSkip}
      className="fixed inset-x-0 bottom-6 z-[60] mx-auto min-h-11 w-fit rounded-full border border-current/25 bg-[color-mix(in_oklab,var(--c-surface)_88%,transparent)] px-6 text-[0.68rem] font-semibold tracking-[0.22em] uppercase backdrop-blur transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      style={{ color: 'var(--c-text)' }}
    >
      {t('cover.skip')}
    </button>
  );
}

/**
 * Renderer undangan.
 * Alur: muat tema (lazy) → inject token sebagai CSS variables → tampilkan cover
 * (scroll terkunci) → klik "Buka Undangan" → animasi opening + musik → section
 * dirender sesuai section_order/visible, fallback ke `_shared`.
 */
export function ThemeRenderer({
  invitation,
  guest,
  themeSlug,
  guestName,
  isPreview = false,
  className,
  coverComponent,
}: ThemeRendererProps) {
  const slug = normalizeThemeSlug(themeSlug ?? invitation.themeSlug);
  const [theme, setTheme] = useState<ThemeModule | null>(() => peekTheme(slug));
  const [loadError, setLoadError] = useState(false);
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [lang, setLang] = useState<Lang>(invitation.lang);
  const openTimer = useRef<number | null>(null);
  const themeRequest = useRef<Promise<void> | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const music = useMusic(invitation.music?.url);
  useScrollLock(!opened);

  /**
   * Muat tema (body section). Bila cover sudah dirender server, pemuatan
   * ditunda sampai "Buka Undangan" supaya tugas render berat tidak menahan
   * main thread saat LCP (docs/06 §5).
   */
  const requestTheme = useCallback(() => {
    if (themeRequest.current) return themeRequest.current;
    setLoadError(false);
    const request = loadTheme(slug)
      .then((module) => {
        if (themeRequest.current === request) setTheme(module);
      })
      .catch(() => {
        if (themeRequest.current === request) setLoadError(true);
      });
    themeRequest.current = request;
    return request;
  }, [slug]);

  useEffect(() => {
    themeRequest.current = null;
    if (!coverComponent) void requestTheme();
  }, [slug, coverComponent, requestTheme]);

  useEffect(
    () => () => {
      if (openTimer.current) window.clearTimeout(openTimer.current);
    },
    [],
  );

  const manifest = theme?.manifest ?? getThemeManifest(slug);

  // Token = default tema → varian warna (colorway) → override manual pemilik.
  const tokens = useMemo(() => {
    const activeManifest = theme?.manifest ?? getThemeManifest(slug);
    const base = applyColorway(
      theme?.tokens ?? activeManifest.defaultTokens,
      activeManifest.colorways,
      invitation.design?.colorwayId,
    );
    return resolveThemeTokens(base, invitation.design);
  }, [theme, slug, invitation.design]);

  // Preset tata letak aktif per section (default manifest bila pemilik belum memilih).
  const layouts = useMemo(
    () => resolveSectionLayouts(manifest, invitation.design?.layouts),
    [manifest, invitation.design],
  );

  const sections = useMemo(() => {
    if (!theme) return [];
    return resolveSections({
      order: invitation.sectionOrder,
      visible: invitation.sectionVisible,
      themeSections: theme.sections,
      sharedSections,
    });
  }, [theme, invitation.sectionOrder, invitation.sectionVisible]);

  const coverFromOrder = coverSection(sections);
  const fallbackCover =
    coverFromOrder?.Component ?? (sharedSections.cover as NonNullable<typeof sharedSections.cover>);
  // Cover dari server dipakai lebih dulu supaya referensi komponen stabil
  // (tidak berganti saat chunk tema selesai dimuat → tanpa kedip/CLS).
  const CoverComponent = coverComponent ?? (theme ? fallbackCover : null);
  // Opsi tampilan cover (Fase 25C): divalidasi terhadap manifest tema aktif,
  // jadi nilai dari tema lain tidak pernah ikut terbawa.
  const optionValues = useMemo(
    () => resolveThemeOptions(manifest.options, invitation.design?.options),
    [manifest.options, invitation.design],
  );
  const coverOverlay = overlayRgba(optionValues);

  const body = bodySections(sections);
  const canSwitchLanguage = BILINGUAL_PLANS.has(invitation.plan);
  const showBottomNav = manifest.showBottomNav !== false;
  const openingDuration = reducedMotion
    ? 320
    : Math.round((OPENING_DURATIONS[manifest.opening ?? 'fade'] ?? 1200) * 1.05);

  const handleOpen = () => {
    if (opening || opened) return;
    void requestTheme();
    music.start();
    setOpening(true);
    openTimer.current = window.setTimeout(() => {
      setOpened(true);
      setOpening(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, openingDuration);
  };

  /** Lewati animasi pembuka (docs/19 §A: opening harus bisa di-skip). */
  const handleSkip = () => {
    if (!opening) return;
    void requestTheme();
    if (openTimer.current) window.clearTimeout(openTimer.current);
    openTimer.current = null;
    setOpened(true);
    setOpening(false);
    music.start();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    if (!opening) return;
    const finish = () => {
      if (openTimer.current) window.clearTimeout(openTimer.current);
      openTimer.current = null;
      setOpened(true);
      setOpening(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [opening]);

  if (loadError) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center text-sm">
        Tema gagal dimuat. Muat ulang halaman untuk mencoba lagi.
      </div>
    );
  }

  if (!theme && !CoverComponent) {
    return (
      <div
        data-testid="theme-loading"
        className="grid min-h-dvh place-items-center bg-[#faf7f4] text-xs tracking-[0.3em] uppercase opacity-60"
      >
        Memuat undangan…
      </div>
    );
  }

  // Konten mengikuti bahasa aktif: field EN bila ada, selain itu Indonesia (Fase 17).
  const localizedInvitation = { ...invitation, content: localizeContent(invitation.content, lang) };
  const cssVars = themeTokensToCssVars(tokens);
  const coverActions: CoverActions = {
    onOpen: handleOpen,
    isOpening: opening,
    isOpened: opened,
    guestName: guestName ?? guest?.name ?? 'Tamu Undangan',
    guestSalutation: guest?.salutation ?? 'Bapak/Ibu/Saudara/i',
    showGuestName: optionValues.showGuestName !== false,
  };

  return (
    <LanguageProvider lang={lang} setLang={setLang} canSwitch={canSwitchLanguage}>
      <div
        data-testid="theme-root"
        data-theme={manifest.slug}
        lang={lang}
        style={cssVars}
        className={cn(
          'relative mx-auto w-full max-w-[480px] overflow-x-hidden bg-[var(--c-bg)] font-[family-name:var(--f-body)] text-[var(--c-text)] antialiased',
          className,
        )}
      >
        {isPreview ? <PreviewBanner /> : null}
        {opened ? <ScrollProgress /> : null}

        {theme?.Decor ? (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <theme.Decor tokens={tokens} />
          </div>
        ) : null}

        <main
          id="invitation-main"
          aria-hidden={!opened}
          className={cn(
            'relative z-10',
            // Sembunyikan isi di balik cover sampai dibuka: mencegah layout
            // shift saat section tema selesai dimuat (CLS) dan menghemat paint.
            !opened && 'invisible',
            showBottomNav && 'pb-16',
          )}
        >
          {body.map(({ key, Component }) => {
            const data = localizedInvitation.content[key] as SectionDataMap[SectionKey];
            return (
              <m.div key={key} data-section={key} data-layout={layouts[key] ?? 'default'}>
                <Component
                  section={key}
                  data={data}
                  invitation={localizedInvitation}
                  guest={guest}
                  tokens={tokens}
                  isPreview={isPreview}
                  lang={lang}
                  coverActions={coverActions}
                  layout={layouts[key]}
                />
              </m.div>
            );
          })}
          <footer className="px-6 pb-10 text-center">
            {'vendor' in invitation && invitation.vendor ? (
              <a
                href={`/v/${invitation.vendor.slug}`}
                data-testid="presented-by"
                className="mx-auto mb-5 flex w-fit flex-col items-center gap-2 opacity-70"
              >
                {invitation.vendor.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={invitation.vendor.logoUrl}
                    alt={invitation.vendor.businessName}
                    className="h-9 w-9 rounded-full object-cover"
                    loading="lazy"
                  />
                ) : null}
                <span className="text-[0.55rem] tracking-[0.24em] uppercase">Presented by</span>
                <span className="text-[0.72rem] font-semibold">
                  {invitation.vendor.businessName}
                </span>
              </a>
            ) : null}
            <span className="text-[0.6rem] tracking-[0.2em] uppercase opacity-70">
              Undangan Digital
            </span>
          </footer>
        </main>

        {opened ? (
          <div className="fixed inset-x-0 top-2 z-40 mx-auto flex max-w-[480px] justify-end px-4">
            <LanguageSwitch className="bg-[color-mix(in_oklab,var(--c-surface)_88%,transparent)] backdrop-blur" />
          </div>
        ) : null}

        {(!opened || !theme) && CoverComponent ? (
          <div
            id="cover-layer"
            data-testid="cover-layer"
            data-cover-style={String(optionValues.coverStyle ?? 'default')}
            data-image-mode={String(optionValues.imageMode ?? 'foto')}
            style={
              {
                // Warna teks cover dipakai lewat CSS var di globals.css.
                '--c-cover-text': String(optionValues.coverTextColor ?? ''),
              } as React.CSSProperties
            }
            className="fixed inset-0 z-50 overflow-y-auto"
          >
            {coverOverlay ? (
              <div
                aria-hidden="true"
                data-testid="cover-overlay"
                className="pointer-events-none fixed inset-0 z-[51]"
                style={{ background: coverOverlay }}
              />
            ) : null}
            <CoverComponent
              section="cover"
              data={invitation.content.cover}
              invitation={invitation}
              guest={guest}
              tokens={tokens}
              isPreview={isPreview}
              lang={lang}
              coverActions={coverActions}
              layout={layouts.cover}
            />
          </div>
        ) : null}

        {opened && showBottomNav ? <BottomNav available={body.map((item) => item.key)} /> : null}
        {opening ? <SkipOpeningButton onSkip={handleSkip} /> : null}
        {opened ? <MusicFab music={music} /> : null}
      </div>
    </LanguageProvider>
  );
}
