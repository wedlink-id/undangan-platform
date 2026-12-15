#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Pemindai string Indonesia yang masih hardcode di `src/` (Fase 17 bagian 1).
 *
 * Heuristik: teks JSX (`>Teks<`) yang mengandung kata umum bahasa Indonesia.
 * Bukan parser sempurna — tujuannya menjaga jumlahnya tidak bertambah dan
 * menunjukkan berkas mana yang perlu dipindah ke `src/lib/i18n/{id,en}.json`.
 *
 * Pakai: `node scripts/i18n-scan.mjs` atau `--json`.
 */
import fs from 'node:fs';
import path from 'node:path';

const WORD =
  /\b(dan|yang|untuk|dengan|tidak|belum|sudah|akan|dari|pada|atau|anda|kamu|silakan|pilih|simpan|hapus|tambah|ubah|buka|tutup|kirim|nama|tanggal|acara|tamu|undangan|mempelai|lagu|foto|warna|tema|pengaturan|bantuan|biaya|harga|paket|jam|menit|hari|ini|itu|juga|bisa|harus|dulu|lalu|kembali|lanjut|selesai|catatan|jumlah|status|bahasa|riwayat|versi|privasi|ekspor|impor|grup|kelompok|daftar|cari|tetap|masih|hanya|semua|setiap|lebih|kurang|baru|lama|cepat|otomatis|manual|aman|mudah|penting|wajib|opsional)\b/i;

const ROOTS = ['src/components', 'src/app', 'src/themes', 'src/features'];

export function scanHardcodedStrings(root = process.cwd()) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dev') continue;
        walk(rel);
      } else if (/\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name)) {
        files.push(rel);
      }
    }
  };
  for (const dir of ROOTS) {
    if (fs.existsSync(path.join(root, dir))) walk(dir);
  }

  const counts = {};
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    let count = 0;
    for (const match of source.matchAll(/>\s*([A-Za-z][^<>{}\n]{3,120})\s*</g)) {
      const text = match[1].trim();
      if (!text || !WORD.test(text)) continue;
      if (text.startsWith('http') || text.includes('@')) continue;
      count += 1;
    }
    if (count > 0) counts[file.split(path.sep).join('/')] = count;
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { total, counts, files: files.length };
}

const invokedDirectly = (process.argv[1] ?? '').split(/[\\/]/).pop() === 'i18n-scan.mjs';

if (invokedDirectly) {
  const result = scanHardcodedStrings();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const rows = Object.entries(result.counts).sort((a, b) => b[1] - a[1]);
    console.log(`Total string Indonesia hardcode: ${result.total} di ${rows.length} berkas`);
    for (const [file, count] of rows.slice(0, 40)) console.log(String(count).padStart(4), file);
  }
}
