'use client';

import { useActionState } from 'react';
import type { GalleryItem } from '@/lib/zod-schemas/content';
import {
  addGalleryImageAction,
  removeGalleryImageAction,
  type GalleryActionState,
} from '@/features/invitations/gallery-actions';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

const initialState: GalleryActionState = { status: 'idle' };

export function GalleryEditor({
  invitationId,
  initialGallery,
  limit,
}: {
  invitationId: string;
  initialGallery: GalleryItem[];
  limit: number;
}) {
  const [addState, addAction, adding] = useActionState(addGalleryImageAction, initialState);
  const [removeState, removeAction, removing] = useActionState(
    removeGalleryImageAction,
    initialState,
  );

  const gallery = addState.gallery ?? removeState.gallery ?? initialGallery;
  const count = gallery.length;

  return (
    <div className="space-y-4">
      <Card className="space-y-1">
        <p className="text-sm font-semibold">
          Kuota paket: {count} / {limit} foto
        </p>
        <p className="text-muted text-xs">
          Batas ini ditegakkan di server. Foto di atas kuota akan ditolak walau dikirim lewat API.
        </p>
        <div
          aria-hidden="true"
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10"
        >
          <div
            className="bg-primary h-full rounded-full"
            style={{ width: `${Math.min(100, limit === 0 ? 0 : (count / limit) * 100)}%` }}
          />
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Tambah foto (URL)</h2>
        <form action={addAction} className="space-y-3">
          <input type="hidden" name="invitationId" value={invitationId} />
          <Field label="URL foto" htmlFor="gallery-url">
            <Input
              id="gallery-url"
              name="url"
              type="url"
              required
              placeholder="https://…/foto.webp"
              disabled={count >= limit}
            />
          </Field>
          <Field label="Teks alternatif (alt)" htmlFor="gallery-alt" hint="Untuk aksesibilitas.">
            <Input
              id="gallery-alt"
              name="alt"
              maxLength={160}
              placeholder="Foto prewedding di taman"
              disabled={count >= limit}
            />
          </Field>
          <Button type="submit" disabled={adding || count >= limit}>
            {adding ? 'Menyimpan…' : count >= limit ? 'Kuota penuh' : 'Tambah foto'}
          </Button>
        </form>

        {addState.status === 'error' && addState.message ? <Alert>{addState.message}</Alert> : null}
        {addState.status === 'success' && addState.message ? (
          <Alert tone="success">{addState.message}</Alert>
        ) : null}
        {removeState.status === 'error' && removeState.message ? (
          <Alert>{removeState.message}</Alert>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Foto saat ini</h2>
        {gallery.length === 0 ? (
          <p className="text-muted text-sm">Belum ada foto.</p>
        ) : (
          <ul className="space-y-2">
            {gallery.map((item) => (
              <li
                key={item.url}
                className="flex items-center justify-between gap-3 rounded-xl border border-black/5 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">{item.url}</p>
                  {item.alt ? <p className="text-muted truncate text-xs">{item.alt}</p> : null}
                </div>
                <form action={removeAction}>
                  <input type="hidden" name="invitationId" value={invitationId} />
                  <input type="hidden" name="url" value={item.url} />
                  <Button type="submit" variant="outline" size="sm" disabled={removing}>
                    Hapus
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
