import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Layers,
  ListOrdered,
  RotateCcw,
  Star,
  Target,
  TrendingUp,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import type { AppPage, ExamFull, ProgressData, Question } from '../types';
import { api } from '../api';
import { formatDuration } from '../utils/quiz';

interface DashboardPageProps {
  progress: ProgressData;
  questions: Question[];
  onNavigate: (page: AppPage, presetModule?: number) => void;
  onRefreshProgress: () => Promise<void>;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  progress,
  questions,
  onNavigate,
  onRefreshProgress,
}) => {
  const { summary, moduleStats, recentExams } = progress;
  const [reviewExam, setReviewExam] = useState<ExamFull | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const masteryPct =
    summary.totalQuestions > 0
      ? Math.round((summary.masteredCount / summary.totalQuestions) * 100)
      : 0;

  const openExamReview = async (examId: number) => {
    setLoadingExam(true);
    try {
      const full = await api.getExam(examId);
      setReviewExam(full);
    } finally {
      setLoadingExam(false);
    }
  };

  const handleReset = async () => {
    await api.resetProgress();
    setConfirmReset(false);
    await onRefreshProgress();
  };

  const questionMap = new Map(questions.map((q) => [q.id, q]));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Maîtrise globale</span>
            <Award className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{masteryPct}%</span>
            <span className="text-xs text-slate-500">
              {summary.masteredCount}/{summary.totalQuestions} questions
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all"
              style={{ width: `${masteryPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Taux de réussite</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {summary.accuracyPercent}%
            </span>
            <span className="text-xs text-slate-500">
              {summary.totalCorrect}/{summary.totalAttempts} réponses
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {summary.seenCount} questions déjà vues · {summary.wrongCount} à corriger
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Flashcards dues (SRS)</span>
            <Layers className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {summary.dueFlashcardsCount}
            </span>
            <span className="text-xs text-slate-500">cartes à réviser</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="mt-3 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Lancer la répétition espacée →
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Record Série (Streak)</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {summary.bestStreak}
            </span>
            <span className="text-xs text-slate-500">d’affilée</span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-amber-400" />
              {summary.favoritesCount} favoris
            </span>
            <button
              type="button"
              onClick={() => onNavigate('streak')}
              className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
            >
              Battre le record →
            </button>
          </div>
        </div>
      </div>

      {/* Accès rapide aux 6 modes */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          {
            id: 'sequential' as AppPage,
            title: 'Ordre du site',
            desc: 'Questions #1 → #174 dans l’ordre exact + reprise auto',
            icon: ListOrdered,
            color: 'from-teal-500 to-cyan-600',
          },
          {
            id: 'training' as AppPage,
            title: 'Entraînement',
            desc: 'Aléatoire · Correction immédiate + EN/FR',
            icon: BookOpen,
            color: 'from-cyan-500 to-sky-600',
          },
          {
            id: 'mock_exam' as AppPage,
            title: 'Examen blanc',
            desc: 'Chrono Cisco, note /1000 & revue',
            icon: ClipboardCheck,
            color: 'from-indigo-500 to-violet-600',
          },
          {
            id: 'flashcards' as AppPage,
            title: 'Flashcards SRS',
            desc: 'Répétition espacée type Anki',
            icon: Layers,
            color: 'from-emerald-500 to-teal-600',
          },
          {
            id: 'targeted' as AppPage,
            title: 'Révision ciblée',
            desc: 'Par module, erreurs, favoris, Drag & Drop',
            icon: Target,
            color: 'from-blue-500 to-indigo-600',
          },
          {
            id: 'streak' as AppPage,
            title: 'Défi Streak',
            desc: 'Série sans erreur & speedrun',
            icon: Flame,
            color: 'from-amber-500 to-orange-600',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-cyan-500/60"
            >
              <div
                className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white shadow-sm`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="font-bold text-slate-900 group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400">
                {card.title}
              </div>
              <div className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                {card.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Statistiques par module SRWE (1-16) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Maîtrise par Module CCNA 2 (SRWE v7.0)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cliquez sur un module pour lancer une session ciblée immédiate sur ce thème.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {moduleStats
            .filter((m) => m.total > 0)
            .map((mod) => {
              const pct = mod.accuracyPercent;
              const barColor =
                pct === null
                  ? 'bg-slate-300 dark:bg-slate-700'
                  : pct >= 80
                  ? 'bg-emerald-500'
                  : pct >= 60
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

              return (
                <button
                  key={mod.moduleNumber}
                  type="button"
                  onClick={() => onNavigate('targeted', mod.moduleNumber)}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left transition hover:border-cyan-400 hover:bg-white dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-cyan-500/60 dark:hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        <span className="mr-1.5 font-mono text-xs text-cyan-600 dark:text-cyan-400">
                          M{mod.moduleNumber}
                        </span>
                        {mod.nameFr}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {mod.seen}/{mod.total} vues · {mod.mastered} maîtrisées
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                        pct === null
                          ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          : pct >= 80
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : pct >= 60
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {pct === null ? '—' : `${pct}%`}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct ?? 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* Historique des examens blancs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Historique des examens blancs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tous vos examens blancs enregistrés et synchronisés sur votre compte.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mock_exam')}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Nouvel examen
          </button>
        </div>

        {recentExams.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Aucun examen blanc passé pour l’instant. Lancez votre première simulation pour suivre votre progression !
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 pr-4">Date</th>
                  <th className="pb-2.5 pr-4">Score</th>
                  <th className="pb-2.5 pr-4">Note Cisco</th>
                  <th className="pb-2.5 pr-4">Statut</th>
                  <th className="pb-2.5 pr-4">Durée</th>
                  <th className="pb-2.5 text-right">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {recentExams.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                      {new Date(ex.createdAt + (ex.createdAt.endsWith('Z') ? '' : 'Z')).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                      {ex.scorePercent}%{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({ex.correctCount}/{ex.totalQuestions})
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      {ex.scoreCisco} / 1000
                    </td>
                    <td className="py-3 pr-4">
                      {ex.passed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Réussi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          À retravailler
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                      {formatDuration(ex.durationSeconds)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={loadingExam}
                        onClick={() => openExamReview(ex.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-cyan-400 hover:text-cyan-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Revoir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Zone réinitialisation */}
      <div className="flex items-center justify-end">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser ma progression
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs">
            <span className="font-medium text-rose-700 dark:text-rose-300">
              Effacer stats, flashcards et examens ?
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500"
            >
              Confirmer
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg bg-slate-200 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Annuler
            </button>
          </div>
        )}
      </div>

      {/* Modal revue d'examen */}
      {reviewExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setReviewExam(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Revue de l’examen — {reviewExam.scorePercent}% ({reviewExam.scoreCisco}/1000)
                </h3>
                <p className="text-xs text-slate-500">
                  {reviewExam.correctCount}/{reviewExam.totalQuestions} bonnes réponses · Durée{' '}
                  {formatDuration(reviewExam.durationSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewExam(null)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Fermer
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {reviewExam.details.map((item, idx) => {
                const q = questionMap.get(item.questionId);
                if (!q) return null;
                return (
                  <div
                    key={`${item.questionId}-${idx}`}
                    className={`rounded-xl border p-3.5 ${
                      item.isCorrect
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/40 bg-rose-500/5'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-slate-500">
                        Q{idx + 1} (#{q.number} · M{q.moduleNumber})
                      </span>
                      <span className={item.isCorrect ? 'text-emerald-600' : 'text-rose-500'}>
                        {item.isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {q.question}
                    </div>
                    {!item.isCorrect && q.options && (
                      <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                        <strong>Bonne(s) réponse(s) :</strong>{' '}
                        {q.options
                          .filter((o) => q.correctOptionIds?.includes(o.id))
                          .map((o) => o.text)
                          .join(' | ')}
                      </div>
                    )}
                    {!item.isCorrect && (q.explanationFr || q.explanation) && (
                      <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                        {q.explanationFr || q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
