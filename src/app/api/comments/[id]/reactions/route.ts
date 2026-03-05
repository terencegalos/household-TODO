import { NextResponse } from 'next/server';
import { getDb, rowToComment } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';
import type { Reaction } from '@/types';

/** POST /api/comments/[id]/reactions — toggle a reaction on a comment */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { emoji, label } = await req.json();
    const db = getDb();
    const row = db.prepare('SELECT reactions FROM comments WHERE id = ?').get(id) as { reactions: string } | undefined;
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const reactions: Reaction[] = JSON.parse(row.reactions ?? '[]');
    const existing = reactions.find(r => r.emoji === emoji);
    let updated: Reaction[];
    if (existing) {
      const has = existing.userIds.includes(sessionUserId);
      const ids = has ? existing.userIds.filter(i => i !== sessionUserId) : [...existing.userIds, sessionUserId];
      updated = ids.length === 0
        ? reactions.filter(r => r.emoji !== emoji)
        : reactions.map(r => r.emoji === emoji ? { ...r, userIds: ids } : r);
    } else {
      updated = [...reactions, { emoji, label, userIds: [sessionUserId] }];
    }

    db.prepare('UPDATE comments SET reactions = ? WHERE id = ?').run(JSON.stringify(updated), id);
    const full = db.prepare('SELECT * FROM comments WHERE id = ?').get(id) as Record<string,unknown>;
    return NextResponse.json(rowToComment(full));
  } catch (err) {
    console.error('[POST /api/comments/:id/reactions]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}
