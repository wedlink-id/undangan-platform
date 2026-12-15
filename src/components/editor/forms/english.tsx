'use client';

import { useState } from 'react';
import { Labeled, TextArea, TextInput } from '@/components/editor/fields';
import { translateContentAction } from '@/features/invitations/translate-actions';
import { useDraftStore } from '@/stores/draft-store';

/**
 * Editor versi Inggris (Fase 17).
 *
 * Semua field EN bersifat opsional: kosong berarti undangan memakai teks
 * Indonesia. Tombol "Terjemahkan" hanya MENGISI field ini lewat adapter
 * server; hasilnya tetap bisa diedit sebelum tersimpan (autosave biasa).
 */
export function EnglishForm({ bilingual }: { bilingual: boolean }) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  if (!draft) return null;

  if (!bilingual) {
    return (
      <div className="space-y-2 py-6 text-center" data-testid="bilingual-locked">
        <p className="text-2xl" aria-hidden="true">
          🌐
        </p>
        <h2 className="text-sm font-semibold">Versi Inggris tersedia di paket Eksklusif</h2>
        <p className="text-muted mx-auto max-w-sm text-xs">
          Paket Anda memakai satu bahasa (Indonesia). Versi Inggris per section dan terjemahan
          otomatis terbuka pada paket Eksklusif ke atas.
        </p>
      </div>
    );
  }

  const content = draft.content;

  const translateAll = async (): Promise<void> => {
    setStatus('busy');
    setMessage(null);
    const fields: Array<{ key: string; text: string }> = [
      { key: 'quote.textEn', text: content.quote.text },
      { key: 'quote.sourceEn', text: content.quote.source },
      { key: 'groom.nameEn', text: content.couple.groom.name },
      { key: 'groom.fullEn', text: content.couple.groom.full },
      { key: 'bride.nameEn', text: content.couple.bride.name },
      { key: 'bride.fullEn', text: content.couple.bride.full },
      ...content.events.flatMap((event, index) => [
        { key: `event.${index}.titleEn`, text: event.title },
        { key: `event.${index}.venueEn`, text: event.venue },
        { key: `event.${index}.addressEn`, text: event.address },
      ]),
      ...content.story.flatMap((item, index) => [
        { key: `story.${index}.titleEn`, text: item.title },
        { key: `story.${index}.textEn`, text: item.text },
      ]),
      { key: 'closing.textEn', text: content.closing.text },
    ].filter((field) => field.text.trim() !== '');

    const result = await translateContentAction({
      invitationId: draft.invitationId,
      fields: fields.slice(0, 80),
    });

    if (result.status === 'ok' && result.translations) {
      const translations = result.translations;
      patchContent((current) => {
        const next = current;
        const put = (key: string, apply: (value: string) => void): void => {
          const value = translations[key];
          if (typeof value === 'string' && value.trim() !== '') apply(value);
        };
        put('quote.textEn', (value) => {
          next.quote.textEn = value;
        });
        put('quote.sourceEn', (value) => {
          next.quote.sourceEn = value;
        });
        put('groom.nameEn', (value) => {
          next.couple.groom.nameEn = value;
        });
        put('groom.fullEn', (value) => {
          next.couple.groom.fullEn = value;
        });
        put('bride.nameEn', (value) => {
          next.couple.bride.nameEn = value;
        });
        put('bride.fullEn', (value) => {
          next.couple.bride.fullEn = value;
        });
        next.events.forEach((event, index) => {
          put(`event.${index}.titleEn`, (value) => {
            event.titleEn = value;
          });
          put(`event.${index}.venueEn`, (value) => {
            event.venueEn = value;
          });
          put(`event.${index}.addressEn`, (value) => {
            event.addressEn = value;
          });
        });
        next.story.forEach((item, index) => {
          put(`story.${index}.titleEn`, (value) => {
            item.titleEn = value;
          });
          put(`story.${index}.textEn`, (value) => {
            item.textEn = value;
          });
        });
        put('closing.textEn', (value) => {
          next.closing.textEn = value;
        });
        return next;
      });
      setStatus('done');
      setMessage('Terjemahan mengisi kolom EN. Periksa dan edit dulu sebelum dibagikan.');
      return;
    }

    setStatus('error');
    setMessage(result.message ?? 'Terjemahan gagal.');
  };

  return (
    <div className="space-y-4" data-testid="english-form">
      <div className="rounded-xl border border-black/10 bg-white/70 p-3">
        <p className="text-xs">
          Field Inggris <strong>opsional</strong>. Kosong → undangan memakai teks Indonesia. Bahasa
          undangan diatur di <strong>Pengaturan → Bahasa</strong>.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void translateAll()}
            disabled={status === 'busy'}
            data-testid="translate-all"
            className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
          >
            {status === 'busy' ? 'Menerjemahkan…' : 'Terjemahkan ke Inggris'}
          </button>
          <span className="text-muted text-[11px]">
            Hasil hanya mengisi kolom EN, tidak langsung disimpan.
          </span>
        </div>
        {message ? (
          <p
            className="text-muted mt-2 text-[11px]"
            role="status"
            data-testid="translate-message"
            data-state={status}
          >
            {message}
          </p>
        ) : null}
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Mempelai</legend>
        {(
          [
            ['groom', content.couple.groom, 'Mempelai pria'],
            ['bride', content.couple.bride, 'Mempelai wanita'],
          ] as const
        ).map(([role, person, label]) => (
          <div key={role} className="grid gap-2 sm:grid-cols-2">
            <Labeled label={`${label} — nama (EN)`} htmlFor={`en-${role}-name`}>
              <TextInput
                id={`en-${role}-name`}
                data-testid={`en-${role}-name`}
                value={person.nameEn}
                placeholder={person.name}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  patchContent((current) => {
                    current.couple[role].nameEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
            <Labeled label={`${label} — nama lengkap (EN)`} htmlFor={`en-${role}-full`}>
              <TextInput
                id={`en-${role}-full`}
                data-testid={`en-${role}-full`}
                value={person.fullEn}
                placeholder={person.full}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  patchContent((current) => {
                    current.couple[role].fullEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Kutipan / Ayat</legend>
        <Labeled label="Teks kutipan (EN)" htmlFor="en-quote-text">
          <TextArea
            id="en-quote-text"
            data-testid="en-quote-text"
            value={content.quote.textEn}
            placeholder={content.quote.text}
            onChange={(event) => {
              const value = event.currentTarget.value;
              patchContent((current) => {
                current.quote.textEn = value;
                return current;
              });
            }}
          />
        </Labeled>
        <Labeled label="Sumber kutipan (EN)" htmlFor="en-quote-source">
          <TextInput
            id="en-quote-source"
            data-testid="en-quote-source"
            value={content.quote.sourceEn}
            placeholder={content.quote.source}
            onChange={(event) => {
              const value = event.currentTarget.value;
              patchContent((current) => {
                current.quote.sourceEn = value;
                return current;
              });
            }}
          />
        </Labeled>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Acara</legend>
        {content.events.map((event, index) => (
          <div key={event.key} className="grid gap-2 sm:grid-cols-3">
            <Labeled label="Judul (EN)" htmlFor={`en-event-title-${index}`}>
              <TextInput
                id={`en-event-title-${index}`}
                data-testid={`en-event-title-${index}`}
                value={event.titleEn}
                placeholder={event.title}
                onChange={(input) => {
                  const value = input.currentTarget.value;
                  patchContent((current) => {
                    current.events[index]!.titleEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
            <Labeled label="Tempat (EN)" htmlFor={`en-event-venue-${index}`}>
              <TextInput
                id={`en-event-venue-${index}`}
                data-testid={`en-event-venue-${index}`}
                value={event.venueEn}
                placeholder={event.venue}
                onChange={(input) => {
                  const value = input.currentTarget.value;
                  patchContent((current) => {
                    current.events[index]!.venueEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
            <Labeled label="Alamat (EN)" htmlFor={`en-event-address-${index}`}>
              <TextInput
                id={`en-event-address-${index}`}
                data-testid={`en-event-address-${index}`}
                value={event.addressEn}
                placeholder={event.address}
                onChange={(input) => {
                  const value = input.currentTarget.value;
                  patchContent((current) => {
                    current.events[index]!.addressEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Love story</legend>
        {content.story.map((item, index) => (
          <div key={`${item.date}-${index}`} className="grid gap-2 sm:grid-cols-2">
            <Labeled label="Judul (EN)" htmlFor={`en-story-title-${index}`}>
              <TextInput
                id={`en-story-title-${index}`}
                data-testid={`en-story-title-${index}`}
                value={item.titleEn}
                placeholder={item.title}
                onChange={(input) => {
                  const value = input.currentTarget.value;
                  patchContent((current) => {
                    current.story[index]!.titleEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
            <Labeled label="Cerita (EN)" htmlFor={`en-story-text-${index}`}>
              <TextArea
                id={`en-story-text-${index}`}
                data-testid={`en-story-text-${index}`}
                value={item.textEn}
                placeholder={item.text}
                onChange={(input) => {
                  const value = input.currentTarget.value;
                  patchContent((current) => {
                    current.story[index]!.textEn = value;
                    return current;
                  });
                }}
              />
            </Labeled>
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Penutup</legend>
        <Labeled label="Teks penutup (EN)" htmlFor="en-closing-text">
          <TextArea
            id="en-closing-text"
            data-testid="en-closing-text"
            value={content.closing.textEn}
            placeholder={content.closing.text}
            onChange={(event) => {
              const value = event.currentTarget.value;
              patchContent((current) => {
                current.closing.textEn = value;
                return current;
              });
            }}
          />
        </Labeled>
      </fieldset>
    </div>
  );
}
