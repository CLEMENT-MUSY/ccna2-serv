import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL?.trim() || '';
export const dbEngine: 'postgres' | 'sqlite' = DATABASE_URL ? 'postgres' : 'sqlite';

let sqliteDb: DatabaseSync | null = null;
let pgPool: Pool | null = null;

if (dbEngine === 'postgres') {
  const isLocal = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
} else {
  const DATA_DIR = path.resolve(__dirname, '../data');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'ccna2.sqlite');
  sqliteDb = new DatabaseSync(DB_PATH);
}

function toPgSql(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function initDb(): Promise<void> {
  if (dbEngine === 'postgres' && pgPool) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        theme TEXT NOT NULL DEFAULT 'dark',
        best_streak INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS question_stats (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        last_correct INTEGER DEFAULT NULL,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '',
        last_answered_at TEXT DEFAULT NULL,
        PRIMARY KEY (user_id, question_id)
      );

      CREATE TABLE IF NOT EXISTS srs_cards (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        interval_days DOUBLE PRECISION NOT NULL DEFAULT 0,
        ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
        repetitions INTEGER NOT NULL DEFAULT 0,
        lapses INTEGER NOT NULL DEFAULT 0,
        due_at TEXT NOT NULL,
        last_reviewed_at TEXT DEFAULT NULL,
        PRIMARY KEY (user_id, question_id)
      );

      CREATE TABLE IF NOT EXISTS exam_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        mode TEXT NOT NULL DEFAULT 'mock_exam',
        total_questions INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        score_percent DOUBLE PRECISION NOT NULL,
        score_cisco INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL,
        time_limit_seconds INTEGER NOT NULL,
        details_json TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_qstats_user ON question_stats(user_id);
      CREATE INDEX IF NOT EXISTS idx_srs_user_due ON srs_cards(user_id, due_at);
      CREATE INDEX IF NOT EXISTS idx_exams_user ON exam_sessions(user_id, created_at DESC);
    `);
    return;
  }

  if (sqliteDb) {
    sqliteDb.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        theme TEXT NOT NULL DEFAULT 'dark',
        best_streak INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS question_stats (
        user_id INTEGER NOT NULL,
        question_id TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        last_correct INTEGER DEFAULT NULL,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '',
        last_answered_at TEXT DEFAULT NULL,
        PRIMARY KEY (user_id, question_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS srs_cards (
        user_id INTEGER NOT NULL,
        question_id TEXT NOT NULL,
        interval_days REAL NOT NULL DEFAULT 0,
        ease_factor REAL NOT NULL DEFAULT 2.5,
        repetitions INTEGER NOT NULL DEFAULT 0,
        lapses INTEGER NOT NULL DEFAULT 0,
        due_at TEXT NOT NULL,
        last_reviewed_at TEXT DEFAULT NULL,
        PRIMARY KEY (user_id, question_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS exam_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        mode TEXT NOT NULL DEFAULT 'mock_exam',
        total_questions INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        score_percent REAL NOT NULL,
        score_cisco INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL,
        time_limit_seconds INTEGER NOT NULL,
        details_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_qstats_user ON question_stats(user_id);
      CREATE INDEX IF NOT EXISTS idx_srs_user_due ON srs_cards(user_id, due_at);
      CREATE INDEX IF NOT EXISTS idx_exams_user ON exam_sessions(user_id, created_at DESC);
    `);
  }
}

export async function dbGet<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  if (dbEngine === 'postgres' && pgPool) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows[0] as T | undefined;
  }
  return sqliteDb!.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined;
}

export async function dbAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (dbEngine === 'postgres' && pgPool) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows as T[];
  }
  return sqliteDb!.prepare(sql).all(...(params as SQLInputValue[])) as T[];
}

export async function dbRun(sql: string, params: unknown[] = []): Promise<void> {
  if (dbEngine === 'postgres' && pgPool) {
    await pgPool.query(toPgSql(sql), params);
    return;
  }
  sqliteDb!.prepare(sql).run(...(params as SQLInputValue[]));
}

export async function dbInsertId(sql: string, params: unknown[] = []): Promise<number> {
  if (dbEngine === 'postgres' && pgPool) {
    const res = await pgPool.query(`${toPgSql(sql)} RETURNING id`, params);
    return Number(res.rows[0]?.id);
  }
  const result = sqliteDb!.prepare(sql).run(...(params as SQLInputValue[]));
  return Number(result.lastInsertRowid);
}

export interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  salt: string;
  theme: string;
  best_streak: number;
  created_at: string | Date;
}
