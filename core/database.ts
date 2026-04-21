import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("openclaw.db");

export function initDatabase() {
  db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY, role TEXT NOT NULL, text TEXT NOT NULL,
      skill TEXT, timestamp INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_profile (
      key TEXT PRIMARY KEY, value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS skill_memory (
      id TEXT PRIMARY KEY, skill TEXT NOT NULL, key TEXT NOT NULL,
      value TEXT NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY, text TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'medium', category TEXT NOT NULL DEFAULT 'tugas',
      deadline TEXT, note TEXT, source TEXT NOT NULL DEFAULT 'manual', created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL,
      summary TEXT, tags TEXT NOT NULL DEFAULT '[]', subject TEXT NOT NULL DEFAULT 'Umum',
      color TEXT NOT NULL DEFAULT '#8C1D40', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
}

export const ConversationDB = {
  getAll: (): ConversationRow[] =>
    db.getAllSync<ConversationRow>(
      "SELECT * FROM conversations ORDER BY timestamp ASC",
    ),
  insert: (row: ConversationRow) =>
    db.runSync(
      "INSERT OR REPLACE INTO conversations (id, role, text, skill, timestamp) VALUES (?, ?, ?, ?, ?)",
      [row.id, row.role, row.text, row.skill ?? null, row.timestamp],
    ),
  clear: () => db.runSync("DELETE FROM conversations"),
};

export const ProfileDB = {
  get: (key: string): string | null =>
    db.getFirstSync<{ value: string }>(
      "SELECT value FROM user_profile WHERE key = ?",
      [key],
    )?.value ?? null,
  set: (key: string, value: string) =>
    db.runSync(
      "INSERT OR REPLACE INTO user_profile (key, value) VALUES (?, ?)",
      [key, value],
    ),
  getAll: (): Record<string, string> => {
    const rows = db.getAllSync<{ key: string; value: string }>(
      "SELECT key, value FROM user_profile",
    );
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },
};

export const SkillMemoryDB = {
  get: (skill: string, key: string): string | null =>
    db.getFirstSync<{ value: string }>(
      "SELECT value FROM skill_memory WHERE skill = ? AND key = ?",
      [skill, key],
    )?.value ?? null,
  set: (skill: string, key: string, value: string) =>
    db.runSync(
      "INSERT OR REPLACE INTO skill_memory (id, skill, key, value, updated_at) VALUES (?, ?, ?, ?, ?)",
      [`${skill}:${key}`, skill, key, value, Date.now()],
    ),
  getAll: (skill: string): Record<string, string> => {
    const rows = db.getAllSync<{ key: string; value: string }>(
      "SELECT key, value FROM skill_memory WHERE skill = ?",
      [skill],
    );
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },
};

export const TaskDB = {
  getAll: (): TaskRow[] =>
    db.getAllSync<TaskRow>("SELECT * FROM tasks ORDER BY created_at DESC"),
  insert: (task: TaskRow) =>
    db.runSync(
      "INSERT OR REPLACE INTO tasks (id, text, done, priority, category, deadline, note, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        task.id,
        task.text,
        task.done ? 1 : 0,
        task.priority,
        task.category,
        task.deadline ?? null,
        task.note ?? null,
        task.source,
        task.created_at,
      ],
    ),
  update: (id: string, done: boolean) =>
    db.runSync("UPDATE tasks SET done = ? WHERE id = ?", [done ? 1 : 0, id]),
  delete: (id: string) => db.runSync("DELETE FROM tasks WHERE id = ?", [id]),
  deleteDone: () => db.runSync("DELETE FROM tasks WHERE done = 1"),
};

export const NoteDB = {
  getAll: (): NoteRow[] =>
    db.getAllSync<NoteRow>("SELECT * FROM notes ORDER BY updated_at DESC"),
  upsert: (note: NoteRow) =>
    db.runSync(
      "INSERT OR REPLACE INTO notes (id, title, content, summary, tags, subject, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        note.id,
        note.title,
        note.content,
        note.summary ?? null,
        note.tags,
        note.subject,
        note.color,
        note.created_at,
        note.updated_at,
      ],
    ),
  delete: (id: string) => db.runSync("DELETE FROM notes WHERE id = ?", [id]),
};

export type ConversationRow = {
  id: string;
  role: string;
  text: string;
  skill?: string | null;
  timestamp: number;
};
export type TaskRow = {
  id: string;
  text: string;
  done: boolean;
  priority: string;
  category: string;
  deadline?: string | null;
  note?: string | null;
  source: string;
  created_at: string;
};
export type NoteRow = {
  id: string;
  title: string;
  content: string;
  summary?: string | null;
  tags: string;
  subject: string;
  color: string;
  created_at: string;
  updated_at: string;
};

export default db;
