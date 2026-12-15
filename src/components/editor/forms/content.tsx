'use client';

import { Labeled, Select, TextArea, TextInput } from '@/components/editor/fields';
import { QUOTE_PRESETS } from '@/lib/content/quote-presets';
import { useDraftStore } from '@/stores/draft-store';
import type { SectionFormProps } from '@/components/editor/forms/people';

export function QuoteForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  const applyPreset = (id: string): void => {
    const preset = QUOTE_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    patchContent((content) => {
      content.quote.text = preset.text;
      content.quote.source = preset.source;
      content.quote.arabic = preset.arabic ?? '';
      content.quote.rtl = preset.rtl ?? false;
      return content;
    });
  };

  return (
    <div className="space-y-3" data-testid="form-quote">
      <Labeled
        label="Preset ayat / kutipan"
        htmlFor="quote-preset"
        hint="Pilih lalu ubah teksnya bila perlu."
      >
        <Select
          id="quote-preset"
          defaultValue=""
          onChange={(event) => applyPreset(event.target.value)}
        >
          <option value="">— Tulis sendiri —</option>
          {QUOTE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </Select>
      </Labeled>

      <Labeled label="Teks kutipan" htmlFor="quote-text">
        <TextArea
          id="quote-text"
          value={draft.content.quote.text}
          rows={4}
          maxLength={1000}
          onChange={(event) =>
            patchContent((content) => {
              content.quote.text = event.target.value;
              return content;
            })
          }
        />
      </Labeled>

      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Sumber" htmlFor="quote-source">
          <TextInput
            id="quote-source"
            value={draft.content.quote.source}
            maxLength={120}
            onChange={(event) =>
              patchContent((content) => {
                content.quote.source = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
        <Labeled
          label="Teks Arab (opsional)"
          htmlFor="quote-arabic"
          hint="Tampil RTL dengan font Amiri."
        >
          <TextInput
            id="quote-arabic"
            value={draft.content.quote.arabic}
            dir="rtl"
            onChange={(event) =>
              patchContent((content) => {
                content.quote.arabic = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
      </div>
    </div>
  );
}

export function StoryForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-story">
      {draft.content.story.map((item, index) => (
        <fieldset
          key={`${item.title}-${index}`}
          className="space-y-2 rounded-2xl border border-black/5 bg-white/60 p-3"
        >
          <div className="flex items-center justify-between">
            <legend className="px-1 text-xs font-semibold">Momen {index + 1}</legend>
            <button
              type="button"
              onClick={() =>
                patchContent((content) => {
                  content.story.splice(index, 1);
                  return content;
                })
              }
              className="text-xs text-red-600"
            >
              Hapus
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Labeled label="Tanggal / periode" htmlFor={`story-date-${index}`}>
              <TextInput
                id={`story-date-${index}`}
                value={item.date}
                maxLength={40}
                onChange={(event) =>
                  patchContent((content) => {
                    const target = content.story[index];
                    if (target) target.date = event.target.value;
                    return content;
                  })
                }
              />
            </Labeled>
            <Labeled label="Judul" htmlFor={`story-title-${index}`}>
              <TextInput
                id={`story-title-${index}`}
                value={item.title}
                maxLength={80}
                onChange={(event) =>
                  patchContent((content) => {
                    const target = content.story[index];
                    if (target) target.title = event.target.value;
                    return content;
                  })
                }
              />
            </Labeled>
          </div>
          <Labeled label="Cerita" htmlFor={`story-text-${index}`} hint="2–3 kalimat per momen.">
            <TextArea
              id={`story-text-${index}`}
              value={item.text}
              rows={3}
              maxLength={600}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.story[index];
                  if (target) target.text = event.target.value;
                  return content;
                })
              }
            />
          </Labeled>
        </fieldset>
      ))}

      <button
        type="button"
        onClick={() =>
          patchContent((content) => {
            content.story.push({
              date: '',
              title: '',
              titleEn: '',
              text: '',
              textEn: '',
              photo: '',
            });
            return content;
          })
        }
        className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
      >
        + Tambah momen
      </button>
    </div>
  );
}

const PALETTE = [
  '#e11d48',
  '#fb7185',
  '#c9a24b',
  '#0f766e',
  '#1d4ed8',
  '#6b7280',
  '#f5f5f4',
  '#111111',
];

export function DresscodeForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-dresscode">
      <div className="space-y-1">
        <p className="text-xs font-medium">Palet dresscode</p>
        <div className="flex flex-wrap items-center gap-2">
          {draft.content.dresscode.palette.map((color, index) => (
            <span key={`${color}-${index}`} className="flex items-center gap-1">
              <span
                className="h-7 w-7 rounded-full border border-black/10"
                style={{ backgroundColor: color }}
              />
              <button
                type="button"
                aria-label={`Hapus warna ${color}`}
                onClick={() =>
                  patchContent((content) => {
                    content.dresscode.palette.splice(index, 1);
                    return content;
                  })
                }
                className="text-muted text-[0.65rem]"
              >
                ✕
              </button>
            </span>
          ))}
          {draft.content.dresscode.palette.length < 8 ? (
            <Select
              aria-label="Tambah warna dresscode"
              value=""
              onChange={(event) => {
                const color = event.target.value;
                if (!color) return;
                patchContent((content) => {
                  if (!content.dresscode.palette.includes(color)) {
                    content.dresscode.palette.push(color);
                  }
                  return content;
                });
              }}
              className="w-28"
            >
              <option value="">+ Warna</option>
              {PALETTE.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </div>

      <Labeled label="Catatan dresscode" htmlFor="dress-note">
        <TextArea
          id="dress-note"
          value={draft.content.dresscode.note}
          rows={2}
          maxLength={300}
          onChange={(event) =>
            patchContent((content) => {
              content.dresscode.note = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
      <Labeled label="Protokol / info tambahan" htmlFor="dress-protocol">
        <TextArea
          id="dress-protocol"
          value={draft.content.dresscode.protocol}
          rows={2}
          maxLength={300}
          onChange={(event) =>
            patchContent((content) => {
              content.dresscode.protocol = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
    </div>
  );
}

export function ClosingForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-closing">
      <Labeled label="Kalimat penutup" htmlFor="closing-text">
        <TextArea
          id="closing-text"
          value={draft.content.closing.text}
          rows={4}
          maxLength={1000}
          onChange={(event) =>
            patchContent((content) => {
              content.closing.text = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Nama keluarga" htmlFor="closing-family">
          <TextInput
            id="closing-family"
            value={draft.content.closing.family}
            maxLength={160}
            onChange={(event) =>
              patchContent((content) => {
                content.closing.family = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
        <Labeled label="Tanda tangan" htmlFor="closing-signature">
          <TextInput
            id="closing-signature"
            value={draft.content.closing.signature}
            maxLength={120}
            onChange={(event) =>
              patchContent((content) => {
                content.closing.signature = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
      </div>
    </div>
  );
}
