import { NextResponse } from 'next/server';
import { getDb, rowToNote } from '@/lib/db';
import type { Note } from '@/types';

/** PATCH /api/notes/[id] */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const note: Note = await req.json();
    const db = getDb();
    db.prepare('UPDATE notes SET title = ?, content = ?, task_id = ?, updated_at = ? WHERE id = ?')
      .run(note.title, note.content, note.taskId ?? null, note.updatedAt, id);
    const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as Record<string,unknown>;
    return NextResponse.json(rowToNote(row));
  } catch (err) {
    console.error('[PATCH /api/notes/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}

/** DELETE /api/notes/[id] */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/notes/:id]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
