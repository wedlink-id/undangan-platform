'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ImageUpload } from '@/components/editor/ImageUpload';
import { DraftStatusBar } from '@/components/editor/DraftStatusBar';
import { Labeled, TextInput } from '@/components/editor/fields';
import { useDraftStore } from '@/stores/draft-store';
import { cn } from '@/lib/utils';

const STEPS = [
  { key: 'couple', title: 'Mempelai', hint: 'Nama & foto pasangan' },
  { key: 'events', title: 'Acara', hint: 'Tanggal dan tempat' },
  { key: 'photo', title: 'Foto', hint: 'Latar cover / galeri' },
] as const;

export function WizardSteps() {
  const router = useRouter();
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  const [step, setStep] = useState(0);
  if (!draft) return null;

  const { bride, groom } = draft.content.couple;
  const firstEvent = draft.content.events[0];
  const invitationId = draft.invitationId;

  const ensureEvent = (patch: Partial<NonNullable<typeof firstEvent>>): void => {
    patchContent((content) => {
      if (content.events[0]) {
        Object.assign(content.events[0], patch);
      } else {
        content.events.push({
          key: 'akad',
          title: 'Akad Nikah',
          titleEn: '',
          venueEn: '',
          addressEn: '',
          date: '',
          start: '',
          end: '',
          tz: 'WIB',
          venue: '',
          address: '',
          mapUrl: '',
          lat: null,
          lng: null,
          visibleForGroups: [],
          ...patch,
        });
      }
      return content;
    });
  };

  const next = (): void => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else router.push(`/configuration/${invitationId}`);
  };

  return (
    <div className="space-y-4" data-testid="wizard">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl">Persiapan undangan</h1>
          <p className="text-muted text-sm">
            Tiga langkah singkat, sisanya bisa dilengkapi kapan saja.
          </p>
        </div>
        <DraftStatusBar />
      </div>

      <ol className="flex gap-2" aria-label="Langkah persiapan">
        {STEPS.map((item, index) => (
          <li
            key={item.key}
            className={cn(
              'flex-1 rounded-2xl border px-3 py-2',
              index === step
                ? 'border-[#e11d48] bg-[#e11d48]/5'
                : index < step
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-black/10 bg-white/60',
            )}
          >
            <p className="text-[0.6rem] tracking-[0.14em] uppercase opacity-60">
              Langkah {index + 1}
            </p>
            <p className="text-xs font-semibold">{item.title}</p>
            <p className="text-muted text-[0.65rem]">{item.hint}</p>
          </li>
        ))}
      </ol>

      <section className="bg-surface rounded-card border border-black/5 p-4 shadow-sm">
        {step === 0 ? (
          <div className="space-y-3" data-testid="wizard-couple">
            <div className="grid gap-3 sm:grid-cols-2">
              <Labeled label="Nama mempelai wanita" htmlFor="wizard-bride">
                <TextInput
                  id="wizard-bride"
                  value={bride.name}
                  onChange={(event) =>
                    patchContent((content) => {
                      content.couple.bride.name = event.target.value;
                      content.couple.bride.full = event.target.value;
                      return content;
                    })
                  }
                />
              </Labeled>
              <Labeled label="Nama mempelai pria" htmlFor="wizard-groom">
                <TextInput
                  id="wizard-groom"
                  value={groom.name}
                  onChange={(event) =>
                    patchContent((content) => {
                      content.couple.groom.name = event.target.value;
                      content.couple.groom.full = event.target.value;
                      return content;
                    })
                  }
                />
              </Labeled>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ImageUpload
                invitationId={invitationId}
                kind="couple"
                aspect="portrait"
                label="Foto mempelai wanita (3:4)"
                value={bride.photo}
                onChange={(url) =>
                  patchContent((content) => {
                    content.couple.bride.photo = url;
                    return content;
                  })
                }
              />
              <ImageUpload
                invitationId={invitationId}
                kind="couple"
                aspect="portrait"
                label="Foto mempelai pria (3:4)"
                value={groom.photo}
                onChange={(url) =>
                  patchContent((content) => {
                    content.couple.groom.photo = url;
                    return content;
                  })
                }
              />
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3" data-testid="wizard-events">
            <Labeled label="Judul acara" htmlFor="wizard-event-title">
              <TextInput
                id="wizard-event-title"
                value={firstEvent?.title ?? 'Akad Nikah'}
                onChange={(event) => ensureEvent({ title: event.target.value })}
              />
            </Labeled>
            <div className="grid gap-3 sm:grid-cols-2">
              <Labeled label="Tanggal" htmlFor="wizard-event-date">
                <TextInput
                  id="wizard-event-date"
                  type="date"
                  value={firstEvent?.date ?? ''}
                  onChange={(event) => ensureEvent({ date: event.target.value })}
                />
              </Labeled>
              <Labeled label="Nama tempat" htmlFor="wizard-event-venue">
                <TextInput
                  id="wizard-event-venue"
                  value={firstEvent?.venue ?? ''}
                  onChange={(event) => ensureEvent({ venue: event.target.value })}
                />
              </Labeled>
            </div>
            <Labeled label="Alamat" htmlFor="wizard-event-address">
              <TextInput
                id="wizard-event-address"
                value={firstEvent?.address ?? ''}
                onChange={(event) => ensureEvent({ address: event.target.value })}
              />
            </Labeled>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3" data-testid="wizard-photo">
            <p className="text-muted text-xs">
              Foto akan diproses otomatis (crop, WebP, tanpa metadata). Kuota galeri mengikuti
              paket.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <ImageUpload
                invitationId={invitationId}
                kind="cover"
                aspect="portrait"
                label="Latar cover"
                value={draft.content.cover.backgroundImage}
                onChange={(url) =>
                  patchContent((content) => {
                    content.cover.backgroundImage = url;
                    return content;
                  })
                }
              />
              <ImageUpload
                invitationId={invitationId}
                kind="gallery"
                aspect="square"
                label="Foto galeri pertama"
                value={draft.content.gallery[0]?.url ?? ''}
                onChange={(url) =>
                  patchContent((content) => {
                    if (url) {
                      if (content.gallery[0]) content.gallery[0].url = url;
                      else content.gallery.push({ url, alt: '' });
                    } else {
                      content.gallery.shift();
                    }
                    return content;
                  })
                }
              />
            </div>
          </div>
        ) : null}
      </section>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-40"
        >
          ← Sebelumnya
        </button>
        <button
          type="button"
          onClick={next}
          data-testid="wizard-next"
          className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2 text-xs font-semibold text-white"
        >
          {step === STEPS.length - 1 ? 'Selesai' : 'Lanjut →'}
        </button>
      </div>
    </div>
  );
}
