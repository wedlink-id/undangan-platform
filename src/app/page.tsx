import Link from 'next/link';
import { DESIGN_CUSTOM_WA } from '@/lib/contact';
import { getRepositories } from '@/lib/repositories';
import { THEME_MANIFESTS } from '@/themes/_core/registry';

const FEATURES = [
  { title: 'Tema penuh animasi', text: 'Opening gerbang, amplop, taman — semua halus di HP.' },
  { title: 'Link personal tamu', text: 'Nama tamu tampil di cover, lengkap dengan RSVP & ucapan.' },
  {
    title: 'Ganti tema tanpa hilang konten',
    text: 'Konten tersimpan sebagai data, tema hanya kulitnya.',
  },
  { title: 'Editor langsung', text: 'Pratinjau HP real-time saat Anda mengetik.' },
];

export default async function HomePage() {
  const plans = await getRepositories().plans.listActive();
  const cheapest = plans[0];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-script text-primary text-2xl">
          Undangan Digital
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/design" className="text-muted hover:text-ink">
            Desain
          </Link>
          <Link href="/pricelist" className="text-muted hover:text-ink">
            Harga
          </Link>
          <Link
            href="/configuration"
            className="rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2 text-xs font-semibold text-white"
          >
            Masuk
          </Link>
        </nav>
      </header>

      <section className="mt-8 grid items-center gap-6 rounded-[32px] bg-gradient-to-br from-[#e11d48] via-[#ee3a68] to-[#fb7185] p-6 text-white sm:grid-cols-2 sm:p-10">
        <div className="space-y-3">
          <p className="text-[0.65rem] tracking-[0.3em] uppercase opacity-80">
            Undangan pernikahan digital
          </p>
          <h1 className="font-display text-3xl leading-tight text-balance sm:text-4xl">
            Undangan yang terasa seperti hari itu sendiri.
          </h1>
          <p className="max-w-md text-sm leading-relaxed opacity-90">
            Tema beranimasi, link personal per tamu, RSVP, ucapan, amplop digital, dan musik. Dibuat
            untuk HP (360–430px), cepat, dan sopan untuk semua kalangan.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/design"
              className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#e11d48]"
            >
              Lihat desain
            </Link>
            <Link
              href="/configuration"
              className="rounded-2xl bg-white/15 px-5 py-2.5 text-sm font-semibold"
            >
              Mulai buat undangan
            </Link>
          </div>
          {cheapest ? (
            <p className="text-xs opacity-80">
              Mulai{' '}
              {new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0,
              }).format(cheapest.price)}{' '}
              per undangan · trial 3 hari.
            </p>
          ) : null}
        </div>
        <div className="flex justify-center">
          <div className="w-[220px] rounded-[28px] border border-white/30 bg-white/10 p-4 backdrop-blur">
            <p className="text-center text-[0.55rem] tracking-[0.24em] uppercase opacity-80">
              The Wedding Of
            </p>
            <p className="font-script mt-2 text-center text-3xl">Laras &amp; Bima</p>
            <p className="mt-1 text-center text-[0.65rem] opacity-80">12 Juni 2027 · Bandung</p>
            <div className="mt-3 space-y-1 text-[0.6rem] opacity-90">
              <p>Kepada Yth. Bapak/Ibu Budi Santoso</p>
              <p>Akad Nikah · 08.00 WIB</p>
              <p>Resepsi · 11.00 WIB</p>
            </div>
            <div className="mt-3 rounded-xl bg-white/90 py-1.5 text-center text-[0.6rem] font-semibold text-[#e11d48]">
              Buka Undangan
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl">Desain pilihan</h2>
          <Link
            href="/design"
            className="text-primary text-sm font-semibold underline underline-offset-4"
          >
            Semua desain →
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {Object.values(THEME_MANIFESTS).map((theme) => (
            <li key={theme.slug}>
              <Link
                href={`/design/coba/${theme.slug}`}
                className="block overflow-hidden rounded-2xl border border-black/5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className="flex h-32 items-end p-3"
                  style={{
                    background: `linear-gradient(135deg, ${theme.palette[0]} 0%, ${theme.palette[1]} 100%)`,
                  }}
                >
                  <span className="font-script rounded-full bg-white/85 px-2 py-0.5 text-sm text-black/70">
                    {theme.name}
                  </span>
                </div>
                <div className="bg-white p-3">
                  <p className="text-sm font-semibold">{theme.name}</p>
                  <p className="text-muted line-clamp-2 text-xs">{theme.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="rounded-2xl bg-[#f6f1f3] p-4">
            <p className="text-sm font-semibold">{feature.title}</p>
            <p className="text-muted mt-1 text-xs leading-relaxed">{feature.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 rounded-[28px] border border-black/5 bg-white p-6">
        <h2 className="font-display text-xl">Butuh desain khusus?</h2>
        <p className="text-muted mt-1 max-w-xl text-sm">
          Kami membuat tema eksklusif sesuai adat dan cerita Anda. Ceritakan konsepnya lewat
          WhatsApp.
        </p>
        <a
          href={DESIGN_CUSTOM_WA}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Chat desain custom
        </a>
      </section>

      <footer className="text-muted mt-10 border-t border-black/5 pt-4 text-xs">
        Undangan Digital · dibuat dengan Next.js, konten dalam JSON, tema sebagai kulit.
      </footer>
    </main>
  );
}
