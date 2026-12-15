import type { DragDropPlacements, Question } from '../types';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffleQuestionSession(questions: Question[]): Question[] {
  return shuffleArray(questions).map((q) => {
    if (q.type === 'drag_drop' && q.dragDrop) {
      return {
        ...q,
        dragDrop: {
          ...q.dragDrop,
          items: shuffleArray(q.dragDrop.items),
          targets:
            q.dragDrop.mode === 'match'
              ? shuffleArray(q.dragDrop.targets)
              : q.dragDrop.targets,
        },
      };
    }
    if (q.options) {
      return {
        ...q,
        options: shuffleArray(q.options),
      };
    }
    return q;
  });
}

export function evaluateMcq(question: Question, selectedIds: string[]): boolean {
  const expected = [...(question.correctOptionIds || [])].sort();
  const actual = [...selectedIds].sort();
  if (expected.length !== actual.length) return false;
  return expected.every((id, idx) => id === actual[idx]);
}

export function evaluateDragDrop(question: Question, placements: DragDropPlacements): boolean {
  if (!question.dragDrop) return false;
  for (const target of question.dragDrop.targets) {
    const placed = [...(placements[target.id] || [])].sort();
    const expected = [...target.expected].sort();
    if (placed.length !== expected.length) return false;
    if (!expected.every((val, i) => val === placed[i])) return false;
  }
  return true;
}

export function isQuestionAnswered(
  question: Question,
  selectedIds: string[],
  placements: DragDropPlacements
): boolean {
  if (question.type === 'drag_drop' && question.dragDrop) {
    const placedCount = Object.values(placements).reduce((acc, list) => acc + list.length, 0);
    return placedCount > 0;
  }
  return selectedIds.length > 0;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatSrsInterval(days: number): string {
  if (days < 0.04) return '~10 min';
  if (days < 1) return `${Math.round(days * 24)} h`;
  if (days === 1) return '1 jour';
  if (days < 30) return `${Math.round(days)} jours`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months} mois`;
}
