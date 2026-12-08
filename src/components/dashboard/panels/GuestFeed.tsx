import Link from 'next/link';

export interface FeedItem {
  id: string;
  kind: 'ucapan' | 'buka';
  name: string;
  detail: string;
  at: string;
  pending?: boolean;
}

/**
 * "Kabar terbaru dari tamu" (docs/15 §2). Isinya hanya kejadian yang benar-benar
 * tercatat: ucapan/doa (dengan waktu kirim) dan tamu yang membuka tautan
 * personalnya. Status RSVP tidak punya cap waktu, jadi tidak dikarang di sini.
 */
export function GuestFeed({ items, invitationId }: { items: FeedItem[]; invitationId: string }) {
  return (
    <section
      data-testid="guest-feed"
      className="rounded-card border border-black/5 bg-white p-4 shadow-sm"
      aria-labelledby="guest-feed-title"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="guest-feed-title" className="text-sm font-semibold">
          Kabar terbaru dari tamu
        </h2>
        <Link
          href={`/configuration/${invitationId}?menu=guests&form=ucapan`}
          className="text-primary text-[0.66rem] font-semibold underline underline-offset-4"
        >
          Lihat semua
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-muted mt-2 text-xs leading-relaxed">
          Belum ada kabar. Ucapan dan kunjungan tamu akan muncul di sini begitu terjadi — kami tidak
          menampilkan contoh palsu.
        </p>
      ) : (
        <ul className="mt-2.5 space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              data-testid="guest-feed-item"
              className="flex items-start gap-2 rounded-xl bg-black/[0.03] px-3 py-2"
            >
              <span aria-hidden="true" className="mt-0.5 text-sm">
                {item.kind === 'ucapan' ? '💌' : '👀'}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold">
                  {item.name}
                  {item.pending ? (
                    <span className="text-muted ml-1.5 text-[0.6rem] font-medium">
                      menunggu moderasi
                    </span>
                  ) : null}
                </p>
                <p className="text-muted truncate text-[0.7rem]">{item.detail}</p>
              </div>
              <time
                dateTime={item.at}
                className="text-muted ml-auto shrink-0 text-[0.6rem] tabular-nums"
              >
                {new Date(item.at).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
