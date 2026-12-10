'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import type { CatalogTheme } from '@/lib/catalog/types';
import {
  QUIZ_QUESTIONS,
  isQuizComplete,
  quizFilterHref,
  recommendThemes,
  type QuizAnswers,
} from '@/lib/catalog/quiz';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { cn } from '@/lib/utils';

const t = getTranslator('id');

/**
 * Kuis pencari tema 3 pertanyaan (Fase 26B, docs/22 §2).
 *
 * Satu pertanyaan per layar agar nyaman di HP. Skor & rekomendasi dihitung oleh
 * fungsi murni `lib/catalog/quiz` dari jawaban; UI tidak menyimpan bobot.
 */
export function ThemeQuiz({ themes }: { themes: CatalogTheme[] }) {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0);

  const total = QUIZ_QUESTIONS.length;
  const done = step >= total;
  const question = done ? undefined : QUIZ_QUESTIONS[step];
  const currentAnswer = question ? answers[question.id] : undefined;
  const complete = isQuizComplete(answers);

  const results = useMemo(
    () => (done && complete ? recommendThemes(themes, answers) : []),
    [done, complete, themes, answers],
  );

  const pick = (questionId: string, optionId: string) => {
    setAnswers((current) => ({ ...current, [questionId]: optionId }));
  };

  const restart = () => {
    setAnswers({});
    setStep(0);
  };

  return (
    <div
      data-testid="theme-quiz"
      className="rounded-[24px] border border-black/[0.07] bg-white p-5 shadow-[0_18px_40px_-34px_rgba(0,0,0,0.45)] sm:p-7"
    >
      {!done ? (
        <div data-testid="quiz-question">
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted text-[0.62rem] font-semibold tracking-[0.2em] uppercase">
              {t('catalog.quizStep', { current: step + 1, total })}
            </p>
            <div className="flex gap-1" aria-hidden="true">
              {QUIZ_QUESTIONS.map((item, index) => (
                <span
                  key={item.id}
                  className={cn(
                    'h-1.5 w-6 rounded-full',
                    index <= step ? 'bg-[#e11d48]' : 'bg-black/10',
                  )}
                />
              ))}
            </div>
          </div>

          <h2 className="font-display mt-3 text-2xl leading-tight">{question?.prompt}</h2>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {question?.options.map((option) => {
              const selected = currentAnswer === option.id;
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    data-testid={`quiz-option-${question.id}-${option.id}`}
                    aria-pressed={selected}
                    onClick={() => pick(question.id, option.id)}
                    className={cn(
                      'min-h-11 w-full rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-colors',
                      selected
                        ? 'border-[#e11d48] bg-[#e11d48] text-white'
                        : 'border-black/10 bg-white hover:border-black/30',
                    )}
                  >
                    {option.label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0}
              data-testid="quiz-back"
              className="min-h-10 rounded-full px-4 text-xs font-semibold text-black/60 disabled:opacity-40"
            >
              {t('catalog.quizBack')}
            </button>
            <button
              type="button"
              onClick={() => setStep((current) => current + 1)}
              disabled={!currentAnswer}
              data-testid="quiz-next"
              className="min-h-11 rounded-full bg-[#1a1a1a] px-6 text-sm font-semibold text-white disabled:opacity-40"
            >
              {step === total - 1 ? t('catalog.quizSeeResults') : t('catalog.quizNext')}
            </button>
          </div>
        </div>
      ) : (
        <div data-testid="quiz-result">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl leading-tight">
                {t('catalog.quizResultTitle')}
              </h2>
              <p className="text-muted mt-1 max-w-xl text-xs">{t('catalog.quizResultNote')}</p>
            </div>
            <button
              type="button"
              onClick={restart}
              data-testid="quiz-restart"
              className="min-h-10 rounded-full border border-black/15 px-4 text-xs font-semibold"
            >
              {t('catalog.quizRestart')}
            </button>
          </div>

          {results.length > 0 ? (
            <>
              <ul
                className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3"
                data-testid="quiz-results-grid"
              >
                {results.map((theme, index) => (
                  <li key={theme.slug}>
                    <CatalogCard theme={theme} priority={index < 2} testIdPrefix="quiz-card" />
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={quizFilterHref(answers)}
                  data-testid="quiz-filter-link"
                  className="inline-flex min-h-11 items-center rounded-2xl bg-[#e11d48] px-5 text-sm font-semibold text-white"
                >
                  {t('catalog.quizFilterCta')}
                </Link>
                <Link
                  href="/design"
                  className="inline-flex min-h-11 items-center rounded-2xl border border-black/15 bg-white px-5 text-sm font-semibold"
                >
                  {t('catalog.backToCatalog')}
                </Link>
              </div>
            </>
          ) : (
            <p className="text-muted mt-4 text-sm" data-testid="quiz-empty">
              {t('catalog.quizEmpty')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
