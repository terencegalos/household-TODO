import { NextResponse } from 'next/server';
import { getDb, rowToNote } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { getSessionUserId } from '@/lib/session';
import type { Note } from '@/types';

/** PATCH /api/notes/[id] */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const existing = db.prepare('SELECT user_id FROM notes WHERE id = ?').get(id) as { user_id: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    const canEdit = isAdmin(sessionUserId) || existing.user_id === sessionUserId;
    if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const note: Note = await req.json();
    db.prepare('UPDATE notes SET title = ?, content = ?, task_id = ?, updated_at = ? WHERE id = ?')
      .run(note.title, note.content, note.taskId ?? null, note.updatedAt, id);
    const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as Record<string,unknown>;
    if (!row) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    return NextResponse.json(rowToNote(row));
  } catch (err) {
    console.error('[PATCH /api/notes/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}

/** DELETE /api/notes/[id] */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const existing = db.prepare('SELECT user_id FROM notes WHERE id = ?').get(id) as { user_id: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    const canDelete = isAdmin(sessionUserId) || existing.user_id === sessionUserId;
    if (!canDelete) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/notes/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
