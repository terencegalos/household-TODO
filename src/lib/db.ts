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

  seedIfEmpty(db);
}

// ── SHA-256 helper ──────────────────────────────────────────────────────────
export function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

// ── Seed data ───────────────────────────────────────────────────────────────
function seedIfEmpty(db: Database.Database) {
  const has = db.prepare('SELECT COUNT(*) as n FROM users').get() as { n: number };
  if (has.n > 0) return;

  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const today = new Date().toISOString().split('T')[0];

  // Users — admin has PIN "1234"
  const insertUser = db.prepare(
    'INSERT INTO users (id,name,role,avatar,color,pin_hash) VALUES (?,?,?,?,?,?)'
  );
  insertUser.run('u1', 'Alex (Admin)',  'admin',       '👑', 'violet',  hashPin('1234'));
  insertUser.run('u2', 'Maria',         'housekeeper', '🧹', 'emerald', null);
  insertUser.run('u3', 'Sam',           'housekeeper', '🌟', 'sky',     null);
  insertUser.run('u4', 'Jordan',        'family',      '🏠', 'rose',    null);

  // Tasks
  const insertTask = db.prepare(`
    INSERT INTO tasks
      (id,title,description,category,status,priority,assignee_ids,due_date,
       time_estimate,recurring,notes,tags,created_by,created_at,updated_at,
       completed_at,reactions,comment_count,sort_order)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  insertTask.run(
    't1','Deep clean kitchen','Scrub surfaces, clean oven, mop floor',
    'cleaning','in-progress','high','["u2"]',today,
    90,'weekly','','["kitchen"]','u1',now,now,
    null,'[{"emoji":"👍","label":"Like","userIds":["u3","u4"]}]',2,0
  );
  insertTask.run(
    't2','Do laundry – bedrooms','Wash, dry and fold all bedroom items',
    'laundry','pending','medium','["u2","u3"]',tomorrow,
    60,'weekly','','["laundry","bedrooms"]','u1',now,now,
    null,'[]',0,1
  );
  insertTask.run(
    't3','Fix leaky faucet – bathroom','Check and replace washer',
    'maintenance','pending','urgent','["u3"]',today,
    45,'none',"Might need plumber if washer change doesn't help",'["urgent","plumbing"]',
    'u4',yesterday,now,null,'[{"emoji":"🔥","label":"Hot","userIds":["u1"]}]',1,2
  );
  insertTask.run(
    't4','Cook Sunday dinner','Roast chicken with vegetables',
    'cooking','done','medium','["u2"]',new Date(Date.now() - 86400000).toISOString().split('T')[0],
    120,'weekly','','["cooking","dinner"]','u4',
    new Date(Date.now() - 172800000).toISOString(),
    new Date(Date.now() - 86400000).toISOString(),
    new Date(Date.now() - 86400000).toISOString(),
    '[{"emoji":"❤️","label":"Love","userIds":["u1","u4"]},{"emoji":"👍","label":"Like","userIds":["u3"]}]',
    3,3
  );

  // Comments
  const insertComment = db.prepare(
    'INSERT INTO comments (id,task_id,user_id,text,created_at,reactions) VALUES (?,?,?,?,?,?)'
  );
  insertComment.run('c1','t1','u1','Great progress! Don\'t forget the stovetop 👌',new Date(Date.now()-3600000).toISOString(),'[]');
  insertComment.run('c2','t1','u2','Almost done, just finishing the oven now 🧽',new Date(Date.now()-1800000).toISOString(),'[{"emoji":"👍","label":"Like","userIds":["u1"]}]');
  insertComment.run('c3','t3','u3','Will check tomorrow morning',new Date(Date.now()-7200000).toISOString(),'[]');
  insertComment.run('c4','t4','u4','Delicious! Best roast yet 😍🍗',new Date(Date.now()-86400000).toISOString(),'[{"emoji":"❤️","label":"Love","userIds":["u2","u1"]}]');
  insertComment.run('c5','t4','u2','Thank you! 😊',new Date(Date.now()-85400000).toISOString(),'[]');
  insertComment.run('c6','t4','u1','We really enjoyed it, Maria!',new Date(Date.now()-84000000).toISOString(),'[]');

  // Notes
  const insertNote = db.prepare(
    'INSERT INTO notes (id,task_id,user_id,title,content,created_at,updated_at) VALUES (?,?,?,?,?,?,?)'
  );
  insertNote.run('n1',null,'u1','Cleaning supplies to restock','Dishwasher tablets, mop heads, sponges, bleach spray',new Date(Date.now()-604800000).toISOString(),new Date(Date.now()-604800000).toISOString());
  insertNote.run('n2','t1','u2','Kitchen checklist','✅ Countertops\n✅ Sink\n⬜ Oven\n⬜ Floor',new Date(Date.now()-3600000).toISOString(),new Date(Date.now()-1800000).toISOString());

  // Activity
  const insertActivity = db.prepare(
    'INSERT INTO activity (id,type,task_id,task_title,user_id,detail,created_at) VALUES (?,?,?,?,?,?,?)'
  );
  insertActivity.run('a1','completed','t4','Cook Sunday dinner','u2','marked as done',new Date(Date.now()-86400000).toISOString());
  insertActivity.run('a2','commented','t4','Cook Sunday dinner','u4','added a comment',new Date(Date.now()-85000000).toISOString());
  insertActivity.run('a3','created','t3','Fix leaky faucet – bathroom','u4','created a new task',new Date(Date.now()-86400000).toISOString());
  insertActivity.run('a4','updated','t1','Deep clean kitchen','u2','changed status to in-progress',new Date(Date.now()-3600000).toISOString());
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
