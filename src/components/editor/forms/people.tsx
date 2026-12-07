'use client';

import { ImageUpload } from '@/components/editor/ImageUpload';
import { Labeled, TextInput, Toggle } from '@/components/editor/fields';
import { useDraftStore } from '@/stores/draft-store';

export interface SectionFormProps {
  invitationId: string;
}

const FIELDS = [
  { key: 'name', label: 'Nama panggilan', hint: 'Tampil besar di cover' },
  { key: 'full', label: 'Nama lengkap & gelar', hint: 'Mis. Laras Ayu, S.Ked.' },
  { key: 'birthOrder', label: 'Putra/putri ke-', hint: 'Mis. Putri pertama' },
  { key: 'father', label: 'Nama ayah' },
  { key: 'mother', label: 'Nama ibu' },
  { key: 'instagram', label: 'Instagram', hint: 'Tanpa @' },
] as const;

function PersonForm({ role, label }: { role: 'bride' | 'groom'; label: string }) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  const invitationId = useDraftStore((state) => state.draft?.invitationId ?? '');

  if (!draft) return null;
  const person = draft.content.couple[role];

  const update = (key: (typeof FIELDS)[number]['key'], value: string): void => {
    patchContent((content) => {
      content.couple[role][key] = value;
      return content;
    });
  };

  return (
    <fieldset className="space-y-3 rounded-2xl border border-black/5 bg-white/60 p-3">
      <legend className="px-1 text-xs font-semibold">{label}</legend>

      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <Labeled
            key={field.key}
            label={field.label}
            htmlFor={`${role}-${field.key}`}
            hint={'hint' in field ? field.hint : undefined}
            className={field.key === 'full' ? 'sm:col-span-2' : undefined}
          >
            <TextInput
              id={`${role}-${field.key}`}
              value={person[field.key]}
              maxLength={field.key === 'name' ? 60 : 120}
              onChange={(event) => update(field.key, event.target.value)}
            />
          </Labeled>
        ))}
      </div>

      <ImageUpload
        invitationId={invitationId}
        kind="couple"
        aspect="portrait"
        label={`Foto ${label.toLowerCase()} (3:4)`}
        hint="JPG/PNG/WebP maks 8 MB. Dipotong otomatis 3:4 dan dikonversi WebP."
        value={person.photo}
        testId={`upload-${role}-photo`}
        onChange={(url) =>
          patchContent((content) => {
            content.couple[role].photo = url;
            return content;
          })
        }
      />
    </fieldset>
  );
}

export function CoupleForm({ invitationId }: SectionFormProps) {
  return (
    <div className="space-y-3" data-testid="form-couple">
      <PersonForm role="bride" label="Mempelai wanita" />
      <PersonForm role="groom" label="Mempelai pria" />
      <p className="text-muted text-[0.7rem]">
        Foto mempelai disimpan di {invitationId ? 'undangan ini' : '-'} dan diproses di server
        (rotasi EXIF, crop 3:4, WebP).
      </p>
    </div>
  );
}

export function CoverForm({ invitationId }: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-cover">
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Label cover" htmlFor="cover-label" hint="Mis. The Wedding Of">
          <TextInput
            id="cover-label"
            value={draft.content.cover.label}
            maxLength={60}
            onChange={(event) =>
              patchContent((content) => {
                content.cover.label = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
        <Labeled label="Tagline hero" htmlFor="hero-tagline" hint="Tampil di bawah nama">
          <TextInput
            id="hero-tagline"
            value={draft.content.hero.tagline}
            maxLength={120}
            onChange={(event) =>
              patchContent((content) => {
                content.hero.tagline = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
      </div>

      <Toggle
        id="cover-guest-name"
        label="Tampilkan nama tamu di cover"
        checked={draft.content.cover.showGuestName}
        onChange={(next) =>
          patchContent((content) => {
            content.cover.showGuestName = next;
            return content;
          })
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <ImageUpload
          invitationId={invitationId}
          kind="cover"
          aspect="portrait"
          label="Latar cover (9:16)"
          hint="JPG/PNG/WebP maks 8 MB → WebP 1080×1920."
          value={draft.content.cover.backgroundImage}
          testId="upload-cover"
          onChange={(url) =>
            patchContent((content) => {
              content.cover.backgroundImage = url;
              return content;
            })
          }
        />
        <ImageUpload
          invitationId={invitationId}
          kind="cover"
          aspect="portrait"
          label="Foto hero"
          hint="Foto utama setelah cover dibuka."
          value={draft.content.hero.photo}
          testId="upload-hero"
          onChange={(url) =>
            patchContent((content) => {
              content.hero.photo = url;
              return content;
            })
          }
        />
      </div>
    </div>
  );
}
