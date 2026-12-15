'use client';

import { Labeled, Select, TextArea, TextInput } from '@/components/editor/fields';
import { useDraftStore } from '@/stores/draft-store';
import type { EventData } from '@/lib/zod-schemas/content';
import type { SectionFormProps } from '@/components/editor/forms/people';

const TZ = ['WIB', 'WITA', 'WIT'] as const;

function newEvent(index: number): EventData {
  return {
    key: `acara-${Date.now().toString(36)}-${index}`,
    title: '',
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
  };
}

export function EventsForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  const events = draft.content.events;

  const update = (index: number, patch: Partial<EventData>): void => {
    patchContent((content) => {
      const target = content.events[index];
      if (target) Object.assign(target, patch);
      return content;
    });
  };

  const move = (index: number, direction: -1 | 1): void => {
    patchContent((content) => {
      const target = content.events[index];
      const swapIndex = index + direction;
      const other = content.events[swapIndex];
      if (!target || !other) return content;
      content.events[index] = other;
      content.events[swapIndex] = target;
      return content;
    });
  };

  return (
    <div className="space-y-3" data-testid="form-events">
      {events.length === 0 ? (
        <p className="text-muted text-xs">Belum ada acara. Tambahkan akad/resepsi.</p>
      ) : null}

      {events.map((event, index) => (
        <fieldset
          key={event.key}
          className="space-y-2 rounded-2xl border border-black/5 bg-white/60 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <legend className="px-1 text-xs font-semibold">Acara {index + 1}</legend>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Naikkan acara ${index + 1}`}
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="rounded-lg px-2 py-1 text-xs disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Turunkan acara ${index + 1}`}
                onClick={() => move(index, 1)}
                disabled={index === events.length - 1}
                className="rounded-lg px-2 py-1 text-xs disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                aria-label={`Hapus acara ${index + 1}`}
                onClick={() =>
                  patchContent((content) => {
                    content.events.splice(index, 1);
                    return content;
                  })
                }
                className="rounded-lg px-2 py-1 text-xs text-red-600"
              >
                Hapus
              </button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Labeled label="Judul" htmlFor={`event-title-${index}`}>
              <TextInput
                id={`event-title-${index}`}
                value={event.title}
                placeholder="Akad Nikah"
                onChange={(input) => update(index, { title: input.target.value })}
              />
            </Labeled>
            <Labeled label="Tanggal" htmlFor={`event-date-${index}`}>
              <TextInput
                id={`event-date-${index}`}
                type="date"
                value={event.date}
                onChange={(input) => update(index, { date: input.target.value })}
              />
            </Labeled>
            <Labeled label="Mulai" htmlFor={`event-start-${index}`}>
              <TextInput
                id={`event-start-${index}`}
                type="time"
                value={event.start}
                onChange={(input) => update(index, { start: input.target.value })}
              />
            </Labeled>
            <Labeled label="Selesai" htmlFor={`event-end-${index}`}>
              <TextInput
                id={`event-end-${index}`}
                type="time"
                value={event.end}
                onChange={(input) => update(index, { end: input.target.value })}
              />
            </Labeled>
            <Labeled label="Zona waktu" htmlFor={`event-tz-${index}`}>
              <Select
                id={`event-tz-${index}`}
                value={event.tz}
                onChange={(input) =>
                  update(index, { tz: input.target.value as (typeof TZ)[number] })
                }
              >
                {TZ.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </Labeled>
            <Labeled label="Nama tempat" htmlFor={`event-venue-${index}`}>
              <TextInput
                id={`event-venue-${index}`}
                value={event.venue}
                onChange={(input) => update(index, { venue: input.target.value })}
              />
            </Labeled>
          </div>

          <Labeled label="Alamat lengkap" htmlFor={`event-address-${index}`}>
            <TextArea
              id={`event-address-${index}`}
              value={event.address}
              rows={2}
              onChange={(input) => update(index, { address: input.target.value })}
            />
          </Labeled>

          <Labeled
            label="Link Google Maps"
            htmlFor={`event-map-${index}`}
            hint="Tempel link tempat; tombol Petunjuk Arah memakai link ini."
          >
            <TextInput
              id={`event-map-${index}`}
              value={event.mapUrl}
              placeholder="https://maps.app.goo.gl/..."
              onChange={(input) => update(index, { mapUrl: input.target.value })}
            />
          </Labeled>
        </fieldset>
      ))}

      <button
        type="button"
        onClick={() =>
          patchContent((content) => {
            content.events.push(newEvent(content.events.length));
            return content;
          })
        }
        data-testid="add-event"
        className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
      >
        + Tambah acara
      </button>
    </div>
  );
}

export function CountdownForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-countdown">
      <Labeled label="Label hitung mundur" htmlFor="countdown-label">
        <TextInput
          id="countdown-label"
          value={draft.content.countdown.label}
          maxLength={80}
          onChange={(event) =>
            patchContent((content) => {
              content.countdown.label = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
      <Labeled label="Teks setelah acara lewat" htmlFor="countdown-expired">
        <TextInput
          id="countdown-expired"
          value={draft.content.countdown.expiredText}
          maxLength={120}
          onChange={(event) =>
            patchContent((content) => {
              content.countdown.expiredText = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
    </div>
  );
}
