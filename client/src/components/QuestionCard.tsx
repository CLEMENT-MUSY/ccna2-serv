import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Languages,
  MessageSquareText,
  Sparkles,
  Star,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { DragDropPlacements, Question } from '../types';
import { DragDropWidget } from './DragDropWidget';

interface QuestionCardProps {
  question: Question;
  selectedOptionIds: string[];
  onSelectOptions: (ids: string[]) => void;
  dragDropPlacements: DragDropPlacements;
  onChangeDragDrop: (placements: DragDropPlacements) => void;
  submitted: boolean;
  isCorrect?: boolean;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  note?: string;
  onSaveNote?: (note: string) => void;
  flagged?: boolean;
  onToggleFlag?: () => void;
  hideTranslationInExam?: boolean;
  enableShortcuts?: boolean;
  onSubmitShortcut?: () => void;
  onNextShortcut?: () => void;
  onPrevShortcut?: () => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  selectedOptionIds,
  onSelectOptions,
  dragDropPlacements,
  onChangeDragDrop,
  submitted,
  isCorrect,
  isFavorite,
  onToggleFavorite,
  note = '',
  onSaveNote,
  flagged,
  onToggleFlag,
  hideTranslationInExam = false,
  enableShortcuts = true,
  onSubmitShortcut,
  onNextShortcut,
  onPrevShortcut,
}) => {
  const [showFr, setShowFr] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [draftNote, setDraftNote] = useState(note);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  useEffect(() => {
    setDraftNote(note);
    setShowNoteBox(false);
  }, [question.id, note]);

  const toggleOption = (optId: string) => {
    if (submitted) return;
    if (question.type === 'single') {
      onSelectOptions([optId]);
    } else {
      if (selectedOptionIds.includes(optId)) {
        onSelectOptions(selectedOptionIds.filter((id) => id !== optId));
      } else {
        onSelectOptions([...selectedOptionIds, optId]);
      }
    }
  };

  // Raccourcis clavier (1-6, Entrée, Flèches, F, T)
  useEffect(() => {
    if (!enableShortcuts) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (zoomImage && e.key === 'Escape') {
        setZoomImage(null);
        return;
      }

      if (!submitted && question.options && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < question.options.length) {
          e.preventDefault();
          toggleOption(question.options[idx].id);
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (!submitted) {
          onSubmitShortcut?.();
        } else {
          onNextShortcut?.();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNextShortcut?.();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrevShortcut?.();
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        onToggleFavorite();
        return;
      }

      if (e.key.toLowerCase() === 't' && !hideTranslationInExam) {
        e.preventDefault();
        setShowFr((v) => !v);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const correctSet = new Set(question.correctOptionIds || []);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-6">
      {/* Header Badges & Actions */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
            Module {question.moduleNumber} · {question.moduleNameFr}
          </span>
          {question.topic && (
            <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Topic {question.topic}
            </span>
          )}
          <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            #{question.number}
          </span>
          {question.type === 'multiple' && (
            <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              Choix multiple ({question.expectedCount} réponses)
            </span>
          )}
          {question.type === 'drag_drop' && (
            <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              Drag & Drop interactif
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!hideTranslationInExam && (question.questionFr || question.explanationFr) && (
            <button
              type="button"
              onClick={() => setShowFr((v) => !v)}
              title="Afficher la traduction / aide FR (touche T)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showFr
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>FR</span>
            </button>
          )}

          {onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              title="Marquer cette question à revoir"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                flagged
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">À revoir</span>
            </button>
          )}

          {onSaveNote && (
            <button
              type="button"
              onClick={() => setShowNoteBox((v) => !v)}
              title="Note personnelle"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                note
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFavorite}
            title="Ajouter aux favoris (touche F)"
            className={`inline-flex items-center rounded-lg border p-1.5 transition ${
              isFavorite
                ? 'border-amber-400 bg-amber-400/15 text-amber-500'
                : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Note personnelle */}
      {showNoteBox && onSaveNote && (
        <div className="mb-4 rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3">
          <label className="mb-1 block text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            Note personnelle (synchronisée sur votre compte)
          </label>
          <textarea
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            rows={2}
            placeholder="Astuce mémo, commande à retenir..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNoteBox(false)}
              className="rounded-lg px-3 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveNote(draftNote);
                setShowNoteBox(false);
              }}
              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Enregistrer
            </button>
          </div>
        </div>
      )}

      {/* Énoncé EN */}
      <div className="mb-4 whitespace-pre-line text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-50 sm:text-lg">
        {question.question}
      </div>

      {/* Traduction FR en option */}
      {showFr && question.questionFr && !hideTranslationInExam && (
        <div className="mb-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-sm leading-relaxed text-cyan-950 dark:text-cyan-100">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
            <Languages className="h-3.5 w-3.5" />
            Traduction française
          </div>
          {question.questionFr}
        </div>
      )}

      {/* Images / Topologies réseau */}
      {question.images && question.images.length > 0 && (
        <div className="mb-5 space-y-3">
          {question.images.map((imgSrc, i) => (
            <div
              key={imgSrc}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700"
            >
              <img
                src={imgSrc}
                alt={`Schéma question ${question.number} (${i + 1})`}
                onClick={() => setZoomImage(imgSrc)}
                className="mx-auto max-h-[420px] w-auto cursor-zoom-in rounded-lg object-contain"
              />
              <button
                type="button"
                onClick={() => setZoomImage(imgSrc)}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white opacity-90 backdrop-blur transition hover:bg-slate-900"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Agrandir
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Corps : Drag & Drop OU Options QCM */}
      {question.type === 'drag_drop' && question.dragDrop ? (
        <DragDropWidget
          spec={question.dragDrop}
          placements={dragDropPlacements}
          onChange={onChangeDragDrop}
          disabled={submitted}
          showResult={submitted}
        />
      ) : (
        <div className="space-y-2.5">
          {(question.options || []).map((opt, idx) => {
            const isSelected = selectedOptionIds.includes(opt.id);
            const isRightOpt = correctSet.has(opt.id);

            let cardStyle =
              'border-slate-200 bg-slate-50/70 hover:border-cyan-400 hover:bg-cyan-50/40 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-cyan-500/60 dark:hover:bg-slate-800/70';
            let badgeStyle = 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

            if (!submitted && isSelected) {
              cardStyle =
                'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40 dark:border-cyan-400 dark:bg-cyan-500/15';
              badgeStyle = 'bg-cyan-500 text-white';
            } else if (submitted) {
              if (isRightOpt) {
                cardStyle =
                  'border-emerald-500 bg-emerald-500/10 dark:border-emerald-500/80 dark:bg-emerald-500/15';
                badgeStyle = 'bg-emerald-500 text-white';
              } else if (isSelected && !isRightOpt) {
                cardStyle =
                  'border-rose-500 bg-rose-500/10 dark:border-rose-500/80 dark:bg-rose-500/15';
                badgeStyle = 'bg-rose-500 text-white';
              } else {
                cardStyle =
                  'border-slate-200/70 bg-slate-50/40 opacity-65 dark:border-slate-800/70 dark:bg-slate-950/30';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={submitted}
                onClick={() => toggleOption(opt.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${cardStyle} ${
                  submitted ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${badgeStyle}`}
                >
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100 sm:text-[15px]">
                  {opt.text}
                </span>
                {submitted && isRightOpt && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                )}
                {submitted && isSelected && !isRightOpt && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Feedback & Explication après validation */}
      {submitted && (
        <div
          className={`mt-5 rounded-xl border p-4 ${
            isCorrect
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-rose-500/40 bg-rose-500/10'
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <span className="text-emerald-700 dark:text-emerald-300">Bonne réponse !</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-rose-500" />
                  <span className="text-rose-700 dark:text-rose-300">Réponse incorrecte</span>
                </>
              )}
            </div>
            {question.explanationFr && (
              <button
                type="button"
                onClick={() => setShowFr((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/70 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:bg-white dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                {showFr ? 'Voir explication EN' : 'Explication en français'}
              </button>
            )}
          </div>

          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {showFr && question.explanationFr
              ? question.explanationFr
              : question.explanation || 'Pas d’explication supplémentaire.'}
          </div>

          {question.referenceImage && (
            <div className="mt-3">
              <div className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Schéma de correction officiel :
              </div>
              <img
                src={question.referenceImage}
                alt="Correction Drag & Drop"
                onClick={() => setZoomImage(question.referenceImage!)}
                className="max-h-64 cursor-zoom-in rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700"
              />
            </div>
          )}
        </div>
      )}

      {/* Lightbox Zoom Image */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={zoomImage}
            alt="Zoom schéma"
            className="max-h-[90vh] max-w-[95vw] rounded-xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
