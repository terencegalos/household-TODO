import { NextResponse } from 'next/server';
import { validatePin, requiresPin } from '@/lib/auth';
import { getDb, rowToUser } from '@/lib/db';
import { setSessionCookie } from '@/lib/session';

/** GET /api/auth/users — list all users (with requiresPin flag, no hashes) */
export async function GET() {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM users').all() as Record<string,unknown>[];
    const users = rows.map(r => ({
      ...rowToUser(r),
      pinHash: undefined,           // never expose hash to client
      requiresPin: !!(r.pin_hash),  // just a boolean
    }));
    return NextResponse.json(users);
  } catch (err) {
    console.error('[GET /api/auth/users]', err);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }
}

/** POST /api/auth/users — login: { userId, pin? } → { userId } or 401 */
export async function POST(req: Request) {
  try {
    const { userId, pin = '' } = await req.json();
    if (!requiresPin(userId)) {
      // No PIN set — user can log in freely
      const db = getDb();
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string,unknown> | undefined;
      if (!row) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      const user = rowToUser(row);
      const response = NextResponse.json({ userId: user.id });
      setSessionCookie(response, user.id);
      return response;
    }
    const user = validatePin(userId, pin);
    if (!user) return NextResponse.json({ error: 'Incorrect PIN' }, { status: 401 });
    const response = NextResponse.json({ userId: user.id });
    setSessionCookie(response, user.id);
    return response;
  } catch (err) {
    console.error('[POST /api/auth/users]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
