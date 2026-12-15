import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Flame, Play, RotateCcw, Trophy } from 'lucide-react';
import type { DragDropPlacements, ProgressData, Question } from '../types';
import { QuestionCard } from '../components/QuestionCard';
import {
  evaluateDragDrop,
  evaluateMcq,
  formatDuration,
  isQuestionAnswered,
  shuffleQuestionSession,
} from '../utils/quiz';
import { api } from '../api';

interface StreakModeProps {
  questions: Question[];
  progress: ProgressData;
  onRefreshProgress: () => Promise<void>;
}

export const StreakMode: React.FC<StreakModeProps> = ({
  questions,
  progress,
  onRefreshProgress,
}) => {
  const [phase, setPhase] = useState<'intro' | 'playing' | 'gameover'>('intro');
  const [deck, setDeck] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(progress.summary.bestStreak);
  const [elapsed, setElapsed] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [ddPlacements, setDdPlacements] = useState<DragDropPlacements>({});
  const [submitted, setSubmitted] = useState(false);
  const [lastOk, setLastOk] = useState(false);

  useEffect(() => {
    setBestStreak(Math.max(bestStreak, progress.summary.bestStreak));
  }, [progress.summary.bestStreak, bestStreak]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const startRun = () => {
    setDeck(shuffleQuestionSession(questions));
    setIndex(0);
    setStreak(0);
    setElapsed(0);
    setSelectedIds([]);
    setDdPlacements({});
    setSubmitted(false);
    setLastOk(false);
    setPhase('playing');
  };

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25">
          <Flame className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Mode Défi — Série sans erreur
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Enchaînez un maximum de bonnes réponses consécutives sur les 172 questions CCNA 2. La moindre erreur met fin à la série !
        </p>

        <div className="my-6 inline-flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-6 py-3">
          <Trophy className="h-6 w-6 text-amber-500" />
          <div className="text-left">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">Votre record personnel</div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{bestStreak} d’affilée</div>
          </div>
        </div>

        <button
          type="button"
          onClick={startRun}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3.5 text-sm font-bold text-white shadow-md hover:brightness-110"
        >
          <Play className="h-4 w-4" />
          Lancer le défi Speedrun
        </button>
      </div>
    );
  }

  const current = deck[index];
  if (!current) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-8 text-center">
        <Trophy className="mx-auto mb-3 h-14 w-14 text-emerald-500" />
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          INCROYABLE ! Sans-faute absolu ({streak}/{questions.length}) !
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Temps total : {formatDuration(elapsed)}
        </p>
        <button
          type="button"
          onClick={startRun}
          className="mt-5 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          Rejouer
        </button>
      </div>
    );
  }

  const canSubmit = !submitted && isQuestionAnswered(current, selectedIds, ddPlacements);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const ok =
      current.type === 'drag_drop'
        ? evaluateDragDrop(current, ddPlacements)
        : evaluateMcq(current, selectedIds);

    setSubmitted(true);
    setLastOk(ok);
    void api.recordAttempt(current.id, ok, 'streak');

    if (ok) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > bestStreak) {
        setBestStreak(nextStreak);
        void api.updateStreak(nextStreak).then(() => onRefreshProgress());
      }
    } else {
      setPhase('gameover');
      void onRefreshProgress();
    }
  };

  const handleNext = () => {
    if (!submitted || !lastOk) return;
    setIndex((i) => i + 1);
    setSelectedIds([]);
    setDdPlacements({});
    setSubmitted(false);
    setLastOk(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* HUD Streak */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-4">
          <div className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 px-3.5 py-2 text-amber-600 dark:text-amber-400">
            <Flame className="h-5 w-5" />
            <span className="font-mono text-lg font-extrabold">{streak}</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <div>
              Record : <strong className="text-slate-900 dark:text-white">{bestStreak}</strong>
            </div>
            <div className="inline-flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3" /> {formatDuration(elapsed)}
            </div>
          </div>
        </div>

        {phase === 'gameover' && (
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300">
              Série interrompue à {streak} !
            </span>
            <button
              type="button"
              onClick={startRun}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rejouer
            </button>
          </div>
        )}
      </div>

      <QuestionCard
        question={current}
        selectedOptionIds={selectedIds}
        onSelectOptions={setSelectedIds}
        dragDropPlacements={ddPlacements}
        onChangeDragDrop={setDdPlacements}
        submitted={submitted}
        isCorrect={lastOk}
        isFavorite={Boolean(progress.questionStats[current.id]?.isFavorite)}
        onToggleFavorite={async () => {
          const cur = Boolean(progress.questionStats[current.id]?.isFavorite);
          await api.setFavorite(current.id, !cur);
          void onRefreshProgress();
        }}
        onSubmitShortcut={handleSubmit}
        onNextShortcut={phase === 'playing' && submitted && lastOk ? handleNext : undefined}
      />

      <div className="flex justify-end">
        {phase === 'playing' && !submitted && (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Valider
          </button>
        )}

        {phase === 'playing' && submitted && lastOk && (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-500"
          >
            Question suivante (Entrée)
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {phase === 'gameover' && (
          <button
            type="button"
            onClick={startRun}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            Nouvelle tentative
          </button>
        )}
      </div>
    </div>
  );
};
