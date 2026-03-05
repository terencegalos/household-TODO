import { NextResponse } from 'next/server';
import { getDb, rowToTask } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';
import type { Task } from '@/types';

/** POST /api/tasks — create a task */
export async function POST(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const task: Task = await req.json();
    const db = getDb();
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM tasks').get() as { m: number }).m;
    db.prepare(`
      INSERT INTO tasks
        (id,title,description,category,status,priority,assignee_ids,due_date,
         time_estimate,recurring,notes,tags,created_by,created_at,updated_at,
         completed_at,reactions,comment_count,sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      task.id, task.title, task.description, task.category, task.status, task.priority,
      JSON.stringify(task.assigneeIds), task.dueDate ?? '',
      task.timeEstimate ?? null, task.recurring, task.notes ?? '',
      JSON.stringify(task.tags), sessionUserId, task.createdAt, task.updatedAt,
      task.completedAt ?? null, JSON.stringify(task.reactions ?? []), 0, maxOrder + 1
    );
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(task.id) as Record<string,unknown>;
    return NextResponse.json(rowToTask(row), { status: 201 });
  } catch (err) {
    console.error('[POST /api/tasks]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
