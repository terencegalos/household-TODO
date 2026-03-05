import Database from 'better-sqlite3';
import path from 'path';
import crypto from 'crypto';
import type { Task, User, Comment, Note, ActivityItem } from '@/types';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'housekeeping.db');

// Singleton to survive Next.js hot-reloads
const g = global as unknown as { _hkDb?: Database.Database };

export function getDb(): Database.Database {
  if (!g._hkDb) {
    g._hkDb = new Database(DB_PATH);
    g._hkDb.pragma('journal_mode = WAL');
    g._hkDb.pragma('foreign_keys = ON');
    initSchema(g._hkDb);
  }
  return g._hkDb;
}

// ── Schema ──────────────────────────────────────────────────────────────────
function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id        TEXT PRIMARY KEY,
      name      TEXT NOT NULL,
      role      TEXT NOT NULL,
      avatar    TEXT NOT NULL,
      color     TEXT NOT NULL,
      pin_hash  TEXT
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id            TEXT PRIMARY KEY,
      title         TEXT NOT NULL,
      description   TEXT NOT NULL DEFAULT '',
      category      TEXT NOT NULL DEFAULT 'other',
      status        TEXT NOT NULL DEFAULT 'pending',
      priority      TEXT NOT NULL DEFAULT 'medium',
      assignee_ids  TEXT NOT NULL DEFAULT '[]',
      due_date      TEXT NOT NULL DEFAULT '',
      time_estimate INTEGER,
      recurring     TEXT NOT NULL DEFAULT 'none',
      notes         TEXT NOT NULL DEFAULT '',
      tags          TEXT NOT NULL DEFAULT '[]',
      created_by    TEXT NOT NULL DEFAULT '',
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL,
      completed_at  TEXT,
      reactions     TEXT NOT NULL DEFAULT '[]',
      comment_count INTEGER NOT NULL DEFAULT 0,
      sort_order    INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS comments (
      id         TEXT PRIMARY KEY,
      task_id    TEXT NOT NULL,
      user_id    TEXT NOT NULL,
      text       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      reactions  TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notes (
      id         TEXT PRIMARY KEY,
      task_id    TEXT,
      user_id    TEXT NOT NULL,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity (
      id         TEXT PRIMARY KEY,
      type       TEXT NOT NULL,
      task_id    TEXT,
      task_title TEXT,
      user_id    TEXT NOT NULL,
      detail     TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  migrateUsersIfStale(db);
  seedIfEmpty(db);
}

// ── SHA-256 helper ──────────────────────────────────────────────────────────
export function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

// ── Production users ─────────────────────────────────────────────────────────
// PIN hashes are SHA-256. Update here to change credentials.
const PRODUCTION_USERS = [
  { id: 'u1',          name: 'Mic',    role: 'admin',       avatar: '👑', color: 'violet',  pin_hash: '2926a2731f4b312c08982cacf8061eb14bf65c1a87cc5d70e864e079c6220731' },
  { id: 'u4',          name: 'Lang',   role: 'family',      avatar: '🏠', color: 'rose',    pin_hash: '888df25ae35772424a560c7152a1de794440e0ea5cfee62828333a456a506e05' },
  { id: 'u_41cad978',  name: 'Romana', role: 'housekeeper', avatar: '👤', color: 'slate',   pin_hash: '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
] as const;

// ── Auto-migration: replace stale demo users with real users ─────────────────
function migrateUsersIfStale(db: Database.Database) {
  const staleAdmin = db.prepare("SELECT id FROM users WHERE id = 'u1' AND name = 'Alex (Admin)'").get();
  if (!staleAdmin) return;

  console.log('[db] Stale demo users detected — migrating to production users...');
  db.exec(`
    DELETE FROM activity;
    DELETE FROM comments;
    DELETE FROM notes;
    DELETE FROM tasks;
    DELETE FROM users;
  `);

  const insertUser = db.prepare(
    'INSERT INTO users (id,name,role,avatar,color,pin_hash) VALUES (?,?,?,?,?,?)'
  );
  for (const u of PRODUCTION_USERS) {
    insertUser.run(u.id, u.name, u.role, u.avatar, u.color, u.pin_hash);
  }
  console.log('[db] Migration complete. Tasks cleared — please re-import from backup.');
}

// ── Seed data (fresh installs only) ─────────────────────────────────────────
function seedIfEmpty(db: Database.Database) {
  const has = db.prepare('SELECT COUNT(*) as n FROM users').get() as { n: number };
  if (has.n > 0) return;

  const insertUser = db.prepare(
    'INSERT INTO users (id,name,role,avatar,color,pin_hash) VALUES (?,?,?,?,?,?)'
  );
  for (const u of PRODUCTION_USERS) {
    insertUser.run(u.id, u.name, u.role, u.avatar, u.color, u.pin_hash);
  }
}

// ── Row → Type mappers ──────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToTask(row: any): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    priority: row.priority,
    assigneeIds: JSON.parse(row.assignee_ids ?? '[]'),
    dueDate: row.due_date ?? '',
    timeEstimate: row.time_estimate ?? undefined,
    recurring: row.recurring,
    notes: row.notes ?? '',
    tags: JSON.parse(row.tags ?? '[]'),
    createdBy: row.created_by ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at ?? undefined,
    reactions: JSON.parse(row.reactions ?? '[]'),
    commentCount: row.comment_count ?? 0,
    sortOrder: row.sort_order ?? 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    avatar: row.avatar,
    color: row.color,
    pinHash: row.pin_hash ?? undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToComment(row: any): Comment {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    text: row.text,
    createdAt: row.created_at,
    reactions: JSON.parse(row.reactions ?? '[]'),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToNote(row: any): Note {
  return {
    id: row.id,
    taskId: row.task_id ?? undefined,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToActivity(row: any): ActivityItem {
  return {
    id: row.id,
    type: row.type,
    taskId: row.task_id ?? undefined,
    taskTitle: row.task_title ?? undefined,
    userId: row.user_id,
    detail: row.detail,
    createdAt: row.created_at,
  };
}
