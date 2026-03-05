import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { getSessionUserId } from '@/lib/session';

function parseAssigneeIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** POST /api/tasks/reorder — persist drag-and-drop order
 *  Body: { orderedIds: string[] }
 */
export async function POST(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { orderedIds }: { orderedIds?: string[] } = await req.json();
    if (!Array.isArray(orderedIds) || orderedIds.some(id => typeof id !== 'string')) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }
    if (new Set(orderedIds).size !== orderedIds.length) {
      return NextResponse.json({ error: 'Duplicate task ids are not allowed' }, { status: 400 });
    }
    if (orderedIds.length === 0) return NextResponse.json({ ok: true });

    const db = getDb();

    if (!isAdmin(sessionUserId)) {
      const placeholders = orderedIds.map(() => '?').join(',');
      const rows = db
        .prepare(`SELECT id, assignee_ids FROM tasks WHERE id IN (${placeholders})`)
        .all(...orderedIds) as { id: string; assignee_ids: string }[];

      if (rows.length !== orderedIds.length) {
        return NextResponse.json({ error: 'One or more tasks not found' }, { status: 404 });
      }

      const canReorderAll = rows.every(row => parseAssigneeIds(row.assignee_ids).includes(sessionUserId));
      if (!canReorderAll) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const update = db.prepare('UPDATE tasks SET sort_order = ? WHERE id = ?');
    const many = db.transaction((ids: string[]) => {
      ids.forEach((id, idx) => update.run(idx, id));
    });
    many(orderedIds);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/tasks/reorder]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
