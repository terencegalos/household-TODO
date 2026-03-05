import { NextResponse } from 'next/server';
import { getDb, rowToComment } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';
import type { Comment } from '@/types';

/** POST /api/comments — add a comment */
export async function POST(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const comment: Comment = await req.json();
    const db = getDb();
    db.prepare(
      'INSERT INTO comments (id,task_id,user_id,text,created_at,reactions) VALUES (?,?,?,?,?,?)'
    ).run(comment.id, comment.taskId, sessionUserId, comment.text, comment.createdAt, JSON.stringify(comment.reactions ?? []));
    // Increment comment_count on the task
    db.prepare('UPDATE tasks SET comment_count = comment_count + 1 WHERE id = ?').run(comment.taskId);
    const row = db.prepare('SELECT * FROM comments WHERE id = ?').get(comment.id) as Record<string,unknown>;
    return NextResponse.json(rowToComment(row), { status: 201 });
  } catch (err) {
    console.error('[POST /api/comments]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
