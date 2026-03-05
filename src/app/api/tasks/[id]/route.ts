import { NextResponse } from 'next/server';
import { getDb, rowToTask } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { getSessionUserId } from '@/lib/session';
import type { Task } from '@/types';

function parseAssigneeIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** PATCH /api/tasks/[id] — update a task */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const existing = db.prepare('SELECT assignee_ids FROM tasks WHERE id = ?').get(id) as { assignee_ids: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    const canEdit = isAdmin(sessionUserId) || parseAssigneeIds(existing.assignee_ids).includes(sessionUserId);
    if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const task: Task = await req.json();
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
    if (!row) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    return NextResponse.json(rowToTask(row));
  } catch (err) {
    console.error('[PATCH /api/tasks/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}

/** DELETE /api/tasks/[id] */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const existing = db.prepare('SELECT assignee_ids FROM tasks WHERE id = ?').get(id) as { assignee_ids: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    const canDelete = isAdmin(sessionUserId) || parseAssigneeIds(existing.assignee_ids).includes(sessionUserId);
    if (!canDelete) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/tasks/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
