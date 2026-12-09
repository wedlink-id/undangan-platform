'use client';

import { Card } from '@/components/ui/card';
import { useDraftStore } from '@/stores/draft-store';

/**
 * Edit cepat (Fase 5A): tiga field yang paling sering diubah.
 * Form lengkap per section menyusul di Fase 5B memakai store yang sama.
 */
export function QuickEditCard() {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);

  if (!draft) return null;

  const { bride, groom } = draft.content.couple;

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold">Edit cepat</h2>
        <p className="text-muted text-xs">
          Perubahan langsung tampil di pratinjau dan tersimpan otomatis.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-medium">
          <span>Nama mempelai wanita</span>
          <input
            name="brideName"
            value={bride.name}
            maxLength={60}
            onChange={(event) =>
              patchContent((content) => {
                content.couple.bride.name = event.target.value;
                content.couple.bride.full = event.target.value;
                return content;
              })
            }
            className="focus-visible:ring-primary/40 min-h-11 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
        </label>

        <label className="space-y-1 text-xs font-medium">
          <span>Nama mempelai pria</span>
          <input
            name="groomName"
            value={groom.name}
            maxLength={60}
            onChange={(event) =>
              patchContent((content) => {
                content.couple.groom.name = event.target.value;
                content.couple.groom.full = event.target.value;
                return content;
              })
            }
            className="focus-visible:ring-primary/40 min-h-11 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs font-medium">
        <span>Tagline pembuka</span>
        <input
          name="tagline"
          value={draft.content.hero.tagline}
          maxLength={120}
          onChange={(event) =>
            patchContent((content) => {
              content.hero.tagline = event.target.value;
              return content;
            })
          }
          className="focus-visible:ring-primary/40 min-h-11 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2"
        />
      </label>
    </Card>
  );
}
