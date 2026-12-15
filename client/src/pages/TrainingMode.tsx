import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Shuffle, Trophy } from 'lucide-react';
import type { DragDropPlacements, ProgressData, Question } from '../types';
import { QuestionCard } from '../components/QuestionCard';
import {
  evaluateDragDrop,
  evaluateMcq,
  isQuestionAnswered,
  shuffleQuestionSession,
} from '../utils/quiz';
import { api } from '../api';

interface TrainingModeProps {
  questions: Question[];
  title?: string;
  subtitle?: string;
  progress: ProgressData;
  onRefreshProgress: () => Promise<void>;
  onBack?: () => void;
}

export const TrainingMode: React.FC<TrainingModeProps> = ({
  questions,
  title = 'Mode Entraînement Libre',
  subtitle = 'Questions & choix mélangés · Correction immédiate + explications EN/FR',
  progress,
  onRefreshProgress,
  onBack,
}) => {
  const [sessionKey, setSessionKey] = useState(0);
  const sessionQuestions = useMemo(
    () => shuffleQuestionSession(questions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questions, sessionKey]
  );

  const [index, setIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [ddMap, setDdMap] = useState<Record<string, DragDropPlacements>>({});
  const [submittedMap, setSubmittedMap] = useState<Record<string, boolean>>({});
  const [resultMap, setResultMap] = useState<Record<string, boolean>>({});
  const [favOverrides, setFavOverrides] = useState<Record<string, boolean>>({});
  const [noteOverrides, setNoteOverrides] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);

  const current = sessionQuestions[index];
  const answeredCount = Object.keys(submittedMap).length;
  const correctCount = Object.values(resultMap).filter(Boolean).length;

  const restartSession = () => {
    setSessionKey((k) => k + 1);
    setIndex(0);
    setSelectedMap({});
    setDdMap({});
    setSubmittedMap({});
    setResultMap({});
    setFinished(false);
  };

  if (sessionQuestions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
          Aucune question ne correspond à cette sélection.
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white"
          >
            Modifier les filtres
          </button>
        )}
      </div>
    );
  }

  if (finished) {
    const pct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white">
          <Trophy className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Session terminée !</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Votre progression et vos erreurs ont été enregistrées sur votre compte.
        </p>

        <div className="my-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/70">
            <div className="text-2xl font-extrabold text-cyan-600 dark:text-cyan-400">{pct}%</div>
            <div className="text-xs text-slate-500">Réussite</div>
          </div>
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/70">
            <div className="text-2xl font-extrabold text-emerald-500">{correctCount}</div>
            <div className="text-xs text-slate-500">Correctes</div>
          </div>
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/70">
            <div className="text-2xl font-extrabold text-rose-500">{answeredCount - correctCount}</div>
            <div className="text-xs text-slate-500">Erreurs</div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={restartSession}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-cyan-400"
          >
            <Shuffle className="h-4 w-4" />
            Relancer (nouveau mélange)
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Changer les filtres
            </button>
          )}
        </div>
      </div>
    );
  }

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

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const ok =
      current.type === 'drag_drop'
        ? evaluateDragDrop(current, dd)
        : evaluateMcq(current, sel);

    setSubmittedMap((prev) => ({ ...prev, [current.id]: true }));
    setResultMap((prev) => ({ ...prev, [current.id]: ok }));
    try {
      await api.recordAttempt(current.id, ok, 'training');
      void onRefreshProgress();
    } catch {
      // Non bloquant
    }
  };

  const handleNext = () => {
    if (index + 1 < sessionQuestions.length) {
      setIndex(index + 1);
    } else {
      setFinished(true);
    }
  };

  const handlePrev = () => {
    if (index > 0) setIndex(index - 1);
  };

  const handleToggleFav = async () => {
    const next = !isFavorite;
    setFavOverrides((prev) => ({ ...prev, [current.id]: next }));
    await api.setFavorite(current.id, next);
    void onRefreshProgress();
  };

  const handleSaveNote = async (text: string) => {
    setNoteOverrides((prev) => ({ ...prev, [current.id]: text }));
    await api.setNote(current.id, text);
    void onRefreshProgress();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Header session */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">{title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs">
            <div className="font-bold text-slate-900 dark:text-white">
              Question {index + 1} / {sessionQuestions.length}
            </div>
            <div className="text-emerald-600 dark:text-emerald-400">
              {correctCount} juste{correctCount > 1 ? 's' : ''} sur {answeredCount}
            </div>
          </div>
          <button
            type="button"
            onClick={restartSession}
            title="Mélanger et recommencer"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:border-cyan-400 hover:text-cyan-600 dark:border-slate-700 dark:text-slate-300"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Barre de progression */}
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all"
          style={{ width: `${((index + 1) / sessionQuestions.length) * 100}%` }}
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
        onToggleFavorite={handleToggleFav}
        note={note}
        onSaveNote={handleSaveNote}
        onSubmitShortcut={handleSubmit}
        onNextShortcut={handleNext}
        onPrevShortcut={handlePrev}
      />

      {/* Footer Contrôles */}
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

        <div className="hidden text-xs text-slate-400 md:block">
          Raccourcis : <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">1-6</kbd> choisir ·{' '}
          <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">Entrée</kbd> valider/suivante ·{' '}
          <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">T</kbd> traduire FR ·{' '}
          <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">F</kbd> favori
        </div>

        {!isSubmitted ? (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Valider
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            {index + 1 === sessionQuestions.length ? 'Voir le bilan' : 'Question suivante'}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
