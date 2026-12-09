/**
 * Penanda bahwa naskah legal ini adalah draf dan perlu ditinjau profesional
 * hukum sebelum digunakan secara komersial. Tidak memuat klaim hukum yang dikarang
 * (tidak menyebut nomor UU tertentu yang belum diverifikasi).
 *
 * Dipakai di /syarat, /privasi, dan /kontak (docs/10 §G, Fase 24).
 */
export function LegalReviewNotice() {
  return (
    <aside
      role="note"
      aria-label="Catatan status dokumen legal"
      className="mt-4 flex gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-[0.8rem] leading-relaxed text-amber-950"
    >
      <span aria-hidden="true" className="mt-0.5 text-base">
        ⚠️
      </span>
      <p>
        <strong className="font-semibold">Draf — perlu ditinjau.</strong> Naskah ini disusun sebagai
        ringkasan praktis, bukan nasihat hukum. Sebelum dipakai untuk transaksi komersial, mintalah
        peninjauan oleh profesional hukum yang memahami peraturan yang berlaku di wilayah operasi
        Anda.
      </p>
    </aside>
  );
}
