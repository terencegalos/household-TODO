import { NextResponse } from 'next/server';
import { getDb, rowToTask, rowToUser, rowToComment, rowToNote, rowToActivity } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';

/** GET /api/data — fetch all entities in one request */
export async function GET() {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const db = getDb();
    const tasks    = (db.prepare('SELECT * FROM tasks    ORDER BY sort_order ASC, created_at DESC').all() as Record<string,unknown>[]).map(rowToTask);
    const users    = (db.prepare('SELECT * FROM users').all()                                                                          as Record<string,unknown>[]).map(rowToUser).map(u => ({ ...u, pinHash: undefined }));
    const comments = (db.prepare('SELECT * FROM comments ORDER BY created_at ASC').all()                                               as Record<string,unknown>[]).map(rowToComment);
    const notes    = (db.prepare('SELECT * FROM notes    ORDER BY updated_at DESC').all()                                              as Record<string,unknown>[]).map(rowToNote);
    const activity = (db.prepare('SELECT * FROM activity ORDER BY created_at DESC LIMIT 100').all()                                    as Record<string,unknown>[]).map(rowToActivity);
    return NextResponse.json({ tasks, users, comments, notes, activity, sessionUserId });
  } catch (err) {
    console.error('[GET /api/data]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
