'use client';

import type { SectionProps } from '@/themes/_core/contract';
import { formatEventDate } from '@/lib/date';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { Ornament } from '@/themes/_core/motion/Ornament';
import { OrnamentDivider, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';
import { ShareButton } from '@/themes/_shared/global/ShareButton';

export function Dresscode({ data }: SectionProps<'dresscode'>) {
  const { t } = useLanguage();
  if (data.palette.length === 0 && !data.note && !data.protocol) return null;

  return (
    <Section id="dresscode" className="text-center">
      <SectionTitle eyebrow={t('dresscode.eyebrow')} title={t('dresscode.title')} />
      <Reveal>
        {data.palette.length > 0 ? (
          <ul className="mb-4 flex items-center justify-center gap-2">
            {data.palette.map((color) => (
              <li
                key={color}
                className="size-9 rounded-full border border-white/50 shadow-sm"
                style={{ backgroundColor: color }}
                title={color}
              >
                <span className="sr-only">{color}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {data.note ? <p className="text-sm leading-relaxed opacity-80">{data.note}</p> : null}
        {data.protocol ? <p className="mt-2 text-xs opacity-70">{data.protocol}</p> : null}
      </Reveal>
    </Section>
  );
}

export function Closing({ data, invitation }: SectionProps<'closing'>) {
  const mainEvent = invitation?.content.events[0];

  return (
    <Section id="closing" className="pb-24 text-center">
      <Ornament preset="flourish" className="mx-auto mb-4 h-20 w-20 opacity-35" />
      <Reveal>
        <p className="text-sm leading-relaxed opacity-85">{data.text}</p>
        <OrnamentDivider className="my-5 opacity-40" />
        {mainEvent ? <p className="text-xs opacity-70">{formatEventDate(mainEvent)}</p> : null}
        <p className="font-script mt-4 text-3xl" style={{ color: 'var(--c-primary)' }}>
          {data.signature}
        </p>
        <p className="mt-1 text-xs opacity-70">{data.family}</p>
        <div className="mt-5 flex justify-center">
          <ShareButton />
        </div>
      </Reveal>
    </Section>
  );
}
