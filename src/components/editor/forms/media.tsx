'use client';

import { ImageUpload } from '@/components/editor/ImageUpload';
import { Labeled, TextArea, TextInput } from '@/components/editor/fields';
import { useDraftStore } from '@/stores/draft-store';
import type { SectionFormProps } from '@/components/editor/forms/people';

export function GalleryForm({
  invitationId,
  galleryLimit,
}: SectionFormProps & { galleryLimit: number }) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  const gallery = draft.content.gallery;
  const full = gallery.length >= galleryLimit;

  return (
    <div className="space-y-3" data-testid="form-gallery">
      <p className="text-muted text-xs" data-testid="gallery-quota">
        {gallery.length}/{galleryLimit} foto terpakai (kuota paket).
      </p>

      {gallery.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {gallery.map((item, index) => (
            <li
              key={`${item.url}-${index}`}
              className="space-y-1 rounded-xl border border-black/5 bg-white/60 p-2"
            >
              <div className="aspect-square overflow-hidden rounded-lg bg-black/[0.03]">
                {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau unggahan */}
                <img
                  src={item.url}
                  alt={item.alt || `Foto ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <TextInput
                aria-label={`Keterangan foto ${index + 1}`}
                value={item.alt}
                placeholder="Keterangan"
                maxLength={160}
                onChange={(event) =>
                  patchContent((content) => {
                    const target = content.gallery[index];
                    if (target) target.alt = event.target.value;
                    return content;
                  })
                }
              />
              <button
                type="button"
                onClick={() =>
                  patchContent((content) => {
                    content.gallery.splice(index, 1);
                    return content;
                  })
                }
                className="text-xs text-red-600"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted text-xs">Belum ada foto galeri.</p>
      )}

      {full ? (
        <p className="text-muted text-xs">
          Kuota paket sudah penuh. Hapus foto atau upgrade paket untuk menambah.
        </p>
      ) : (
        <ImageUpload
          invitationId={invitationId}
          kind="gallery"
          aspect="square"
          label="Tambah foto galeri"
          hint="JPG/PNG/WebP maks 8 MB → WebP max 1600px. Kuota dicek di server."
          value=""
          testId="upload-gallery"
          onChange={(url) => {
            if (!url) return;
            patchContent((content) => {
              content.gallery.push({ url, alt: '' });
              return content;
            });
          }}
        />
      )}
    </div>
  );
}

export function VideoForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-video">
      <Labeled label="URL video (YouTube/Vimeo)" htmlFor="video-url">
        <TextInput
          id="video-url"
          value={draft.content.video.url}
          placeholder="https://www.youtube.com/watch?v=..."
          onChange={(event) =>
            patchContent((content) => {
              content.video.url = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
      <Labeled label="Judul video" htmlFor="video-title">
        <TextInput
          id="video-title"
          value={draft.content.video.title}
          maxLength={120}
          onChange={(event) =>
            patchContent((content) => {
              content.video.title = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
    </div>
  );
}

export function LivestreamForm(_props: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  return (
    <div className="space-y-3" data-testid="form-livestream">
      <Labeled label="URL live streaming" htmlFor="live-url" hint="YouTube Live / Zoom.">
        <TextInput
          id="live-url"
          value={draft.content.livestream.url}
          onChange={(event) =>
            patchContent((content) => {
              content.livestream.url = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
      <Labeled label="Catatan" htmlFor="live-note">
        <TextArea
          id="live-note"
          value={draft.content.livestream.note}
          rows={2}
          maxLength={300}
          onChange={(event) =>
            patchContent((content) => {
              content.livestream.note = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
    </div>
  );
}

export function GiftForm({ invitationId }: SectionFormProps) {
  const draft = useDraftStore((state) => state.draft);
  const patchContent = useDraftStore((state) => state.patchContent);
  if (!draft) return null;

  const gift = draft.content.gift;

  return (
    <div className="space-y-4" data-testid="form-gift">
      <div className="space-y-2">
        <p className="text-xs font-semibold">Rekening bank</p>
        {gift.banks.map((bank, index) => (
          <div
            key={`bank-${index}`}
            className="grid gap-2 rounded-xl border border-black/5 bg-white/60 p-2 sm:grid-cols-4"
          >
            <TextInput
              aria-label={`Nama bank ${index + 1}`}
              placeholder="BCA"
              value={bank.bank}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.banks[index];
                  if (target) target.bank = event.target.value;
                  return content;
                })
              }
            />
            <TextInput
              aria-label={`Nomor rekening ${index + 1}`}
              placeholder="1234567890"
              value={bank.number}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.banks[index];
                  if (target) target.number = event.target.value;
                  return content;
                })
              }
            />
            <TextInput
              aria-label={`Atas nama ${index + 1}`}
              placeholder="Atas nama"
              value={bank.holder}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.banks[index];
                  if (target) target.holder = event.target.value;
                  return content;
                })
              }
            />
            <button
              type="button"
              onClick={() =>
                patchContent((content) => {
                  content.gift.banks.splice(index, 1);
                  return content;
                })
              }
              className="text-xs text-red-600"
            >
              Hapus
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            patchContent((content) => {
              content.gift.banks.push({ bank: '', number: '', holder: '' });
              return content;
            })
          }
          className="rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          + Rekening
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold">E-wallet</p>
        {gift.ewallets.map((wallet, index) => (
          <div
            key={`wallet-${index}`}
            className="grid gap-2 rounded-xl border border-black/5 bg-white/60 p-2 sm:grid-cols-4"
          >
            <TextInput
              aria-label={`Nama e-wallet ${index + 1}`}
              placeholder="GoPay"
              value={wallet.name}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.ewallets[index];
                  if (target) target.name = event.target.value;
                  return content;
                })
              }
            />
            <TextInput
              aria-label={`Nomor e-wallet ${index + 1}`}
              placeholder="0812..."
              value={wallet.number}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.ewallets[index];
                  if (target) target.number = event.target.value;
                  return content;
                })
              }
            />
            <TextInput
              aria-label={`Pemilik e-wallet ${index + 1}`}
              placeholder="Atas nama"
              value={wallet.holder}
              onChange={(event) =>
                patchContent((content) => {
                  const target = content.gift.ewallets[index];
                  if (target) target.holder = event.target.value;
                  return content;
                })
              }
            />
            <button
              type="button"
              onClick={() =>
                patchContent((content) => {
                  content.gift.ewallets.splice(index, 1);
                  return content;
                })
              }
              className="text-xs text-red-600"
            >
              Hapus
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            patchContent((content) => {
              content.gift.ewallets.push({ name: '', number: '', holder: '' });
              return content;
            })
          }
          className="rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          + E-wallet
        </button>
      </div>

      <ImageUpload
        invitationId={invitationId}
        kind="qris"
        aspect="square"
        label="Gambar QRIS"
        hint="JPG/PNG/WebP maks 8 MB."
        value={gift.qrisImage}
        testId="upload-qris"
        onChange={(url) =>
          patchContent((content) => {
            content.gift.qrisImage = url;
            return content;
          })
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Alamat kirim hadiah" htmlFor="gift-address" className="sm:col-span-2">
          <TextArea
            id="gift-address"
            value={gift.address}
            rows={2}
            maxLength={300}
            onChange={(event) =>
              patchContent((content) => {
                content.gift.address = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
        <Labeled label="Nama penerima" htmlFor="gift-address-name">
          <TextInput
            id="gift-address-name"
            value={gift.addressName}
            maxLength={120}
            onChange={(event) =>
              patchContent((content) => {
                content.gift.addressName = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
        <Labeled label="Telepon penerima" htmlFor="gift-address-phone">
          <TextInput
            id="gift-address-phone"
            value={gift.addressPhone}
            maxLength={20}
            onChange={(event) =>
              patchContent((content) => {
                content.gift.addressPhone = event.target.value;
                return content;
              })
            }
          />
        </Labeled>
      </div>

      <Labeled label="Catatan" htmlFor="gift-note">
        <TextArea
          id="gift-note"
          value={gift.note}
          rows={2}
          maxLength={500}
          onChange={(event) =>
            patchContent((content) => {
              content.gift.note = event.target.value;
              return content;
            })
          }
        />
      </Labeled>
    </div>
  );
}
