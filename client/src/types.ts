export interface QuestionOption {
  id: string;
  text: string;
}

export interface DragDropTarget {
  id: string;
  label: string;
  capacity: number;
  expected: string[];
}

export interface DragDropSpec {
  mode: 'match' | 'group';
  items: string[];
  targets: DragDropTarget[];
}

export interface Question {
  id: string;
  number: number;
  type: 'single' | 'multiple' | 'drag_drop';
  moduleNumber: number;
  moduleNameEn: string;
  moduleNameFr: string;
  topic: string;
  question: string;
  questionFr: string;
  images: string[];
  referenceImage?: string;
  options?: QuestionOption[];
  correctOptionIds?: string[];
  dragDrop?: DragDropSpec;
  expectedCount: number;
  explanation: string;
  explanationFr: string;
}

export interface ModuleInfo {
  number: number;
  nameEn: string;
  nameFr: string;
  count: number;
}

export interface QuestionBank {
  course: string;
  exam: string;
  sourceUrl: string;
  totalQuestions: number;
  modules: ModuleInfo[];
  questions: Question[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  theme: 'dark' | 'light';
  bestStreak: number;
  createdAt?: string;
}

export interface QuestionStat {
  attempts: number;
  correctCount: number;
  wrongCount: number;
  lastCorrect: boolean | null;
  isFavorite: boolean;
  note: string;
  lastAnsweredAt: string | null;
}

export interface SrsCard {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string | null;
}

export interface ModuleStat {
  moduleNumber: number;
  nameFr: string;
  nameEn: string;
  total: number;
  seen: number;
  mastered: number;
  attempts: number;
  correct: number;
  accuracyPercent: number | null;
}

export interface ExamSummary {
  id: number;
  mode: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  scoreCisco: number;
  passed: boolean;
  durationSeconds: number;
  timeLimitSeconds: number;
  createdAt: string;
}

export interface ExamDetailItem {
  questionId: string;
  isCorrect: boolean;
  selectedOptionIds?: string[];
  dragDropPlacements?: Record<string, string[]>;
}

export interface ExamFull extends ExamSummary {
  details: ExamDetailItem[];
}

export interface ProgressData {
  summary: {
    totalQuestions: number;
    seenCount: number;
    masteredCount: number;
    totalAttempts: number;
    totalCorrect: number;
    accuracyPercent: number;
    favoritesCount: number;
    wrongCount: number;
    dueFlashcardsCount: number;
    bestStreak: number;
  };
  moduleStats: ModuleStat[];
  questionStats: Record<string, QuestionStat>;
  srsCards: Record<string, SrsCard>;
  recentExams: ExamSummary[];
}

export type DragDropPlacements = Record<string, string[]>;

export type AppPage =
  | 'dashboard'
  | 'sequential'
  | 'training'
  | 'mock_exam'
  | 'flashcards'
  | 'targeted'
  | 'streak';
