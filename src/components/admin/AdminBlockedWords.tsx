'use client';

import { useState, useTransition } from 'react';
import {
  addBlockedWordAction,
  importBlockedWordsAction,
  removeBlockedWordAction,
} from '@/features/admin/actions';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

type Status = { kind: 'ok' | 'error'; message: string } | null;

/** Kelola kata terlarang: tambah satu, hapus, atau impor banyak baris. */
export function AdminBlockedWords({ words }: { words: string[] }) {
  const [word, setWord] = useState('');
  const [bulk, setBulk] = useState('');
  const [status, setStatus] = useState<Status>(null);
  const [pending, startTransition] = useTransition();

  const run = (task: () => Promise<{ status: string; message: string }>): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await task();
      setStatus({ kind: result.status === 'ok' ? 'ok' : 'error', message: result.message });
    });
  };

  const importWords = (): void => {
    const list = bulk
      .split(/[\n,;]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    run(async () => {
      const result = await importBlockedWordsAction({ words: list });
      if (result.status === 'ok') setBulk('');
      return result;
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-muted text-xs" data-testid="words-count">
        {words.length} {t('admin.words.total')}
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[0.68rem] font-semibold">
          {t('admin.words.add')}
          <input
            value={word}
            onChange={(event) => setWord(event.target.value)}
            data-testid="word-input"
            className="mt-1 w-48 rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          disabled={pending || word.trim().length < 2}
          onClick={() =>
            run(async () => {
              const result = await addBlockedWordAction({ word });
              if (result.status === 'ok') setWord('');
              return result;
            })
          }
          data-testid="word-add"
          className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {t('admin.words.add')}
        </button>
      </div>

      <label className="block text-[0.68rem] font-semibold">
        {t('admin.words.import')}
        <textarea
          value={bulk}
          onChange={(event) => setBulk(event.target.value)}
          rows={4}
          data-testid="words-import-input"
          className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />
      </label>
      <button
        type="button"
        disabled={pending || bulk.trim().length === 0}
        onClick={importWords}
        data-testid="words-import"
        className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50"
      >
        {t('admin.words.import')}
      </button>

      {status ? (
        <p
          role="status"
          data-testid="words-status"
          className={status.kind === 'ok' ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
        >
          {status.message}
        </p>
      ) : null}

      <ul className="flex flex-wrap gap-1.5" data-testid="words-list">
        {words.map((item) => (
          <li
            key={item}
            className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[0.7rem] ring-1 ring-black/5"
          >
            {item}
            <button
              type="button"
              aria-label={`${t('admin.words.remove')} ${item}`}
              data-testid={`word-remove-${item}`}
              disabled={pending}
              onClick={() => run(() => removeBlockedWordAction({ word: item }))}
              className="text-muted hover:text-red-600"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
