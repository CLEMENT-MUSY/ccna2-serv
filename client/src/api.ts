import type { ExamDetailItem, ExamFull, ProgressData, QuestionBank, SrsCard, User } from './types';

const TOKEN_KEY = 'ccna2_auth_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  register: (username: string, email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  login: (identifier: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  me: () => request<{ user: User }>('/api/auth/me'),

  updateTheme: (theme: 'dark' | 'light') =>
    request<{ ok: boolean; theme: 'dark' | 'light' }>('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ theme }),
    }),

  // Questions
  getQuestions: () => request<QuestionBank>('/api/questions'),

  // Progress
  getProgress: () => request<ProgressData>('/api/progress'),

  recordAttempt: (questionId: string, isCorrect: boolean, mode = 'training') =>
    request<{ ok: boolean }>('/api/progress/attempt', {
      method: 'POST',
      body: JSON.stringify({ questionId, isCorrect, mode }),
    }),

  setFavorite: (questionId: string, isFavorite: boolean) =>
    request<{ ok: boolean; isFavorite: boolean }>('/api/progress/favorite', {
      method: 'POST',
      body: JSON.stringify({ questionId, isFavorite }),
    }),

  setNote: (questionId: string, note: string) =>
    request<{ ok: boolean; note: string }>('/api/progress/note', {
      method: 'POST',
      body: JSON.stringify({ questionId, note }),
    }),

  updateStreak: (streak: number) =>
    request<{ ok: boolean; bestStreak: number }>('/api/progress/streak', {
      method: 'POST',
      body: JSON.stringify({ streak }),
    }),

  reviewSrs: (questionId: string, rating: 1 | 2 | 3 | 4) =>
    request<{ ok: boolean; card: SrsCard }>('/api/progress/srs', {
      method: 'POST',
      body: JSON.stringify({ questionId, rating }),
    }),

  saveExam: (payload: {
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
    timeLimitSeconds: number;
    passThreshold: number;
    details: ExamDetailItem[];
  }) =>
    request<{
      id: number;
      totalQuestions: number;
      correctCount: number;
      scorePercent: number;
      scoreCisco: number;
      passed: boolean;
    }>('/api/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getExam: (examId: number) => request<ExamFull>(`/api/exams/${examId}`),

  resetProgress: () =>
    request<{ ok: boolean }>('/api/progress/reset', {
      method: 'POST',
    }),
};
