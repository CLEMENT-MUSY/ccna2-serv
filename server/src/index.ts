import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dbAll, dbEngine, dbGet, dbInsertId, dbRun, initDb, type UserRow } from './db.js';
import { hashPassword, verifyPassword, signToken, requireAuth, type AuthRequest } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../..');
const QUESTIONS_PATH = path.resolve(__dirname, '../data/ccna2_questions.json');
const IMAGES_DIR = path.join(ROOT_DIR, 'client', 'public', 'images');
const CLIENT_DIST = path.join(ROOT_DIR, 'client', 'dist');

interface QuestionItem {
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
  options?: { id: string; text: string }[];
  correctOptionIds?: string[];
  dragDrop?: {
    mode: 'match' | 'group';
    items: string[];
    targets: { id: string; label: string; capacity: number; expected: string[] }[];
  };
  expectedCount: number;
  explanation: string;
  explanationFr: string;
}

interface QuestionBank {
  course: string;
  exam: string;
  sourceUrl: string;
  totalQuestions: number;
  modules: { number: number; nameEn: string; nameFr: string; count: number }[];
  questions: QuestionItem[];
}

function loadQuestionBank(): QuestionBank {
  const raw = fs.readFileSync(QUESTIONS_PATH, 'utf-8');
  return JSON.parse(raw) as QuestionBank;
}

let questionBank = loadQuestionBank();
let lastMtime = fs.statSync(QUESTIONS_PATH).mtimeMs;

function getQuestionBank(): QuestionBank {
  try {
    const stat = fs.statSync(QUESTIONS_PATH);
    if (stat.mtimeMs !== lastMtime) {
      questionBank = loadQuestionBank();
      lastMtime = stat.mtimeMs;
    }
  } catch {
    // Keep cached bank
  }
  return questionBank;
}

function formatDateIso(val: string | Date): string {
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Images locales des schémas réseau
if (fs.existsSync(IMAGES_DIR)) {
  app.use('/images', express.static(IMAGES_DIR, { maxAge: '7d' }));
}

// Santé
app.get('/api/health', (_req, res) => {
  const bank = getQuestionBank();
  res.json({ ok: true, db: dbEngine, totalQuestions: bank.totalQuestions, course: bank.course });
});

// ================= AUTHENTIFICATION =================

app.post('/api/auth/register', async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (username.length < 2 || username.length > 32) {
    res.status(400).json({ error: "Le nom d'utilisateur doit contenir entre 2 et 32 caractères." });
    return;
  }
  if (!email.includes('@') || email.length < 5) {
    res.status(400).json({ error: 'Adresse email invalide.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    return;
  }

  const existing = await dbGet<{ id: number }>(
    'SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)',
    [username, email]
  );
  if (existing) {
    res.status(409).json({ error: "Ce nom d'utilisateur ou cet email est déjà utilisé." });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const userId = await dbInsertId(
    'INSERT INTO users (username, email, password_hash, salt) VALUES (?, ?, ?, ?)',
    [username, email, hash, salt]
  );

  const token = signToken(userId, username);
  res.status(201).json({
    token,
    user: { id: userId, username, email, theme: 'dark', bestStreak: 0 },
  });
});

app.post('/api/auth/login', async (req, res) => {
  const identifier = String(req.body?.identifier || '').trim();
  const password = String(req.body?.password || '');

  if (!identifier || !password) {
    res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    return;
  }

  const user = await dbGet<UserRow>(
    'SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)',
    [identifier, identifier]
  );

  if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
    res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    return;
  }

  const token = signToken(user.id, user.username);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      theme: user.theme,
      bestStreak: user.best_streak,
    },
  });
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  const user = await dbGet<{
    id: number;
    username: string;
    email: string;
    theme: string;
    best_streak: number;
    created_at: string | Date;
  }>('SELECT id, username, email, theme, best_streak, created_at FROM users WHERE id = ?', [
    req.userId!,
  ]);

  if (!user) {
    res.status(404).json({ error: 'Utilisateur introuvable.' });
    return;
  }
  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      theme: user.theme,
      bestStreak: user.best_streak,
      createdAt: formatDateIso(user.created_at),
    },
  });
});

app.patch('/api/auth/preferences', requireAuth, async (req: AuthRequest, res) => {
  const theme = req.body?.theme === 'light' ? 'light' : 'dark';
  await dbRun('UPDATE users SET theme = ? WHERE id = ?', [theme, req.userId!]);
  res.json({ ok: true, theme });
});

// ================= BANQUE DE QUESTIONS =================

app.get('/api/questions', (_req, res) => {
  res.json(getQuestionBank());
});

// ================= PROGRESSION & STATISTIQUES =================

app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const bank = getQuestionBank();

  const [user, qStatsRows, srsRows, recentExams] = await Promise.all([
    dbGet<{ best_streak: number; theme: string }>(
      'SELECT best_streak, theme FROM users WHERE id = ?',
      [userId]
    ),
    dbAll<{
      question_id: string;
      attempts: number;
      correct_count: number;
      wrong_count: number;
      last_correct: number | null;
      is_favorite: number;
      note: string;
      last_answered_at: string | null;
    }>('SELECT * FROM question_stats WHERE user_id = ?', [userId]),
    dbAll<{
      question_id: string;
      interval_days: number;
      ease_factor: number;
      repetitions: number;
      lapses: number;
      due_at: string;
      last_reviewed_at: string | null;
    }>('SELECT * FROM srs_cards WHERE user_id = ?', [userId]),
    dbAll<{
      id: number;
      mode: string;
      total_questions: number;
      correct_count: number;
      score_percent: number;
      score_cisco: number;
      passed: number;
      duration_seconds: number;
      time_limit_seconds: number;
      created_at: string | Date;
    }>(
      `SELECT id, mode, total_questions, correct_count, score_percent, score_cisco, passed,
              duration_seconds, time_limit_seconds, created_at
       FROM exam_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 25`,
      [userId]
    ),
  ]);

  const questionStats: Record<
    string,
    {
      attempts: number;
      correctCount: number;
      wrongCount: number;
      lastCorrect: boolean | null;
      isFavorite: boolean;
      note: string;
      lastAnsweredAt: string | null;
    }
  > = {};

  for (const row of qStatsRows) {
    questionStats[row.question_id] = {
      attempts: Number(row.attempts),
      correctCount: Number(row.correct_count),
      wrongCount: Number(row.wrong_count),
      lastCorrect: row.last_correct === null ? null : Number(row.last_correct) === 1,
      isFavorite: Number(row.is_favorite) === 1,
      note: row.note,
      lastAnsweredAt: row.last_answered_at,
    };
  }

  const srsCards: Record<
    string,
    {
      intervalDays: number;
      easeFactor: number;
      repetitions: number;
      lapses: number;
      dueAt: string;
      lastReviewedAt: string | null;
    }
  > = {};

  const nowIso = new Date().toISOString();
  let dueFlashcardsCount = 0;

  for (const r of srsRows) {
    srsCards[r.question_id] = {
      intervalDays: Number(r.interval_days),
      easeFactor: Number(r.ease_factor),
      repetitions: Number(r.repetitions),
      lapses: Number(r.lapses),
      dueAt: r.due_at,
      lastReviewedAt: r.last_reviewed_at,
    };
    if (r.due_at <= nowIso) {
      dueFlashcardsCount += 1;
    }
  }

  const moduleStats = bank.modules.map((mod) => {
    const modQuestions = bank.questions.filter((q) => q.moduleNumber === mod.number);
    let seen = 0;
    let mastered = 0;
    let attempts = 0;
    let correct = 0;
    for (const q of modQuestions) {
      const st = questionStats[q.id];
      if (st && st.attempts > 0) {
        seen += 1;
        attempts += st.attempts;
        correct += st.correctCount;
        if (st.lastCorrect === true) mastered += 1;
      }
    }
    return {
      moduleNumber: mod.number,
      nameFr: mod.nameFr,
      nameEn: mod.nameEn,
      total: modQuestions.length,
      seen,
      mastered,
      attempts,
      correct,
      accuracyPercent: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
    };
  });

  const seenCount = Object.values(questionStats).filter((s) => s.attempts > 0).length;
  const masteredCount = Object.values(questionStats).filter((s) => s.lastCorrect === true).length;
  const totalAttempts = Object.values(questionStats).reduce((acc, s) => acc + s.attempts, 0);
  const totalCorrect = Object.values(questionStats).reduce((acc, s) => acc + s.correctCount, 0);
  const favoritesCount = Object.values(questionStats).filter((s) => s.isFavorite).length;
  const wrongCount = Object.values(questionStats).filter((s) => s.wrongCount > 0 && s.lastCorrect === false).length;

  res.json({
    summary: {
      totalQuestions: bank.totalQuestions,
      seenCount,
      masteredCount,
      totalAttempts,
      totalCorrect,
      accuracyPercent: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
      favoritesCount,
      wrongCount,
      dueFlashcardsCount,
      bestStreak: Number(user?.best_streak || 0),
    },
    moduleStats,
    questionStats,
    srsCards,
    recentExams: recentExams.map((e) => ({
      id: Number(e.id),
      mode: e.mode,
      totalQuestions: Number(e.total_questions),
      correctCount: Number(e.correct_count),
      scorePercent: Number(e.score_percent),
      scoreCisco: Number(e.score_cisco),
      passed: Number(e.passed) === 1,
      durationSeconds: Number(e.duration_seconds),
      timeLimitSeconds: Number(e.time_limit_seconds),
      createdAt: formatDateIso(e.created_at),
    })),
  });
});

async function recordQuestionAttempt(userId: number, questionId: string, isCorrect: boolean): Promise<void> {
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO question_stats (user_id, question_id, attempts, correct_count, wrong_count, last_correct, last_answered_at)
     VALUES (?, ?, 1, ?, ?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET
       attempts = question_stats.attempts + 1,
       correct_count = question_stats.correct_count + ?,
       wrong_count = question_stats.wrong_count + ?,
       last_correct = ?,
       last_answered_at = ?`,
    [
      userId,
      questionId,
      isCorrect ? 1 : 0,
      isCorrect ? 0 : 1,
      isCorrect ? 1 : 0,
      now,
      isCorrect ? 1 : 0,
      isCorrect ? 0 : 1,
      isCorrect ? 1 : 0,
      now,
    ]
  );

  if (!isCorrect) {
    await dbRun(
      `INSERT INTO srs_cards (user_id, question_id, interval_days, ease_factor, repetitions, lapses, due_at, last_reviewed_at)
       VALUES (?, ?, 0, 2.3, 0, 1, ?, ?)
       ON CONFLICT(user_id, question_id) DO UPDATE SET
         interval_days = 0,
         repetitions = 0,
         lapses = srs_cards.lapses + 1,
         due_at = ?`,
      [userId, questionId, now, now, now]
    );
  }
}

app.post('/api/progress/attempt', requireAuth, async (req: AuthRequest, res) => {
  const questionId = String(req.body?.questionId || '');
  const isCorrect = Boolean(req.body?.isCorrect);
  if (!questionId) {
    res.status(400).json({ error: 'questionId requis.' });
    return;
  }
  await recordQuestionAttempt(req.userId!, questionId, isCorrect);
  res.json({ ok: true });
});

app.post('/api/progress/favorite', requireAuth, async (req: AuthRequest, res) => {
  const questionId = String(req.body?.questionId || '');
  const isFavorite = req.body?.isFavorite ? 1 : 0;
  if (!questionId) {
    res.status(400).json({ error: 'questionId requis.' });
    return;
  }
  await dbRun(
    `INSERT INTO question_stats (user_id, question_id, is_favorite)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET is_favorite = ?`,
    [req.userId!, questionId, isFavorite, isFavorite]
  );
  res.json({ ok: true, isFavorite: isFavorite === 1 });
});

app.post('/api/progress/note', requireAuth, async (req: AuthRequest, res) => {
  const questionId = String(req.body?.questionId || '');
  const note = String(req.body?.note || '').slice(0, 2000);
  if (!questionId) {
    res.status(400).json({ error: 'questionId requis.' });
    return;
  }
  await dbRun(
    `INSERT INTO question_stats (user_id, question_id, note)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET note = ?`,
    [req.userId!, questionId, note, note]
  );
  res.json({ ok: true, note });
});

app.post('/api/progress/streak', requireAuth, async (req: AuthRequest, res) => {
  const streak = Math.max(0, Math.floor(Number(req.body?.streak || 0)));
  await dbRun(
    'UPDATE users SET best_streak = CASE WHEN best_streak > ? THEN best_streak ELSE ? END WHERE id = ?',
    [streak, streak, req.userId!]
  );
  const row = await dbGet<{ best_streak: number }>('SELECT best_streak FROM users WHERE id = ?', [
    req.userId!,
  ]);
  res.json({ ok: true, bestStreak: Number(row?.best_streak || 0) });
});

// ================= RÉPÉTITION ESPACÉE (SM-2) =================

app.post('/api/progress/srs', requireAuth, async (req: AuthRequest, res) => {
  const questionId = String(req.body?.questionId || '');
  const rating = Number(req.body?.rating);
  if (!questionId || ![1, 2, 3, 4].includes(rating)) {
    res.status(400).json({ error: 'questionId et rating (1..4) requis.' });
    return;
  }

  const userId = req.userId!;
  const existing = await dbGet<{
    interval_days: number;
    ease_factor: number;
    repetitions: number;
    lapses: number;
  }>('SELECT * FROM srs_cards WHERE user_id = ? AND question_id = ?', [userId, questionId]);

  let interval = existing ? Number(existing.interval_days) : 0;
  let ease = existing ? Number(existing.ease_factor) : 2.5;
  let reps = existing ? Number(existing.repetitions) : 0;
  let lapses = existing ? Number(existing.lapses) : 0;

  if (rating === 1) {
    reps = 0;
    interval = 0.007;
    ease = Math.max(1.3, ease - 0.2);
    lapses += 1;
  } else if (rating === 2) {
    ease = Math.max(1.3, ease - 0.15);
    interval = reps === 0 ? 0.5 : Math.max(1, interval * 1.2);
    reps += 1;
  } else if (rating === 3) {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 4;
    else interval = Math.round(interval * ease * 10) / 10;
    reps += 1;
  } else {
    ease = Math.min(3.2, ease + 0.15);
    if (reps === 0) interval = 4;
    else if (reps === 1) interval = 7;
    else interval = Math.round(interval * ease * 1.3 * 10) / 10;
    reps += 1;
  }

  const now = new Date();
  const due = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);
  const nowIso = now.toISOString();
  const dueIso = due.toISOString();

  await dbRun(
    `INSERT INTO srs_cards (user_id, question_id, interval_days, ease_factor, repetitions, lapses, due_at, last_reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET
       interval_days = ?, ease_factor = ?, repetitions = ?, lapses = ?, due_at = ?, last_reviewed_at = ?`,
    [
      userId,
      questionId,
      interval,
      ease,
      reps,
      lapses,
      dueIso,
      nowIso,
      interval,
      ease,
      reps,
      lapses,
      dueIso,
      nowIso,
    ]
  );

  await recordQuestionAttempt(userId, questionId, rating >= 3);

  res.json({
    ok: true,
    card: {
      questionId,
      intervalDays: interval,
      easeFactor: ease,
      repetitions: reps,
      lapses,
      dueAt: dueIso,
      lastReviewedAt: nowIso,
    },
  });
});

// ================= EXAMENS BLANCS =================

app.post('/api/exams', requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const totalQuestions = Math.max(1, Number(req.body?.totalQuestions || 0));
  const correctCount = Math.max(0, Number(req.body?.correctCount || 0));
  const durationSeconds = Math.max(0, Number(req.body?.durationSeconds || 0));
  const timeLimitSeconds = Math.max(0, Number(req.body?.timeLimitSeconds || 0));
  const passThreshold = Number(req.body?.passThreshold || 75);
  const details = Array.isArray(req.body?.details) ? req.body.details : [];

  const scorePercent = Math.round((correctCount / totalQuestions) * 1000) / 10;
  const scoreCisco = Math.round(300 + (correctCount / totalQuestions) * 700);
  const passed = scorePercent >= passThreshold ? 1 : 0;

  const examId = await dbInsertId(
    `INSERT INTO exam_sessions
     (user_id, mode, total_questions, correct_count, score_percent, score_cisco, passed, duration_seconds, time_limit_seconds, details_json)
     VALUES (?, 'mock_exam', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      totalQuestions,
      correctCount,
      scorePercent,
      scoreCisco,
      passed,
      durationSeconds,
      timeLimitSeconds,
      JSON.stringify(details),
    ]
  );

  for (const item of details) {
    if (item && typeof item.questionId === 'string' && typeof item.isCorrect === 'boolean') {
      await recordQuestionAttempt(userId, item.questionId, item.isCorrect);
    }
  }

  res.status(201).json({
    id: examId,
    totalQuestions,
    correctCount,
    scorePercent,
    scoreCisco,
    passed: passed === 1,
    durationSeconds,
    timeLimitSeconds,
  });
});

app.get('/api/exams/:id', requireAuth, async (req: AuthRequest, res) => {
  const examId = Number(req.params.id);
  const row = await dbGet<{
    id: number;
    total_questions: number;
    correct_count: number;
    score_percent: number;
    score_cisco: number;
    passed: number;
    duration_seconds: number;
    time_limit_seconds: number;
    details_json: string;
    created_at: string | Date;
  }>('SELECT * FROM exam_sessions WHERE id = ? AND user_id = ?', [examId, req.userId!]);

  if (!row) {
    res.status(404).json({ error: 'Examen introuvable.' });
    return;
  }

  res.json({
    id: Number(row.id),
    totalQuestions: Number(row.total_questions),
    correctCount: Number(row.correct_count),
    scorePercent: Number(row.score_percent),
    scoreCisco: Number(row.score_cisco),
    passed: Number(row.passed) === 1,
    durationSeconds: Number(row.duration_seconds),
    timeLimitSeconds: Number(row.time_limit_seconds),
    details: JSON.parse(row.details_json),
    createdAt: formatDateIso(row.created_at),
  });
});

app.post('/api/progress/reset', requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  await dbRun('DELETE FROM question_stats WHERE user_id = ?', [userId]);
  await dbRun('DELETE FROM srs_cards WHERE user_id = ?', [userId]);
  await dbRun('DELETE FROM exam_sessions WHERE user_id = ?', [userId]);
  await dbRun('UPDATE users SET best_streak = 0 WHERE id = ?', [userId]);
  res.json({ ok: true });
});

// ================= SERVEUR FRONTEND PRODUCTION =================

if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/images/')) {
      next();
      return;
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

// Gestionnaire d'erreurs global
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API ERROR]', err);
  res.status(500).json({ error: 'Erreur interne du serveur.' });
});

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

function getLanIps(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

initDb()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`\n🚀 Serveur CCNA 2 SRWE démarré !`);
      console.log(`   - Base de données : ${dbEngine.toUpperCase()}`);
      console.log(`   - Local           : http://localhost:${PORT}`);
      for (const ip of getLanIps()) {
        console.log(`   - Réseau          : http://${ip}:${PORT}`);
      }
      console.log(`   - Questions       : ${getQuestionBank().totalQuestions}\n`);
    });
  })
  .catch((err) => {
    console.error('Échec initialisation base de données :', err);
    process.exit(1);
  });
