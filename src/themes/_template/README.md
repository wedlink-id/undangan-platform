# Kerangka keluarga tema (`_template`)

SOP singkat (docs/12 §6):

1. Salin folder ini menjadi `src/themes/{slug}/` (slug huruf kecil, pakai tanda hubung).
2. Isi `manifest.ts`:
   - `slug`, `name`, `family` (keluarga, bukan varian), `opening` (lihat docs/19).
   - `colorways` 3–5 varian; varian pertama = default. `swatches` 2–4 warna.
   - `layouts` **hanya** id preset yang benar-benar kamu implementasikan.
   - `tags`, `releasedAt`, `flexible`, `eventTypes`, `ornamentKind`, `motionSignature`.
3. Implementasikan `sections.tsx` (opsional; fallback `_shared`) dan hormati `layout`.
4. Daftarkan di `src/themes/_core/registry.ts` (manifest + loader lazy).
5. `pnpm themes:check` → kontras WCAG, aset, budget bundle, aturan "berbeda" docs/19 §B.
6. `pnpm themes:mockups` (server harus jalan) → `public/themes/{slug}/mockups/*.webp`.
7. QA `docs/10-CHECKLIST-QA.md` bagian B pada 360/390/430px.
