'use client';

import { useRef, useState } from 'react';
import { updateSettingsAction } from '@/features/invitations/dashboard-actions';
import { MUSIC_LIBRARY, canUploadOwnMusic, musicAllowedForPlan } from '@/lib/music/library';
import type { MusicConfig, PlanTier } from '@/types/dto';
import { cn } from '@/lib/utils';

export function MusicPicker({
  invitationId,
  plan,
  initialMusic,
}: {
  invitationId: string;
  plan: PlanTier;
  initialMusic: MusicConfig;
}) {
  const [url, setUrl] = useState(initialMusic.url ?? '');
  const [, setTitle] = useState(initialMusic.title ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [previewNote, setPreviewNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const save = async (nextUrl: string, nextTitle: string): Promise<void> => {
    setStatus('saving');
    setMessage(null);
    const result = await updateSettingsAction({
      invitationId,
      music: { url: nextUrl || undefined, title: nextTitle || undefined },
    });
    if (result.status === 'saved') {
      setStatus('saved');
      return;
    }
    setStatus('error');
    setMessage(result.message);
  };

  const uploadOwn = async (file: File): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.set('invitationId', invitationId);
      body.set('kind', 'music');
      body.set('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body });
      const json: unknown = await response.json().catch(() => null);
      const parsed =
        json && typeof json === 'object' && 'url' in json && typeof json.url === 'string'
          ? { url: json.url, error: null as string | null }
          : {
              url: null,
              error:
                json &&
                typeof json === 'object' &&
                'error' in json &&
                typeof json.error === 'string'
                  ? json.error
                  : 'Gagal mengunggah musik.',
            };
      if (!response.ok || !parsed.url) {
        setMessage(parsed.error ?? 'Gagal mengunggah musik.');
        return;
      }
      setUrl(parsed.url);
      setTitle(file.name.replace(/\.mp3$/i, ''));
      await save(parsed.url, file.name.replace(/\.mp3$/i, ''));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const ownUploadAllowed = canUploadOwnMusic(plan);
  const normalized = query.trim().toLowerCase();
  const tracks = MUSIC_LIBRARY.filter(
    (track) =>
      normalized.length === 0 ||
      track.title.toLowerCase().includes(normalized) ||
      track.mood.toLowerCase().includes(normalized),
  );

  /**
   * Pratinjau memakai berkas asli. Berkas pustaka belum tersedia di repo, jadi
   * bila gagal diputar kami katakan apa adanya alih-alih berpura-pura berbunyi.
   */
  const preview = async (trackId: string, url: string): Promise<void> => {
    setPreviewNote(null);
    if (playing === trackId) {
      audioRef.current?.pause();
      setPlaying(null);
      return;
    }
    try {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.src = url;
      await audio.play();
      setPlaying(trackId);
      audio.onended = () => setPlaying(null);
    } catch {
      setPlaying(null);
      setPreviewNote('Berkas contoh lagu ini belum tersedia, jadi belum bisa didengarkan.');
    }
  };

  return (
    <div className="space-y-3" data-testid="music-picker">
      <div>
        <h2 className="text-sm font-semibold">Musik latar</h2>
        <p className="text-muted text-xs">
          Musik mulai diputar setelah tamu menekan &ldquo;Buka Undangan&rdquo;.
        </p>
      </div>

      <label className="block text-[0.7rem] font-semibold" htmlFor="music-search">
        Cari lagu
      </label>
      <input
        id="music-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="judul atau suasana (mis. romantis)"
        data-testid="music-search"
        className="w-full rounded-xl border border-black/10 px-3 py-2 text-xs"
      />

      <p className="text-muted text-[0.68rem]">
        Pilih dari daftar ({MUSIC_LIBRARY.length} lagu) atau unggah lagu sendiri.
      </p>

      <ul className="space-y-1.5">
        <li>
          <button
            type="button"
            onClick={() => {
              setUrl('');
              setTitle('');
              void save('', '');
            }}
            aria-pressed={url === ''}
            className={cn(
              'w-full rounded-xl border px-3 py-2 text-left text-xs',
              url === '' ? 'border-[#e11d48] bg-[#e11d48]/5' : 'border-black/10 bg-white',
            )}
          >
            Tanpa musik
          </button>
        </li>

        {tracks.map((track) => {
          const allowed = musicAllowedForPlan(track, plan);
          const active = url === track.url;
          return (
            <li key={track.id}>
              <button
                type="button"
                disabled={!allowed}
                aria-pressed={active}
                data-testid={`music-${track.id}`}
                onClick={() => {
                  setUrl(track.url);
                  setTitle(track.title);
                  void save(track.url, track.title);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs',
                  active ? 'border-[#e11d48] bg-[#e11d48]/5' : 'border-black/10 bg-white',
                  !allowed && 'text-muted cursor-not-allowed bg-black/[0.03]',
                )}
              >
                <span>
                  <span className="block font-semibold">{track.title}</span>
                  <span className="text-muted text-[0.65rem]">
                    {track.mood} · {track.plan === 'basic' ? 'semua paket' : `mulai ${track.plan}`}
                  </span>
                </span>
                <span className="ml-2 flex shrink-0 items-center gap-1">
                  {allowed ? (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Dengarkan ${track.title}`}
                      data-testid={`music-preview-${track.id}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        void preview(track.id, track.url);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          event.stopPropagation();
                          void preview(track.id, track.url);
                        }
                      }}
                      className="rounded-full border border-black/10 bg-white px-1.5 py-0.5 text-[0.6rem]"
                    >
                      {playing === track.id ? '⏸' : '▶'}
                    </span>
                  ) : null}
                  {!allowed ? <span>🔒</span> : active ? <span>♪</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="space-y-1">
        <p className="text-xs font-semibold">Unggah musik sendiri</p>
        {ownUploadAllowed ? (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              data-testid="upload-music"
              className="rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
            >
              {busy ? 'Mengunggah…' : 'Pilih MP3 (maks 3 MB)'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="audio/mpeg,.mp3"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadOwn(file);
              }}
            />
          </>
        ) : (
          <p className="text-muted text-[0.7rem]">
            🔒 Unggah musik sendiri tersedia mulai paket Premium.
          </p>
        )}
      </div>

      {previewNote ? (
        <p className="text-muted text-[0.68rem]" data-testid="music-preview-note">
          {previewNote}
        </p>
      ) : null}

      <p className="text-muted text-[0.7rem]" role="status" data-testid="music-status">
        {status === 'saving'
          ? 'Menyimpan…'
          : status === 'saved'
            ? 'Musik tersimpan. Muat ulang pratinjau untuk mendengarkan.'
            : message}
      </p>
    </div>
  );
}
