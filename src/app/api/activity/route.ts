import { NextResponse } from 'next/server';
import { getDb, rowToActivity } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';
import type { ActivityItem } from '@/types';

/** POST /api/activity — log an activity item */
export async function POST(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const item: ActivityItem = await req.json();
    const db = getDb();
    db.prepare(
      'INSERT INTO activity (id,type,task_id,task_title,user_id,detail,created_at) VALUES (?,?,?,?,?,?,?)'
    ).run(item.id, item.type, item.taskId ?? null, item.taskTitle ?? null, sessionUserId, item.detail, item.createdAt);
    // Keep only the latest 100 rows
    db.prepare(`
      DELETE FROM activity WHERE id NOT IN (
        SELECT id FROM activity ORDER BY created_at DESC LIMIT 100
      )
    `).run();
    const row = db.prepare('SELECT * FROM activity WHERE id = ?').get(item.id) as Record<string,unknown>;
    return NextResponse.json(rowToActivity(row), { status: 201 });
  } catch (err) {
    console.error('[POST /api/activity]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
