import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

/** POST /api/tasks/reorder — persist drag-and-drop order
 *  Body: { orderedIds: string[] }
 */
export async function POST(req: Request) {
  try {
    const { orderedIds }: { orderedIds: string[] } = await req.json();
    const db = getDb();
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
