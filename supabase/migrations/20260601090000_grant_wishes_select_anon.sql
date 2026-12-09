-- Undangan publik perlu membaca ucapan yang sudah disetujui.
-- Sebelumnya `anon` hanya diberi INSERT, sehingga daftar ucapan di halaman
-- undangan gagal dengan 42501 (permission denied for table wishes).
-- Baris tetap dibatasi RLS: hanya `is_approved = true` yang terlihat.
grant select on public.wishes to anon;
