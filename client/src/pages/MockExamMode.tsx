import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { DragDropPlacements, ExamDetailItem, ProgressData, Question } from '../types';
import { QuestionCard } from '../components/QuestionCard';
import {
  evaluateDragDrop,
  evaluateMcq,
  formatDuration,
  isQuestionAnswered,
  shuffleQuestionSession,
} from '../utils/quiz';
import { api } from '../api';

interface MockExamModeProps {
  questions: Question[];
  progress: ProgressData;
  onRefreshProgress: () => Promise<void>;
}

export const MockExamMode: React.FC<MockExamModeProps> = ({
  questions,
  progress,
  onRefreshProgress,
}) => {
  const [phase, setPhase] = useState<'setup' | 'running' | 'results'>('setup');
  const [questionCount, setQuestionCount] = useState(60);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(75);
  const [passThreshold, setPassThreshold] = useState(75);

  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [ddMap, setDdMap] = useState<Record<string, DragDropPlacements>>({});
  const [flaggedSet, setFlaggedSet] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(75 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [favOverrides, setFavOverrides] = useState<Record<string, boolean>>({});

  const [examResult, setExamResult] = useState<{
    correctCount: number;
    totalQuestions: number;
    scorePercent: number;
    scoreCisco: number;
    passed: boolean;
    details: ExamDetailItem[];
  } | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  const finishingRef = useRef(false);

  const startExam = () => {
    const count = Math.min(questionCount, questions.length);
    const picked = shuffleQuestionSession(questions).slice(0, count);
    setExamQuestions(picked);
    setIndex(0);
    setSelectedMap({});
    setDdMap({});
    setFlaggedSet(new Set());
    setSecondsLeft(timeLimitMinutes * 60);
    setElapsedSeconds(0);
    setExamResult(null);
    finishingRef.current = false;
    setPhase('running');
  };

  const finishExam = async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    const details: ExamDetailItem[] = examQuestions.map((q) => {
      const sel = selectedMap[q.id] || [];
      const dd = ddMap[q.id] || {};
      const ok = q.type === 'drag_drop' ? evaluateDragDrop(q, dd) : evaluateMcq(q, sel);
      return {
        questionId: q.id,
        isCorrect: ok,
        selectedOptionIds: sel,
        dragDropPlacements: dd,
      };
    });

    const correctCount = details.filter((d) => d.isCorrect).length;
    const totalQuestions = examQuestions.length;
    const scorePercent = Math.round((correctCount / totalQuestions) * 1000) / 10;
    const scoreCisco = Math.round(300 + (correctCount / totalQuestions) * 700);
    const passed = scorePercent >= passThreshold;

    setExamResult({ correctCount, totalQuestions, scorePercent, scoreCisco, passed, details });
    setPhase('results');

    try {
      await api.saveExam({
        totalQuestions,
        correctCount,
        durationSeconds: elapsedSeconds,
        timeLimitSeconds: timeLimitMinutes * 60,
        passThreshold,
        details,
      });
      void onRefreshProgress();
    } catch {
      // Sauvegarde best-effort
    }
  };

  // Timer en cours d'examen
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          void finishExam();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, examQuestions, selectedMap, ddMap]);

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Mode Examen Blanc Cisco CCNA 2
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Conditions réelles : chronomètre, aucune correction immédiate, score sur 1000.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Nombre de questions
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[30, 60, 100, questions.length].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                    questionCount === n
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {n === questions.length ? `Toutes (${n})` : `${n} Q`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Durée limite
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[45, 75, 120, 180].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimeLimitMinutes(m)}
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                    timeLimitMinutes === m
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Seuil de réussite
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[70, 75, 80].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPassThreshold(t)}
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                    passThreshold === t
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {t}% ({Math.round(300 + (t / 100) * 700)}/1000)
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startExam}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
          >
            <Play className="h-4 w-4" />
            Démarrer l’examen blanc ({Math.min(questionCount, questions.length)} questions · {timeLimitMinutes} min)
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'results' && examResult) {
    const filteredReview = examQuestions
      .map((q, i) => ({ q, detail: examResult.details[i], num: i + 1 }))
      .filter((item) => reviewFilter === 'all' || !item.detail.isCorrect);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div
          className={`rounded-2xl border p-6 text-center shadow-sm ${
            examResult.passed
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-rose-500/40 bg-rose-500/10'
          }`}
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-slate-900">
            {examResult.passed ? (
              <Award className="h-8 w-8 text-emerald-500" />
            ) : (
              <AlertTriangle className="h-8 w-8 text-rose-500" />
            )}
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {examResult.passed ? 'Examen réussi ! Félicitations !' : 'Seuil non atteint — Continuez !'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Score Cisco : <strong>{examResult.scoreCisco} / 1000</strong> · {examResult.scorePercent}% (
            {examResult.correctCount}/{examResult.totalQuestions}) · Durée {formatDuration(elapsedSeconds)}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
            >
              <RotateCcw className="h-4 w-4" />
              Nouvel examen blanc
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter(reviewFilter === 'wrong' ? 'all' : 'wrong')}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {reviewFilter === 'wrong'
                ? `Afficher toutes les questions (${examQuestions.length})`
                : `Afficher uniquement les erreurs (${examResult.totalQuestions - examResult.correctCount})`}
            </button>
          </div>
        </div>

        {/* Revue question par question */}
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Correction détaillée ({filteredReview.length} question{filteredReview.length > 1 ? 's' : ''})
          </h3>
          {filteredReview.map(({ q, detail }) => (
            <QuestionCard
              key={q.id}
              question={q}
              selectedOptionIds={detail.selectedOptionIds || []}
              onSelectOptions={() => {}}
              dragDropPlacements={detail.dragDropPlacements || {}}
              onChangeDragDrop={() => {}}
              submitted
              isCorrect={detail.isCorrect}
              isFavorite={Boolean(progress.questionStats[q.id]?.isFavorite)}
              onToggleFavorite={() => {}}
              enableShortcuts={false}
            />
          ))}
        </div>
      </div>
    );
  }

  // Phase RUNNING
  const current = examQuestions[index];
  const answeredCount = examQuestions.filter((q) =>
    isQuestionAnswered(q, selectedMap[q.id] || [], ddMap[q.id] || {})
  ).length;
  const isLowTime = secondsLeft < 300;

  const isFavorite =
    favOverrides[current.id] !== undefined
      ? favOverrides[current.id]
      : Boolean(progress.questionStats[current.id]?.isFavorite);

  const toggleFlag = () => {
    setFlaggedSet((prev) => {
      const next = new Set(prev);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      return next;
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        {/* Barre supérieure examen */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Question {index + 1} sur {examQuestions.length}
            </div>
            <div className="text-xs text-slate-500">
              {answeredCount} répondue{answeredCount > 1 ? 's' : ''} · {flaggedSet.size} marquée{flaggedSet.size > 1 ? 's' : ''}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-sm font-bold ${
                isLowTime
                  ? 'animate-pulse bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatDuration(secondsLeft)}
            </div>
            <button
              type="button"
              onClick={() => void finishExam()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Terminer l’examen
            </button>
          </div>
        </div>

        {/* Question sans correction immédiate */}
        <QuestionCard
          question={current}
          selectedOptionIds={selectedMap[current.id] || []}
          onSelectOptions={(ids) => setSelectedMap((p) => ({ ...p, [current.id]: ids }))}
          dragDropPlacements={ddMap[current.id] || {}}
          onChangeDragDrop={(next) => setDdMap((p) => ({ ...p, [current.id]: next }))}
          submitted={false}
          isFavorite={isFavorite}
          onToggleFavorite={async () => {
            const next = !isFavorite;
            setFavOverrides((p) => ({ ...p, [current.id]: next }));
            await api.setFavorite(current.id, next);
          }}
          flagged={flaggedSet.has(current.id)}
          onToggleFlag={toggleFlag}
          hideTranslationInExam
          onNextShortcut={() => setIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
          onPrevShortcut={() => setIndex((i) => Math.max(0, i - 1))}
          onSubmitShortcut={() => setIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
        />

        {/* Navigation Prev / Next */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => i - 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Précédente
          </button>

          {index + 1 < examQuestions.length ? (
            <button
              type="button"
              onClick={() => setIndex((i) => i + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
            >
              Suivante
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void finishExam()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Soumettre l’examen
            </button>
          )}
        </div>
      </div>

      {/* Panneau latéral Grille de questions */}
      <div className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Navigateur ({answeredCount}/{examQuestions.length})
          </h3>
          {flaggedSet.size > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
              <Flag className="h-3 w-3" />
              {flaggedSet.size}
            </span>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {examQuestions.map((q, i) => {
            const answered = isQuestionAnswered(q, selectedMap[q.id] || [], ddMap[q.id] || {});
            const isFlagged = flaggedSet.has(q.id);
            const isCurrent = i === index;
            let cls =
              'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400';
            if (isCurrent) {
              cls = 'border-indigo-500 bg-indigo-600 text-white ring-2 ring-indigo-500/30';
            } else if (isFlagged) {
              cls = 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300';
            } else if (answered) {
              cls = 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300';
            }
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setIndex(i)}
                className={`rounded-lg border py-1.5 font-mono text-xs font-bold transition ${cls}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-500/40" /> Répondue
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500/60" /> Marquée à revoir
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Question actuelle
          </div>
        </div>
      </div>
    </div>
  );
};
