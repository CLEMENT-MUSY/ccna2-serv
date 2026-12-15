import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Languages,
  Layers,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import type { ModuleInfo, ProgressData, Question } from '../types';
import { api } from '../api';
import { formatSrsInterval, shuffleArray } from '../utils/quiz';

interface FlashcardsModeProps {
  questions: Question[];
  modules: ModuleInfo[];
  progress: ProgressData;
  onRefreshProgress: () => Promise<void>;
}

export const FlashcardsMode: React.FC<FlashcardsModeProps> = ({
  questions,
  modules,
  progress,
  onRefreshProgress,
}) => {
  const [moduleFilter, setModuleFilter] = useState<number>(0); // 0 = tous
  const [includeNew, setIncludeNew] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [showFr, setShowFr] = useState(false);
  const [showChoicesHint, setShowChoicesHint] = useState(false);
  const [reviewedThisSession, setReviewedThisSession] = useState(0);
  const [queueSeed, setQueueSeed] = useState(0);

  const queue = useMemo(() => {
    const nowIso = new Date().toISOString();
    const filtered = questions.filter(
      (q) => moduleFilter === 0 || q.moduleNumber === moduleFilter
    );

    const due: Question[] = [];
    const unseen: Question[] = [];

    for (const q of filtered) {
      const card = progress.srsCards[q.id];
      if (card) {
        if (card.dueAt <= nowIso) {
          due.push(q);
        }
      } else if (includeNew) {
        unseen.push(q);
      }
    }

    // Priorité aux cartes échues (les plus anciennes d'abord), puis nouvelles mélangées
    due.sort((a, b) =>
      (progress.srsCards[a.id]?.dueAt || '').localeCompare(progress.srsCards[b.id]?.dueAt || '')
    );
    return [...due, ...shuffleArray(unseen)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, moduleFilter, includeNew, queueSeed]);

  const [cursor, setCursor] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setCursor(0);
    setFlipped(false);
    setShowChoicesHint(false);
  }, [moduleFilter, includeNew, queueSeed]);

  const current = queue[cursor];

  const handleRate = async (rating: 1 | 2 | 3 | 4) => {
    if (!current || submitting) return;
    setSubmitting(true);
    try {
      await api.reviewSrs(current.id, rating);
      setReviewedThisSession((c) => c + 1);
      setFlipped(false);
      setShowChoicesHint(false);
      setCursor((idx) => idx + 1);
      void onRefreshProgress();
    } finally {
      setSubmitting(false);
    }
  };

  // Raccourcis clavier (Espace = retourner, 1-4 = évaluer, T = FR)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (!current) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        void handleRate(Number(e.key) as 1 | 2 | 3 | 4);
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        setShowFr((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const currentSrs = current ? progress.srsCards[current.id] : undefined;
  const currentFav = current ? Boolean(progress.questionStats[current.id]?.isFavorite) : false;

  const previewNext = (rating: 1 | 2 | 3 | 4): string => {
    const reps = currentSrs?.repetitions ?? 0;
    const interval = currentSrs?.intervalDays ?? 0;
    const ease = currentSrs?.easeFactor ?? 2.5;
    if (rating === 1) return '~10 min';
    if (rating === 2) return formatSrsInterval(reps === 0 ? 0.5 : Math.max(1, interval * 1.2));
    if (rating === 3) {
      if (reps === 0) return '1 jour';
      if (reps === 1) return '4 jours';
      return formatSrsInterval(interval * ease);
    }
    if (reps === 0) return '4 jours';
    if (reps === 1) return '7 jours';
    return formatSrsInterval(interval * ease * 1.3);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header + Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              Flashcards & Répétition Espacée (SM-2)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {queue.length - cursor > 0 ? `${queue.length - cursor} carte(s) en file` : 'File terminée'} ·{' '}
              {reviewedThisSession} révisée{reviewedThisSession > 1 ? 's' : ''} cette session
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value={0}>Tous les modules</option>
            {modules
              .filter((m) => m.count > 0)
              .map((m) => (
                <option key={m.number} value={m.number}>
                  M{m.number} · {m.nameFr}
                </option>
              ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeNew}
              onChange={(e) => setIncludeNew(e.target.checked)}
              className="accent-emerald-500"
            />
            Inclure nouvelles
          </label>
        </div>
      </div>

      {!current ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-500" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Toutes les cartes dues sont à jour !
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Revenez plus tard ou réinitialisez la file pour continuer à mémoriser les nouvelles cartes.
          </p>
          <button
            type="button"
            onClick={() => {
              setIncludeNew(true);
              setQueueSeed((s) => s + 1);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <RotateCcw className="h-4 w-4" />
            Recharger la file
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
          {/* Meta */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Module {current.moduleNumber} · {current.moduleNameFr}
              </span>
              <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                #{current.number}
              </span>
              {currentSrs ? (
                <span className="rounded-lg bg-indigo-500/10 px-2 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                  Répétitions : {currentSrs.repetitions} · Intervalle : {formatSrsInterval(currentSrs.intervalDays)}
                </span>
              ) : (
                <span className="rounded-lg bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
                  Nouvelle carte
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFr((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  showFr
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                FR
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.setFavorite(current.id, !currentFav);
                  void onRefreshProgress();
                }}
                className={`rounded-lg border p-1.5 ${
                  currentFav
                    ? 'border-amber-400 bg-amber-400/15 text-amber-500'
                    : 'border-slate-200 text-slate-400 dark:border-slate-700'
                }`}
              >
                <Star className={`h-4 w-4 ${currentFav ? 'fill-amber-400' : ''}`} />
              </button>
            </div>
          </div>

          {/* RECTO */}
          <div className="whitespace-pre-line text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
            {current.question}
          </div>

          {showFr && current.questionFr && (
            <div className="mt-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-950 dark:text-cyan-100">
              {current.questionFr}
            </div>
          )}

          {current.images && current.images.length > 0 && (
            <div className="mt-4 space-y-2">
              {current.images.map((src) => (
                <img
                  key={src}
                  src={src}
                  alt="Schéma flashcard"
                  className="mx-auto max-h-80 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-700"
                />
              ))}
            </div>
          )}

          {/* Indice : afficher les choix possibles sans montrer la réponse */}
          {!flipped && current.options && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowChoicesHint((v) => !v)}
                className="text-xs font-semibold text-slate-500 hover:text-cyan-600 dark:text-slate-400"
              >
                {showChoicesHint ? 'Masquer les propositions' : 'Indice : voir les propositions du QCM'}
              </button>
              {showChoicesHint && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {current.options.map((o) => (
                    <li key={o.id}>{o.text}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* VERSO ou Bouton Retourner */}
          {!flipped ? (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-7 py-3 text-sm font-bold text-white shadow-md hover:brightness-110"
              >
                <Eye className="h-4 w-4" />
                Afficher la réponse (Espace)
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Réponse attendue
                </div>

                {current.type === 'drag_drop' && current.dragDrop ? (
                  <div className="space-y-1.5 text-sm text-slate-900 dark:text-slate-100">
                    {current.dragDrop.targets
                      .filter((t) => t.expected.length > 0)
                      .map((t) => (
                        <div key={t.id}>
                          <strong>{t.label}</strong> → {t.expected.join(' • ')}
                        </div>
                      ))}
                  </div>
                ) : (
                  <ul className="space-y-1.5 text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                    {(current.options || [])
                      .filter((o) => current.correctOptionIds?.includes(o.id))
                      .map((o) => (
                        <li key={o.id} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{o.text}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              {(current.explanation || current.explanationFr) && (
                <div className="rounded-xl bg-slate-100 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
                  <div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Explication {showFr && current.explanationFr ? '(FR)' : '(EN)'}
                  </div>
                  {showFr && current.explanationFr ? current.explanationFr : current.explanation}
                </div>
              )}

              {/* Boutons SM-2 */}
              <div>
                <div className="mb-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  Comment avez-vous maîtrisé cette carte ? (Touches 1 à 4)
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { r: 1 as const, label: 'À revoir', sub: previewNext(1), cls: 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300' },
                    { r: 2 as const, label: 'Difficile', sub: previewNext(2), cls: 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300' },
                    { r: 3 as const, label: 'Bien', sub: previewNext(3), cls: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300' },
                    { r: 4 as const, label: 'Facile', sub: previewNext(4), cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300' },
                  ].map((btn) => (
                    <button
                      key={btn.r}
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleRate(btn.r)}
                      className={`rounded-xl border p-3 text-center transition ${btn.cls}`}
                    >
                      <div className="text-sm font-bold">
                        [{btn.r}] {btn.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] opacity-80">{btn.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
