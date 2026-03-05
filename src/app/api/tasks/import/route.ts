import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { getSessionUserId } from '@/lib/session';
import type { Task, TaskCategory, TaskPriority, TaskStatus, RecurringType } from '@/types';

const validStatuses = new Set<TaskStatus>(['pending', 'in-progress', 'done', 'overdue']);
const validPriorities = new Set<TaskPriority>(['low', 'medium', 'high', 'urgent']);
const validCategories = new Set<TaskCategory>(['cleaning', 'laundry', 'cooking', 'maintenance', 'shopping', 'other']);
const validRecurring = new Set<RecurringType>(['none', 'daily', 'weekly', 'monthly']);

function normalizeTask(input: Partial<Task>, index: number): Task {
  const now = new Date().toISOString();
  return {
    id: input.id || `t_${crypto.randomUUID().slice(0, 8)}`,
    title: String(input.title || `Imported task ${index + 1}`).trim(),
    description: String(input.description || ''),
    category: validCategories.has(input.category as TaskCategory) ? (input.category as TaskCategory) : 'other',
    status: validStatuses.has(input.status as TaskStatus) ? (input.status as TaskStatus) : 'pending',
    priority: validPriorities.has(input.priority as TaskPriority) ? (input.priority as TaskPriority) : 'medium',
    assigneeIds: Array.isArray(input.assigneeIds) ? input.assigneeIds.filter(Boolean) : [],
    dueDate: String(input.dueDate || ''),
    timeEstimate: typeof input.timeEstimate === 'number' ? input.timeEstimate : undefined,
    recurring: validRecurring.has(input.recurring as RecurringType) ? (input.recurring as RecurringType) : 'none',
    notes: String(input.notes || ''),
    tags: Array.isArray(input.tags) ? input.tags.filter(Boolean) : [],
    createdBy: String(input.createdBy || ''),
    createdAt: String(input.createdAt || now),
    updatedAt: String(input.updatedAt || now),
    completedAt: input.completedAt || undefined,
    reactions: Array.isArray(input.reactions) ? input.reactions : [],
    commentCount: typeof input.commentCount === 'number' ? input.commentCount : 0,
    sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : index,
  };
}

/** POST /api/tasks/import — admin-only import/upsert from JSON payload */
export async function POST(req: Request) {
  try {
    const { payload } = await req.json() as { payload?: unknown };
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId || !isAdmin(sessionUserId)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    let parsed: unknown = payload;
    if (typeof parsed === 'string') parsed = JSON.parse(parsed);

    const source = Array.isArray(parsed)
      ? parsed
      : (parsed && typeof parsed === 'object' && Array.isArray((parsed as { tasks?: unknown[] }).tasks)
        ? (parsed as { tasks: unknown[] }).tasks
        : []);

    if (!Array.isArray(source) || source.length === 0) {
      return NextResponse.json({ error: 'No tasks found in JSON payload' }, { status: 400 });
    }

    const tasks = source.map((raw, index) => normalizeTask((raw || {}) as Partial<Task>, index));

    const db = getDb();
    const upsert = db.prepare(`
      INSERT INTO tasks
        (id,title,description,category,status,priority,assignee_ids,due_date,
         time_estimate,recurring,notes,tags,created_by,created_at,updated_at,
         completed_at,reactions,comment_count,sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        category = excluded.category,
        status = excluded.status,
        priority = excluded.priority,
        assignee_ids = excluded.assignee_ids,
        due_date = excluded.due_date,
        time_estimate = excluded.time_estimate,
        recurring = excluded.recurring,
        notes = excluded.notes,
        tags = excluded.tags,
        created_by = excluded.created_by,
        updated_at = excluded.updated_at,
        completed_at = excluded.completed_at,
        reactions = excluded.reactions,
        comment_count = excluded.comment_count,
        sort_order = excluded.sort_order
    `);

    const tx = db.transaction((items: Task[]) => {
      items.forEach((task, index) => {
        upsert.run(
          task.id,
          task.title,
          task.description,
          task.category,
          task.status,
          task.priority,
          JSON.stringify(task.assigneeIds),
          task.dueDate ?? '',
          task.timeEstimate ?? null,
          task.recurring,
          task.notes ?? '',
          JSON.stringify(task.tags),
          task.createdBy,
          task.createdAt,
          task.updatedAt,
          task.completedAt ?? null,
          JSON.stringify(task.reactions ?? []),
          task.commentCount ?? 0,
          task.sortOrder ?? index
        );
      });
    });

    tx(tasks);
    return NextResponse.json({ imported: tasks.length });
  } catch (err) {
    console.error('[POST /api/tasks/import]', err);
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}
