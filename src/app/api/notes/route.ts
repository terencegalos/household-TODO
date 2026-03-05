import { NextResponse } from 'next/server';
import { getDb, rowToNote } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';
import type { Note } from '@/types';

/** POST /api/notes — create a note */
export async function POST(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const note: Note = await req.json();
    const db = getDb();
    db.prepare(
      'INSERT INTO notes (id,task_id,user_id,title,content,created_at,updated_at) VALUES (?,?,?,?,?,?,?)'
    ).run(note.id, note.taskId ?? null, sessionUserId, note.title, note.content, note.createdAt, note.updatedAt);
    const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(note.id) as Record<string,unknown>;
    return NextResponse.json(rowToNote(row), { status: 201 });
  } catch (err) {
    console.error('[POST /api/notes]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
