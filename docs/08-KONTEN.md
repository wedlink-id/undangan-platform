# 08 — Konten & Copywriting (Bahasa Indonesia + Inggris)

## 1. Teks cover
- ID: "Kepada Yth. Bapak/Ibu/Saudara/i" → **{Nama Tamu}** → "di tempat" · "Tanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara pernikahan kami."
- EN: "Dear **{Guest Name}**, you are warmly invited to celebrate our wedding."
Sapaan: Bapak, Ibu, Saudara, Saudari, Keluarga, "Bapak/Ibu/Saudara/i".

## 2. Pembuka
**Islami:** "Assalamu'alaikum Warahmatullahi Wabarakatuh. Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan putra-putri kami."
**Umum:** "Dengan penuh syukur dan sukacita, kami mengundang Anda untuk berbagi kebahagiaan di hari pernikahan kami."
**Kristiani:** "Dengan sukacita dan syukur kepada Tuhan, kami mengundang…"

## 3. Ayat & kutipan (preset; verifikasi ulang sebelum rilis)
- QS. Ar-Rum: 21 — "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang."
- QS. Adz-Dzariyat: 49 (berpasang-pasangan).
- Kristiani: 1 Korintus 13:4–7; Kejadian 2:24; Pengkhotbah 4:9.
- Hindu/Bali: kutipan Weda/lontar pilihan.
- Umum: "Cinta tidak membuat dunia berputar. Cinta adalah yang membuat perjalanan itu berharga."
Sediakan dropdown preset + opsi tulis sendiri. Teks Arab disimpan Unicode asli, font Amiri.

## 4. Mempelai
"Putra ke-2 dari Bapak {Ayah} & Ibu {Ibu}" / "Putri pertama dari …". Format nama: *Nama panggilan* (script besar) + nama lengkap + gelar kecil.

## 5. Acara
Akad Nikah · Resepsi · Ngunduh Mantu · Tasyakuran · Pemberkatan · Midodareni · Siraman · Mapag Panganten (sesuai adat). Template zona: WIB/WITA/WIT, "s.d. selesai".

## 6. Love story (contoh struktur)
Pertemuan → Pendekatan → Lamaran → Menuju hari bahagia. Tiap blok 2–3 kalimat. Sediakan tombol **"Bantu tulis dengan AI"** (prompt di 09).

## 7. RSVP & ucapan
Label: "Konfirmasi Kehadiran", "Hadir", "Tidak Hadir", "Masih Ragu", "Jumlah Tamu", "Kirim Ucapan & Doa". Sukses: "Terima kasih, konfirmasi Anda sudah kami terima 🤍".
Filter kata terlarang (daftar editable di admin).

## 8. Amplop digital
"Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Namun jika ingin memberi tanda kasih, dapat melalui:" + rekening/QRIS/alamat.

## 9. Penutup
"Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Atas kehadiran dan doanya, kami ucapkan terima kasih. Wassalamu'alaikum Wr. Wb." / "Kami yang berbahagia, {Mempelai} & Keluarga Besar."

## 10. Template pesan WhatsApp (per tamu)
```
Halo {salutation} {nama} 👋

Dengan penuh sukacita kami mengundang Anda ke pernikahan
*{Pria} & {Wanita}*
📅 {tanggal}
📍 {lokasi}

Buka undangan digital kami di sini:
{link_personal}

Mohon konfirmasi kehadiran melalui undangan tersebut. Terima kasih 🤍
```
Variabel: `{salutation} {nama} {Pria} {Wanita} {tanggal} {lokasi} {link_personal}`. Tombol "Kirim" membuka `https://wa.me/{62xxxx}?text={encodeURIComponent(pesan)}`. Normalisasi nomor: `08xx` → `628xx`.

## 11. i18n
File `lib/i18n/{id,en}.json`. Semua label UI undangan lewat kunci (mis. `cover.dear`). Konten mempelai tidak diterjemahkan otomatis; sediakan field EN opsional.

## 12. Nada & gaya
Hangat, sopan, tidak berlebihan. Hindari singkatan gaul pada teks resmi. Panjang paragraf ≤ 3 kalimat di HP.
