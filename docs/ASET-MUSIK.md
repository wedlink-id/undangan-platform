# Aset Musik Bawaan — daftar yang perlu disediakan

Pustaka musik di `src/lib/music/library.ts` sudah berisi metadata (judul, mood,
paket minimum), tetapi **berkas audio belum ada**. Sampai MP3 diunggah, tombol
musik tidak menghasilkan suara (gagal senyap, tanpa error ke tamu).

Letakkan berkas di `public/audio/library/` dengan nama persis seperti `url` di
`MUSIC_LIBRARY`:

| Berkas | Judul | Mood | Paket min. | Durasi disarankan |
|---|---|---|---|---|
| `sunset-romance.mp3` | Sunset Romance | romantis | Basic | 2–3 menit, loop-able |
| `gentle-piano.mp3` | Gentle Piano | tenang | Basic | 2–3 menit |
| `wedding-strings.mp3` | Wedding Strings | elegan | Premium | 2–3 menit |
| `acoustic-morning.mp3` | Acoustic Morning | akustik | Premium | 2–3 menit |

Ketentuan teknis:
- Format MP3, bitrate 128 kbps, sample rate 44.1 kHz, mono/stereo.
- Ukuran ≤ 3 MB per berkas (batas unggah pengguna; pustaka sebaiknya sama).
- Bebas royalti / lisensi jelas (cantumkan sumber di komentar library).
- Tanpa intro panjang: musik mulai langsung setelah tamu menekan "Buka Undangan".

Unggahan musik milik client (Premium+) disimpan pada storage undangan
(`public/uploads/<invitationId>/music/` pada adapter lokal) dan divalidasi
server: MP3, ≤ 3 MB, hanya paket Premium ke atas.
