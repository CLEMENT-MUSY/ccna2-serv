import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Grid3X3,
  ListOrdered,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import type { DragDropPlacements, ProgressData, Question } from '../types';
import { QuestionCard } from '../components/QuestionCard';
import {
  evaluateDragDrop,
  evaluateMcq,
  isQuestionAnswered,
  shuffleArray,
} from '../utils/quiz';
import { api } from '../api';

interface SequentialModeProps {
  questions: Question[];
  progress: ProgressData;
  onRefreshProgress: () => Promise<void>;
}

const SEQ_STORAGE_KEY = 'ccna2_sequential_index';

export const SequentialMode: React.FC<SequentialModeProps> = ({
  questions,
  progress,
  onRefreshProgress,
}) => {
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const orderedQuestions = useMemo(() => {
    const sorted = [...questions].sort((a, b) => a.number - b.number);
    if (!shuffleOptions) return sorted;
    return sorted.map((q) => {
      if (q.type === 'drag_drop' && q.dragDrop) {
        return {
          ...q,
          dragDrop: {
            ...q.dragDrop,
            items: shuffleArray(q.dragDrop.items),
          },
        };
      }
      if (q.options) {
        return { ...q, options: shuffleArray(q.options) };
      }
      return q;
    });
  }, [questions, shuffleOptions]);

  const [index, setIndex] = useState<number>(() => {
    const saved = Number(localStorage.getItem(SEQ_STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < questions.length) {
      return saved;
    }
    return 0;
  });

  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [ddMap, setDdMap] = useState<Record<string, DragDropPlacements>>({});
  const [submittedMap, setSubmittedMap] = useState<Record<string, boolean>>({});
  const [resultMap, setResultMap] = useState<Record<string, boolean>>({});
  const [favOverrides, setFavOverrides] = useState<Record<string, boolean>>({});
  const [noteOverrides, setNoteOverrides] = useState<Record<string, string>>({});

  useEffect(() => {
    localStorage.setItem(SEQ_STORAGE_KEY, String(index));
  }, [index]);

  const current = orderedQuestions[index];
  if (!current) return null;

  const sel = selectedMap[current.id] || [];
  const dd = ddMap[current.id] || {};
  const isSubmitted = Boolean(submittedMap[current.id]);
  const isCorrect = resultMap[current.id];
  const canSubmit = !isSubmitted && isQuestionAnswered(current, sel, dd);

  const isFavorite =
    favOverrides[current.id] !== undefined
      ? favOverrides[current.id]
      : Boolean(progress.questionStats[current.id]?.isFavorite);

  const note =
    noteOverrides[current.id] !== undefined
      ? noteOverrides[current.id]
      : progress.questionStats[current.id]?.note || '';

  const sessionAnswered = Object.keys(submittedMap).length;
  const sessionCorrect = Object.values(resultMap).filter(Boolean).length;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const ok =
      current.type === 'drag_drop'
        ? evaluateDragDrop(current, dd)
        : evaluateMcq(current, sel);

    setSubmittedMap((prev) => ({ ...prev, [current.id]: true }));
    setResultMap((prev) => ({ ...prev, [current.id]: ok }));
    try {
      await api.recordAttempt(current.id, ok, 'sequential');
      void onRefreshProgress();
    } catch {
      // non bloquant
    }
  };

  const handleNext = () => {
    if (index + 1 < orderedQuestions.length) {
      setIndex(index + 1);
    }
  };

  const handlePrev = () => {
    if (index > 0) {
      setIndex(index - 1);
    }
  };

  const handleJumpByNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpInput.trim());
    if (!Number.isFinite(num)) return;
    // Chercher le numéro exact du site (#1..#174), sinon le plus proche
    const exactIdx = orderedQuestions.findIndex((q) => q.number === num);
    if (exactIdx !== -1) {
      setIndex(exactIdx);
      setJumpInput('');
      return;
    }
    const nextIdx = orderedQuestions.findIndex((q) => q.number > num);
    if (nextIdx !== -1) {
      setIndex(nextIdx);
      setJumpInput('');
    }
  };

  const retryCurrentQuestion = () => {
    setSelectedMap((p) => ({ ...p, [current.id]: [] }));
    setDdMap((p) => ({ ...p, [current.id]: {} }));
    setSubmittedMap((p) => {
      const next = { ...p };
      delete next[current.id];
      return next;
    });
    setResultMap((p) => {
      const next = { ...p };
      delete next[current.id];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* En-tête Mode Ordre du site */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white">
            <ListOrdered className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              Mode Ordre du site (#1 → #{orderedQuestions[orderedQuestions.length - 1]?.number})
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Question {index + 1}/{orderedQuestions.length} (ITExamAnswers #{current.number}) · Reprise auto activée
              {sessionAnswered > 0 ? ` · Session : ${sessionCorrect}/${sessionAnswered}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleJumpByNumber} className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={174}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Aller à #"
              className="w-24 rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-cyan-500 hover:text-white dark:bg-slate-800 dark:text-slate-200"
            >
              Go
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShuffleOptions((v) => !v)}
            title="Mélanger uniquement l'ordre des choix de réponse"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              shuffleOptions
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Choix mélangés</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showGrid
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>Liste ({orderedQuestions.length})</span>
          </button>
        </div>
      </div>

      {/* Grille d'accès direct aux 172 questions dans l'ordre du site */}
      {showGrid && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Cliquez sur un numéro ITExamAnswers pour y accéder :</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500/60" /> Réussie
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500/60" /> Erreur
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-cyan-500" /> Actuelle
              </span>
            </div>
          </div>
          <div className="grid max-h-56 grid-cols-8 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-12 md:grid-cols-16">
            {orderedQuestions.map((q, i) => {
              const st = progress.questionStats[q.id];
              const isCurrent = i === index;
              let cls =
                'border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400';
              if (isCurrent) {
                cls = 'border-cyan-500 bg-cyan-500 text-white ring-2 ring-cyan-500/30';
              } else if (resultMap[q.id] === true || st?.lastCorrect === true) {
                cls = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
              } else if (resultMap[q.id] === false || st?.lastCorrect === false) {
                cls = 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setIndex(i);
                    setShowGrid(false);
                  }}
                  title={`#${q.number} — M${q.moduleNumber} ${q.moduleNameFr}`}
                  className={`rounded-lg border py-1.5 font-mono text-xs font-bold transition ${cls}`}
                >
                  {q.number}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Barre de progression */}
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all"
          style={{ width: `${((index + 1) / orderedQuestions.length) * 100}%` }}
        />
      </div>

      {/* Carte Question */}
      <QuestionCard
        question={current}
        selectedOptionIds={sel}
        onSelectOptions={(ids) => setSelectedMap((p) => ({ ...p, [current.id]: ids }))}
        dragDropPlacements={dd}
        onChangeDragDrop={(next) => setDdMap((p) => ({ ...p, [current.id]: next }))}
        submitted={isSubmitted}
        isCorrect={isCorrect}
        isFavorite={isFavorite}
        onToggleFavorite={async () => {
          const next = !isFavorite;
          setFavOverrides((p) => ({ ...p, [current.id]: next }));
          await api.setFavorite(current.id, next);
          void onRefreshProgress();
        }}
        note={note}
        onSaveNote={async (text) => {
          setNoteOverrides((p) => ({ ...p, [current.id]: text }));
          await api.setNote(current.id, text);
          void onRefreshProgress();
        }}
        onSubmitShortcut={handleSubmit}
        onNextShortcut={handleNext}
        onPrevShortcut={handlePrev}
      />

      {/* Contrôles bas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={index === 0}
          onClick={handlePrev}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Précédente
        </button>

        <div className="flex items-center gap-2">
          {isSubmitted && (
            <button
              type="button"
              onClick={retryCurrentQuestion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Refaire cette question
            </button>
          )}

          {!isSubmitted ? (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              Valider
            </button>
          ) : (
            <button
              type="button"
              disabled={index + 1 >= orderedQuestions.length}
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-40"
            >
              {index + 1 < orderedQuestions.length
                ? `Suivante (#${orderedQuestions[index + 1].number})`
                : 'Fin de la liste'}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
