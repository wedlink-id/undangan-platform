import type { Metadata } from 'next';
import { moderateReviewAction } from '@/features/reviews/actions';
import { listAllReviews } from '@/lib/reviews/store';

export const metadata: Metadata = { title: 'Ulasan · Admin', robots: { index: false } };

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Menunggu',
  approved: 'Tayang',
  rejected: 'Ditolak',
};

/**
 * Moderasi ulasan (docs/14 §4). Admin menyetujui atau menolak; hanya yang
 * disetujui tampil di /testimoni dan beranda.
 */
export default function AdminReviewsPage() {
  const reviews = listAllReviews();
  const pending = reviews.filter((review) => review.status === 'pending');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl">Moderasi ulasan</h2>
        <p className="text-muted text-sm">
          {reviews.length} ulasan masuk · {pending.length} menunggu pemeriksaan
        </p>
      </div>

      {reviews.length === 0 ? (
        <p
          data-testid="admin-reviews-empty"
          className="text-muted rounded-2xl border border-dashed border-black/10 p-6 text-center text-sm"
        >
          Belum ada ulasan yang dikirim. Ulasan dari pengunjung akan muncul di sini.
        </p>
      ) : (
        <ul className="space-y-2" data-testid="admin-reviews-list">
          {reviews.map((review) => (
            <li
              key={review.id}
              data-testid={`admin-review-${review.id}`}
              className="bg-surface rounded-2xl border border-black/5 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">
                    {review.name} ·{' '}
                    <span className="text-[#c9a24b]">{'★'.repeat(review.stars)}</span>
                  </p>
                  <p className="text-muted text-[0.65rem]">
                    {review.month}
                    {review.invitationCode ? ` · ${review.invitationCode}` : ''} ·{' '}
                    {STATUS_LABEL[review.status] ?? review.status}
                  </p>
                </div>
                {review.status !== 'pending' ? (
                  <span className="text-muted rounded-full bg-black/[0.06] px-2 py-0.5 text-[0.55rem] font-semibold tracking-wide uppercase">
                    {STATUS_LABEL[review.status] ?? review.status}
                  </span>
                ) : (
                  <div className="flex gap-1.5">
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <button
                        type="submit"
                        data-testid={`approve-${review.id}`}
                        className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Setujui
                      </button>
                    </form>
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <button
                        type="submit"
                        className="rounded-xl border border-black/10 px-3 py-1.5 text-xs font-semibold"
                      >
                        Tolak
                      </button>
                    </form>
                  </div>
                )}
              </div>
              <p className="mt-2 text-[0.8rem] leading-relaxed">“{review.quote}”</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
