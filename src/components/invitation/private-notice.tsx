import { PhoneFrame } from '@/components/invitation/PhoneFrame';

/**
 * Halaman netral untuk undangan privat tanpa kode tamu yang valid (Fase 16).
 *
 * Tidak memuat nama mempelai, tanggal, tema, foto, atau jumlah tamu — hanya
 * memberi tahu bahwa undangan ini privat dan cara membukanya.
 */
export function PrivateNotice({ slug }: { slug: string }) {
  return (
    <PhoneFrame>
      <main
        data-testid="private-notice"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#fdf2f4] to-white px-6 text-center"
      >
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-full bg-white text-2xl shadow-sm"
        >
          🔒
        </span>
        <div className="space-y-1">
          <h1 className="font-display text-xl">Undangan ini privat</h1>
          <p className="text-muted text-sm">
            Isi undangan hanya bisa dibuka lewat tautan personal yang dikirim pemilik undangan.
          </p>
        </div>
        <p className="text-muted max-w-xs text-xs">
          Sudah punya tautan dari mempelai? Buka tautan itu apa adanya (biasanya berakhiran kode
          unik), atau minta tautan baru kepada pemilik undangan.
        </p>
        <p className="text-muted text-[0.65rem]">
          Alamat halaman: <span className="font-mono">/{slug}</span>
        </p>
      </main>
    </PhoneFrame>
  );
}
