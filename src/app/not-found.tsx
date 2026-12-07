import Link from 'next/link';

/** 404 umum (undangan tidak ada / belum aktif). */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <p className="text-muted text-[0.65rem] tracking-[0.3em] uppercase">Undangan Digital</p>
      <h1 className="font-display text-3xl leading-tight">Undangan tidak ditemukan</h1>
      <p className="text-muted text-sm leading-relaxed">
        Tautan mungkin salah ketik, undangan sudah kedaluwarsa, atau belum diaktifkan oleh
        pemiliknya. Silakan periksa kembali tautan yang Anda terima.
      </p>

      <div className="flex flex-col gap-2 pt-2">
        <Link
          href="/"
          className="bg-primary inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold text-white"
        >
          Kembali ke beranda
        </Link>
        <Link href="/design" className="text-muted text-xs underline underline-offset-4">
          Lihat katalog tema
        </Link>
      </div>
    </main>
  );
}
