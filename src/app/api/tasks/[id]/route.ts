import { NextResponse } from 'next/server';
import { getDb, rowToTask } from '@/lib/db';
import type { Task } from '@/types';

/** PATCH /api/tasks/[id] — update a task */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const task: Task = await req.json();
    const db = getDb();
    db.prepare(`
      UPDATE tasks SET
        title         = ?,
        description   = ?,
        category      = ?,
        status        = ?,
        priority      = ?,
        assignee_ids  = ?,
        due_date      = ?,
        time_estimate = ?,
        recurring     = ?,
        notes         = ?,
        tags          = ?,
        updated_at    = ?,
        completed_at  = ?,
        reactions     = ?,
        comment_count = ?
      WHERE id = ?
    `).run(
      task.title, task.description, task.category, task.status, task.priority,
      JSON.stringify(task.assigneeIds), task.dueDate ?? '',
      task.timeEstimate ?? null, task.recurring, task.notes ?? '',
      JSON.stringify(task.tags), task.updatedAt,
      task.completedAt ?? null, JSON.stringify(task.reactions ?? []),
      task.commentCount, id
    );
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Record<string,unknown>;
    return NextResponse.json(rowToTask(row));
  } catch (err) {
    console.error('[PATCH /api/tasks/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}

/** DELETE /api/tasks/[id] */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/tasks/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
